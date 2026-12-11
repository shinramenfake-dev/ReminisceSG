import { useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { Footer } from './components/Footer';
import { GuideWorkspace } from './components/GuideWorkspace';
import { LandingPage } from './components/LandingPage';
import { Navbar } from './components/Navbar';
import { ProfileForm } from './components/ProfileForm';
import { SavedGuidesPage } from './components/SavedGuidesPage';
import { DEFAULT_PROFILE } from './constants/options';
import type {
  AppPage,
  ConversationGuide,
  ConversationProfile,
  SavedGuide,
} from './types';
import {
  deleteSavedGuideFromStorage,
  loadSavedGuides,
  saveGuideToStorage,
} from './utils/storage';
import { buildOfflineFallbackGuide } from './utils/offlineGuide';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [profile, setProfile] = useState<ConversationProfile>(DEFAULT_PROFILE);
  const [activeGuide, setActiveGuide] = useState<ConversationGuide | null>(null);
  const [savedGuides, setSavedGuides] = useState<SavedGuide[]>(() =>
    loadSavedGuides()
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  const navigateTo = (page: AppPage) => {
    if (page === 'guide' && !activeGuide) {
      setCurrentPage('create');
      return;
    }
    setCurrentPage(page);
  };

  const requestGuideFromServer = async (
    targetProfile: ConversationProfile,
    variationSeed?: string
  ): Promise<ConversationGuide> => {
    let response: Response;
    try {
      response = await fetch('/api/generate-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: targetProfile, variationSeed }),
      });
    } catch {
      const err = new Error(
        'Unable to reach the ReminisceSG server. Please check your internet connection or refresh the page and try again.'
      ) as Error & { status?: number };
      err.status = 0;
      throw err;
    }

    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.guide) {
      const err = new Error(
        data?.error ||
          'The AI service could not complete your request right now. Please wait a moment and try again.'
      ) as Error & { status?: number };
      err.status = response.status;
      throw err;
    }
    return data.guide as ConversationGuide;
  };

  const handleGenerateGuide = async (submittedProfile: ConversationProfile) => {
    setIsGenerating(true);
    setGenerateError(null);
    setRegenerateError(null);

    try {
      const guide = await requestGuideFromServer(submittedProfile);
      setProfile(submittedProfile);
      setActiveGuide(guide);
      setCurrentPage('guide');
    } catch (err) {
      const status = (err as { status?: number })?.status;
      // Only fall back to the clearly-labelled Curated Offline Starter Bank on network outage or temporary capacity (429/503)
      if (status === 0 || status === 429 || status === 503 || status === 502) {
        const offlineReason =
          err instanceof Error
            ? `${err.message} Showing ReminisceSG's curated Singapore conversation bank instead so you can still run your session.`
            : undefined;
        const offlineGuide = buildOfflineFallbackGuide(
          submittedProfile,
          offlineReason
        );
        setProfile(submittedProfile);
        setActiveGuide(offlineGuide);
        setCurrentPage('guide');
      } else {
        setGenerateError(
          err instanceof Error
            ? err.message
            : 'We could not generate the conversation guide right now. Please try again.'
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateGuide = async () => {
    if (!activeGuide) return;
    setIsRegenerating(true);
    setRegenerateError(null);

    try {
      const guide = await requestGuideFromServer(
        profile,
        `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      );
      setActiveGuide(guide);
    } catch (err) {
      setRegenerateError(
        err instanceof Error
          ? err.message
          : 'We could not refresh the conversation guide right now. Please try again.'
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSaveActiveGuide = (customTitle?: string) => {
    if (!activeGuide) return;
    const updated = saveGuideToStorage(profile, activeGuide, customTitle);
    setSavedGuides(updated);
  };

  const handleOpenSavedGuide = (saved: SavedGuide) => {
    setProfile(saved.profile);
    setActiveGuide(saved.guide);
    setGenerateError(null);
    setRegenerateError(null);
    setCurrentPage('guide');
  };

  const handleDeleteSavedGuide = (savedId: string) => {
    const updated = deleteSavedGuideFromStorage(savedId);
    setSavedGuides(updated);
  };

  const isActiveGuideSaved = Boolean(
    activeGuide && savedGuides.some((item) => item.guide.id === activeGuide.id)
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#232524]">
      <Navbar
        currentPage={currentPage}
        hasActiveGuide={Boolean(activeGuide)}
        onNavigate={navigateTo}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <LandingPage
            savedCount={savedGuides.length}
            onStartConversation={() => navigateTo('create')}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'create' && (
          <ProfileForm
            profile={profile}
            isLoading={isGenerating}
            apiError={generateError}
            onChange={setProfile}
            onSubmit={handleGenerateGuide}
            onDismissError={() => setGenerateError(null)}
          />
        )}

        {currentPage === 'guide' && activeGuide && (
          <GuideWorkspace
            profile={profile}
            guide={activeGuide}
            isRegenerating={isRegenerating}
            regenerateError={regenerateError}
            isSaved={isActiveGuideSaved}
            onRegenerate={handleRegenerateGuide}
            onEditProfile={() => navigateTo('create')}
            onSaveGuide={handleSaveActiveGuide}
            onDismissError={() => setRegenerateError(null)}
          />
        )}

        {currentPage === 'saved' && (
          <SavedGuidesPage
            savedGuides={savedGuides}
            onOpenGuide={handleOpenSavedGuide}
            onDeleteGuide={handleDeleteSavedGuide}
            onCreateNew={() => navigateTo('create')}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage onStartConversation={() => navigateTo('create')} />
        )}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
