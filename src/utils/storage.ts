import type { ConversationGuide, ConversationProfile, SavedGuide } from '../types';

const STORAGE_KEY = 'reminiscesg_saved_guides_v1';

export function loadSavedGuides(): SavedGuide[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedGuide =>
        Boolean(item && typeof item.id === 'string' && item.guide && item.profile)
    );
  } catch {
    return [];
  }
}

export function saveGuideToStorage(
  profile: ConversationProfile,
  guide: ConversationGuide,
  customTitle?: string
): SavedGuide[] {
  const existing = loadSavedGuides();
  const alreadyIdx = existing.findIndex((g) => g.guide.id === guide.id);

  const summaryTopics =
    profile.interests.slice(0, 2).join(', ') ||
    profile.topics.slice(0, 2).join(', ') ||
    'Everyday conversation';

  const settingName =
    profile.setting === 'Other' && profile.customSetting
      ? profile.customSetting
      : profile.setting;

  const defaultTitle = `${settingName} · ${guide.effectiveLanguage} · ${summaryTopics}`;
  const cleanTitle = (customTitle || defaultTitle).trim().slice(0, 90);

  const record: SavedGuide = {
    id: alreadyIdx >= 0 ? existing[alreadyIdx].id : `saved_${Date.now()}`,
    title: cleanTitle || defaultTitle,
    savedAt: new Date().toISOString(),
    profile,
    guide,
  };

  const next =
    alreadyIdx >= 0
      ? existing.map((item, idx) => (idx === alreadyIdx ? record : item))
      : [record, ...existing];

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors gracefully
  }
  return next;
}

export function deleteSavedGuideFromStorage(savedId: string): SavedGuide[] {
  const existing = loadSavedGuides();
  const next = existing.filter((g) => g.id !== savedId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors gracefully
  }
  return next;
}

export function formatGuideAsPlainText(
  profile: ConversationProfile,
  guide: ConversationGuide
): string {
  const settingLabel =
    profile.setting === 'Other' && profile.customSetting
      ? profile.customSetting
      : profile.setting;

  const lines: string[] = [
    'ReminisceSG — Conversation Guide',
    `Setting: ${settingLabel} | Language: ${profile.language === 'Other' ? guide.effectiveLanguage : profile.language}${profile.era ? ` | Era: ${profile.era}` : ''} | Style: ${profile.style}`,
    '',
  ];

  if (guide.languageNote) {
    lines.push(`Language note: ${guide.languageNote}`, '');
  }

  lines.push('A. CONVERSATION STARTERS', '');
  guide.starters.forEach((starter) => {
    lines.push(`${starter.id}. ${starter.topicLabel}`);
    lines.push(`   Main question: ${starter.mainQuestion}`);
    if (starter.phoneticHelper) {
      lines.push(
        `   Pronunciation helper: "${starter.phoneticHelper.phoneticPhrase}" — ${starter.phoneticHelper.englishTranslation}`
      );
    }
    lines.push('   Follow-up questions:');
    starter.followUpQuestions.forEach((fq) => {
      lines.push(`   - ${fq}`);
    });
    lines.push(`   Why this may suit: ${starter.whySuitable}`);
    lines.push('');
  });

  lines.push('B. IF THE CONVERSATION STALLS', '');
  guide.alternativeTopics.forEach((alt, i) => {
    lines.push(`${i + 1}. ${alt.topicTitle}`);
    lines.push(`   Introduce gently: ${alt.naturalTransition}`);
    lines.push(`   Example question: ${alt.exampleQuestion}`);
    lines.push('');
  });

  lines.push('C. VOLUNTEER TIPS', '');
  guide.volunteerTips.forEach((tip, i) => {
    lines.push(`${i + 1}. ${tip}`);
  });
  lines.push('');

  lines.push('D. GENTLE REMINDERS', '');
  guide.gentleReminders.forEach((rem) => {
    lines.push(`- ${rem}`);
  });
  lines.push('');
  lines.push(
    'Note: ReminisceSG is a conversation-support companion and does not replace staff supervision or safeguarding procedures.'
  );

  return lines.join('\n');
}
