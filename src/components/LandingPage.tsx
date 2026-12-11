import { useState } from 'react';
import { ArrowRight, Coffee } from 'lucide-react';
import type { AppPage } from '../types';

interface LandingPageProps {
  savedCount: number;
  onStartConversation: () => void;
  onNavigate: (page: AppPage) => void;
}

export function LandingPage({
  savedCount,
  onStartConversation,
  onNavigate,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const features = [
    {
      index: '01',
      title: 'Personalised conversation starters',
      description:
        'Generate natural, open-ended questions based on individual interests.',
    },
    {
      index: '02',
      title: 'Singapore-inspired topics',
      description:
        'Explore food, neighbourhoods, school life, hobbies, festivals and everyday experiences.',
    },
    {
      index: '03',
      title: 'Gentle conversation guidance',
      description:
        'Receive suggestions for follow-up questions and alternative topics when conversations stall.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-8 space-y-16 sm:space-y-20">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <p className="text-sm font-medium text-[#4F6D58]">
            For community &amp; student volunteers in Singapore
          </p>

          <h1
            className="font-display font-semibold text-[#232524] tracking-tight leading-[1.12] [text-wrap:balance]"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
          >
            Every conversation begins with a little curiosity.
          </h1>

          <p className="text-lg sm:text-xl text-[#232524]/90 leading-relaxed max-w-2xl font-normal">
            Helping volunteers of all ages create meaningful connections with older adults, one conversation at a time.
          </p>

          <p className="text-base text-[#545955] leading-relaxed max-w-xl">
            ReminisceSG uses AI to generate thoughtful conversation starters, gentle follow-up questions and alternative topics based on individual interests and preferences.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartConversation}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 text-base font-semibold text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-xl shadow-sm transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#4F6D58]"
            >
              <span>Start a conversation</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {savedCount > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('saved')}
                className="inline-flex items-center px-4 py-3 text-sm font-medium text-[#4F6D58] hover:text-[#3E5746] hover:bg-[#EEF3EF] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Open saved guides ({savedCount})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center px-4 py-3 text-sm font-medium text-[#545955] hover:text-[#232524] hover:bg-[#F3EDE3] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Learn how it works
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[280px] sm:min-h-[340px] rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#F3EDE3] shadow-sm">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_kopi_table_1796631142283.jpg"
                alt="Two traditional ceramic kopi cups and pandan kueh on a sunlit wooden table at a Singapore community pavilion"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EDE3] to-[#EEF3EF]">
                <Coffee className="w-10 h-10 text-[#4F6D58] mb-3" />
                <p className="font-display text-lg font-medium text-[#232524]">
                  Warm conversations over everyday moments
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Three Feature Cards */}
      <section aria-labelledby="features-heading" className="space-y-6">
        <div className="border-t border-[#E5DDD0] pt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2
            id="features-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#232524] tracking-tight"
          >
            Support that feels natural at the table
          </h2>
          <p className="text-sm text-[#545955]">
            Built for community, youth &amp; adult volunteers · Respectful &amp; privacy-first
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature) => (
            <article
              key={feature.index}
              className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 flex flex-col justify-between gap-4 shadow-[0_2px_10px_rgba(35,37,36,0.03)]"
            >
              <div className="space-y-3">
                <span className="font-display text-sm font-semibold text-[#B86B4B] tabular-nums block">
                  {feature.index}.
                </span>
                <h3 className="font-display text-xl font-semibold text-[#232524] leading-snug">
                  {feature.title}
                </h3>
                <p className="text-[15px] text-[#545955] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Thoughtful Guidance Strip */}
      <section className="bg-[#F3EDE3]/70 border border-[#E5DDD0] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#232524]">
            Designed around dignity, not checklists
          </h2>
          <p className="text-[15px] text-[#545955] leading-relaxed">
            ReminisceSG never asks for resident names or medical details, avoids testing memory, and keeps questions gentle and optional—so you can focus on listening.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="px-4 py-2.5 text-sm font-medium text-[#232524] bg-white border border-[#E5DDD0] hover:bg-[#FAF7F2] rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Read our guidelines
        </button>
      </section>
    </div>
  );
}
