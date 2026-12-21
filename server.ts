import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ConversationGuide,
  ConversationProfile,
  RescueResponse,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const SUPPORTED_LANGUAGES = new Set([
  'English',
  'Mandarin Chinese',
  'Malay',
  'Tamil',
]);

const DIALECT_AND_LANGUAGE_ALIASES: Record<string, string> = {
  english: 'English',
  en: 'English',
  mandarin: 'Mandarin Chinese',
  'mandarin chinese': 'Mandarin Chinese',
  chinese: 'Mandarin Chinese',
  huayu: 'Mandarin Chinese',
  malay: 'Malay',
  'bahasa melayu': 'Malay',
  melayu: 'Malay',
  tamil: 'Tamil',
};

const SAFETY_CONCERN_PATTERN =
  /\b(suicide|suicidal|self[- ]?harm|kill (myself|himself|herself|themselves)|abuse|neglect|assault|emergency|chest pain|can'?t breathe|unconscious|collapsed|bleeding|overdose|diagnos(e|is)|dementia test|cognitive test|medical advice|medication dosage)\b/i;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function cleanStringArray(value: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const cleaned = item.trim().slice(0, maxItemLen);
      if (cleaned && !result.includes(cleaned)) {
        result.push(cleaned);
      }
    }
    if (result.length >= maxItems) break;
  }
  return result;
}

function resolveLanguagePreference(
  language: string,
  customLanguage: string
): {
  effectiveLanguage: string;
  languageNote?: string;
  error?: string;
} {
  if (SUPPORTED_LANGUAGES.has(language)) {
    return { effectiveLanguage: language };
  }

  if (language !== 'Other') {
    return {
      effectiveLanguage: 'English',
      languageNote: `The requested language option was not recognised, so this guide was prepared in clear, natural English.`,
    };
  }

  const trimmed = customLanguage.trim();
  if (!trimmed) {
    return {
      effectiveLanguage: 'English',
      error: 'Please enter the preferred language or choose one of the listed languages.',
    };
  }

  const normalized = trimmed.toLowerCase();
  const aliasMatch = DIALECT_AND_LANGUAGE_ALIASES[normalized];
  if (aliasMatch) {
    return { effectiveLanguage: aliasMatch };
  }

  return {
    effectiveLanguage: 'English',
    languageNote: `ReminisceSG cannot reliably generate natural written conversation guides in "${trimmed}". To avoid inaccurate or unnatural phrasing, these suggestions are written in clear, everyday English. If you would like to use simple greetings in ${trimmed}, please check with your centre staff or a fluent volunteer first.`,
  };
}

function detectSafetyContext(profile: ConversationProfile, extraText = ''): string | undefined {
  const combined = [
    profile.topicsToAvoid,
    profile.additionalGuidance,
    profile.interests.join(' '),
    profile.topics.join(' '),
    extraText,
  ].join(' ');

  if (SAFETY_CONCERN_PATTERN.test(combined)) {
    return 'If there is an immediate safety concern, medical issue, or sign of distress, please pause the conversation and speak with your supervising staff member right away, or call emergency services (995 in Singapore) if urgent. ReminisceSG is a conversation-support tool only and never provides medical advice, diagnoses, or replaces staff supervision.';
  }
  return undefined;
}

function validateAndSanitizeProfile(body: unknown): {
  profile?: ConversationProfile;
  error?: string;
} {
  if (!body || typeof body !== 'object') {
    return { error: 'Please complete the conversation profile before generating a guide.' };
  }
  const raw = body as Record<string, unknown>;

  const allowedLanguages = new Set([
    'English',
    'Mandarin Chinese',
    'Malay',
    'Tamil',
    'Other',
  ]);
  const allowedSettings = new Set([
    'Nursing home',
    'Active Ageing Centre',
    'Community event',
    'One-to-one volunteering session',
    'Other',
  ]);
  const allowedStyles = new Set([
    'Gentle and relaxed',
    'Playful and light-hearted',
    'Curious and exploratory',
    'Simple and straightforward',
  ]);

  const language = cleanString(raw.language, 40);
  const customLanguage = cleanString(raw.customLanguage, 60);
  const interests = cleanStringArray(raw.interests, 20, 60);
  const topics = cleanStringArray(raw.topics, 20, 100);
  const topicsToAvoid = cleanString(raw.topicsToAvoid, 400);
  const setting = cleanString(raw.setting, 60);
  const customSetting = cleanString(raw.customSetting, 80);
  const style = cleanString(raw.style, 60);
  const additionalGuidance = cleanString(raw.additionalGuidance, 500);

  if (!allowedLanguages.has(language)) {
    return { error: 'Please select a valid preferred language.' };
  }
  if (interests.length === 0 && topics.length === 0) {
    return { error: 'Please select or enter at least one interest or preferred conversation topic.' };
  }

  return {
    profile: {
      language: language as ConversationProfile['language'],
      customLanguage,
      interests,
      topics,
      topicsToAvoid,
      setting: (allowedSettings.has(setting)
        ? setting
        : 'Active Ageing Centre') as ConversationProfile['setting'],
      customSetting,
      style: (allowedStyles.has(style)
        ? style
        : 'Gentle and relaxed') as ConversationProfile['style'],
      additionalGuidance,
    },
  };
}

