import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertCircle, Check, Loader2, Plus, RotateCcw, ShieldCheck, X } from 'lucide-react';
import {
  DIALECT_LANGUAGES,
  ERA_OPTIONS,
  INTEREST_OPTIONS,
  LANGUAGE_OPTIONS,
  MOTHER_TONGUE_LANGUAGES,
  SETTING_OPTIONS,
  STYLE_OPTIONS,
  TOPIC_OPTIONS,
} from '../constants/options';
import type { ConversationProfile } from '../types';

interface ProfileFormProps {
  profile: ConversationProfile;
  isLoading: boolean;
  apiError: string | null;
  onChange: (next: ConversationProfile) => void;
  onSubmit: (profile: ConversationProfile) => void;
  onDismissError: () => void;
}

export function ProfileForm({
  profile,
  isLoading,
  apiError,
  onChange,
  onSubmit,
  onDismissError,
}: ProfileFormProps) {
  const [customInterestInput, setCustomInterestInput] = useState('');
  const [customTopicInput, setCustomTopicInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const customInterests = profile.interests.filter(
    (item) => !INTEREST_OPTIONS.includes(item)
  );
  const customTopics = profile.topics.filter(
    (item) => !TOPIC_OPTIONS.includes(item)
  );

  const toggleInterest = (interest: string) => {
    setValidationError(null);
    const exists = profile.interests.includes(interest);
    const nextInterests = exists
      ? profile.interests.filter((i) => i !== interest)
      : [...profile.interests, interest];
    onChange({ ...profile, interests: nextInterests });
  };

  const addCustomInterest = () => {
    const trimmed = customInterestInput.trim();
    if (!trimmed) return;
    setValidationError(null);
    if (!profile.interests.includes(trimmed)) {
      onChange({
        ...profile,
        interests: [...profile.interests, trimmed],
      });
    }
    setCustomInterestInput('');
  };

  const handleInterestKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCustomInterest();
    }
  };

  const toggleTopic = (topic: string) => {
    setValidationError(null);
    const exists = profile.topics.includes(topic);
    const nextTopics = exists
      ? profile.topics.filter((t) => t !== topic)
      : [...profile.topics, topic];
    onChange({ ...profile, topics: nextTopics });
  };

  const addCustomTopic = () => {
    const trimmed = customTopicInput.trim();
    if (!trimmed) return;
    setValidationError(null);
    if (!profile.topics.includes(trimmed)) {
      onChange({
        ...profile,
        topics: [...profile.topics, trimmed],
      });
    }
    setCustomTopicInput('');
  };

  const handleTopicKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCustomTopic();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onDismissError();

    if (profile.language === 'Other' && !profile.customLanguage.trim()) {
      setValidationError(
        'Please enter the preferred language or choose one of the listed languages.'
      );
      return;
    }

    if (profile.interests.length === 0 && profile.topics.length === 0) {
      setValidationError(
        'Please select or add at least one interest or preferred conversation topic before generating a guide.'
      );
      return;
    }

    setValidationError(null);
    onSubmit(profile);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-8 space-y-8">
      <div className="space-y-3">
        <p className="text-sm font-medium text-[#4F6D58]">
          Conversation profile
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232524] tracking-tight [text-wrap:balance]">
          Let’s get to know the conversation preferences.
        </h1>
        <p className="text-base text-[#545955] leading-relaxed max-w-2xl">
          Share a few general interests and preferences to tailor respectful conversation starters. You only need to fill in what feels helpful.
        </p>
      </div>

      {/* Privacy reminder */}
      <div className="bg-[#EEF3EF] border border-[#D4E0D7] rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
        <ShieldCheck className="w-5 h-5 text-[#4F6D58] shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm text-[#232524]">
          <p className="font-semibold">Keep personal details private</p>
          <p className="text-[#545955] leading-relaxed">
            Do not enter full names, NRIC or ID numbers, addresses, medical diagnoses, medication details, or traumatic histories. Always follow your organisation’s safeguarding guidelines.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Field 1: Preferred language */}
        <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#232524]">
              1. Preferred language
            </h2>
            <p className="text-sm text-[#545955]">
              Choose the language you plan to speak in during this session.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Preferred language"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
          >
            {LANGUAGE_OPTIONS.map((lang) => {
              const selected = profile.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isLoading}
                  onClick={() => {
                    setValidationError(null);
                    onChange({ ...profile, language: lang });
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium border text-left transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 ${
                    selected
                      ? 'bg-[#4F6D58] text-white border-[#4F6D58]'
                      : 'bg-[#FAF7F2] text-[#232524] border-[#E5DDD0] hover:bg-[#F3EDE3]'
                  }`}
                >
                  <span className="truncate">{lang}</span>
                  {selected && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {DIALECT_LANGUAGES.includes(profile.language) && (
            <p className="text-xs sm:text-sm text-[#3E5746] bg-[#EEF3EF] border border-[#D4E0D7] rounded-xl px-3.5 py-2.5 leading-relaxed">
              Phonetic helper included: Each starter will show a simple {profile.language} phrase with Romanized pronunciation and an English translation so you can say it warmly—even if you mainly speak English. For longer dialect conversations, check with centre staff or a bilingual volunteer.
            </p>
          )}

          {MOTHER_TONGUE_LANGUAGES.includes(profile.language) && (
            <p className="text-xs sm:text-sm text-[#3E5746] bg-[#EEF3EF] border border-[#D4E0D7] rounded-xl px-3.5 py-2.5 leading-relaxed">
              Phonetic helper included: Each starter will also include an easy-to-read Romanized pronunciation helper and English translation below the question.
            </p>
          )}

          {profile.language === 'Other' && (
            <div className="pt-2 space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="custom-language"
                  className="block text-sm font-medium text-[#232524]"
                >
                  Which language or dialect is preferred?
                </label>
                <input
                  id="custom-language"
                  type="text"
                  maxLength={60}
                  disabled={isLoading}
                  value={profile.customLanguage}
                  onChange={(e) => {
                    setValidationError(null);
                    onChange({ ...profile, customLanguage: e.target.value });
                  }}
                  placeholder="e.g., Hainanese, Hakka, Tagalog"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#4F6D58] focus:ring-2 focus:ring-[#4F6D58]/20"
                />
              </div>
              <p className="text-xs sm:text-sm text-[#8F4D32] bg-[#FBF3EE] border border-[#EDD7CA] rounded-xl px-3.5 py-2.5 leading-relaxed">
                Honest note on dialects: ReminisceSG cannot reliably generate natural written phrases in every dialect (such as Hakka or Hainanese). If an unsupported dialect is requested, we will clearly note this limitation and prepare warm, clear English suggestions instead.
              </p>
            </div>
          )}
        </section>

        {/* Optional Era Selector */}
        <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#232524]">
              Era they grew up in <span className="text-sm font-sans font-normal text-[#545955]">(Optional)</span>
            </h2>
            <p className="text-sm text-[#545955]">
              Helps weave in specific 1950s–1980s Singapore touches like Kacang Puteh, Rediffusion radio, or old playgrounds—without assuming their personal past.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {ERA_OPTIONS.map((eraOption) => {
              const selected = profile.era === eraOption;
              return (
                <button
                  key={eraOption}
                  type="button"
                  aria-pressed={selected}
                  disabled={isLoading}
                  onClick={() =>
                    onChange({
                      ...profile,
                      era: selected ? '' : eraOption,
                    })
                  }
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    selected
                      ? 'bg-[#4F6D58] text-white border-[#4F6D58]'
                      : 'bg-[#FAF7F2] text-[#232524] border-[#E5DDD0] hover:bg-[#F3EDE3]'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{eraOption}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Field 2: Interests and hobbies */}
        <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#232524]">
              2. Interests and hobbies
            </h2>
            <p className="text-sm text-[#545955]">
              Select all that apply, or add your own interests below.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {INTEREST_OPTIONS.map((interest) => {
              const selected = profile.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  aria-pressed={selected}
                  disabled={isLoading}
                  onClick={() => toggleInterest(interest)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    selected
                      ? 'bg-[#EEF3EF] text-[#3E5746] border-[#4F6D58]'
                      : 'bg-[#FAF7F2] text-[#232524] border-[#E5DDD0] hover:bg-[#F3EDE3]'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-[#4F6D58]" />}
                  <span>{interest}</span>
                </button>
              );
            })}
            {customInterests.map((interest) => (
              <button
                key={interest}
                type="button"
                disabled={isLoading}
                onClick={() => toggleInterest(interest)}
                aria-label={`Remove custom interest ${interest}`}
                className="px-3.5 py-2 rounded-xl text-sm font-medium border bg-[#EEF3EF] text-[#3E5746] border-[#4F6D58] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#E1EBE4]"
              >
                <span>{interest}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              aria-label="Add custom interest"
              maxLength={60}
              disabled={isLoading}
              value={customInterestInput}
              onChange={(e) => setCustomInterestInput(e.target.value)}
              onKeyDown={handleInterestKeyDown}
              placeholder="Add another interest (e.g., Cantonese opera, orchids, baking)"
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#4F6D58] focus:ring-2 focus:ring-[#4F6D58]/20"
            />
            <button
              type="button"
              disabled={isLoading || !customInterestInput.trim()}
              onClick={addCustomInterest}
              className="px-4 py-2.5 text-sm font-medium text-[#232524] bg-[#F3EDE3] hover:bg-[#E8DFD0] disabled:opacity-50 rounded-xl border border-[#E5DDD0] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add interest</span>
            </button>
          </div>
        </section>

        {/* Field 3: Preferred conversation topics */}
        <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#232524]">
              3. Preferred conversation topics
            </h2>
            <p className="text-sm text-[#545955]">
              Pick gentle themes that feel comfortable and welcoming.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {TOPIC_OPTIONS.map((topic) => {
              const selected = profile.topics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={selected}
                  disabled={isLoading}
                  onClick={() => toggleTopic(topic)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium border text-left transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    selected
                      ? 'bg-[#EEF3EF] text-[#3E5746] border-[#4F6D58]'
                      : 'bg-[#FAF7F2] text-[#232524] border-[#E5DDD0] hover:bg-[#F3EDE3]'
                  }`}
                >
                  {selected && (
                    <Check className="w-3.5 h-3.5 text-[#4F6D58] shrink-0" />
                  )}
                  <span>{topic}</span>
                </button>
              );
            })}
            {customTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={isLoading}
                onClick={() => toggleTopic(topic)}
                aria-label={`Remove custom topic ${topic}`}
                className="px-3.5 py-2 rounded-xl text-sm font-medium border bg-[#EEF3EF] text-[#3E5746] border-[#4F6D58] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#E1EBE4]"
              >
                <span>{topic}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              aria-label="Add custom topic"
              maxLength={100}
              disabled={isLoading}
              value={customTopicInput}
              onChange={(e) => setCustomTopicInput(e.target.value)}
              onKeyDown={handleTopicKeyDown}
              placeholder="Add another topic (e.g., Festive markets, morning walks, radio shows)"
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#4F6D58] focus:ring-2 focus:ring-[#4F6D58]/20"
            />
            <button
              type="button"
              disabled={isLoading || !customTopicInput.trim()}
              onClick={addCustomTopic}
              className="px-4 py-2.5 text-sm font-medium text-[#232524] bg-[#F3EDE3] hover:bg-[#E8DFD0] disabled:opacity-50 rounded-xl border border-[#E5DDD0] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add topic</span>
            </button>
          </div>
        </section>

        {/* Field 4: Topics to avoid */}
        <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-3">
          <div className="space-y-1">
            <label
              htmlFor="topics-to-avoid"
              className="block font-display text-xl font-semibold text-[#232524]"
            >
              4. Topics to avoid <span className="text-sm font-sans font-normal text-[#545955]">(Optional)</span>
            </label>
            <p className="text-sm text-[#545955] leading-relaxed">
              Only enter general boundaries appropriate and necessary to guide the conversation (e.g., “avoid family topics” or “keep away from loud sports”). Do not enter traumatic histories, diagnoses, medication details, full names, or addresses.
            </p>
          </div>

          <textarea
            id="topics-to-avoid"
            rows={2}
            maxLength={400}
            disabled={isLoading}
            value={profile.topicsToAvoid}
            onChange={(e) =>
              onChange({ ...profile, topicsToAvoid: e.target.value })
            }
            placeholder="e.g., Prefers not to talk about work history or family"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#4F6D58] focus:ring-2 focus:ring-[#4F6D58]/20"
          />
        </section>

        {/* Field 5 & 6: Setting & Style */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-[#232524]">
                5. Conversation setting
              </h2>
              <p className="text-sm text-[#545955]">
                Where are you meeting today?
              </p>
            </div>

            <div className="space-y-2">
              {SETTING_OPTIONS.map((setting) => {
                const selected = profile.setting === setting;
                return (
                  <button
                    key={setting}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onChange({ ...profile, setting })}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium border text-left flex items-center justify-between transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EEF3EF] text-[#3E5746] border-[#4F6D58]'
                        : 'bg-[#FAF7F2] text-[#232524] border-[#E5DDD0] hover:bg-[#F3EDE3]'
                    }`}
                  >
                    <span>{setting}</span>
                    {selected && <Check className="w-4 h-4 text-[#4F6D58]" />}
                  </button>
                );
              })}
            </div>

            {profile.setting === 'Other' && (
              <input
                type="text"
                aria-label="Describe other setting"
                maxLength={80}
                disabled={isLoading}
                value={profile.customSetting || ''}
                onChange={(e) =>
                  onChange({ ...profile, customSetting: e.target.value })
                }
                placeholder="Describe the setting briefly"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#4F6D58] focus:ring-2 focus:ring-[#4F6D58]/20"
              />
            )}
          </section>

          <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-[#232524]">
                6. Preferred conversation style
              </h2>
              <p className="text-sm text-[#545955]">
                Pick the tone that best matches the session.
              </p>
            </div>

            <div className="space-y-2.5">
              {STYLE_OPTIONS.map((styleOption) => {
                const selected = profile.style === styleOption.value;
                return (
                  <button
                    key={styleOption.value}
                    type="button"
                    disabled={isLoading}
                    onClick={() =>
                      onChange({ ...profile, style: styleOption.value })
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EEF3EF] border-[#4F6D58]'
                        : 'bg-[#FAF7F2] border-[#E5DDD0] hover:bg-[#F3EDE3]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          selected ? 'text-[#3E5746]' : 'text-[#232524]'
                        }`}
                      >
                        {styleOption.value}
                      </span>
                      {selected && (
                        <Check className="w-4 h-4 text-[#4F6D58] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#545955] mt-0.5 leading-relaxed">
                      {styleOption.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Field 7: Additional guidance */}
        <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-3">
          <div className="space-y-1">
            <label
              htmlFor="additional-guidance"
              className="block font-display text-xl font-semibold text-[#232524]"
            >
              7. Additional guidance <span className="text-sm font-sans font-normal text-[#545955]">(Optional)</span>
            </label>
            <p className="text-sm text-[#545955] leading-relaxed">
              Please do not enter identifiable or sensitive personal information. These details are only intended to guide conversation suggestions.
            </p>
          </div>

          <textarea
            id="additional-guidance"
            rows={3}
            maxLength={500}
            disabled={isLoading}
            value={profile.additionalGuidance}
            onChange={(e) =>
              onChange({ ...profile, additionalGuidance: e.target.value })
            }
            placeholder="e.g., Meeting in a quiet lounge corner, prefers short questions, enjoys talking about local snacks."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#4F6D58] focus:ring-2 focus:ring-[#4F6D58]/20"
          />
        </section>

        {/* Validation & API Errors */}
        {validationError && (
          <div
            role="alert"
            className="bg-[#FBF3EE] border border-[#E6B8A2] rounded-2xl p-4 flex items-start gap-3 text-sm text-[#7A3B22]"
          >
            <AlertCircle className="w-5 h-5 text-[#B86B4B] shrink-0 mt-0.5" />
            <p>{validationError}</p>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="bg-[#FBF3EE] border border-[#E6B8A2] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#7A3B22]"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#B86B4B] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{apiError}</p>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-[#B86B4B] hover:bg-[#8F4D32] rounded-xl transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Try again</span>
            </button>
          </div>
        )}

        {/* Submit bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <p className="text-xs sm:text-sm text-[#545955]">
            Selected:{' '}
            <span className="font-medium text-[#232524] tabular-nums">
              {profile.interests.length}
            </span>{' '}
            interest{profile.interests.length === 1 ? '' : 's'} ·{' '}
            <span className="font-medium text-[#232524] tabular-nums">
              {profile.topics.length}
            </span>{' '}
            topic{profile.topics.length === 1 ? '' : 's'}
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="px-7 py-3.5 text-base font-semibold text-white bg-[#4F6D58] hover:bg-[#3E5746] disabled:opacity-75 rounded-xl shadow-sm transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#4F6D58]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Preparing conversation guide...</span>
              </>
            ) : (
              <span>Generate conversation guide</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
