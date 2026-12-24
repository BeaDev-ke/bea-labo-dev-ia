import React, { useState, useEffect, useCallback } from 'react';
import { AndreaHeader } from './components/AndreaHeader';
import { AndreaSidebar, MainNavTab } from './components/AndreaSidebar';
import { AndreaChat } from './components/AndreaChat';
import { LiveProjectsWorkspace } from './components/LiveProjectsWorkspace';
import { AccountPage } from './components/AccountPage';
import { MemoryPage } from './components/MemoryPage';
import { AIParametersPage } from './components/AIParametersPage';
import { PersonnalisationHubPage } from './components/PersonnalisationHubPage';
import { OnboardingModal } from './components/OnboardingModal';
import { VitrinePage } from './components/VitrinePage';
import { UserPreferences, PlanType, AIParameters, AppLanguage, ChatMessage } from './types';
import { detectDefaultLanguage, isSupportedAppLanguage } from './utils/languageDetection';
import {
  apiFetchMe,
  apiFetchTokenQuota,
  apiLogout,
  apiUpdateProfile,
  TokenQuotaStatus,
} from './services/authClient';
import {
  DiscussionHistoryEntry,
  LiveProjectRecord,
  MontageTimelineMarker,
  deleteDiscussionHistory,
  deleteUserProject,
  duplicateUserProject,
  loadDiscussionHistory,
  loadUserProjects,
  upsertDiscussionHistory,
  upsertLiveProject,
} from './services/projectStorageService';
import { OnlineMusicTrack } from './services/musicSearchService';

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

export type HeaderItemId = 'security' | 'logout';

