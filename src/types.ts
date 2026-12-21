export type PreferredLanguageOption =
  | 'English'
  | 'Mandarin Chinese'
  | 'Malay'
  | 'Tamil'
  | 'Other';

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
  interests: string[];
  topics: string[];
  topicsToAvoid: string;
  setting: ConversationSettingOption;
  customSetting?: string;
  style: ConversationStyleOption;
  additionalGuidance: string;
}

export interface ConversationStarter {
  id: number;
  topicLabel: string;
  mainQuestion: string;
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
  safetyBanner?: string;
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