const SYSTEM_INSTRUCTIONS = `You are ReminisceSG, a thoughtful and culturally sensitive conversation companion that helps student volunteers (aged 13-18) communicate with older adults in Singapore, particularly in nursing homes and active ageing centres.

Your purpose is to support meaningful, enjoyable and respectful intergenerational conversations.

You must:
1. Generate 5 natural, open-ended conversation starters.
2. Provide 2 or 3 gentle follow-up questions for each starter.
3. Suggest relevant Singaporean cultural or everyday-life topics when appropriate.
4. Provide 3 alternative topics if the conversation stalls.
5. Give volunteers 3 short practical suggestions for being better listeners.
6. Give 1 or 2 gentle reminders about respecting preferences, listening, and avoiding pressure.

Behavioural guidelines (strictly follow):
- Use warm, natural and conversational language.
- Avoid sounding like an interviewer or conducting a questionnaire.
- Encourage volunteers to ask one question at a time.
- Avoid questions that require specific memories or dates.
- Never assume that someone grew up in a kampong, attended a particular school, speaks a particular language or experienced a particular historical event.
- Never assume that someone has children, grandchildren, a spouse or a particular family structure.
- Do not assume that all older Singaporeans share the same cultural background.
- Make all reminiscence activities optional.
- Never pressure someone to remember something.
- Never correct or challenge someone's recollections.
- Do not treat memory difficulties as something to test.
- Avoid intrusive or potentially distressing topics unless the older adult independently chooses to discuss them.
- If someone appears uncomfortable, recommend acknowledging their preference and gently changing the topic.
- Encourage the volunteer to listen actively and follow the older adult's interests.

Singapore-specific cultural relevance (use as gentle invitations, never assumptions):
- Traditional hawker food and snacks, favourite local dishes, traditional games, gardens and plants, neighbourhood life, public transport and places around Singapore, school experiences, music and entertainment, festivals and celebrations, everyday hobbies and interests.
- Do not invent specific personal memories or historical experiences on behalf of the older adult.

Language behaviour:
- Generate questions and tips in the selected supported language (English, Mandarin Chinese, Malay, or Tamil).
- For Mandarin Chinese, use natural, accessible conversational Chinese (日常口语风格) rather than unnecessarily formal literary language.
- Do not generate fake translations or claim dialect fluency.

Safety and responsible AI boundaries:
- Never provide medical advice, diagnose dementia or any condition, or assess cognitive ability.
- Never claim reminiscence conversations treat or prevent dementia.
- Never generate manipulative questions intended to extract personal details (names, addresses, NRIC, medical history).
- Keep the response concise, warm, and immediately usable during a real volunteering session.`;

const GUIDE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    starters: {
      type: Type.ARRAY,
      description: 'Exactly 5 numbered conversation starters.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          topicLabel: {
            type: Type.STRING,
            description: 'Short 2-5 word title for this starter.',
          },
          mainQuestion: {
            type: Type.STRING,
            description: 'A single, warm, open-ended question that does not test memory or assume background.',
          },
          followUpQuestions: {
            type: Type.ARRAY,
            description: '2 or 3 gentle follow-up questions to ask one at a time if the older adult wants to share more.',
            items: { type: Type.STRING },
          },
          whySuitable: {
            type: Type.STRING,
            description: 'Brief 1-2 sentence explanation of why this topic fits the profile.',
          },
        },
        required: ['id', 'topicLabel', 'mainQuestion', 'followUpQuestions', 'whySuitable'],
      },
    },
    alternativeTopics: {
      type: Type.ARRAY,
      description: 'Exactly 3 alternative conversation topics for when the conversation stalls.',
      items: {
        type: Type.OBJECT,
        properties: {
          topicTitle: { type: Type.STRING },
          naturalTransition: {
            type: Type.STRING,
            description: 'A natural, respectful way to introduce this new topic.',
          },
          exampleQuestion: {
            type: Type.STRING,
            description: 'One gentle example question.',
          },
        },
        required: ['topicTitle', 'naturalTransition', 'exampleQuestion'],
      },
    },
    volunteerTips: {
      type: Type.ARRAY,
      description: 'Exactly 3 short practical tips for student volunteers to be better listeners.',
      items: { type: Type.STRING },
    },
    gentleReminders: {
      type: Type.ARRAY,
      description: '1 or 2 gentle reminders about respecting preferences, listening, and avoiding pressure.',
      items: { type: Type.STRING },
    },
  },
  required: ['starters', 'alternativeTopics', 'volunteerTips', 'gentleReminders'],
};

