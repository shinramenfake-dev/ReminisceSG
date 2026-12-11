import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppPage } from '../types';

interface NavbarProps {
  currentPage: AppPage;
  hasActiveGuide: boolean;
  onNavigate: (page: AppPage) => void;
}

export function Navbar({ currentPage, hasActiveGuide, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppPage; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'create', label: 'Create Profile' },
    ...(hasActiveGuide ? [{ id: 'guide' as AppPage, label: 'Current Guide' }] : []),
    { id: 'saved', label: 'Saved Guides' },
    { id: 'about', label: 'About' },
  ];

  const handleSelect = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E5DDD0]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display text-xl font-semibold tracking-tight text-[#232524] whitespace-nowrap shrink-0 hover:text-[#4F6D58] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D58] rounded"
        >
          ReminisceSG
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D58] rounded-t ${
                  isActive
                    ? 'text-[#232524] border-[#4F6D58]'
                    : 'text-[#545955] border-transparent hover:text-[#232524] hover:border-[#D4C9B8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('create')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#4F6D58]"
          >
            Start a conversation
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#232524] hover:bg-[#F3EDE3] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D58]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3 space-y-1"
        >
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-base font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EEF3EF] text-[#3E5746]'
                    : 'text-[#232524] hover:bg-[#F3EDE3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleSelect('create')}
              className="w-full py-2.5 px-4 text-center text-base font-medium text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-lg transition-colors cursor-pointer"
            >
              Start a conversation
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
