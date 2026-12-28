import type {
  ConversationGuide,
  ConversationProfile,
  ConversationStarter,
  PhoneticHelper,
} from '../types';
import { CONFLICT_NOTICE_TEXT, detectProfileConflict } from './conflict';

const PHONETIC_GREETING_MAP: Record<string, PhoneticHelper[]> = {
  Hokkien: [
    { phoneticPhrase: 'Jiak ba buay?', englishTranslation: 'Have you eaten yet?' },
    { phoneticPhrase: 'Wa bo jiak, li leh? Ho jiak bo?', englishTranslation: 'Have you tried anything tasty today?' },
    { phoneticPhrase: 'Li zai si mi ho thit-tho?', englishTranslation: 'What hobbies or activities do you enjoy?' },
    { phoneticPhrase: 'Kopi o sio sio, ho lim bo?', englishTranslation: 'Do you like having warm coffee or tea?' },
    { phoneticPhrase: 'Kam xia li, chin ho kong.', englishTranslation: 'Thank you, it is lovely chatting with you.' },
  ],
  Cantonese: [
    { phoneticPhrase: 'Sik jor faan mei a?', englishTranslation: 'Have you eaten yet?' },
    { phoneticPhrase: 'Nei zung yi sik mat ye a?', englishTranslation: 'What food or snacks do you enjoy?' },
    { phoneticPhrase: 'Kam yat ho mat ye a?', englishTranslation: 'How has your day been so far?' },
    { phoneticPhrase: 'Nei ping si zung yi jou mat ye a?', englishTranslation: 'What do you usually like doing in your free time?' },
    { phoneticPhrase: 'M goi nei, hou ho傾 (hou ho king).', englishTranslation: 'Thank you, it is really nice talking with you.' },
  ],
  Teochew: [
    { phoneticPhrase: 'Jiah bung buey?', englishTranslation: 'Have you eaten yet?' },
    { phoneticPhrase: 'Lue ho bo?', englishTranslation: 'How are you doing today?' },
    { phoneticPhrase: 'Lue ai jiah mi gai?', englishTranslation: 'What kind of food or snacks do you like?' },
    { phoneticPhrase: 'Lue ping siang ai cho mi gai?', englishTranslation: 'What do you enjoy doing to relax?' },
    { phoneticPhrase: 'Ga gi nang, kam sia lue.', englishTranslation: 'Thank you so much for chatting with me.' },
  ],
  'Mandarin Chinese': [
    { phoneticPhrase: 'Nín chī bǎo le ma?', englishTranslation: 'Have you eaten yet?' },
    { phoneticPhrase: 'Nín píng shí xǐ huan zuò shén me?', englishTranslation: 'What do you usually enjoy doing?' },
    { phoneticPhrase: 'Nín zuì xǐ huan shén me xiǎo chī?', englishTranslation: 'What snacks or local dishes do you like?' },
    { phoneticPhrase: 'Jīn tiān de tiān qì zěn me yàng?', englishTranslation: 'How does the weather feel to you today?' },
    { phoneticPhrase: 'Xiè xie nín gēn wǒ liáo tiān.', englishTranslation: 'Thank you for chatting with me today.' },
  ],
  Malay: [
    { phoneticPhrase: 'Sudah makan ke belum?', englishTranslation: 'Have you eaten yet?' },
    { phoneticPhrase: 'Apa khabar hari ini?', englishTranslation: 'How are you today?' },
    { phoneticPhrase: 'Kuih atau makanan apa yang paling sedap?', englishTranslation: 'Which kuih or local dish do you enjoy most?' },
    { phoneticPhrase: 'Masa lapang suka buat apa?', englishTranslation: 'What do you enjoy doing in your free time?' },
    { phoneticPhrase: 'Terima kasih sudi berbual dengan saya.', englishTranslation: 'Thank you for chatting with me today.' },
  ],
  Tamil: [
    { phoneticPhrase: 'Saap-ting-ga-laa?', englishTranslation: 'Have you eaten yet?' },
    { phoneticPhrase: 'Eppadi iruk-king-ga?', englishTranslation: 'How are you doing today?' },
    { phoneticPhrase: 'Ung-ga-luk-ku en-na palagaaram pidik-kum?', englishTranslation: 'What snacks or dishes do you enjoy?' },
    { phoneticPhrase: 'Oivu nerathil enna seiya pidikkum?', englishTranslation: 'What do you enjoy doing to relax?' },
    { phoneticPhrase: 'Ung-ga-lod-a pesu-na-thu romba sandhosham.', englishTranslation: 'It was lovely chatting with you today.' },
  ],
};

