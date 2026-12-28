import type { ConversationProfile } from '../types';

export const CONFLICT_NOTICE_TEXT =
  "Some interests overlapped with your excluded topics, so we've prioritised the topics you asked us to avoid.";

const STOP_WORDS = new Set([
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

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function detectProfileConflict(profile: ConversationProfile): boolean {
  const avoidRaw = profile.topicsToAvoid.trim().toLowerCase();
  if (!avoidRaw) return false;

  const avoidTokens = tokenize(avoidRaw);
  if (avoidTokens.length === 0) return false;

  const selectedItems = [...profile.interests, ...profile.topics];
  for (const item of selectedItems) {
    const itemLower = item.toLowerCase();
    if (avoidRaw.includes(itemLower)) {
      return true;
    }
    const itemTokens = tokenize(itemLower);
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
