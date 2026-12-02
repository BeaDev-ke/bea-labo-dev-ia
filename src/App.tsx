import React, { useState, useEffect, useCallback } from 'react';
import { AndreaHeader } from './components/AndreaHeader';
import { AndreaSidebar, MainNavTab } from './components/AndreaSidebar';
import { AndreaChat } from './components/AndreaChat';
import { MontageStudio } from './components/MontageStudio';
import { CodeWorkspacePage, ActiveCodeProject } from './components/CodeWorkspacePage';
import { LiveProjectsWorkspace } from './components/LiveProjectsWorkspace';
import { AccountPage } from './components/AccountPage';
import { MemoryPage } from './components/MemoryPage';
import { AIParametersPage } from './components/AIParametersPage';
import { OnboardingModal } from './components/OnboardingModal';
import { VitrinePage } from './components/VitrinePage';
import { UserPreferences, PlanType, AIParameters, AppTheme, AppLanguage, ChatMessage } from './types';
import { detectDefaultLanguage, isSupportedAppLanguage } from './utils/languageDetection';
import {
  LiveProjectRecord,
  MontageProjectSnapshot,
  deleteUserProject,
  duplicateUserProject,
  loadUserProjects,
  upsertLiveProject,
} from './services/projectStorageService';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('andrea_logged_in');
      return stored === 'true';
    }
    return false;
  });

  // Vitrine uniquement à la 1ère connexion (ou après déconnexion) ; les retours ouvrent directement la page suivante (/portail-dev)
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const hasVisited = localStorage.getItem('andrea_has_visited') === 'true';
      const loggedOut = localStorage.getItem('andrea_logged_in') === 'false';
      if (window.location.pathname.startsWith('/portail-dev') || (hasVisited && !loggedOut)) {
        return '/portail-dev';
      }
    }
    return '/';
  });

  const [theme, setTheme] = useState<AppTheme>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('andrea_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  const [userEmail, setUserEmail] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('andrea_user_email') || '';
    }
    return '';
  });

  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    const detectedLang = detectDefaultLanguage();
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('andrea_preferences');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return {
            ...parsed,
            language: isSupportedAppLanguage(localStorage.getItem('andrea_language'))
              ? (localStorage.getItem('andrea_language') as AppLanguage)
              : isSupportedAppLanguage(parsed.language)
              ? parsed.language
              : detectedLang,
          };
        } catch {}
      }
    }
    return {
      displayName: detectedLang === 'en' ? 'Member' : 'Utilisateur',
      profile: 'createur',
      tone: 'expert',
      objective: 'Avancer concrètement chaque jour sur mes projets',
      language: detectedLang,
    };
  });

  const [plan, setPlan] = useState<PlanType>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('andrea_plan') as PlanType) || 'free';
    }
    return 'free';
  });

  const [aiParams, setAiParams] = useState<AIParameters>(() => {
    const detectedLang = detectDefaultLanguage();
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('andrea_ai_params');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return {
            ...parsed,
            language: isSupportedAppLanguage(localStorage.getItem('andrea_language'))
              ? (localStorage.getItem('andrea_language') as AppLanguage)
              : isSupportedAppLanguage(parsed.language)
              ? parsed.language
              : detectedLang,
          };
        } catch {}
      }
    }
    return {
      modelSpeed: 'puissant',
      creativity: 0.7,
      useMemory: true,
      language: detectedLang,
      posture: 'Pédagogique & Détaillé',
    };
  });

  const [activeTab, setActiveTab] = useState<MainNavTab>('discussion');
  const [isVisualStudioOpen, setIsVisualStudioOpen] = useState(false);
  const [activeCodeProject, setActiveCodeProject] = useState<ActiveCodeProject | null>(null);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // Gestion des projets sauvegardés en direct
  const [projects, setProjects] = useState<LiveProjectRecord[]>(() =>
    typeof window !== 'undefined' && localStorage.getItem('andrea_logged_in') === 'true'
      ? loadUserProjects(localStorage.getItem('andrea_user_email') || '')
      : []
  );

  const [chatKey, setChatKey] = useState(1);
  const [activeDiscussionId, setActiveDiscussionId] = useState<string>(() => `disc_${Date.now()}`);
  const [activeDiscussionInitialMessages, setActiveDiscussionInitialMessages] = useState<ChatMessage[]>([]);

  const [montageSessionKey, setMontageSessionKey] = useState(1);
  const [activeMontageId, setActiveMontageId] = useState<string>(() => `mont_${Date.now()}`);
  const [activeMontageSnapshot, setActiveMontageSnapshot] = useState<MontageProjectSnapshot | undefined>(
    undefined
  );

  const activeLanguage: AppLanguage = aiParams.language || preferences.language || detectDefaultLanguage();
  const sidebarCollapsed = activeTab === 'montage' && isVisualStudioOpen;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('theme-light', theme === 'light');
      document.documentElement.classList.toggle('dark', theme === 'dark');
      localStorage.setItem('andrea_theme', theme);
    }
  }, [theme]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeLanguage;
    }
  }, [activeLanguage]);

  useEffect(() => {
    if (isLoggedIn) {
      setProjects(loadUserProjects(userEmail));
    } else {
      setProjects([]);
      if (activeTab === 'projets') {
        setActiveTab('discussion');
      }
    }
  }, [isLoggedIn, userEmail, activeTab]);

  useEffect(() => {
    if (typeof window !== 'undefined' && currentPath === '/portail-dev' && !window.location.pathname.startsWith('/portail-dev')) {
      window.history.replaceState({}, '', '/portail-dev');
    }
    const handlePopState = () => {
      const path = window.location.pathname.startsWith('/portail-dev') ? '/portail-dev' : '/';
      setCurrentPath(path);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentPath]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const navigateTo = (path: string, tab?: MainNavTab) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    if (tab) {
      setActiveCodeProject(null);
      setIsVisualStudioOpen(false);
      setActiveTab(tab);
    }
  };

  const handleSavePreferences = (email: string, newPrefs: UserPreferences, newPlan: PlanType) => {
    setUserEmail(email);
    setPreferences(newPrefs);
    setPlan(newPlan);
    setIsLoggedIn(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_user_email', email);
      localStorage.setItem('andrea_preferences', JSON.stringify(newPrefs));
      localStorage.setItem('andrea_plan', newPlan);
      localStorage.setItem('andrea_logged_in', 'true');
      localStorage.setItem('andrea_has_visited', 'true');
    }
    setProjects(loadUserProjects(email));
  };

  const handleSaveAIParameters = (params: AIParameters) => {
    setAiParams(params);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_ai_params', JSON.stringify(params));
      if (params.language) {
        localStorage.setItem('andrea_language', params.language);
      }
    }
    if (params.language && params.language !== preferences.language) {
      const updated = { ...preferences, language: params.language };
      setPreferences(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('andrea_preferences', JSON.stringify(updated));
      }
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_logged_in', 'false');
    }
    navigateTo('/');
  };

  const handleNewChat = () => {
    setActiveCodeProject(null);
    setIsVisualStudioOpen(false);
    setActiveDiscussionId(`disc_${Date.now()}`);
    setActiveDiscussionInitialMessages([]);
    setChatKey((prev) => prev + 1);
    setActiveTab('discussion');
  };

  const handleNewMontage = () => {
    setActiveCodeProject(null);
    setActiveMontageId(`mont_${Date.now()}`);
    setActiveMontageSnapshot(undefined);
    setMontageSessionKey((prev) => prev + 1);
    setActiveTab('montage');
  };

  const handleChangeLanguage = (lang: AppLanguage) => {
    const nextAi = { ...aiParams, language: lang };
    setAiParams(nextAi);
    const nextPrefs = { ...preferences, language: lang };
    setPreferences(nextPrefs);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_ai_params', JSON.stringify(nextAi));
      localStorage.setItem('andrea_preferences', JSON.stringify(nextPrefs));
      localStorage.setItem('andrea_language', lang);
    }
  };

  // Sauvegarde en direct : Discussions
  const handleLiveSaveDiscussion = useCallback(
    (msgs: ChatMessage[]) => {
      if (!isLoggedIn || msgs.length === 0) return;
      const firstUser = msgs.find((m) => m.sender === 'user');
      const lastMsg = msgs[msgs.length - 1];
      const title = firstUser?.text.trim().slice(0, 48) || 'Discussion avec Andrea';
      const updated = upsertLiveProject(userEmail, {
        id: activeDiscussionId,
        type: 'discussion',
        title,
        previewText: lastMsg?.text.slice(0, 110) || '',
        discussionMessages: msgs,
      });
      setProjects(updated);
    },
    [isLoggedIn, userEmail, activeDiscussionId]
  );

  // Sauvegarde en direct : Montage & Visuels
  const handleLiveSaveMontage = useCallback(
    (snapshot: MontageProjectSnapshot) => {
      if (!isLoggedIn) return;
      const activeSl = snapshot.slides.find((s) => s.id === snapshot.activeSlideId) || snapshot.slides[0];
      const firstText = activeSl?.texts?.[0]?.text?.trim();
      const mediaCount = snapshot.scenes.filter((s) => Boolean(s.mediaUrl)).length;
      const title =
        firstText && firstText !== 'Titre de votre création'
          ? firstText.slice(0, 48)
          : mediaCount > 0
          ? `Montage ${snapshot.aspectRatio} · ${mediaCount} média(s)`
          : `Montage ${snapshot.aspectRatio} · ${snapshot.slides.length} page(s)`;

      const updated = upsertLiveProject(userEmail, {
        id: activeMontageId,
        type: 'montage',
        title,
        previewText: `${snapshot.slides.length} page(s) · ${snapshot.scenes.length} scène(s) · Format ${snapshot.aspectRatio}`,
        montageSnapshot: snapshot,
      });
      setProjects(updated);
    },
    [isLoggedIn, userEmail, activeMontageId]
  );

  // Sauvegarde en direct : Code & Sites Web
  const handleLiveSaveCodeProject = useCallback(
    (codeProj: ActiveCodeProject) => {
      setActiveCodeProject(codeProj);
      if (!isLoggedIn) return;
      const updated = upsertLiveProject(userEmail, {
        id: codeProj.id,
        type: 'code',
        title: codeProj.title || 'Application Web',
        previewText: codeProj.prompt.slice(0, 110),
        codeProject: codeProj,
      });
      setProjects(updated);
    },
    [isLoggedIn, userEmail]
  );

  const handleOpenSavedProject = (project: LiveProjectRecord) => {
    if (project.type === 'montage' && project.montageSnapshot) {
      setActiveCodeProject(null);
      setActiveMontageId(project.id);
      setActiveMontageSnapshot(project.montageSnapshot);
      setMontageSessionKey((prev) => prev + 1);
      setActiveTab('montage');
      return;
    }
    if (project.type === 'code' && project.codeProject) {
      setActiveCodeProject(project.codeProject);
      return;
    }
    if (project.type === 'discussion') {
      setActiveCodeProject(null);
      setActiveDiscussionId(project.id);
      setActiveDiscussionInitialMessages(project.discussionMessages || []);
      setChatKey((prev) => prev + 1);
      setActiveTab('discussion');
    }
  };

  // PAGE 1: Vitrine uniquement pour la première visite / connexion
  if (currentPath === '/') {
    return (
      <div className="min-h-screen lg:h-screen overflow-y-auto lg:overflow-hidden overflow-x-hidden bg-[#0d091e] text-slate-100 font-sans antialiased selection:bg-[#5A33FF] selection:text-white">
        <VitrinePage
          onLogin={(email, newPrefs, newPlan) => {
            handleSavePreferences(email, newPrefs || preferences, newPlan || plan);
            navigateTo('/portail-dev', 'discussion');
          }}
          savedPreferences={preferences}
          savedEmail={userEmail}
          isLoggedIn={isLoggedIn}
          selectedLanguage={activeLanguage}
          onSelectLanguage={handleChangeLanguage}
        />
        <OnboardingModal
          isOpen={isOnboardingOpen}
          onClose={() => setIsOnboardingOpen(false)}
          currentEmail={userEmail}
          preferences={preferences}
          currentPlan={plan}
          onSave={handleSavePreferences}
        />
      </div>
    );
  }

  // PAGE 2: Portail Dev sur "/portail-dev"
  return (
    <div className="h-[100dvh] overflow-hidden bg-[#0F0E1E] text-slate-100 flex flex-col font-sans antialiased selection:bg-[#5A33FF] selection:text-white">
      <AndreaHeader
        onOpenProfile={() => setIsOnboardingOpen(true)}
        onLogout={handleLogout}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <AndreaSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveCodeProject(null);
            if (tab !== 'montage') setIsVisualStudioOpen(false);
            setActiveTab(tab);
          }}
          onNewChat={handleNewChat}
          displayName={preferences.displayName}
          plan={plan}
          collapsed={sidebarCollapsed}
          isLoggedIn={isLoggedIn}
          projectCount={projects.length}
        />

        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto md:overflow-hidden overflow-x-hidden p-2 sm:p-4 bg-[#0F0E1E] flex flex-col">
          {activeCodeProject ? (
            <CodeWorkspacePage
              project={activeCodeProject}
              onUpdateProject={handleLiveSaveCodeProject}
              onBackToDiscussion={() => {
                setActiveCodeProject(null);
                setActiveTab('discussion');
              }}
            />
          ) : (
            <>
              {activeTab === 'discussion' && (
                <AndreaChat
                  key={chatKey}
                  userProfile={preferences.profile}
                  displayName={preferences.displayName}
                  language={activeLanguage}
                  isLoggedIn={isLoggedIn}
                  userEmail={userEmail}
                  initialMessages={activeDiscussionInitialMessages}
                  onLiveSaveMessages={handleLiveSaveDiscussion}
                  onOpenCodeBuilder={handleLiveSaveCodeProject}
                />
              )}

              {activeTab === 'montage' && (
                <MontageStudio
                  key={montageSessionKey}
                  isLoggedIn={isLoggedIn}
                  initialSnapshot={activeMontageSnapshot}
                  onLiveSave={handleLiveSaveMontage}
                  onViewModeChange={(mode) => setIsVisualStudioOpen(mode === 'fullscreen_studio')}
                />
              )}

              {activeTab === 'projets' && isLoggedIn && (
                <LiveProjectsWorkspace
                  projects={projects}
                  displayName={preferences.displayName}
                  onOpenProject={handleOpenSavedProject}
                  onDeleteProject={(id) => setProjects(deleteUserProject(userEmail, id))}
                  onDuplicateProject={(id) => setProjects(duplicateUserProject(userEmail, id))}
                  onCreateMontage={handleNewMontage}
                  onCreateDiscussion={handleNewChat}
                  onCreateSite={() => {
                    const starterId = `code_${Date.now()}`;
                    handleLiveSaveCodeProject({
                      id: starterId,
                      title: 'Nouveau Site Web',
                      prompt: 'Créer un site web moderne et responsive',
                      html: '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>Nouveau Projet Web</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b122b;color:#f8fafc;font-family:system-ui,sans-serif;padding:24px;}main{max-width:640px;padding:32px;border-radius:20px;background:#131d45;border:1px solid #2b3f8c;}h1{margin:0 0 12px;font-size:28px;}p{margin:0;color:#cbd5e1;line-height:1.6;}</style></head><body><main><h1>Votre nouveau site web</h1><p>Décrivez à droite ce que vous souhaitez modifier, ajouter ou publier : Andrea met à jour le code et sauvegarde en direct.</p></main></body></html>',
                      history: [
                        {
                          role: 'andrea',
                          text: 'Votre nouvel espace Web & Code est prêt et enregistré en direct. Décrivez les sections, couleurs ou fonctionnalités souhaitées pour que je génère votre site complet.',
                        },
                      ],
                    });
                  }}
                />
              )}

              {activeTab === 'tarifs' && (
                <AccountPage
                  currentPlan={plan}
                  onUpgrade={(newPlan) => setPlan(newPlan)}
                  chatUsed={42}
                  chatLimit={1000}
                  codeUsed={18}
                  codeLimit={150}
                  onClearHistory={() => {
                    setActiveDiscussionInitialMessages([]);
                    setChatKey((prev) => prev + 1);
                  }}
                />
              )}

              {activeTab === 'memoire' && (
                <MemoryPage
                  preferences={preferences}
                  plan={plan}
                  onOpenEditModal={() => setIsOnboardingOpen(true)}
                />
              )}

              {activeTab === 'parametres' && (
                <AIParametersPage
                  parameters={{ ...aiParams, language: activeLanguage }}
                  onSaveParameters={handleSaveAIParameters}
                />
              )}
            </>
          )}
        </main>
      </div>

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        currentEmail={userEmail}
        preferences={preferences}
        currentPlan={plan}
        onSave={handleSavePreferences}
      />
    </div>
  );
}