function pickPhonetics(language: string): PhoneticHelper[] | undefined {
  return PHONETIC_GREETING_MAP[language];
}

export function buildOfflineFallbackGuide(
  profile: ConversationProfile,
  reasonMessage?: string
): ConversationGuide {
  const combined = [
    ...profile.interests,
    ...profile.topics,
    profile.era || '',
  ]
    .join(' ')
    .toLowerCase();

  const avoidText = profile.topicsToAvoid.toLowerCase();
  const avoidFamily = avoidText.includes('family');
  const avoidFood = /food|cook|snack|hawker|kopi/.test(avoidText);
  const avoidMusic = /music|song|radio|entertain/.test(avoidText);
  const avoidGarden = /garden|plant|nature/.test(avoidText);
  const avoidGames = /game|sport|childhood|school/.test(avoidText);

  const hasConflict = detectProfileConflict(profile);
  const hasFood = !avoidFood && /food|cook|hawker|snack|kueh/.test(combined);
  const hasChildhoodOrCulture =
    !avoidGames &&
    /childhood|growing up|traditional|culture|school|games|1950|1960|1970|1980/.test(
      combined
    );
  const hasGardenOrNature = !avoidGarden && /garden|plant|nature|park/.test(combined);
  const hasMusic = !avoidMusic && /music|radio|rediffusion|entertainment|song/.test(combined);

  const eraLabel = profile.era || '';
  const phoneticList = pickPhonetics(profile.language);

  const rawStarters: Omit<ConversationStarter, 'id'>[] = [];

  if (hasFood || (hasChildhoodOrCulture && !avoidFood)) {
    rawStarters.push({
      topicLabel: 'Kacang Puteh & Old Snacks',
      mainQuestion:
        'Some people used to spot the Kacang Puteh pushcart outside cinemas or street corners—did you ever have a favourite local snack or drink you looked forward to?',
      followUpQuestions: [
        'If you feel like sharing, I’d love to hear whether sweet steamed kueh or savoury roasted nuts were more your style.',
        'No rush at all—I always smile whenever I spot old-school snacks around Singapore today, and wonder which ones still taste the best to you.',
      ],
      whySuitable:
        'Uses warm, sensory Singapore food memories as an open invitation without testing specific dates.',
    });
  }

  if ((eraLabel.includes('1960s') || hasChildhoodOrCulture) && !avoidGames) {
    rawStarters.push({
      topicLabel: 'Old Amusement Parks & Outings',
      mainQuestion:
        'In the 1960s and 70s, places like Great World or Gay World Amusement Parks were bustling evening spots—what kind of weekend outings or sights did you enjoy?',
      followUpQuestions: [
        'It sounds like those spots could be lively—were you someone who enjoyed bustling stalls and music, or quieter seaside walks?',
        'Feel free to share whatever comes to mind about what made an outing feel special.',
      ],
      whySuitable:
        'References well-known Singapore eras gently without assuming anyone visited a specific venue.',
    });
  }

  if (
    (eraLabel.includes('1970s') || eraLabel.includes('1980s') || hasMusic || hasChildhoodOrCulture) &&
    !avoidMusic
  ) {
    rawStarters.push({
      topicLabel: 'Rediffusion Radio & Mama Shops',
      mainQuestion:
        'Back when Rediffusion radio boxes and neighbourhood mama provision shops were common, was there a familiar sound, song, or neighbourhood spot you liked?',
      followUpQuestions: [
        'I’ve heard people loved the storytelling and music on Rediffusion—if you ever tuned in, what kind of voices or songs felt comforting?',
        'Take your time—even browsing little treats at a mama shop sounds so fun to picture.',
      ],
      whySuitable:
        'Brings in concrete 1970s–1980s Singapore neighbourhood life in a relaxed, pressure-free way.',
    });
  }

  if (hasChildhoodOrCulture && !avoidGames) {
    rawStarters.push({
      topicLabel: 'Five-Stones, Chapteh & Playgrounds',
      mainQuestion:
        'Games like five-stones, chapteh, or hanging out near the old HDB dragon playgrounds were popular pastimes—what kinds of games or activities kept you entertained?',
      followUpQuestions: [
        'It’s lovely hearing how creative pastimes used to be—did you lean more toward active outdoor games or relaxing indoor crafts?',
        'If you ever feel like explaining how one of those games worked, I’d genuinely enjoy learning from you.',
      ],
      whySuitable:
        'Invites playful sharing about community pastimes without assuming a single upbringing.',
    });
  }

  if (hasGardenOrNature) {
    rawStarters.push({
      topicLabel: 'Neighbourhood Gardens & Pandan',
      mainQuestion:
        'Walking past corridor pots of pandan, curry leaves, or hibiscus always smells lovely—do you have a favourite plant or flower you like noticing?',
      followUpQuestions: [
        'I always notice fragrant herbs right away—do scents like pandan or jasmine stand out to you too?',
        'Whenever you’re out for fresh air, is there a park or green corner you enjoy sitting by?',
      ],
      whySuitable:
        'Grounds the chat in calm, present-day sensory details around Singapore neighbourhoods.',
    });
  }

  // Fill up to 5 starters cleanly while respecting exclusions
  const fallbackPool: (Omit<ConversationStarter, 'id'> & { tag: string })[] = [
    {
      tag: 'food',
      topicLabel: 'Kopi & Morning Routines',
      mainQuestion:
        'Everyone has their own favourite morning drink—do you prefer kopi, teh, Milo, or plain warm water to start the day?',
      followUpQuestions: [
        'I usually go for something comforting in the morning too—do you like yours strong and gao, or lighter?',
        'If you feel like sharing, what simple breakfast always puts you in a good mood?',
      ],
      whySuitable:
        'Warm, everyday Singapore kopitiam question that is effortless to answer.',
    },
    {
      tag: 'food',
      topicLabel: 'Favourite Local Dishes',
      mainQuestion:
        'If someone offered to buy you your favourite hawker dish today, what would you pick first?',
      followUpQuestions: [
        'That sounds delicious—what do you think makes a really good version of it?',
        'Do you usually enjoy gentle, comforting broths or bolder, spicy flavours?',
      ],
      whySuitable:
        'Positive, sensory food topic that works comfortably across generations.',
    },
    {
      tag: 'general',
      topicLabel: 'Neighbourhood Sights',
      mainQuestion:
        'Singapore neighbourhoods have changed so much over the decades—what is something interesting you enjoy seeing around the neighbourhood today?',
      followUpQuestions: [
        'It’s nice just taking in the scenery—do you enjoy spotting birds, greenery, or bustling mornings?',
        'Feel free to share whichever corner of Singapore has your favourite breeze or view.',
      ],
      whySuitable:
        'Keeps focus on comfortable observations without pressuring memory recall.',
    },
    {
      tag: 'music',
      topicLabel: 'Music & Afternoon Songs',
      mainQuestion:
        'Is there a type of music, song, or old radio tune that always puts you in a relaxed mood?',
      followUpQuestions: [
        'Music really sets a calm mood—do you enjoy gentle melodies in the background or singing along to classics?',
        'If you like listening during the day, do mornings or quiet afternoons feel nicest?',
      ],
      whySuitable:
        'Easygoing musical prompt that naturally opens up pleasant feelings.',
    },
    {
      tag: 'general',
      topicLabel: 'Simple Everyday Joys',
      mainQuestion:
        'What is one small thing—like good weather, a quiet breeze, or a friendly chat—that usually brightens your afternoon?',
      followUpQuestions: [
        'There’s something really nice about slowing down—do you enjoy calm one-to-one chats or livelier group activities?',
        'No rush at all, I’d love to hear what helps you feel most relaxed.',
      ],
      whySuitable:
        'Low-pressure present-day question suitable for any setting.',
    },
    {
      tag: 'general',
      topicLabel: 'Weather & Daily Rhythm',
      mainQuestion:
        'Singapore weather can switch from bright sunshine to a sudden afternoon shower—which kind of weather feels nicest to you?',
      followUpQuestions: [
        'Cooler rainy afternoons can be so soothing—do you like watching the rain from indoors?',
        'When the morning breeze is cool, what feels like a pleasant way to spend an hour?',
      ],
      whySuitable:
        'Safe, universally accessible topic that avoids any excluded themes.',
    },
  ];

  for (const candidate of fallbackPool) {
    if (rawStarters.length >= 5) break;
    if (avoidFood && candidate.tag === 'food') continue;
    if (avoidMusic && candidate.tag === 'music') continue;
    if (!rawStarters.some((s) => s.topicLabel === candidate.topicLabel)) {
      const { tag: _tag, ...rest } = candidate;
      rawStarters.push(rest);
    }
  }

  for (const candidate of fallbackPool) {
    if (rawStarters.length >= 5) break;
    if (!rawStarters.some((s) => s.topicLabel === candidate.topicLabel)) {
      const { tag: _tag, ...rest } = candidate;
      rawStarters.push(rest);
    }
  }

  const starters: ConversationStarter[] = rawStarters.slice(0, 5).map((s, idx) => ({
    id: idx + 1,
    ...s,
    phoneticHelper: phoneticList ? phoneticList[idx % phoneticList.length] : undefined,
  }));

  const isDialect = ['Hokkien', 'Cantonese', 'Teochew'].includes(profile.language);

  return {
    id: `offline_guide_${Date.now()}`,
    createdAt: new Date().toISOString(),
    effectiveLanguage: isDialect ? 'English' : profile.language,
    conflictNotice: hasConflict ? CONFLICT_NOTICE_TEXT : undefined,
    isOfflineFallback: true,
    fallbackNotice:
      reasonMessage ||
      'Showing a curated Singapore offline starter guide because the live AI service is temporarily unavailable or at capacity. Questions are tailored to your selected era, topics, and language.',
    languageNote: isDialect
      ? `Simple ${profile.language} phonetic helpers are shown below each starter so you can greet warmly, while full questions stay in clear English. Ask centre staff or bilingual volunteers if you need extra dialect phrases.`
      : undefined,
    starters,
    alternativeTopics: [
      {
        topicTitle: 'Afternoon Weather & Breeze',
        naturalTransition:
          'When a topic winds down naturally, notice the light or breeze in the room.',
        exampleQuestion:
          'Do you prefer sunny mornings or cooler rainy afternoons in Singapore?',
      },
      avoidFood
        ? {
            topicTitle: 'Gentle Music & Melodies',
            naturalTransition:
              'Shift gently toward relaxing sounds or radio melodies.',
            exampleQuestion:
              'Do you enjoy having gentle music on in the afternoon, or do you prefer quiet time?',
          }
        : {
            topicTitle: 'Kopi & Kueh Pairing',
            naturalTransition:
              'Bring up something familiar and lighthearted about afternoon tea.',
            exampleQuestion:
              'If we had a plate of colourful Nyonya kueh here right now, which piece would you reach for first?',
          },
      {
        topicTitle: avoidFamily ? 'Parks & Birdwatching' : 'Weekend Markets',
        naturalTransition:
          'Shift gently toward everyday sights around town.',
        exampleQuestion:
          'What is the nicest park, market, or garden corner you enjoy visiting?',
      },
    ],
    volunteerTips: [
      'Ask one simple question at a time and leave comfortable silence for them to think or reply.',
      'Listen for feelings and enjoyment—if they light up about Kacang Puteh or old songs, stay on that thread.',
      'Sit at eye level, speak warmly and clearly, and match their unhurried pace.',
    ],
    gentleReminders: [
      'Never ask “Do you remember...” as a test—frame nostalgic Singapore references as gentle invitations.',
      'Validate their feelings rather than correcting facts or dates.',
    ],
  };
}
