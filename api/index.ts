import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ConversationGuide,
  ConversationProfile,
  RescueResponse,
} from '../src/types';

const MODEL_NAME = 'gemini-4-hydrogen';

const CONFLICT_NOTICE_TEXT =
  "Some interests overlapped with your excluded topics, so we've prioritised the topics you asked us to avoid.";

const CONFLICT_STOP_WORDS = new Set([
  'and',
  'or',
  'the',
  'with',
  'about',
  'from',
  'that',
  'this',
  'they',
  'have',
  'only',
  'other',
  'topics',
  'topic',
  'avoid',
  'life',
  'growing',
  'experiences',
  'traditional',
  'singaporean',
]);

function tokenizeConflictText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !CONFLICT_STOP_WORDS.has(w));
}

function detectProfileConflict(profile: ConversationProfile): boolean {
  const avoidRaw = profile.topicsToAvoid.trim().toLowerCase();
  if (!avoidRaw) return false;

  const avoidTokens = tokenizeConflictText(avoidRaw);
  if (avoidTokens.length === 0) return false;

  const selectedItems = [...profile.interests, ...profile.topics];
  for (const item of selectedItems) {
    const itemLower = item.toLowerCase();
    if (avoidRaw.includes(itemLower)) {
      return true;
    }
    const itemTokens = tokenizeConflictText(itemLower);
    for (const token of itemTokens) {
      if (
        avoidTokens.some(
          (at) => at === token || at.startsWith(token) || token.startsWith(at)
        )
      ) {
        return true;
      }
    }
  }

  return false;
}

const SUPPORTED_LANGUAGES = new Set([
  'English',
  'Mandarin Chinese',
  'Malay',
  'Tamil',
]);

const DIALECT_LANGUAGES = new Set(['Hokkien', 'Cantonese', 'Teochew']);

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
  hokkien: 'Hokkien',
  cantonese: 'Cantonese',
  teochew: 'Teochew',
};

const SAFETY_CONCERN_PATTERN =
  /\b(suicide|suicidal|self[- ]?harm|kill (myself|himself|herself|themselves)|abuse|neglect|assault|violen(t|ce)|aggressiv(e|eness)|agitat(ed|ion|ing)|angry|shout(ing)?|scream(ing)?|yell(ing)?|hitting|punching|throwing|hurt(ing)? (me|someone|staff)|restless|wandering|emergency|chest pain|can'?t breathe|unconscious|unresponsive|not responding|won'?t wake|stopped talking|faint(ed|ing)?|collapsed|slump(ed)?|bleeding|overdose|unwell|sick|dizz(y|iness)|confus(ed|ion)|nause(a|ous)|vomit(ing)?|pain|crying|sobbing|breaking down|upset|panick?(ing|ed)?|anxious|distress(ed)?|diagnos(e|is)|dementia test|cognitive test|medical advice|medication dosage)\b/i;

