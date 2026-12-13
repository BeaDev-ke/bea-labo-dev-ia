import React, { useState, useEffect, useCallback } from 'react';
import { AndreaHeader } from './components/AndreaHeader';
import { AndreaSidebar, MainNavTab } from './components/AndreaSidebar';
import { AndreaChat } from './components/AndreaChat';
import { CodeWorkspacePage, ActiveCodeProject } from './components/CodeWorkspacePage';
import { LiveProjectsWorkspace } from './components/LiveProjectsWorkspace';
import { AccountPage } from './components/AccountPage';
import { MemoryPage } from './components/MemoryPage';
import { AIParametersPage } from './components/AIParametersPage';
import { OnboardingModal } from './components/OnboardingModal';
import { VitrinePage } from './components/VitrinePage';
import { UserPreferences, PlanType, AIParameters, AppTheme, AppLanguage, ChatMessage } from './types';
import { detectDefaultLanguage, isSupportedAppLanguage } from './utils/languageDetection';
import { apiFetchMe, apiLogout, apiUpdateProfile } from './services/authClient';
import {
  LiveProjectRecord,
  deleteUserProject,
  duplicateUserProject,
  loadUserProjects,
  upsertLiveProject,
} from './services/projectStorageService';

import { WorkspaceCustomizerDrawer } from './components/WorkspaceCustomizerDrawer';
import {
  DEFAULT_WORKSPACE_CONFIG,
  WorkspaceConfig,
  applyWorkspaceCssVariables,
  loadWorkspaceConfig,
  saveWorkspaceConfig,
} from './services/workspaceConfigService';
import {
  PluginsState,
  loadPluginsState,
  savePluginsState,
} from './services/pluginsService';

export type HeaderItemId = 'security' | 'theme' | 'logout';

