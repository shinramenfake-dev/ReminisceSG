export type PreferredLanguageOption =
  | 'English'
  | 'Mandarin Chinese'
  | 'Malay'
  | 'Tamil'
  | 'Hokkien'
  | 'Cantonese'
  | 'Teochew'
  | 'Other';

export type EraOption =
  | '1950s Kampong & Post-War Era'
  | '1960s Independence & Amusement Parks'
  | '1970s Early HDB & Rediffusion'
  | '1980s';

export type ConversationSettingOption =
  | 'Nursing home'
  | 'Active Ageing Centre'
  | 'Community event'
  | 'One-to-one volunteering session'
  | 'Other';

export type ConversationStyleOption =
  | 'Gentle and relaxed'
  | 'Playful and light-hearted'
  | 'Curious and exploratory'
  | 'Simple and straightforward';

export interface ConversationProfile {
  language: PreferredLanguageOption;
  customLanguage: string;
  era?: EraOption | '';
  interests: string[];
  topics: string[];
  topicsToAvoid: string;
  setting: ConversationSettingOption;
  customSetting?: string;
  style: ConversationStyleOption;
  additionalGuidance: string;
}

export interface PhoneticHelper {
  phoneticPhrase: string;
  englishTranslation: string;
}

export interface ConversationStarter {
  id: number;
  topicLabel: string;
  mainQuestion: string;
  phoneticHelper?: PhoneticHelper;
  followUpQuestions: string[];
  whySuitable: string;
}

export interface AlternativeTopic {
  topicTitle: string;
  naturalTransition: string;
  exampleQuestion: string;
}

export interface ConversationGuide {
  id: string;
  createdAt: string;
  effectiveLanguage: string;
  languageNote?: string;
  conflictNotice?: string;
  safetyBanner?: string;
  isOfflineFallback?: boolean;
  fallbackNotice?: string;
  starters: ConversationStarter[];
  alternativeTopics: AlternativeTopic[];
  volunteerTips: string[];
  gentleReminders: string[];
}

export interface RescueSuggestion {
  bridgePhrase: string;
  question: string;
  whyItHelps: string;
}

export interface RescueResponse {
  note: string;
  suggestions: RescueSuggestion[];
}

export interface SavedGuide {
  id: string;
  title: string;
  savedAt: string;
  profile: ConversationProfile;
  guide: ConversationGuide;
}

export type AppPage = 'home' | 'create' | 'guide' | 'saved' | 'about';