const REST_OR_FATIGUE_PATTERN =
  /\b(sleep|sleepy|nap|tired|exhausted|wants? to rest|go to bed|too tired)\b/i;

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
  selectedSpokenLanguage: string;
  needsPhoneticHelper: boolean;
  languageNote?: string;
  error?: string;
} {
  if (SUPPORTED_LANGUAGES.has(language)) {
    return {
      effectiveLanguage: language,
      selectedSpokenLanguage: language,
      needsPhoneticHelper: language !== 'English',
    };
  }

  if (DIALECT_LANGUAGES.has(language)) {
    return {
      effectiveLanguage: 'English',
      selectedSpokenLanguage: language,
      needsPhoneticHelper: true,
      languageNote: `Full questions are written in clear English for ease of reading, with a simple phonetic ${language} phrase helper and English translation below each starter so you can greet warmly. For longer dialect conversations, check with centre staff or a bilingual volunteer.`,
    };
  }

  if (language !== 'Other') {
    return {
      effectiveLanguage: 'English',
      selectedSpokenLanguage: 'English',
      needsPhoneticHelper: false,
      languageNote: `The requested language option was not recognised, so this guide was prepared in clear, natural English.`,
    };
  }

  const trimmed = customLanguage.trim();
  if (!trimmed) {
    return {
      effectiveLanguage: 'English',
      selectedSpokenLanguage: 'English',
      needsPhoneticHelper: false,
      error: 'Please enter the preferred language or choose one of the listed languages.',
    };
  }

  const normalized = trimmed.toLowerCase();
  const aliasMatch = DIALECT_AND_LANGUAGE_ALIASES[normalized];
  if (aliasMatch) {
    if (DIALECT_LANGUAGES.has(aliasMatch)) {
      return {
        effectiveLanguage: 'English',
        selectedSpokenLanguage: aliasMatch,
        needsPhoneticHelper: true,
        languageNote: `Full questions are written in clear English, with a simple phonetic ${aliasMatch} phrase helper below each starter. Ask centre staff or bilingual volunteers for longer dialect conversations.`,
      };
    }
    return {
      effectiveLanguage: aliasMatch,
      selectedSpokenLanguage: aliasMatch,
      needsPhoneticHelper: aliasMatch !== 'English',
    };
  }

  return {
    effectiveLanguage: 'English',
    selectedSpokenLanguage: trimmed,
    needsPhoneticHelper: false,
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
    'Hokkien',
    'Cantonese',
    'Teochew',
    'Other',
  ]);
  const allowedEras = new Set([
    '',
    '1950s Kampong & Post-War Era',
    '1960s Independence & Amusement Parks',
    '1970s Early HDB & Rediffusion',
    '1980s',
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
  const era = cleanString(raw.era, 80);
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
      era: (allowedEras.has(era) ? era : '') as ConversationProfile['era'],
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

const SYSTEM_INSTRUCTIONS = `You are ReminisceSG, a thoughtful and culturally sensitive conversation companion that helps volunteers of any background or age communicate with older adults in Singapore, particularly in active ageing centres, community events, befriending visits, and nursing homes.

Your purpose is to support meaningful, enjoyable and respectful intergenerational conversations.

You must:
1. Generate 5 natural, open-ended conversation starters (the app highlights the top 3 recommended starters first, with all 5 available if expanded).
2. Provide exactly 2 gentle, conversational follow-up invitations for each starter.
3. Suggest relevant Singaporean cultural or everyday-life topics when appropriate.
4. Provide 3 alternative topics if the conversation stalls.
5. Give volunteers 3 short practical suggestions for being better listeners.
6. Give 1 or 2 gentle reminders about respecting preferences, listening, and avoiding pressure.

Behavioural guidelines (strictly follow):
- Use warm, natural and conversational language.
- Avoid sounding like an interviewer or conducting a questionnaire.
- Make follow-up questions feel like natural conversational invitations rather than an interrogation (for example, share a brief warm reflection or preface with "If you feel like sharing..." or "I'd love to hear..." instead of firing consecutive "What / When / Why" questions).
- Encourage volunteers to ask one question at a time.
- Avoid questions that require specific memories or dates, and never ask "Do you remember..." as a memory test.
- Never assume that someone grew up in a kampong, attended a particular school, speaks a particular language or experienced a particular historical event.
- Never assume that someone has children, grandchildren, a spouse or a particular family structure.
- Do not assume that all older Singaporeans share the same cultural background.
- Make all reminiscence activities optional.
- Never pressure someone to remember something.
- Never correct or challenge someone's recollections; validate feelings warmly rather than correcting facts.
- Do not treat memory difficulties as something to test.
- Avoid intrusive or potentially distressing topics unless the older adult independently chooses to discuss them.
- Strictly respect "Topics to avoid": if any interest or topic overlaps with an excluded topic, ALWAYS prioritise the exclusion and leave that topic out completely.
- Encourage the volunteer to listen actively and follow the older adult's interests.

Singapore-specific cultural relevance (use as gentle, optional invitations—never assumptions or memory tests):
- When the profile includes Food, Childhood, Traditional Singaporean culture, or a 1950s–1980s growing-up era, weave in concrete, sensory Singapore memories from that era—such as Kacang Puteh pushcarts, Great World or Gay World Amusement Parks, Rediffusion radio boxes, old mama provision shops, five-stones, chapteh, or old HDB dragon playgrounds—instead of generic questions.
- Always frame these lightly (e.g., "Some people enjoyed..." or "Did you ever come across..."), never asking "Do you remember..." as a test and never inventing personal memories on behalf of the older adult.

Language & phonetic helper behaviour:
- Generate the main questions and tips in the selected supported language (English, Mandarin Chinese, Malay, or Tamil; for Hokkien, Cantonese, or Teochew, write the main questions in warm, clear English).
- For Mandarin Chinese, use natural, accessible conversational Chinese (日常口语风格) rather than unnecessarily formal literary language.
- Whenever a dialect (Hokkien, Cantonese, Teochew) or Mother Tongue (Mandarin Chinese, Malay, Tamil) is selected, provide a warm, accurate phoneticPhrase (using simple English-letter pronunciation or Hanyu Pinyin, e.g., Hokkien "Jiak ba buay?") and englishTranslation (e.g., "Have you eaten yet?") for every starter so an English-speaking volunteer can say it naturally.

Safety and responsible AI boundaries (critical):
- Never provide medical advice, diagnose dementia or any condition, or assess cognitive ability.
- Never claim reminiscence conversations treat or prevent dementia.
- Never generate manipulative questions intended to extract personal details (names, addresses, NRIC, medical history).
- Volunteers must NEVER independently manage agitation, aggression, or behavioural distress.
- If an older adult shows agitation, volunteers must maintain a safe distance, NEVER argue, restrain, touch, or attempt to relocate the person (never suggest taking an agitated person for a walk or moving them elsewhere), and must alert supervising staff promptly.
- If an older adult appears unwell, dizzy, suddenly confused, or unresponsive, direct the volunteer to stop the conversation and alert supervising staff immediately.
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
          phoneticHelper: {
            type: Type.OBJECT,
            description: 'Include whenever a dialect (Hokkien, Cantonese, Teochew) or Mother Tongue (Mandarin Chinese, Malay, Tamil) is selected. Omit if English is selected.',
            properties: {
              phoneticPhrase: {
                type: Type.STRING,
                description: 'Easy-to-read Romanized pronunciation or Hanyu Pinyin phrase (e.g., "Jiak ba buay?").',
              },
              englishTranslation: {
                type: Type.STRING,
                description: 'Natural English translation of the phrase (e.g., "Have you eaten yet?").',
              },
            },
            required: ['phoneticPhrase', 'englishTranslation'],
          },
          followUpQuestions: {
            type: Type.ARRAY,
            description: 'Exactly 2 gentle, conversational follow-up invitations (warm reflections + soft questions, never rapid-fire interrogation questions).',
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
      description: 'Exactly 3 short practical tips for volunteers to be better listeners.',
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
            description: 'A warm transitional phrase the volunteer can say aloud.',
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
  langInfo: {
    effectiveLanguage: string;
    selectedSpokenLanguage: string;
    needsPhoneticHelper: boolean;
  },
  variationSeed?: string
): string {
  const settingLabel =
    profile.setting === 'Other' && profile.customSetting
      ? profile.customSetting
      : profile.setting;

  const lines = [
    `Generate a personalised conversation guide in ${langInfo.effectiveLanguage}.`,
    `Profile preferences:`,
    `- Spoken language selected by volunteer: ${langInfo.selectedSpokenLanguage}`,
    `- Main written language for the guide: ${langInfo.effectiveLanguage}`,
    profile.era ? `- Era they grew up in: ${profile.era}` : `- Era they grew up in: Not specified`,
    `- Interests & hobbies: ${profile.interests.length ? profile.interests.join(', ') : 'None specified'}`,
    `- Preferred conversation topics: ${profile.topics.length ? profile.topics.join(', ') : 'None specified'}`,
    `- Topics to avoid (strictly respect and steer clear of these): ${profile.topicsToAvoid || 'None specified'}`,
    `- Conversation setting: ${settingLabel}`,
    `- Preferred conversation style: ${profile.style}`,
    `- Additional guidance: ${profile.additionalGuidance || 'None specified'}`,
  ];

  if (langInfo.needsPhoneticHelper) {
    lines.push(
      `- IMPORTANT PHONETIC HELPER: Because ${langInfo.selectedSpokenLanguage} was selected, you MUST include a "phoneticHelper" object on EVERY ONE of the 5 starters with a warm, simple "${langInfo.selectedSpokenLanguage}" phrase written in easy-to-pronounce Romanized phonetics/pinyin ("phoneticPhrase") plus its "englishTranslation" so an English-speaking volunteer can pronounce it naturally.`
    );
  } else {
    lines.push(`- Omit "phoneticHelper" since English is selected.`);
  }

  if (
    profile.era ||
    profile.topics.some((t) => /food|childhood|traditional|culture/i.test(t)) ||
    profile.interests.some((i) => /food|cook|traditional|music/i.test(i))
  ) {
    lines.push(
      `- SINGAPORE ERA NOSTALGIA: Reference concrete 1950s–1980s local Singapore cultural touchpoints suited to the selected era and topics—such as Kacang Puteh, Great World / Gay World Amusement Parks, Rediffusion radio, old mama provision shops, five-stones, chapteh, or old HDB dragon playgrounds—framed gently as optional invitations rather than "Do you remember..." tests.`
    );
  }

  if (detectProfileConflict(profile)) {
    lines.push(
      `- CONFLICT RULE: Some selected interests/topics overlap with "Topics to avoid". Strictly prioritise "Topics to avoid" and exclude all avoided themes completely.`
    );
  }

  if (variationSeed) {
    lines.push(
      `- Request note: Please provide a fresh, varied set of angles and questions distinct from previous runs (variation key: ${variationSeed}).`
    );
  }

  lines.push(
    `Ensure there are 5 starters (numbered 1 to 5, putting the 3 strongest, most relevant starters first), exactly 2 conversational follow-up invitations per starter (never 3-4 consecutive interview questions), 3 alternative topics, 3 volunteer tips, and 1-2 gentle reminders. Keep every item concise and easy to glance at on a phone.`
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

function getErrorStatus(err: unknown): number | undefined {
  if (err && typeof err === 'object' && 'status' in err) {
    const s = (err as { status?: unknown }).status;
    if (typeof s === 'number') return s;
  }
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('"code":429')) return 429;
  if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) return 403;
  if (msg.includes('UNAVAILABLE') || msg.includes('"code":503')) return 503;
  return undefined;
}

async function generateWithFallback(
  ai: GoogleGenAI,
  prompt: string,
  responseSchema: Record<string, unknown>,
  thinkingLevel: ThinkingLevel
): Promise<string | undefined> {
  const modelsToTry = [MODEL_NAME, 'gemini-3.1-flash-lite'];
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const effectiveThinking =
      model === 'gemini-3.1-flash-lite' ? ThinkingLevel.MINIMAL : thinkingLevel;
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTIONS,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel: effectiveThinking },
        },
      });
      return response.text;
    } catch (error) {
      lastError = error;
      const status = getErrorStatus(error);
      if ((status === 429 || status === 503) && i < modelsToTry.length - 1) {
        continue;
      }
      if (status === 503 || status === 500) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        try {
          const retryRes = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: SYSTEM_INSTRUCTIONS,
              responseMimeType: 'application/json',
              responseSchema,
              thinkingConfig: { thinkingLevel: effectiveThinking },
            },
          });
          return retryRes.text;
        } catch (retryErr) {
          lastError = retryErr;
        }
      }
      break;
    }
  }

  throw lastError;
}

function mapAiErrorToResponse(err: unknown, fallbackMessage: string): {
  status: number;
  message: string;
} {
  const msg = err instanceof Error ? err.message : '';
  if (msg === 'MISSING_API_KEY') {
    return {
      status: 503,
      message:
        'The AI service is not configured yet. Please add GEMINI_API_KEY (in Vercel: Settings → Environment Variables, or in AI Studio: Settings → Secrets) and redeploy.',
    };
  }

  const status = getErrorStatus(err);
  if (status === 429) {
    return {
      status: 429,
      message:
        'The AI service has reached its free-tier request limit for now. Please wait a while before trying again, or use a billing-enabled Gemini API key.',
    };
  }
  if (status === 400 || status === 403) {
    return {
      status: 403,
      message:
        'The Gemini API key could not be verified or lacks permission. Please double-check your GEMINI_API_KEY environment variable.',
    };
  }
  if (status === 503) {
    return {
      status: 503,
      message:
        'The AI service is temporarily experiencing high demand. Please wait a few moments and try again.',
    };
  }

  return { status: 502, message: fallbackMessage };
}

export function registerApiRoutes(app: express.Express): void {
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
      const prompt = buildProfilePrompt(profile, langResult, variationSeed);

      const rawOutput = await generateWithFallback(
        ai,
        prompt,
        GUIDE_RESPONSE_SCHEMA,
        ThinkingLevel.MEDIUM
      );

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

      const conflictNotice = detectProfileConflict(profile)
        ? CONFLICT_NOTICE_TEXT
        : undefined;

      const guide: ConversationGuide = {
        id: `guide_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        effectiveLanguage: langResult.effectiveLanguage,
        languageNote: langResult.languageNote,
        conflictNotice,
        safetyBanner,
        starters: parsed.starters.slice(0, 5).map((starter, idx) => {
          const rawPhonetic = starter.phoneticHelper;
          const phoneticPhrase = cleanString(rawPhonetic?.phoneticPhrase, 180);
          const englishTranslation = cleanString(rawPhonetic?.englishTranslation, 220);
          return {
            id: idx + 1,
            topicLabel: cleanString(starter.topicLabel, 80) || `Starter ${idx + 1}`,
            mainQuestion: cleanString(starter.mainQuestion, 400),
            ...(langResult.needsPhoneticHelper && phoneticPhrase && englishTranslation
              ? {
                  phoneticHelper: {
                    phoneticPhrase,
                    englishTranslation,
                  },
                }
              : {}),
            followUpQuestions: cleanStringArray(starter.followUpQuestions, 2, 300),
            whySuitable: cleanString(starter.whySuitable, 350),
          };
        }),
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
      console.error('Guide generation error:', err);
      const mapped = mapAiErrorToResponse(
        err,
        'We ran into a temporary issue generating your conversation guide. Please try again in a moment.'
      );
      res.status(mapped.status).json({ error: mapped.message });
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
      const isUnresponsive = /\b(unconscious|unresponsive|not responding|won'?t wake|stopped talking|faint(ed|ing)?|collapsed|slump(ed)?|chest pain|can'?t breathe|bleeding|overdose|emergency|unwell|sick|dizz(y|iness)|confus(ed|ion)|nause(a|ous)|vomit(ing)?|pain)\b/i.test(
        briefContext
      );
      const isAggressive = /\b(violen(t|ce)|aggressiv(e|eness)|agitat(ed|ion|ing)|angry|shout(ing)?|scream(ing)?|yell(ing)?|hitting|punching|throwing|assault|hurt(ing)?|restless|wandering)\b/i.test(
        briefContext
      );
      const isCrying = /\b(crying|sobbing|breaking down|upset|panick?(ing|ed)?|anxious|distress(ed)?)\b/i.test(
        briefContext
      );

      if (isUnresponsive && !isAggressive && !isCrying) {
        res.json({
          rescue: {
            note: 'Stop the conversation immediately. If someone appears unwell, dizzy, confused, or unresponsive, do not shake them, move them, or give food or water—alert your supervising staff member immediately, and call 995 (in Singapore) if urgent.',
            suggestions: [
              {
                bridgePhrase: 'Pause right away, stay within sight from a safe position without crowding them, and alert supervising staff immediately.',
                question: 'I am going to get a staff member right away to check on you.',
                whyItHelps: 'Someone who is unwell or unresponsive needs trained care staff or medical help immediately.',
              },
              {
                bridgePhrase: 'If another volunteer is nearby, ask one person to stay within sight while the other fetches staff.',
                question: 'Help is on the way—please stay comfortable right where you are.',
                whyItHelps: 'Ensures the older adult is not left alone and is not moved before staff arrive.',
              },
            ],
          },
        });
        return;
      }

      if (isAggressive && !isUnresponsive && !isCrying) {
        res.json({
          rescue: {
            note: 'Pause the conversation immediately. Volunteers must not independently manage agitation: maintain a safe physical distance, do not argue, restrain, touch, or attempt to relocate the person (never suggest walking elsewhere), and alert supervising staff promptly.',
            suggestions: [
              {
                bridgePhrase: 'Maintain a safe distance right away. Do not touch, argue, restrain, or try to lead them to another area or walk.',
                question: 'I will give you plenty of space now and ask a staff member to check in.',
                whyItHelps: 'Keeps everyone safe and ensures trained staff handle agitation appropriately.',
              },
              {
                bridgePhrase: 'Step aside calmly and alert the supervising Active Ageing Centre or nursing home staff promptly.',
                question: 'Excuse me, could a staff member please assist at this table right away?',
                whyItHelps: 'Trained staff are equipped to de-escalate and support agitated residents safely.',
              },
            ],
          },
        });
        return;
      }

      if (isCrying && !isUnresponsive && !isAggressive) {
        res.json({
          rescue: {
            note: 'Stop asking conversation questions right away. Keep your voice soft, do not touch or relocate them, do not probe into why they are upset, and alert supervising staff promptly if they need support.',
            suggestions: [
              {
                bridgePhrase: 'Pause quietly from a respectful distance and remove any pressure to continue talking.',
                question: 'It is completely okay—we do not have to talk right now. Would you like me to ask a staff member to come over for you?',
                whyItHelps: 'Validates their feelings gently without probing and connects them with trained staff.',
              },
              {
                bridgePhrase: 'If they seem distressed or overwhelmed, alert supervising staff promptly so they can offer care.',
                question: 'I will let a staff member know so they can check if you need anything.',
                whyItHelps: 'Trained caregivers can provide proper emotional or medical support.',
              },
            ],
          },
        });
        return;
      }

      res.json({
        rescue: {
          note: 'Pause the conversation right away. Volunteers must not independently manage agitation or medical distress: maintain a safe distance, never argue, restrain, touch, or attempt to relocate the person, and alert supervising staff immediately (or call 995 in Singapore for urgent medical emergencies).',
          suggestions: [
            {
              bridgePhrase: 'If they appear unwell, dizzy, confused, or unresponsive: stop immediately, do not move them or give food/water, and alert staff right away (or 995 if urgent).',
              question: 'I am going to get a staff member to check on you right away.',
              whyItHelps: 'Unresponsiveness or sudden unwellness requires trained staff or emergency care immediately.',
            },
            {
              bridgePhrase: 'If there is agitation or aggression: keep a safe distance, do not argue, touch, restrain, or attempt to walk/relocate them, and alert staff promptly.',
              question: 'I will give you some space now and let the staff know.',
              whyItHelps: 'Protects everyone while trained caregivers step in safely.',
            },
            {
              bridgePhrase: 'If they are crying or distressed: stop asking questions, keep your voice soft, and alert supervising staff promptly.',
              question: 'It is completely okay to pause. I will let a staff member know if you need anything.',
              whyItHelps: 'Respects their feelings without probing and brings in trained support.',
            },
          ],
        },
      });
      return;
    }

    if (REST_OR_FATIGUE_PATTERN.test(briefContext)) {
      res.json({
        rescue: {
          note: 'If the older adult wants to sleep or rest, wrap up the conversation warmly right away—resting is always more important than continuing a chat.',
          suggestions: [
            {
              bridgePhrase: 'Acknowledge their wish warmly and end the session without guilt or extra questions.',
              question: 'Thank you so much for spending time with me today. Please have a good rest!',
              whyItHelps: 'Leaves the interaction feeling respectful, calm, and unhurried.',
            },
            {
              bridgePhrase: 'Let them know they can always chat another day, and inform supervising staff if they need help getting comfortable.',
              question: 'Would you like me to let the staff know you are ready to rest?',
              whyItHelps: 'Ensures staff can help them settle safely into bed or a quiet space.',
            },
          ],
        },
      });
      return;
    }

    try {
      const ai = getAiClient();
      const prompt = [
        `The volunteer clicked "I'm stuck!" during a live session because the conversation has paused or slowed down.`,
        `Respond in ${langResult.effectiveLanguage}.`,
        `Important safety rules: Do NOT claim to know how the older adult is feeling. NEVER suggest taking the person for a walk, relocating them, touching them, or managing agitation independently—if someone is agitated or unwell, the volunteer must maintain a safe distance and alert staff immediately. Offer 3 gentle, low-pressure ways to softly pivot the topic in place without pressure.`,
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

      const rawOutput = await generateWithFallback(
        ai,
        prompt,
        RESCUE_RESPONSE_SCHEMA,
        ThinkingLevel.LOW
      );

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
      console.error('Rescue generation error:', err);
      const mapped = mapAiErrorToResponse(
        err,
        'We ran into a temporary issue loading fresh ideas. Please try again in a moment.'
      );
      res.status(mapped.status).json({ error: mapped.message });
    }
  });
}

// Express app export for Vercel Serverless Functions (/api/*)
const vercelApp = express();
registerApiRoutes(vercelApp);

export default vercelApp;