const DEFAULT_HEADER_ORDER: HeaderItemId[] = ['security', 'logout'];
const DEFAULT_SIDEBAR_ORDER: MainNavTab[] = ['discussion', 'projets', 'tarifs', 'memoire', 'personnalisation', 'parametres'];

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
      smartReflection: true,
      behavioralMode: 'auto',
      imageModelPreference: 'auto',
      videoModelPreference: 'auto',
      imageInferenceSteps: 9,
      guidanceScale: 4.5,
      guidanceRescale: 0.7,
      videoFrames: 49,
      enable3dRelief: false,
      pbrFinish: 'ceramic',
      maxNumView: 6,
      pbrResolution: 512,
      reliefDepth: 48,
      studioLighting: 'studio',
      inspectionMode3d: 'pbr',
      enableDreamLoop: true,
      dreamLoopPasses: 3,
      dreamLoopThreshold: 88,
      language: detectedLang,
      posture: 'Pédagogique & Détaillé',
    };
  });

  const [activeTab, setActiveTab] = useState<MainNavTab>('discussion');
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // Gestion des projets sauvegardés en direct
  const [projects, setProjects] = useState<LiveProjectRecord[]>(() =>
    typeof window !== 'undefined' && localStorage.getItem('andrea_logged_in') === 'true'
      ? loadUserProjects(localStorage.getItem('andrea_user_email') || '')
      : []
  );

  // Historique de discussion (séparé de Projets, affiché juste sous Mémoire)
  const [discussionHistory, setDiscussionHistory] = useState<DiscussionHistoryEntry[]>(() =>
    typeof window !== 'undefined'
      ? loadDiscussionHistory(localStorage.getItem('andrea_user_email') || 'guest')
      : []
  );

  const [chatKey, setChatKey] = useState(1);
  const [activeDiscussionId, setActiveDiscussionId] = useState<string>(() => `disc_${Date.now()}`);
  const [activeDiscussionInitialMessages, setActiveDiscussionInitialMessages] = useState<ChatMessage[]>([]);
  const [openAtelierOnLaunch, setOpenAtelierOnLaunch] = useState(false);
  const [openCoachOnLaunch, setOpenCoachOnLaunch] = useState(false);
  const [initialCoachSituation, setInitialCoachSituation] = useState('');
  const [initialMontageMarkers, setInitialMontageMarkers] = useState<MontageTimelineMarker[]>([]);
  const [initialMontageAudio, setInitialMontageAudio] = useState<OnlineMusicTrack | null>(null);
  const [isMontageDrawerOpen, setIsMontageDrawerOpen] = useState(false);

  const [isLayoutEditMode, setIsLayoutEditMode] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  const [workspaceConfig, setWorkspaceConfig] = useState<WorkspaceConfig>(() => loadWorkspaceConfig());
  const [pluginsState, setPluginsState] = useState<PluginsState>(() => loadPluginsState());
  const [tokenQuota, setTokenQuota] = useState<TokenQuotaStatus | null>(null);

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
        if (me.user.tokenQuota) {
          setTokenQuota(me.user.tokenQuota);
        }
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
        setTokenQuota(null);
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
    if (typeof window === 'undefined') return;
    const onQuotaEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<TokenQuotaStatus>).detail;
      if (detail && typeof detail.limit === 'number') {
        setTokenQuota(detail);
      }
    };
    window.addEventListener('andrea-token-quota-updated', onQuotaEvent);
    return () => window.removeEventListener('andrea-token-quota-updated', onQuotaEvent);
  }, []);

  useEffect(() => {
    if (isLoggedIn && activeTab === 'tarifs') {
      void apiFetchTokenQuota();
    }
  }, [isLoggedIn, activeTab]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('theme-light');
      document.documentElement.classList.add('dark');
      localStorage.setItem('andrea_theme', 'dark');
    }
  }, []);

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
      setDiscussionHistory(loadDiscussionHistory(userEmail));
    } else {
      setProjects([]);
      setDiscussionHistory(loadDiscussionHistory('guest'));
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
      profile: newPrefs.profile,
      profileType: newPrefs.profile,
      customProfile: newPrefs.customProfile,
      focusDomain: newPrefs.focusDomain,
      customFocusDomain: newPrefs.customFocusDomain,
      mainObstacle: newPrefs.mainObstacle,
      bestMoment: newPrefs.bestMoment,
      sessionDuration: newPrefs.sessionDuration,
      voiceEnabled: newPrefs.voiceEnabled,
      gender: newPrefs.gender,
      tone: newPrefs.tone,
      objective: newPrefs.objective,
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
    setTokenQuota(null);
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
      localStorage.removeItem('andrea_remembered_email');
    }
    navigateTo('/');
  };

  const handleMessagesChange = useCallback(
    (msgs: ChatMessage[]) => {
      if (msgs.length === 0) return;
      const keyEmail = isLoggedIn ? userEmail : 'guest';
      const updated = upsertDiscussionHistory(keyEmail, activeDiscussionId, msgs);
      setDiscussionHistory(updated);
    },
    [isLoggedIn, userEmail, activeDiscussionId]
  );

  const handleOpenDiscussion = (entry: DiscussionHistoryEntry) => {
    setOpenAtelierOnLaunch(false);
    setOpenCoachOnLaunch(false);
    setInitialCoachSituation('');
    setInitialMontageMarkers([]);
    setInitialMontageAudio(null);
    setIsMontageDrawerOpen(false);
    setActiveDiscussionId(entry.id);
    setActiveDiscussionInitialMessages(entry.messages || []);
    setChatKey((prev) => prev + 1);
    setActiveTab('discussion');
  };

  const handleDeleteDiscussion = (discussionId: string) => {
    const keyEmail = isLoggedIn ? userEmail : 'guest';
    const next = deleteDiscussionHistory(keyEmail, discussionId);
    setDiscussionHistory(next);
    if (discussionId === activeDiscussionId) {
      setActiveDiscussionId(`disc_${Date.now()}`);
      setActiveDiscussionInitialMessages([]);
      setChatKey((prev) => prev + 1);
    }
  };

  const handleNewChat = () => {
    setOpenAtelierOnLaunch(false);
    setOpenCoachOnLaunch(false);
    setInitialCoachSituation('');
    setInitialMontageMarkers([]);
    setInitialMontageAudio(null);
    setIsMontageDrawerOpen(false);
    setActiveDiscussionId(`disc_${Date.now()}`);
    setActiveDiscussionInitialMessages([]);
    setChatKey((prev) => prev + 1);
    setActiveTab('discussion');
  };

  const handleNewMontage = () => {
    setOpenAtelierOnLaunch(true);
    setOpenCoachOnLaunch(false);
    setInitialCoachSituation('');
    setInitialMontageMarkers([]);
    setInitialMontageAudio(null);
    setIsMontageDrawerOpen(true);
    setActiveDiscussionId(`mont_${Date.now()}`);
    setActiveDiscussionInitialMessages([]);
    setChatKey((prev) => prev + 1);
    setActiveTab('discussion');
  };

  const handleNewAccompagnement = () => {
    setOpenAtelierOnLaunch(false);
    setOpenCoachOnLaunch(true);
    setInitialCoachSituation('');
    setInitialMontageMarkers([]);
    setInitialMontageAudio(null);
    setIsMontageDrawerOpen(true);
    setActiveDiscussionId(`acc_${Date.now()}`);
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

  // Seuls les montages et les accompagnements figurent dans Projets (jamais les discussions)
  const handleLiveSaveMontage = useCallback(
    (payload: {
      title: string;
      previewText: string;
      markers: MontageTimelineMarker[];
      backgroundAudio: OnlineMusicTrack | null;
      messages: ChatMessage[];
    }) => {
      if (!isLoggedIn) return;
      const updated = upsertLiveProject(userEmail, {
        id: activeDiscussionId.startsWith('mont_') ? activeDiscussionId : `mont_${activeDiscussionId}`,
        type: 'montage',
        title: payload.title || 'Montage guidé',
        previewText: payload.previewText || `${payload.markers.length} repère(s) sur la piste`,
        montageSnapshot: {
          scenes: [],
          slides: [],
          activeSlideId: '',
          aspectRatio: '9:16',
          subtitles: [],
          activeMusicTrack: payload.backgroundAudio,
          hasInsertedMultimedia: true,
          customBgHex: '#07080A',
          markers: payload.markers,
        },
        discussionMessages: payload.messages,
      });
      setProjects(updated);
    },
    [isLoggedIn, userEmail, activeDiscussionId]
  );

  const handleLiveSaveAccompagnement = useCallback(
    (payload: {
      situation: string;
      methodName?: string;
      messages: ChatMessage[];
    }) => {
      if (!isLoggedIn || !payload.situation.trim()) return;
      const cleanTitle = payload.situation.trim().slice(0, 48);
      const updated = upsertLiveProject(userEmail, {
        id: activeDiscussionId.startsWith('acc_') ? activeDiscussionId : `acc_${activeDiscussionId}`,
        type: 'accompagnement',
        title: cleanTitle,
        previewText: payload.methodName
          ? `Accompagnement · ${payload.methodName}`
          : 'Espace de concentration personnalisé',
        accompagnementSnapshot: {
          situation: payload.situation.trim(),
          methodName: payload.methodName,
        },
        discussionMessages: payload.messages,
      });
      setProjects(updated);
    },
    [isLoggedIn, userEmail, activeDiscussionId]
  );

  const visibleProjects = projects.filter(
    (p) => p.type === 'montage' || p.type === 'accompagnement'
  );

  const handleOpenSavedProject = (project: LiveProjectRecord) => {
    if (project.type === 'montage') {
      setOpenAtelierOnLaunch(true);
      setOpenCoachOnLaunch(false);
      setInitialCoachSituation('');
      setInitialMontageMarkers(project.montageSnapshot?.markers || []);
      setInitialMontageAudio(project.montageSnapshot?.activeMusicTrack || null);
      setIsMontageDrawerOpen(true);
      setActiveDiscussionId(project.id);
      setActiveDiscussionInitialMessages(project.discussionMessages || []);
      setChatKey((prev) => prev + 1);
      setActiveTab('discussion');
      return;
    }
    if (project.type === 'accompagnement') {
      setOpenAtelierOnLaunch(false);
      setOpenCoachOnLaunch(true);
      setInitialCoachSituation(project.accompagnementSnapshot?.situation || project.title);
      setInitialMontageMarkers([]);
      setInitialMontageAudio(null);
      setIsMontageDrawerOpen(true);
      setActiveDiscussionId(project.id);
      setActiveDiscussionInitialMessages(project.discussionMessages || []);
      setChatKey((prev) => prev + 1);
      setActiveTab('discussion');
    }
  };

  // PAGE 1: Vitrine uniquement pour la première visite / connexion
  if (currentPath === '/') {
    return (
      <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--andrea-bg)] text-[var(--andrea-text)] font-sans antialiased">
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
    <div className="h-[100dvh] overflow-hidden bg-[var(--andrea-bg)] text-[var(--andrea-text)] flex flex-col font-sans antialiased">
      <AndreaHeader
        onLogout={() => void handleLogout()}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        isEditMode={isLayoutEditMode}
        onToggleEditMode={() => setIsLayoutEditMode((v) => !v)}
        onResetLayout={handleResetLayout}
        itemOrder={headerOrder}
        onReorderItems={handleReorderHeader}
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
        workspaceConfig={workspaceConfig}
        onUpdateWorkspaceConfig={handleUpdateWorkspaceConfig}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <AndreaSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            if (tab !== 'discussion') setIsMontageDrawerOpen(false);
            setActiveTab(tab);
          }}
          onNewChat={handleNewChat}
          onOpenProfile={() => setIsOnboardingOpen(true)}
          displayName={preferences.displayName}
          plan={plan}
          autoHideOnDesktop={activeTab === 'discussion' && isMontageDrawerOpen}
          isLoggedIn={isLoggedIn}
          projectCount={visibleProjects.length}
          isEditMode={isLayoutEditMode}
          navOrder={sidebarOrder}
          onReorderNav={handleReorderSidebar}
          discussionHistory={discussionHistory}
          activeDiscussionId={activeDiscussionId}
          onOpenDiscussion={handleOpenDiscussion}
          onDeleteDiscussion={handleDeleteDiscussion}
        />

        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto md:overflow-hidden overflow-x-hidden p-2 sm:p-4 bg-[var(--andrea-bg)] flex flex-col">
              {activeTab === 'discussion' && (
                <AndreaChat
                  key={chatKey}
                  userProfile={preferences.profile}
                  displayName={preferences.displayName}
                  language={activeLanguage}
                  plan={plan}
                  isLoggedIn={isLoggedIn}
                  userEmail={userEmail}
                  initialMessages={activeDiscussionInitialMessages}
                  onLiveSaveMontage={handleLiveSaveMontage}
                  onLiveSaveAccompagnement={handleLiveSaveAccompagnement}
                  workspaceConfig={workspaceConfig}
                  onUpdateWorkspaceConfig={handleUpdateWorkspaceConfig}
                  pluginsState={pluginsState}
                  onUpdatePluginsState={handleUpdatePluginsState}
                  onOpenCustomizer={() => setIsCustomizerOpen(true)}
                  initialAtelierOpen={openAtelierOnLaunch}
                  initialCoachOpen={openCoachOnLaunch}
                  initialCoachSituation={initialCoachSituation}
                  initialMontageMarkers={initialMontageMarkers}
                  initialMontageAudio={initialMontageAudio}
                  onAtelierOpenChange={setIsMontageDrawerOpen}
                  aiParams={{ ...aiParams, language: activeLanguage }}
                  onMessagesChange={handleMessagesChange}
                />
              )}

              {activeTab === 'projets' && isLoggedIn && (
                <LiveProjectsWorkspace
                  projects={visibleProjects}
                  displayName={preferences.displayName}
                  onOpenProject={handleOpenSavedProject}
                  onDeleteProject={(id) => setProjects(deleteUserProject(userEmail, id))}
                  onDuplicateProject={(id) => setProjects(duplicateUserProject(userEmail, id))}
                  onCreateMontage={handleNewMontage}
                  onCreateAccompagnement={handleNewAccompagnement}
                />
              )}

              {activeTab === 'tarifs' && (
                <AccountPage
                  currentPlan={plan}
                  chatUsed={tokenQuota?.used ?? 0}
                  chatLimit={
                    tokenQuota?.limit ??
                    (plan === 'abo' ? 10000 : plan === 'pro' || plan === 'bea' ? 12000 : 1500)
                  }
                  codeUsed={0}
                  codeLimit={0}
                  quotaPeriod={tokenQuota?.period ?? (plan === 'abo' ? 'day' : 'week')}
                  quotaPeriodLabel={tokenQuota?.periodLabel}
                  quotaResetAt={tokenQuota?.resetAt}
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

              {activeTab === 'personnalisation' && (
                <PersonnalisationHubPage
                  parameters={{ ...aiParams, language: activeLanguage }}
                  onSaveParameters={handleSaveAIParameters}
                  pluginsState={pluginsState}
                  onUpdatePluginsState={handleUpdatePluginsState}
                  userEmail={userEmail}
                />
              )}

              {activeTab === 'parametres' && (
                <AIParametersPage
                  parameters={{ ...aiParams, language: activeLanguage }}
                  onSaveParameters={handleSaveAIParameters}
                  workspaceConfig={workspaceConfig}
                  onUpdateWorkspaceConfig={handleUpdateWorkspaceConfig}
                />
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
