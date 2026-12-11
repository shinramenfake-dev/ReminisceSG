import { useState } from 'react';
import { ArrowRight, Bookmark, ShieldCheck, Trash2 } from 'lucide-react';
import type { SavedGuide } from '../types';

interface SavedGuidesPageProps {
  savedGuides: SavedGuide[];
  onOpenGuide: (saved: SavedGuide) => void;
  onDeleteGuide: (savedId: string) => void;
  onCreateNew: () => void;
}

export function SavedGuidesPage({
  savedGuides,
  onOpenGuide,
  onDeleteGuide,
  onCreateNew,
}: SavedGuidesPageProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-SG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return 'Recently saved';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#4F6D58]">
            Saved locally on this device
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232524] tracking-tight">
            Saved conversation guides
          </h1>
          <p className="text-base text-[#545955] max-w-2xl">
            Reopen guides you prepared earlier for upcoming sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="px-4 py-2.5 text-sm font-medium text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-xl transition-colors inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          <span>Create new guide</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-[#EEF3EF] border border-[#D4E0D7] rounded-2xl p-4 sm:p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#4F6D58] shrink-0 mt-0.5" />
        <p className="text-sm text-[#545955] leading-relaxed">
          Guides are stored only in your browser’s local storage with no account required. Never save identifiable details about older adults.
        </p>
      </div>

      {savedGuides.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DDD0] p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F3EDE3] flex items-center justify-center mx-auto">
            <Bookmark className="w-5 h-5 text-[#4F6D58]" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-xl font-semibold text-[#232524]">
              No saved guides yet
            </h2>
            <p className="text-sm text-[#545955] leading-relaxed">
              Once you generate a conversation guide, click “Save guide” to keep it ready for your volunteering session.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-xl transition-colors cursor-pointer"
          >
            Create your first guide
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {savedGuides.map((item) => {
            const settingName =
              item.profile.setting === 'Other' && item.profile.customSetting
                ? item.profile.customSetting
                : item.profile.setting;
            const isConfirming = confirmDeleteId === item.id;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#545955]">
                    <span className="tabular-nums">{formatDate(item.savedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{settingName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.guide.effectiveLanguage}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.profile.style}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#232524] truncate">
                    {item.title}
                  </h2>
                  {item.guide.starters[0] && (
                    <p className="text-sm text-[#545955] line-clamp-1">
                      First starter: {item.guide.starters[0].mainQuestion}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenGuide(item)}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Open guide
                  </button>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteGuide(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-3 py-2 text-xs font-semibold text-white bg-[#B86B4B] hover:bg-[#8F4D32] rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-2 text-xs text-[#545955] hover:text-[#232524] rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete saved guide ${item.title}`}
                      className="p-2.5 text-[#545955] hover:text-[#8F4D32] hover:bg-[#FBF3EE] border border-[#E5DDD0] rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