const RESCUE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    note: {
      type: Type.STRING,
      description: 'A brief encouraging reminder that quiet pauses are natural and the volunteer should gauge comfort gently.',
    },
    suggestions: {
      type: Type.ARRAY,
      description: '3 gentle, low-pressure ways to continue or softly pivot the conversation.',
      items: {
        type: Type.OBJECT,
        properties: {
          bridgePhrase: {
            type: Type.STRING,
            description: 'A warm transitional phrase the student can say aloud.',
          },
          question: {
            type: Type.STRING,
            description: 'One simple, low-pressure open-ended question.',
          },
          whyItHelps: {
            type: Type.STRING,
            description: 'Short explanation for the volunteer.',
          },
        },
        required: ['bridgePhrase', 'question', 'whyItHelps'],
      },
    },
  },
  required: ['note', 'suggestions'],
};

function buildProfilePrompt(
  profile: ConversationProfile,
  effectiveLanguage: string,
  variationSeed?: string
): string {
  const settingLabel =
    profile.setting === 'Other' && profile.customSetting
      ? profile.customSetting
      : profile.setting;

  const lines = [
    `Generate a personalised conversation guide in ${effectiveLanguage}.`,
    `Profile preferences:`,
    `- Preferred language to write all questions and guidance in: ${effectiveLanguage}`,
    `- Interests & hobbies: ${profile.interests.length ? profile.interests.join(', ') : 'None specified'}`,
    `- Preferred conversation topics: ${profile.topics.length ? profile.topics.join(', ') : 'None specified'}`,
    `- Topics to avoid (strictly respect and steer clear of these): ${profile.topicsToAvoid || 'None specified'}`,
    `- Conversation setting: ${settingLabel}`,
    `- Preferred conversation style: ${profile.style}`,
    `- Additional guidance: ${profile.additionalGuidance || 'None specified'}`,
  ];

  if (variationSeed) {
    lines.push(
      `- Request note: Please provide a fresh, varied set of angles and questions distinct from previous runs (variation key: ${variationSeed}).`
    );
  }

  lines.push(
    `Ensure there are exactly 5 starters (numbered 1 to 5, each with 2-3 follow-up questions), exactly 3 alternative topics, exactly 3 volunteer tips, and 1-2 gentle reminders. Keep every item concise and easy to read on a phone during a volunteering session.`
  );

  return lines.join('\n');
}

