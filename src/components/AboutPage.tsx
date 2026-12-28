import { useState } from 'react';
import { ArrowRight, Sprout } from 'lucide-react';

interface AboutPageProps {
  onStartConversation: () => void;
}

export function AboutPage({ onStartConversation }: AboutPageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10 space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          <p className="text-sm font-medium text-[#4F6D58]">
            About ReminisceSG
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232524] tracking-tight [text-wrap:balance]">
            Helping volunteers bridge generations with warmth and respect.
          </h1>
          <p className="text-base text-[#545955] leading-relaxed">
            Whether you are a student, working adult, or community befriender, starting a natural conversation with an older adult at an Active Ageing Centre, community event, or nursing home can sometimes feel daunting—especially when a pause happens or you speak a different dialect.
          </p>
          <p className="text-base text-[#545955] leading-relaxed">
            ReminisceSG offers gentle, culturally aware prompts rooted in everyday life—like neighbourhood walks, favourite hawker snacks, plants, music, and hobbies—so conversations feel like an easy chat rather than an interview.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#F3EDE3]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/sg_community_garden_1796631141596.jpg"
                alt="Older adults tending potted pandan and herbs together in a sunlit Singapore neighbourhood community garden"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                <Sprout className="w-10 h-10 text-[#4F6D58] mb-3" />
                <p className="font-display text-lg text-[#232524]">
                  Everyday Singapore community moments
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-7 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#232524]">
            What ReminisceSG is
          </h2>
          <ul className="space-y-2.5 text-sm sm:text-[15px] text-[#545955] leading-relaxed">
            <li>
              A friendly conversation-support companion designed for volunteers of any age connecting with older adults.
            </li>
            <li>
              A way to prepare open-ended, pressure-free questions aligned with an older adult’s personal interests, era, and preferred language or dialect.
            </li>
            <li>
              A live-session backup when conversations go quiet, helping volunteers stay calm, warm, and attentive.
            </li>
          </ul>
        </article>

        <article className="bg-[#FBF3EE] rounded-2xl border border-[#EDD7CA] p-6 sm:p-7 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#232524]">
            What ReminisceSG is not
          </h2>
          <ul className="space-y-2.5 text-sm sm:text-[15px] text-[#5C3422] leading-relaxed">
            <li>
              Not a dementia diagnostic tool, cognitive assessment, or medical application.
            </li>
            <li>
              Not a treatment or prevention tool for memory conditions, and never gives medical advice.
            </li>
            <li>
              Not a substitute for trained caregivers, centre staff supervision, or your volunteering organisation’s safeguarding policies.
            </li>
          </ul>
        </article>
      </section>

      <section className="bg-white rounded-2xl border border-[#E5DDD0] p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#232524]">
          Our guiding principles
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[#232524]">
              Never test memory
            </h3>
            <p className="text-sm text-[#545955] leading-relaxed">
              Questions avoid demanding exact dates or facts and never correct or challenge recollections.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[#232524]">
              Never assume background
            </h3>
            <p className="text-sm text-[#545955] leading-relaxed">
              Suggestions respect Singapore’s diverse backgrounds without assuming kampong childhoods, family structures, or languages.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[#232524]">
              Privacy by design
            </h3>
            <p className="text-sm text-[#545955] leading-relaxed">
              No resident names, ID numbers, addresses, or health records are collected or stored.
            </p>
          </div>
        </div>
      </section>

      <div className="flex justify-start">
        <button
          type="button"
          onClick={onStartConversation}
          className="px-6 py-3.5 text-base font-semibold text-white bg-[#4F6D58] hover:bg-[#3E5746] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Create a conversation profile</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
