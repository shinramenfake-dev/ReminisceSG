import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Info,
  LifeBuoy,
  Loader2,
  PencilLine,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  ConversationGuide,
  ConversationProfile,
  RescueResponse,
} from '../types';
import { formatGuideAsPlainText } from '../utils/storage';

interface GuideWorkspaceProps {
  profile: ConversationProfile;
  guide: ConversationGuide;
  isRegenerating: boolean;
  regenerateError: string | null;
  isSaved: boolean;
  onRegenerate: () => void;
  onEditProfile: () => void;
  onSaveGuide: (customTitle?: string) => void;
  onDismissError: () => void;
}

export function GuideWorkspace({
  profile,
  guide,
  isRegenerating,
  regenerateError,
  isSaved,
  onRegenerate,
  onEditProfile,
  onSaveGuide,
  onDismissError,
}: GuideWorkspaceProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSaveLabelInput, setShowSaveLabelInput] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [glanceMode, setGlanceMode] = useState(false);
  const [glanceIndex, setGlanceIndex] = useState(0);
  const [showAllStarters, setShowAllStarters] = useState(false);

  // Conversation rescue ("I'm stuck!") state
  const [rescueOpen, setRescueOpen] = useState(false);
  const [rescueContext, setRescueContext] = useState('');
  const [rescueLoading, setRescueLoading] = useState(false);
  const [rescueError, setRescueError] = useState<string | null>(null);
  const [rescueData, setRescueData] = useState<RescueResponse | null>(null);

  useEffect(() => {
    setGlanceIndex(0);
    setShowAllStarters(false);
  }, [guide]);

  const safeGlanceIndex =
    guide.starters.length > 0 ? glanceIndex % guide.starters.length : 0;
  const activeGlanceStarter = guide.starters[safeGlanceIndex];
  const visibleStarters = showAllStarters
    ? guide.starters
    : guide.starters.slice(0, 3);
  const hasExtraStarters = guide.starters.length > 3;

  const settingLabel =
    profile.setting === 'Other' && profile.customSetting
      ? profile.customSetting
      : profile.setting;

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Fallback if clipboard API is unavailable
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((prev) => (prev === key ? null : prev));
        }, 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleCopyFullGuide = () => {
    const plain = formatGuideAsPlainText(profile, guide);
    copyText(plain, 'full_guide');
  };

  const fetchRescueSuggestions = async (contextOverride?: string) => {
    setRescueOpen(true);
    setRescueLoading(true);
    setRescueError(null);

    try {
      const response = await fetch('/api/rescue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          recentTopics: guide.starters.map((s) => s.topicLabel),
          briefContext: (contextOverride ?? rescueContext).trim(),
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.rescue) {
        throw new Error(
          payload?.error ||
            'We could not load fresh suggestions right now. Please try again.'
        );
      }

      setRescueData(payload.rescue as RescueResponse);
    } catch (err) {
      setRescueError(
        err instanceof Error
          ? err.message
          : 'We could not load fresh suggestions right now. Please try again.'
      );
    } finally {
      setRescueLoading(false);
    }
  };

  const handleSaveClick = () => {
    if (!isSaved) {
      onSaveGuide();
      setShowSaveLabelInput(true);
    } else {
      setShowSaveLabelInput((prev) => !prev);
    }
  };

  const handleConfirmLabelSave = () => {
    onSaveGuide(saveLabel);
    setShowSaveLabelInput(false);
    setSaveLabel('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10 space-y-8">
      {/* Header & Metadata */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#545955]">
          <span>{settingLabel}</span>
          <span aria-hidden="true">·</span>
          <span>
            {profile.language === 'Other'
              ? guide.effectiveLanguage
              : profile.language}
          </span>
          {profile.era && (
            <>
              <span aria-hidden="true">·</span>
              <span>{profile.era}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{profile.style}</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232524] tracking-tight [text-wrap:balance]">
              Your conversation guide
            </h1>
            <p className="text-base text-[#545955] leading-relaxed">
              Use these as gentle invitations rather than a script. Ask one question at a time and follow what the older adult enjoys sharing.
            </p>
          </div>

          {/* Primary interactive toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setGlanceMode((prev) => !prev)}
              aria-pressed={glanceMode}
              className={`px-3.5 py-2.5 text-sm font-medium rounded-xl border transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                glanceMode
                  ? 'bg-[#4F6D58] text-white border-[#4F6D58] hover:bg-[#3E5746]'
                  : 'bg-[#EEF3EF] text-[#3E5746] border-[#D4E0D7] hover:bg-[#E2ECE5]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>{glanceMode ? 'Exit Glance Mode' : 'Glance Mode'}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchRescueSuggestions()}
              disabled={rescueLoading}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#B86B4B] hover:bg-[#8F4D32] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#B86B4B]"
            >
              <LifeBuoy className="w-4 h-4" />
              <span>I’m stuck!</span>
            </button>

            <button
              type="button"
              onClick={handleCopyFullGuide}
              className="px-3.5 py-2.5 text-sm font-medium text-[#232524] bg-white hover:bg-[#F3EDE3] border border-[#E5DDD0] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'full_guide' ? (
                <>
                  <Check className="w-4 h-4 text-[#4F6D58]" />
                  <span>Copied guide</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#545955]" />
                  <span>Copy full guide</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="px-3.5 py-2.5 text-sm font-medium text-[#232524] bg-white hover:bg-[#F3EDE3] disabled:opacity-60 border border-[#E5DDD0] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {isRegenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#4F6D58]" />
                  <span>Refreshing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 text-[#545955]" />
                  <span>Regenerate</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSaveClick}
              className={`px-3.5 py-2.5 text-sm font-medium rounded-xl border transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                isSaved
                  ? 'bg-[#EEF3EF] text-[#3E5746] border-[#4F6D58]'
                  : 'bg-white text-[#232524] border-[#E5DDD0] hover:bg-[#F3EDE3]'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-[#4F6D58]" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4 text-[#545955]" />
                  <span>Save guide</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onEditProfile}
              className="px-3.5 py-2.5 text-sm font-medium text-[#545955] hover:text-[#232524] hover:bg-[#F3EDE3] rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PencilLine className="w-4 h-4" />
              <span>Change profile</span>
            </button>
          </div>
        </div>
      </header>

      {/* Optional Save Label Bar */}
      {showSaveLabelInput && (
        <div className="bg-[#EEF3EF] border border-[#D4E0D7] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#232524]">
                Saved to your browser
              </p>
              <p className="text-xs sm:text-sm text-[#545955]">
                Optionally give this guide a non-identifiable label (e.g., “Saturday Gardening Session”). Do not enter resident names.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSaveLabelInput(false)}
              aria-label="Close label editor"
              className="p-1 text-[#545955] hover:text-[#232524] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              maxLength={90}
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              placeholder="e.g., Afternoon Kopi & Music Session"
              className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#D4E0D7] rounded-xl text-[#232524] focus:outline-none focus:border-[#4F6D58]"
            />
            <button
              type="button"
              onClick={handleConfirmLabelSave}
              disabled={!saveLabel.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#4F6D58] hover:bg-[#3E5746] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Update label
            </button>
          </div>
        </div>
      )}

      {/* Offline / Curated Fallback Banner */}
      {guide.isOfflineFallback && guide.fallbackNotice && (
        <div className="bg-[#F3EDE3] border border-[#D8CBB8] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#8F4D32] shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-[#232524]">
                Curated Singapore Starter Bank (Offline / Capacity Backup)
              </p>
              <p className="text-[#545955] leading-relaxed">
                {guide.fallbackNotice}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4F6D58] hover:bg-[#3E5746] disabled:opacity-60 rounded-xl transition-colors inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
            <span>Retry live AI</span>
          </button>
        </div>
      )}

      {/* Language Limitation Notice */}
      {guide.languageNote && (
        <div className="bg-[#FBF3EE] border border-[#E6B8A2] rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#B86B4B] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-[#7A3B22]">Language support note</p>
            <p className="text-[#5C3422] leading-relaxed">{guide.languageNote}</p>
          </div>
        </div>
      )}

      {/* Conflicting Preferences Transparency Notice */}
      {guide.conflictNotice && (
        <div className="bg-[#F3EDE3] border border-[#D8CBB8] rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#4F6D58] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-[#232524]">
              Topic exclusion prioritised
            </p>
            <p className="text-[#545955] leading-relaxed">
              {guide.conflictNotice}
            </p>
          </div>
        </div>
      )}

      {/* Safety Banner if flagged */}
      {guide.safetyBanner && (
        <div
          role="alert"
          className="bg-[#FBF3EE] border border-[#D98E6C] rounded-2xl p-4 sm:p-5 flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-[#B86B4B] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-[#7A3B22]">
              Safety &amp; supervision reminder
            </p>
            <p className="text-[#5C3422] leading-relaxed">{guide.safetyBanner}</p>
          </div>
        </div>
      )}

      {/* Regenerate Error */}
      {regenerateError && (
        <div
          role="alert"
          className="bg-[#FBF3EE] border border-[#E6B8A2] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#7A3B22]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#B86B4B] shrink-0 mt-0.5" />
            <p>{regenerateError}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRegenerate}
              className="px-3.5 py-1.5 text-sm font-medium text-white bg-[#B86B4B] hover:bg-[#8F4D32] rounded-lg cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onDismissError}
              className="px-3 py-1.5 text-sm text-[#7A3B22] hover:bg-[#F3E2D8] rounded-lg cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Conversation Rescue Panel ("I'm stuck!") */}
      {rescueOpen && (
        <section
          aria-label="Conversation rescue suggestions"
          className="bg-[#FBF3EE] border border-[#E6C5B3] rounded-2xl p-5 sm:p-7 space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#232524]">
                Gentle ways to continue
              </h2>
              <p className="text-sm text-[#545955] leading-relaxed">
                Quiet pauses are natural. Observe the older adult’s comfort yourself—never push a topic if they seem ready to rest or switch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRescueOpen(false)}
              aria-label="Close conversation rescue panel"
              className="p-1.5 rounded-lg text-[#545955] hover:text-[#232524] hover:bg-[#F3E2D8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#545955]">
              Choose what you are noticing (one tap for instant guidance):
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Quiet pause', value: 'Quiet pause in conversation' },
                {
                  label: 'Uninterested / wants a change',
                  value: 'Older adult does not seem interested in the current topic',
                },
                { label: 'Wants to sleep or rest', value: 'wants to sleep' },
                { label: 'Upset or crying', value: 'crying' },
                {
                  label: 'Agitated or aggressive',
                  value: 'violent or aggressive behaviour',
                },
                {
                  label: 'Unresponsive or unwell',
                  value: 'completely unresponsive',
                },
              ].map((preset) => {
                const active = rescueContext === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={rescueLoading}
                    onClick={() => {
                      setRescueContext(preset.value);
                      fetchRescueSuggestions(preset.value);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                      active
                        ? 'bg-[#B86B4B] text-white border-[#B86B4B]'
                        : 'bg-white text-[#232524] border-[#E5DDD0] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              maxLength={200}
              value={rescueContext}
              onChange={(e) => setRescueContext(e.target.value)}
              aria-label="Optional brief note about where the conversation paused"
              placeholder="Or describe briefly: e.g., “Quiet pause after food topic” (no names or personal data)"
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#E5DDD0] rounded-xl text-[#232524] placeholder:text-[#545955]/60 focus:outline-none focus:border-[#B86B4B]"
            />
            <button
              type="button"
              disabled={rescueLoading}
              onClick={() => fetchRescueSuggestions(rescueContext)}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#B86B4B] hover:bg-[#8F4D32] disabled:opacity-60 rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {rescueLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Thinking...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Get fresh ideas</span>
                </>
              )}
            </button>
          </div>

          {rescueLoading && !rescueData && (
            <div className="py-6 flex items-center justify-center gap-2.5 text-sm text-[#545955]">
              <Loader2 className="w-5 h-5 animate-spin text-[#B86B4B]" />
              <span>Preparing gentle conversation bridges...</span>
            </div>
          )}

          {rescueError && (
            <div className="bg-white border border-[#E6B8A2] rounded-xl p-4 flex items-center justify-between gap-3 text-sm text-[#7A3B22]">
              <span>{rescueError}</span>
              <button
                type="button"
                onClick={() => fetchRescueSuggestions(rescueContext)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#B86B4B] rounded-lg cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {rescueData && (
            <div className="space-y-4">
              <p className="text-sm text-[#5C3422] font-medium">
                {rescueData.note}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {rescueData.suggestions.map((item, idx) => {
                  const key = `rescue_${idx}`;
                  return (
                    <div
                      key={key}
                      className="bg-white border border-[#E5DDD0] rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-[#8F4D32]">
                          Option {idx + 1}
                        </p>
                        <p className="text-sm text-[#545955] italic">
                          “{item.bridgePhrase}”
                        </p>
                        <p className="text-sm font-semibold text-[#232524] leading-snug">
                          {item.question}
                        </p>
                        <p className="text-xs text-[#545955] leading-relaxed">
                          {item.whyItHelps}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(`${item.bridgePhrase} ${item.question}`, key)
                        }
                        className="self-start px-3 py-1.5 text-xs font-medium text-[#232524] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#E5DDD0] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#4F6D58]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#545955]" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Glance Mode: Minimal-distraction bedside/tabletop view */}
      {glanceMode && activeGlanceStarter ? (
        <section
          aria-label="Glance Mode conversation prompt"
          className="bg-white rounded-3xl border border-[#D4E0D7] p-6 sm:p-10 space-y-7 max-w-3xl mx-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#4F6D58]">
              <span className="tabular-nums">
                Topic {safeGlanceIndex + 1} of {guide.starters.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeGlanceStarter.topicLabel}</span>
            </div>

            <button
              type="button"
              onClick={() =>
                copyText(
                  activeGlanceStarter.mainQuestion,
                  `glance_starter_${activeGlanceStarter.id}`
                )
              }
              className="px-3 py-1.5 text-xs font-medium text-[#232524] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#E5DDD0] rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedKey === `glance_starter_${activeGlanceStarter.id}` ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4F6D58]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#545955]" />
                  <span>Copy starter</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-5">
            <p className="font-display text-2xl sm:text-3xl font-medium text-[#232524] leading-snug">
              {activeGlanceStarter.mainQuestion}
            </p>

            {activeGlanceStarter.phoneticHelper && (
              <div className="bg-[#EEF3EF]/85 border border-[#D4E0D7] rounded-2xl px-4 py-3.5 space-y-1">
                <p className="text-sm sm:text-base font-medium text-[#3E5746]">
                  Pronounce (
                  {profile.language === 'Other'
                    ? guide.effectiveLanguage
                    : profile.language}
                  ):{' '}
                  <span className="font-semibold text-[#232524]">
                    “{activeGlanceStarter.phoneticHelper.phoneticPhrase}”
                  </span>
                </p>
                <p className="text-sm text-[#545955]">
                  Meaning: {activeGlanceStarter.phoneticHelper.englishTranslation}
                </p>
              </div>
            )}
          </div>

          {activeGlanceStarter.followUpQuestions.length > 0 && (
            <div className="pt-5 border-t border-[#F0EAE0] space-y-3">
              <p className="text-xs font-medium text-[#8F4D32]">
                Gentle follow-up invitations (if they seem keen)
              </p>
              <ul className="space-y-3">
                {activeGlanceStarter.followUpQuestions
                  .slice(0, 2)
                  .map((fq, idx) => (
                    <li
                      key={`glance_fq_${activeGlanceStarter.id}_${idx}`}
                      className="text-base sm:text-lg text-[#232524] leading-relaxed bg-[#FAF7F2] border border-[#E5DDD0] rounded-2xl px-4 py-3"
                    >
                      {fq}
                    </li>
                  ))}
              </ul>
            </div>
          )}

          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                setGlanceIndex((prev) => (prev + 1) % guide.starters.length)
              }
              className="px-5 py-3 text-sm sm:text-base font-semibold text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Show another topic</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setGlanceMode(false)}
              className="px-4 py-2.5 text-sm font-medium text-[#545955] hover:text-[#232524] hover:bg-[#F3EDE3] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Switch to full guide
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Section A: Conversation Starters */}
          <section aria-labelledby="starters-heading" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <h2
                  id="starters-heading"
                  className="font-display text-2xl font-semibold text-[#232524]"
                >
                  Conversation starters
                </h2>
                <p className="text-sm text-[#545955]">
                  {showAllStarters
                    ? `All ${guide.starters.length} open-ended, pressure-free questions tailored to this profile.`
                    : `${visibleStarters.length} recommended open-ended questions—start with one and keep it unhurried.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setGlanceMode(true)}
                className="self-start sm:self-auto px-3.5 py-2 text-xs sm:text-sm font-medium text-[#3E5746] bg-[#EEF3EF] hover:bg-[#E2ECE5] border border-[#D4E0D7] rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                <span>Open Glance Mode</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {visibleStarters.map((starter) => {
                const copyKey = `starter_${starter.id}`;
                return (
                  <article
                    key={starter.id}
                    className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-2.5 max-w-3xl flex-1">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#4F6D58]">
                        <span className="tabular-nums">0{starter.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{starter.topicLabel}</span>
                      </div>
                      <p className="font-display text-lg sm:text-xl font-medium text-[#232524] leading-snug">
                        {starter.mainQuestion}
                      </p>
                      {starter.phoneticHelper && (
                        <div className="bg-[#EEF3EF]/80 border border-[#D4E0D7] rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
                          <div className="space-y-0.5 text-sm">
                            <p className="font-medium text-[#3E5746]">
                              Pronounce (
                              {profile.language === 'Other'
                                ? guide.effectiveLanguage
                                : profile.language}
                              ):{' '}
                              <span className="font-semibold text-[#232524]">
                                “{starter.phoneticHelper.phoneticPhrase}”
                              </span>
                            </p>
                            <p className="text-xs sm:text-sm text-[#545955]">
                              English meaning:{' '}
                              {starter.phoneticHelper.englishTranslation}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                `${starter.phoneticHelper?.phoneticPhrase} (${starter.phoneticHelper?.englishTranslation})`,
                                `phonetic_${starter.id}`
                              )
                            }
                            aria-label={`Copy phonetic phrase for starter ${starter.id}`}
                            className="p-1.5 text-[#4F6D58] hover:text-[#232524] hover:bg-white rounded-lg transition-colors shrink-0 cursor-pointer"
                          >
                            {copiedKey === `phonetic_${starter.id}` ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                      <p className="text-sm text-[#545955] leading-relaxed">
                        {starter.whySuitable}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(starter.mainQuestion, copyKey)}
                      className="self-start px-3.5 py-2 text-xs font-medium text-[#232524] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#E5DDD0] rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedKey === copyKey ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#4F6D58]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#545955]" />
                          <span>Copy question</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>

            {hasExtraStarters && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllStarters((prev) => !prev)}
                  className="px-4 py-2 text-sm font-medium text-[#3E5746] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D4E0D7] rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {showAllStarters ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      <span>Show 3 recommended starters</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      <span>Show all {guide.starters.length} starters</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </section>

          {/* Dedicated Follow-up Questions Cards */}
          <section aria-labelledby="followups-heading" className="space-y-4 pt-2">
            <div className="space-y-1">
              <h2
                id="followups-heading"
                className="font-display text-2xl font-semibold text-[#232524]"
              >
                Gentle follow-up questions
              </h2>
              <p className="text-sm text-[#545955]">
                Offer one conversational invitation at a time only if the older adult seems interested in exploring that thread further.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleStarters.map((starter) => (
                <article
                  key={`fq_card_${starter.id}`}
                  className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-3.5"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-[#B86B4B]">
                    <span className="tabular-nums">Starter 0{starter.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{starter.topicLabel}</span>
                  </div>

                  <ul className="space-y-2.5">
                    {starter.followUpQuestions.slice(0, 2).map((fq, idx) => {
                      const fqKey = `fq_${starter.id}_${idx}`;
                      return (
                        <li
                          key={fqKey}
                          className="flex items-start justify-between gap-3 pt-2 first:pt-0 border-t first:border-t-0 border-[#F0EAE0]"
                        >
                          <span className="text-sm sm:text-[15px] text-[#232524] leading-relaxed">
                            {fq}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(fq, fqKey)}
                            aria-label={`Copy follow-up question ${idx + 1} for ${starter.topicLabel}`}
                            className="p-1.5 text-[#545955] hover:text-[#232524] hover:bg-[#FAF7F2] rounded-lg transition-colors shrink-0 cursor-pointer"
                          >
                            {copiedKey === fqKey ? (
                              <Check className="w-4 h-4 text-[#4F6D58]" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          {/* Section B: If the Conversation Stalls (Alternative Topics) */}
          <section aria-labelledby="alt-topics-heading" className="space-y-4 pt-2">
            <div className="space-y-1">
              <h2
                id="alt-topics-heading"
                className="font-display text-2xl font-semibold text-[#232524]"
              >
                If the conversation stalls
              </h2>
              <p className="text-sm text-[#545955]">
                Three low-pressure alternative topics with natural ways to pivot.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guide.alternativeTopics.slice(0, 3).map((alt, idx) => {
                const altKey = `alt_${idx}`;
                return (
                  <article
                    key={altKey}
                    className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-[#4F6D58] tabular-nums">
                        Alternative 0{idx + 1}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#232524]">
                        {alt.topicTitle}
                      </h3>
                      <p className="text-sm text-[#545955] leading-relaxed">
                        {alt.naturalTransition}
                      </p>
                      <p className="text-sm font-medium text-[#232524] bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-3 leading-relaxed">
                        “{alt.exampleQuestion}”
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(alt.exampleQuestion, altKey)}
                      className="self-start px-3 py-1.5 text-xs font-medium text-[#232524] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#E5DDD0] rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedKey === altKey ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#4F6D58]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#545955]" />
                          <span>Copy question</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Section C: Volunteer Listening Tips */}
          <section
            aria-labelledby="tips-heading"
            className="bg-white rounded-2xl border border-[#E5DDD0] p-6 space-y-4"
          >
            <h2
              id="tips-heading"
              className="font-display text-xl font-semibold text-[#232524]"
            >
              Volunteer listening tips
            </h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guide.volunteerTips.map((tip, idx) => (
                <li
                  key={`tip_${idx}`}
                  className="flex items-start gap-2.5 text-sm text-[#232524] leading-relaxed"
                >
                  <span className="font-display font-semibold text-[#4F6D58] tabular-nums shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Compact Clinical Communication & Safeguarding Note Card */}
          <section
            aria-labelledby="clinical-safeguarding-heading"
            className="bg-[#EEF3EF] rounded-2xl border border-[#D4E0D7] p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[#4F6D58] shrink-0" />
              <h2
                id="clinical-safeguarding-heading"
                className="font-display text-xl font-semibold text-[#232524]"
              >
                Clinical Communication &amp; Safeguarding Note
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#3E5746]">
                  a) Gentle reminders (What to avoid)
                </h3>
                <ul className="space-y-2 text-sm text-[#232524] leading-relaxed list-disc pl-5">
                  <li>
                    Avoid asking “Do you remember...” questions, which can feel like a test and cause frustration or embarrassment.
                  </li>
                  <li>
                    Validate their feelings and stories warmly rather than correcting facts, dates, or names.
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#8F4D32]">
                  b) Volunteer safety guardrail
                </h3>
                <p className="text-sm text-[#232524] leading-relaxed">
                  This guide is for social connection with older adults only—not medical advice or cognitive assessment. If a senior appears unwell, shows sudden confusion, dizziness, agitation, or distress, maintain a calm and safe distance—never argue, touch, restrain, or try to walk or relocate them—and alert Active Ageing Centre or nursing home staff immediately.
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