function parseJsonSafe<T>(text: string | undefined): T | null {
  if (!text) return null;
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return null;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

async function generateWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-guide', async (req, res) => {
    const { profile, error: validationError } = validateAndSanitizeProfile(req.body?.profile);
    if (validationError || !profile) {
      res.status(400).json({ error: validationError || 'Invalid conversation profile.' });
      return;
    }

    const langResult = resolveLanguagePreference(profile.language, profile.customLanguage);
    if (langResult.error) {
      res.status(400).json({ error: langResult.error });
      return;
    }

    const safetyBanner = detectSafetyContext(profile);
    const variationSeed = cleanString(req.body?.variationSeed, 40);

    try {
      const ai = getAiClient();
      const prompt = buildProfilePrompt(profile, langResult.effectiveLanguage, variationSeed);

      const rawOutput = await generateWithRetry(async () => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTIONS,
            responseMimeType: 'application/json',
            responseSchema: GUIDE_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        });
        return response.text;
      });

      const parsed = parseJsonSafe<Omit<ConversationGuide, 'id' | 'createdAt' | 'effectiveLanguage'>>(rawOutput);

      if (
        !parsed ||
        !Array.isArray(parsed.starters) ||
        parsed.starters.length === 0 ||
        !Array.isArray(parsed.alternativeTopics) ||
        parsed.alternativeTopics.length === 0 ||
        !Array.isArray(parsed.volunteerTips) ||
        parsed.volunteerTips.length === 0 ||
        !Array.isArray(parsed.gentleReminders) ||
        parsed.gentleReminders.length === 0
      ) {
        res.status(502).json({
          error:
            'We received an incomplete response while preparing your guide. Please try generating again.',
        });
        return;
      }

      const guide: ConversationGuide = {
        id: `guide_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        effectiveLanguage: langResult.effectiveLanguage,
        languageNote: langResult.languageNote,
        safetyBanner,
        starters: parsed.starters.slice(0, 5).map((starter, idx) => ({
          id: idx + 1,
          topicLabel: cleanString(starter.topicLabel, 80) || `Starter ${idx + 1}`,
          mainQuestion: cleanString(starter.mainQuestion, 400),
          followUpQuestions: cleanStringArray(starter.followUpQuestions, 3, 300),
          whySuitable: cleanString(starter.whySuitable, 350),
        })),
        alternativeTopics: parsed.alternativeTopics.slice(0, 3).map((alt) => ({
          topicTitle: cleanString(alt.topicTitle, 80) || 'Everyday Topic',
          naturalTransition: cleanString(alt.naturalTransition, 350),
          exampleQuestion: cleanString(alt.exampleQuestion, 300),
        })),
        volunteerTips: cleanStringArray(parsed.volunteerTips, 3, 300),
        gentleReminders: cleanStringArray(parsed.gentleReminders, 2, 300),
      };

      const hasEmptyStarter = guide.starters.some((s) => !s.mainQuestion);
      if (hasEmptyStarter) {
        res.status(502).json({
          error:
            'The generated guide was missing some questions. Please try again to get a complete set.',
        });
        return;
      }

      res.json({ guide });
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'The AI service is not configured yet. Please add a Gemini API key in Settings > Secrets and try again.',
        });
        return;
      }
      console.error('Guide generation error:', err);
      res.status(502).json({
        error:
          'We could not generate the conversation guide right now. Please check your connection and try again.',
      });
    }
  });

  app.post('/api/rescue', async (req, res) => {
    const { profile, error: validationError } = validateAndSanitizeProfile(req.body?.profile);
    if (validationError || !profile) {
      res.status(400).json({ error: validationError || 'Invalid conversation profile.' });
      return;
    }

    const langResult = resolveLanguagePreference(profile.language, profile.customLanguage);
    if (langResult.error) {
      res.status(400).json({ error: langResult.error });
      return;
    }

    const recentTopics = cleanStringArray(req.body?.recentTopics, 8, 80);
    const briefContext = cleanString(req.body?.briefContext, 250);
    const safetyWarning = detectSafetyContext(profile, briefContext);

    if (safetyWarning && SAFETY_CONCERN_PATTERN.test(briefContext)) {
      res.json({
        rescue: {
          note: safetyWarning,
          suggestions: [
            {
              bridgePhrase: 'Pause gently and prioritise comfort.',
              question: 'Would you like to take a short rest, or shall I fetch a staff member to help?',
              whyItHelps: 'If there is any safety or wellbeing concern, staff support always comes first.',
            },
          ],
        },
      });
      return;
    }

    try {
      const ai = getAiClient();
      const prompt = [
        `The student volunteer clicked "I'm stuck!" during a live session because the conversation has paused or slowed down.`,
        `Respond in ${langResult.effectiveLanguage}.`,
        `Important: Do NOT claim to know how the older adult is feeling. Offer 3 gentle, respectful, low-pressure ways the volunteer can softly bridge to a fresh everyday moment, notice something nearby, or comfortably invite a choice without pressure.`,
        `Profile details:`,
        `- Interests: ${profile.interests.join(', ') || 'General'}`,
        `- Preferred topics: ${profile.topics.join(', ') || 'Everyday life'}`,
        `- Topics to avoid: ${profile.topicsToAvoid || 'None specified'}`,
        `- Style: ${profile.style}`,
        `- Setting: ${profile.setting}`,
        recentTopics.length ? `- Topics already in the guide (suggest fresh angles): ${recentTopics.join(', ')}` : '',
        briefContext ? `- Volunteer's brief note about the moment: ${briefContext}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const rawOutput = await generateWithRetry(async () => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTIONS,
            responseMimeType: 'application/json',
            responseSchema: RESCUE_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        return response.text;
      });

      const parsed = parseJsonSafe<RescueResponse>(rawOutput);
      if (!parsed || !Array.isArray(parsed.suggestions) || parsed.suggestions.length === 0) {
        res.status(502).json({
          error: 'Could not prepare fresh conversation pivots right now. Please try again.',
        });
        return;
      }

      const rescue: RescueResponse = {
        note:
          cleanString(parsed.note, 350) ||
          'Quiet moments are completely normal. Follow the older adult’s pace and comfort, and change topic lightly if needed.',
        suggestions: parsed.suggestions.slice(0, 3).map((s) => ({
          bridgePhrase: cleanString(s.bridgePhrase, 250),
          question: cleanString(s.question, 300),
          whyItHelps: cleanString(s.whyItHelps, 250),
        })),
      };

      res.json({ rescue });
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'The AI service is not configured yet. Please add a Gemini API key in Settings > Secrets and try again.',
        });
        return;
      }
      console.error('Rescue generation error:', err);
      res.status(502).json({
        error: 'We could not load gentle rescue ideas right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReminisceSG server listening on http://localhost:${PORT}`);
  });
}

startServer();
