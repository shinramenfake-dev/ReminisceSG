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
    const response = await fetch('/api/generate-guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: targetProfile, variationSeed }),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.guide) {
      throw new Error(
        data?.error ||
          'We could not generate the conversation guide right now. Please check your connection and try again.'
      );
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
      setGenerateError(
        err instanceof Error
          ? err.message
          : 'We could not generate the conversation guide right now. Please try again.'
      );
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
