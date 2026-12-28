import type {
  ConversationProfile,
  ConversationSettingOption,
  ConversationStyleOption,
  EraOption,
  PreferredLanguageOption,
} from '../types';

export const LANGUAGE_OPTIONS: PreferredLanguageOption[] = [
  'English',
  'Mandarin Chinese',
  'Malay',
  'Tamil',
  'Hokkien',
  'Cantonese',
  'Teochew',
  'Other',
];

export const DIALECT_LANGUAGES: PreferredLanguageOption[] = [
  'Hokkien',
  'Cantonese',
  'Teochew',
];

export const MOTHER_TONGUE_LANGUAGES: PreferredLanguageOption[] = [
  'Mandarin Chinese',
  'Malay',
  'Tamil',
];

export const ERA_OPTIONS: EraOption[] = [
  '1950s Kampong & Post-War Era',
  '1960s Independence & Amusement Parks',
  '1970s Early HDB & Rediffusion',
  '1980s',
];

export const INTEREST_OPTIONS: string[] = [
  'Gardening',
  'Cooking',
  'Food',
  'Music',
  'Sports',
  'Travel',
  'Animals',
  'Art and crafts',
  'Nature',
  'Traditional games',
  'Reading',
  'Other',
];

export const TOPIC_OPTIONS: string[] = [
  'Childhood and growing up',
  'School experiences',
  'Food and cooking',
  'Traditional Singaporean culture',
  'Hobbies',
  'Music and entertainment',
  'Travel and places',
  'Everyday life',
  'Family (only if the older adult has indicated they enjoy discussing it)',
];

export const SETTING_OPTIONS: ConversationSettingOption[] = [
  'Nursing home',
  'Active Ageing Centre',
  'Community event',
  'One-to-one volunteering session',
  'Other',
];

export const STYLE_OPTIONS: {
  value: ConversationStyleOption;
  description: string;
}[] = [
  {
    value: 'Gentle and relaxed',
    description: 'Unhurried, calm pacing with soft, comforting transitions.',
  },
  {
    value: 'Playful and light-hearted',
    description: 'Warm humour and cheerful everyday observations.',
  },
  {
    value: 'Curious and exploratory',
    description: 'Thoughtful open-ended invitations to share stories and perspectives.',
  },
  {
    value: 'Simple and straightforward',
    description: 'Short, clear questions that are easy to follow.',
  },
];

export const DEFAULT_PROFILE: ConversationProfile = {
  language: 'English',
  customLanguage: '',
  era: '',
  interests: [],
  topics: [],
  topicsToAvoid: '',
  setting: 'Active Ageing Centre',
  customSetting: '',
  style: 'Gentle and relaxed',
  additionalGuidance: '',
};