const DEFAULT_HEADER_ORDER: HeaderItemId[] = ['security', 'theme', 'logout'];
const DEFAULT_SIDEBAR_ORDER: MainNavTab[] = ['discussion', 'projets', 'tarifs', 'memoire', 'parametres'];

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
  const [openAtelierOnLaunch, setOpenAtelierOnLaunch] = useState(false);
  const [isMontageDrawerOpen, setIsMontageDrawerOpen] = useState(false);

  const [isLayoutEditMode, setIsLayoutEditMode] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  const [workspaceConfig, setWorkspaceConfig] = useState<WorkspaceConfig>(() => loadWorkspaceConfig());
  const [pluginsState, setPluginsState] = useState<PluginsState>(() => loadPluginsState());

  const [headerOrder, setHeaderOrder] = useState<HeaderItemId[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('andrea_header_order_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as HeaderItemId[];
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((id) => DEFAULT_HEADER_ORDER.includes(id));
            const missing = DEFAULT_HEADER_ORDER.filter((id) => !valid.includes(id));
            return [...valid, ...missing];
          }
        }
      } catch {}
    }
    return DEFAULT_HEADER_ORDER;
  });
  const [sidebarOrder, setSidebarOrder] = useState<MainNavTab[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('andrea_sidebar_order_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as MainNavTab[];
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((id) => DEFAULT_SIDEBAR_ORDER.includes(id));
            const missing = DEFAULT_SIDEBAR_ORDER.filter((id) => !valid.includes(id));
            return [...valid, ...missing];
          }
        }
      } catch {}
    }
    return DEFAULT_SIDEBAR_ORDER;
  });

  const activeLanguage: AppLanguage = aiParams.language || preferences.language || detectDefaultLanguage();

  // Vérification autoritaire de session côté serveur (cookie HttpOnly) au chargement
  useEffect(() => {
    let active = true;
    (async () => {
      const me = await apiFetchMe();
      if (!active) return;
      if (me.ok && me.user) {
        setIsLoggedIn(true);
        setUserEmail(me.user.email);
        setPlan(me.user.plan || 'free');
        if (typeof window !== 'undefined') {
          localStorage.setItem('andrea_user_email', me.user.email);
          localStorage.setItem('andrea_plan', me.user.plan || 'free');
          localStorage.setItem('andrea_logged_in', 'true');
        }
        if (me.user.prefs?.displayName) {
          setPreferences((prev) => ({
            ...prev,
            displayName: me.user?.prefs?.displayName || prev.displayName,
            profile: (me.user?.prefs?.profileType as UserPreferences['profile']) || prev.profile,
          }));
        }
      } else {
        setIsLoggedIn(false);
        setUserEmail('');
        setPlan('free');
        if (typeof window !== 'undefined') {
          localStorage.setItem('andrea_logged_in', 'false');
          localStorage.setItem('andrea_plan', 'free');
          localStorage.removeItem('andrea_user_email');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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
    applyWorkspaceCssVariables(workspaceConfig);
  }, [workspaceConfig]);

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

  const handleReorderHeader = (next: HeaderItemId[]) => {
    setHeaderOrder(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_header_order_v1', JSON.stringify(next));
    }
  };

  const handleReorderSidebar = (next: MainNavTab[]) => {
    setSidebarOrder(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_sidebar_order_v1', JSON.stringify(next));
    }
  };

  const handleUpdateWorkspaceConfig = useCallback((next: WorkspaceConfig) => {
    const saved = saveWorkspaceConfig(next);
    setWorkspaceConfig(saved);
  }, []);

  const handleUpdatePluginsState = useCallback((next: PluginsState) => {
    const saved = savePluginsState(next);
    setPluginsState(saved);
  }, []);

  const handleResetLayout = () => {
    handleReorderHeader(DEFAULT_HEADER_ORDER);
    handleReorderSidebar(DEFAULT_SIDEBAR_ORDER);
    handleUpdateWorkspaceConfig(DEFAULT_WORKSPACE_CONFIG);
  };

  const navigateTo = (path: string, tab?: MainNavTab) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    if (tab) {
      setActiveCodeProject(null);
      setActiveTab(tab);
    }
  };

  const handleSavePreferences = (email: string, newPrefs: UserPreferences, serverVerifiedPlan: PlanType) => {
    setUserEmail(email);
    setPreferences(newPrefs);
    setPlan(serverVerifiedPlan);
    setIsLoggedIn(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_user_email', email);
      localStorage.setItem('andrea_preferences', JSON.stringify(newPrefs));
      localStorage.setItem('andrea_plan', serverVerifiedPlan);
      localStorage.setItem('andrea_logged_in', 'true');
      localStorage.setItem('andrea_has_visited', 'true');
    }
    void apiUpdateProfile({
      displayName: newPrefs.displayName,
      profileType: newPrefs.profile,
      language: newPrefs.language,
    });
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
      void apiUpdateProfile({ language: params.language });
    }
  };

  const handleLogout = async () => {
    await apiLogout();
    setIsLoggedIn(false);
    setUserEmail('');
    setPlan('free');
    setPreferences({
      displayName: '',
      profile: 'createur',
      tone: 'expert',
      objective: 'Avancer concrètement chaque jour sur mes projets',
      language: activeLanguage,
    });
    if (typeof window !== 'undefined') {
      localStorage.setItem('andrea_logged_in', 'false');
      localStorage.setItem('andrea_plan', 'free');
      localStorage.removeItem('andrea_user_email');
      localStorage.removeItem('andrea_preferences');
      if (localStorage.getItem('andrea_remember_me') !== 'true') {
        localStorage.removeItem('andrea_remembered_email');
      }
    }
    navigateTo('/');
  };

  const handleNewChat = () => {
    setActiveCodeProject(null);
    setOpenAtelierOnLaunch(false);
    setIsMontageDrawerOpen(false);
    setActiveDiscussionId(`disc_${Date.now()}`);
    setActiveDiscussionInitialMessages([]);
    setChatKey((prev) => prev + 1);
    setActiveTab('discussion');
  };

  const handleNewMontage = () => {
    setActiveCodeProject(null);
    setOpenAtelierOnLaunch(true);
    setIsMontageDrawerOpen(true);
    setActiveDiscussionId(`disc_${Date.now()}`);
    setActiveDiscussionInitialMessages([]);
    setChatKey((prev) => prev + 1);
    setActiveTab('discussion');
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
    if (project.type === 'montage') {
      setActiveCodeProject(null);
      setOpenAtelierOnLaunch(true);
      setIsMontageDrawerOpen(true);
      setActiveDiscussionId(project.id);
      setActiveDiscussionInitialMessages(project.discussionMessages || []);
      setChatKey((prev) => prev + 1);
      setActiveTab('discussion');
      return;
    }
    if (project.type === 'code' && project.codeProject) {
      setActiveCodeProject(project.codeProject);
      return;
    }
    if (project.type === 'discussion') {
      setActiveCodeProject(null);
      setOpenAtelierOnLaunch(false);
      setIsMontageDrawerOpen(false);
      setActiveDiscussionId(project.id);
      setActiveDiscussionInitialMessages(project.discussionMessages || []);
      setChatKey((prev) => prev + 1);
      setActiveTab('discussion');
    }
  };

  // PAGE 1: Vitrine uniquement pour la première visite / connexion
  if (currentPath === '/') {
    return (
      <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#0d091e] text-slate-100 font-sans antialiased selection:bg-[#5A33FF] selection:text-white">
        <VitrinePage
          onLogin={(email, newPrefs, newPlan) => {
            handleSavePreferences(email, newPrefs || preferences, newPlan || plan);
            navigateTo('/portail-dev', 'discussion');
          }}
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
        onLogout={() => void handleLogout()}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        theme={theme}
        onToggleTheme={toggleTheme}
        isEditMode={isLayoutEditMode}
        onToggleEditMode={() => setIsLayoutEditMode((v) => !v)}
        onResetLayout={handleResetLayout}
        itemOrder={headerOrder}
        onReorderItems={handleReorderHeader}
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <AndreaSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveCodeProject(null);
            if (tab !== 'discussion') setIsMontageDrawerOpen(false);
            setActiveTab(tab);
          }}
          onNewChat={handleNewChat}
          onOpenProfile={() => setIsOnboardingOpen(true)}
          displayName={preferences.displayName}
          plan={plan}
          autoHideOnDesktop={activeTab === 'discussion' && isMontageDrawerOpen && !activeCodeProject}
          isLoggedIn={isLoggedIn}
          projectCount={projects.length}
          isEditMode={isLayoutEditMode}
          navOrder={sidebarOrder}
          onReorderNav={handleReorderSidebar}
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
                  workspaceConfig={workspaceConfig}
                  onUpdateWorkspaceConfig={handleUpdateWorkspaceConfig}
                  pluginsState={pluginsState}
                  onUpdatePluginsState={handleUpdatePluginsState}
                  onOpenCustomizer={() => setIsCustomizerOpen(true)}
                  initialAtelierOpen={openAtelierOnLaunch}
                  onAtelierOpenChange={setIsMontageDrawerOpen}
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
                  pluginsState={pluginsState}
                  onUpdatePluginsState={handleUpdatePluginsState}
                  workspaceConfig={workspaceConfig}
                  onUpdateWorkspaceConfig={handleUpdateWorkspaceConfig}
                  userEmail={userEmail}
                />
              )}
            </>
          )}
        </main>
      </div>

      <WorkspaceCustomizerDrawer
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        config={workspaceConfig}
        onChangeConfig={handleUpdateWorkspaceConfig}
        onResetAllLayout={handleResetLayout}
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
