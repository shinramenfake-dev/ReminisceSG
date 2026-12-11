import type { AppPage } from '../types';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E5DDD0] bg-[#F3EDE3]/60 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-1.5">
          <p className="font-display text-base font-semibold text-[#232524]">
            ReminisceSG
          </p>
          <p className="text-sm text-[#545955] leading-relaxed">
            ReminisceSG is a community conversation-support prototype for volunteers connecting with older adults and is not a healthcare, diagnostic, or medical service. Always follow the policies and staff supervision of your volunteering organisation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-[#545955] shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="hover:text-[#232524] transition-colors cursor-pointer whitespace-nowrap"
          >
            Create Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate('saved')}
            className="hover:text-[#232524] transition-colors cursor-pointer whitespace-nowrap"
          >
            Saved Guides
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="hover:text-[#232524] transition-colors cursor-pointer whitespace-nowrap"
          >
            About ReminisceSG
          </button>
        </div>
      </div>
    </footer>
  );
}
