import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  User,
  RefreshCw,
  Download,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  Trash2,
  Play,
  Paperclip,
  Share2,
  Mic,
  Edit2,
  Film,
  Image as ImageIcon,
  X,
  Zap,
  Lightbulb,
  Calendar,
  Plus,
  Check,
  ChevronRight,
  Globe,
  ExternalLink,
  Music,
  Layers,
  Wand2,
  Compass,
} from 'lucide-react';
import { AIParameters, AspectRatio, ChatMessage, OpuscarStyleId, AppLanguage, ClipTransitionType, PlanType, VideoMusicAnalysisResult } from '../types';
import {
  generateImageZImageTurbo,
  generateTalkingAvatar,
} from '../services/videoService';
import { generateVoice, generateWhisperSubtitles } from '../services/voiceService';
import { runOpuscarSkill, runResearchSkill } from '../services/andreaSkillsService';
import { sendOpenRouterChat } from '../services/openRouterService';
import {
  AndreaConversationStyle,
  buildProfessorResponse,
  executeInternalPhotoTextSkill,
} from '../services/andreaProfessorEngine';
import {
  enhanceImageQualityHD,
  removeImageBackgroundAI,
} from '../services/videoCompositorService';
import {
  CHAT_MONTAGE_TEMPLATES,
  ChatMontageTemplate,
  OrderedChatMediaItem,
  StagedAudioCue,
  StagedTimedEffect,
  assembleDraggedFilesVideo,
  buildInteractiveAnimatedVisual,
  createVideoFromScratchWithZImage,
} from '../services/chatMontageDirector';
import { runVideoMusicReverseEngineering } from '../services/videoMusicAnalyzerService';
import { OnlineMusicTrack, searchOnlineMusic } from '../services/musicSearchService';
import {
  DailyPsychTip,
  STUDENT_COGNITIVE_METHODS,
  StudyCourseInput,
  StudyPlanRow,
  fetchFreshPsychTip,
  generateStudentStudyPlan,
  getDailyPsychologyTip,
  getNextCatalogPsychTip,
  getTodayIsoDate,
  loadCachedFreshTip,
  loadStudentCourses,
  loadStudentStudyPlan,
  saveStudentCourses,
  saveStudentStudyPlan,
} from '../services/andreaHintsService';
import { andreaVoice } from '../utils/speech';
import { VideoPlayer916 } from './VideoPlayer916';
import { VideoStyleCarousel } from './VideoStyleCarousel';
import { ContextualIdeaCards, FullscreenSpaceSeed } from './ContextualIdeaCards';
import { DedicatedSpaceModal, ExpandedSpaceKind } from './DedicatedSpaceModal';
import {
  ContextualIdeaKind,
  analyzeSafetyInput,
  detectContextualIdeaKind,
  filterAndreaOutput,
} from '../services/andreaSafetyService';
import { AnimatedVisualCard } from './AnimatedVisualCard';
import { VideoMusicAnalysisCard } from './VideoMusicAnalysisCard';
import { MontageTimelinePane } from './MontageTimelinePane';
import { AccompagnementPage } from './AccompagnementPage';
import { MontageTimelineMarker } from '../services/projectStorageService';
import {
  isMontageEditIntent,
  parseMontageMarkersFromRequest,
} from '../services/montageRequestParser';
import {
  buildBehavioralOfferReply,
  detectBehavioralCoachingIntent,
} from '../services/behavioralCoachHelper';
import { detectAiWritingSigns, humanizeText } from '../services/textHumanizer';
import {
  WorkspaceConfig,
  interpretChameleonWorkspaceCommand,
} from '../services/workspaceConfigService';
import {
  PluginsState,
  findMatchingRoutineToRun,
  getAspectRatioForExportKit,
  parseCustomRoutineCommand,
  runMontageAccessibilityAudit,
} from '../services/pluginsService';

interface AndreaChatProps {
  userProfile?: string;
  displayName?: string;
  language?: AppLanguage;
  plan?: PlanType;
  isLoggedIn?: boolean;
  userEmail?: string;
  initialMessages?: ChatMessage[];
  onLiveSaveMontage?: (payload: {
    title: string;
    previewText: string;
    markers: MontageTimelineMarker[];
    backgroundAudio: OnlineMusicTrack | null;
    messages: ChatMessage[];
  }) => void;
  onLiveSaveAccompagnement?: (payload: {
    situation: string;
    methodName?: string;
    messages: ChatMessage[];
  }) => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
  pluginsState?: PluginsState;
  onUpdatePluginsState?: (next: PluginsState) => void;
  onOpenPlugins?: () => void;
  onOpenCustomizer?: () => void;
  initialAtelierOpen?: boolean;
  initialCoachOpen?: boolean;
  initialCoachSituation?: string;
  initialMontageMarkers?: MontageTimelineMarker[];
  initialMontageAudio?: OnlineMusicTrack | null;
  onAtelierOpenChange?: (isOpen: boolean) => void;
  aiParams?: AIParameters;
  onMessagesChange?: (messages: ChatMessage[]) => void;
}

export const STARTER_CARDS: Record<string, string[]> = {
  entreprise: [
    'Comprendre comment structurer la délégation et les priorités',
    'Mettre en place une routine d’équipe claire et autonome',
    'Analyser une décision stratégique complexe en profondeur',
  ],
  independant: [
    'Comprendre les leviers psychologiques de la prospection client',
    'Valoriser mon offre et défendre mes tarifs avec sérénité',
    'Construire un rythme de travail régulier et soutenable',
  ],
  createur: [
    'Comprendre la psychologie de rétention sur les vidéos 9:16',
    'Analyser pourquoi une musique ou une vidéo capte l’attention',
    'Créer un montage rythmé avec modèles illustrés & visuels IA',
  ],
  etudiant: [
    'Comprendre comment mémoriser un cours complexe durablement',
    'Organiser mes révisions sans surcharge cognitive',
    'Expliquer une notion difficile étape par étape',
  ],
  salarie: [
    'Clarifier mes priorités et reprendre la main sur mon agenda',
    'Préparer un échange stratégique avec ma direction',
    'Définir une trajectoire d’évolution professionnelle solide',
  ],
  recherche_emploi: [
    'Valoriser mon parcours et mes compétences en entretien',
    'Cibler les meilleures opportunités avec méthode',
    'Structurer un discours clair sur ma valeur ajoutée',
  ],
  parent: [
    'Harmoniser mes projets personnels et mon organisation familiale',
    'Créer des blocs de temps dédiés à mes priorités',
    'Installer des routines quotidiennes calmes et efficaces',
  ],
  enseignant: [
    'Concevoir une séquence pédagogique captivante et interactive',
    'Déconstruire une notion complexe avec des analogies simples',
    'Renforcer l’ancrage mémoriel des élèves en classe',
  ],
  autre: [
    'Clarifier un projet et comprendre ses mécanismes clés',
    'Donne-moi des idées de jeu ou de concepts créatifs',
    'Construire une progression durable au quotidien',
  ],
};

export const AndreaChat: React.FC<AndreaChatProps> = ({
  userProfile = 'createur',
  displayName = 'Utilisateur',
  language = 'fr',
  plan = 'free',
  isLoggedIn = false,
  userEmail = '',
  initialMessages = [],
  onLiveSaveMontage,
  onLiveSaveAccompagnement,
  workspaceConfig,
  onUpdateWorkspaceConfig,
  pluginsState,
  onUpdatePluginsState,
  initialAtelierOpen = false,
  initialCoachOpen = false,
  initialCoachSituation = '',
  initialMontageMarkers = [],
  initialMontageAudio = null,
  onAtelierOpenChange,
  aiParams,
  onMessagesChange,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputPrompt, setInputPrompt] = useState('');
  const [modelChoice, setModelChoice] = useState<'rapide' | 'puissant'>('puissant');
  const [conversationStyle, setConversationStyle] = useState<AndreaConversationStyle>('professeur');
  const [isGenerating, setIsGenerating] = useState(false);
  const [liveQueueStatus, setLiveQueueStatus] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [showPlusPopover, setShowPlusPopover] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [handsFreeMode, setHandsFreeMode] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fenêtre de montage guidé ouverte à DROITE sur demande naturelle ou glisser-déposer
  const [isAtelierOpen, setIsAtelierOpen] = useState(initialAtelierOpen);
  const [isMontageFullscreen, setIsMontageFullscreen] = useState(false);
  const [montageMarkers, setMontageMarkers] = useState<MontageTimelineMarker[]>(initialMontageMarkers);
  const [backgroundAudioTrack, setBackgroundAudioTrack] = useState<OnlineMusicTrack | null>(initialMontageAudio);
  const [audioVolume, setAudioVolume] = useState<number>(0.65);

  // Espace Accompagnement fusionné à droite
  const [isCoachPanelOpen, setIsCoachPanelOpen] = useState(initialCoachOpen);
  const [isCoachFullscreen, setIsCoachFullscreen] = useState(false);
  const [coachSituation, setCoachSituation] = useState(initialCoachSituation);
  const [coachSituationVersion, setCoachSituationVersion] = useState(initialCoachSituation ? 1 : 0);

  // Espaces dédiés plein écran (Studio visuel / Espace rédaction)
  const [dedicatedSpace, setDedicatedSpace] = useState<{
    kind: ExpandedSpaceKind;
    prompt?: string;
    text?: string;
  } | null>(null);

  const [orderedFiles, setOrderedFiles] = useState<OrderedChatMediaItem[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<ChatMontageTemplate | null>(null);
  const [selectedBiasId, setSelectedBiasId] = useState<string>('curiosite');
  const [atelierAspectRatio, setAtelierAspectRatio] = useState<AspectRatio>('9:16');
  const [stagedAudioCues, setStagedAudioCues] = useState<StagedAudioCue[]>([]);
  const [stagedTimedEffects, setStagedTimedEffects] = useState<StagedTimedEffect[]>([]);
  const [isComposerDragOver, setIsComposerDragOver] = useState(false);
  const rawMediaFilesRef = useRef<Record<string, File>>({});

  const persistMontageProject = (
    nextMarkers: MontageTimelineMarker[],
    nextAudio: OnlineMusicTrack | null,
    nextMsgs: ChatMessage[] = messages,
    nextTitle?: string
  ) => {
    if (!isLoggedIn || !onLiveSaveMontage) return;
    const firstMediaName = orderedFiles[0]?.name?.replace(/\.\w+$/, '');
    const title =
      nextTitle ||
      firstMediaName ||
      nextMsgs.find((m) => m.sender === 'user')?.text.trim().slice(0, 44) ||
      'Montage guidé';
    const preview =
      nextMarkers.length > 0
        ? nextMarkers.map((mk) => mk.label).slice(0, 2).join(' · ')
        : nextAudio
        ? `Son de fond : ${nextAudio.title}`
        : `${orderedFiles.length} média(s) importé(s)`;
    onLiveSaveMontage({
      title,
      previewText: preview,
      markers: nextMarkers,
      backgroundAudio: nextAudio,
      messages: nextMsgs,
    });
  };

  const handleAddOrderedFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const mediaOnly = incoming.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
    const audioFiles = incoming.filter((f) => f.type.startsWith('audio/'));
    const otherDocs = incoming.filter(
      (f) => !f.type.startsWith('image/') && !f.type.startsWith('video/') && !f.type.startsWith('audio/')
    );
    if (audioFiles[0]) {
      const uploadedTrack: OnlineMusicTrack = {
        id: `up_${Date.now()}`,
        title: audioFiles[0].name.replace(/\.\w+$/, ''),
        artist: 'Fichier importé',
        category: 'Musiques',
        duration: 30,
        previewUrl: URL.createObjectURL(audioFiles[0]),
        freq: 260,
      };
      setBackgroundAudioTrack(uploadedTrack);
      setMontageMarkers((prev) => {
        const filtered = prev.filter((m) => m.effectKind !== 'audio');
        const next: MontageTimelineMarker[] = [
          ...filtered,
          {
            id: `mk_au_${Date.now()}`,
            atSec: 0,
            endSec: 45,
            label: `${uploadedTrack.title} (fond sonore)`,
            effectKind: 'audio',
          },
        ];
        persistMontageProject(next, uploadedTrack, messages);
        return next;
      });
      setIsCoachPanelOpen(false);
      setIsAtelierOpen(true);
    } else if (otherDocs[0]) {
      setAttachedFile(otherDocs[0]);
    }
    if (mediaOnly.length === 0) return;

    setOrderedFiles((prev) => {
      const baseLen = prev.length;
      const defaultTrans: ClipTransitionType = selectedTemplate?.transitionPattern[0] || 'fade';
      const created: OrderedChatMediaItem[] = mediaOnly.map((file, idx) => {
        const id = `ord_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
        rawMediaFilesRef.current[id] = file;
        return {
          id,
          orderIndex: baseLen + idx + 1,
          name: file.name,
          kind: file.type.startsWith('video/') ? 'video' : 'image',
          mediaUrl: URL.createObjectURL(file),
          duration: selectedTemplate?.defaultDurationPerClip || (file.type.startsWith('video/') ? 10.0 : 3.0),
          transitionToNext: defaultTrans,
        };
      });
      return [...prev, ...created];
    });
    setIsCoachPanelOpen(false);
    setIsCoachFullscreen(false);
    setIsAtelierOpen(true);
    persistMontageProject(montageMarkers, backgroundAudioTrack, messages, mediaOnly[0]?.name?.replace(/\.\w+$/, ''));
  };

  const handleUpdateOrderedFile = (id: string, patch: Partial<OrderedChatMediaItem>) => {
    setOrderedFiles((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleMoveOrderedFile = (id: string, dir: -1 | 1) => {
    setOrderedFiles((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx < 0) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((it, i) => ({ ...it, orderIndex: i + 1 }));
    });
  };

  const handleRemoveOrderedFile = (id: string) => {
    setOrderedFiles((prev) =>
      prev.filter((i) => i.id !== id).map((it, i) => ({ ...it, orderIndex: i + 1 }))
    );
  };

  // Case Indice (Lampe) + Planning de révisions éditable pour Étudiants
  const [showHintBanner, setShowHintBanner] = useState(true);
  const [studentMethodIdx, setStudentMethodIdx] = useState(0);
  const [isRevisionPlannerOpen, setIsRevisionPlannerOpen] = useState(false);
  const userStorageKey = userEmail || displayName || 'member';
  const [studyCourses, setStudyCourses] = useState<StudyCourseInput[]>(() =>
    loadStudentCourses(userStorageKey)
  );
  const [studyHoursPerDay, setStudyHoursPerDay] = useState<number>(3);
  const [studyPreferredSlot, setStudyPreferredSlot] = useState<'Matin' | 'Après-midi' | 'Soir' | 'Mixte'>('Mixte');
  const [studyPlanRows, setStudyPlanRows] = useState<StudyPlanRow[]>(() =>
    loadStudentStudyPlan(userStorageKey)
  );

  const isStudentRole = userProfile === 'etudiant';
  const todayDateStr = getTodayIsoDate();
  const [dailyPsychTip, setDailyPsychTip] = useState<DailyPsychTip>(
    () => loadCachedFreshTip(userProfile, todayDateStr) || getDailyPsychologyTip(userProfile, todayDateStr, language)
  );
  const [isRefreshingTip, setIsRefreshingTip] = useState(false);
  const seenTipTitlesRef = useRef<string[]>([dailyPsychTip.title]);

  useEffect(() => {
    const cached = loadCachedFreshTip(userProfile, todayDateStr);
    if (cached) {
      setDailyPsychTip(cached);
      return;
    }
    let cancelled = false;
    setDailyPsychTip(getDailyPsychologyTip(userProfile, todayDateStr, language));
    void fetchFreshPsychTip(userProfile, language, seenTipTitlesRef.current).then((fresh) => {
      if (!cancelled && fresh) {
        seenTipTitlesRef.current = [...seenTipTitlesRef.current.slice(-12), fresh.title];
        setDailyPsychTip(fresh);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userProfile, todayDateStr, language]);

  const handleRefreshDailyTip = async () => {
    if (isRefreshingTip) return;
    setIsRefreshingTip(true);
    const fresh = await fetchFreshPsychTip(userProfile, language, seenTipTitlesRef.current);
    if (fresh) {
      seenTipTitlesRef.current = [...seenTipTitlesRef.current.slice(-12), fresh.title];
      setDailyPsychTip(fresh);
    } else {
      const nextFallback = getNextCatalogPsychTip(userProfile, dailyPsychTip.id);
      seenTipTitlesRef.current = [...seenTipTitlesRef.current.slice(-12), nextFallback.title];
      setDailyPsychTip(nextFallback);
    }
    setIsRefreshingTip(false);
  };

  const activeStudentMethod = STUDENT_COGNITIVE_METHODS[studentMethodIdx % STUDENT_COGNITIVE_METHODS.length];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isGenerating]);

  useEffect(() => {
    onAtelierOpenChange?.(isAtelierOpen || isCoachPanelOpen);
  }, [isAtelierOpen, isCoachPanelOpen, onAtelierOpenChange]);

  useEffect(() => {
    if (messages.length > 0) {
      onMessagesChange?.(messages);
    }
  }, [messages, onMessagesChange]);

  // Helper de mise à jour par consigne naturelle dans la fenêtre de montage
  const applyMontageNaturalLanguageEdit = (
    instructionText: string,
    baseMessages: ChatMessage[]
  ): {
    summaryLine: string;
    nextMarkers: MontageTimelineMarker[];
    nextAudio: OnlineMusicTrack | null;
  } => {
    const parsed = parseMontageMarkersFromRequest(instructionText, 45);
    let nextMarkers = [...montageMarkers];
    let nextAudio = backgroundAudioTrack;

    if (parsed.removeFilter === 'all') {
      nextMarkers = [];
      nextAudio = null;
    } else if (parsed.removeFilter) {
      nextMarkers = nextMarkers.filter((m) => m.effectKind !== parsed.removeFilter);
      if (parsed.removeFilter === 'audio') nextAudio = null;
    }

    if (parsed.matchedAudio) {
      nextAudio = parsed.matchedAudio;
      nextMarkers = nextMarkers.filter((m) => m.effectKind !== 'audio');
    }

    if (parsed.markersToAdd.length > 0) {
      nextMarkers = [...nextMarkers, ...parsed.markersToAdd];
    }

    setMontageMarkers(nextMarkers);
    setBackgroundAudioTrack(nextAudio);
    setIsCoachPanelOpen(false);
    setIsCoachFullscreen(false);
    setIsAtelierOpen(true);
    persistMontageProject(nextMarkers, nextAudio, baseMessages);

    return { summaryLine: parsed.summaryLine, nextMarkers, nextAudio };
  };

  // Persistance automatique des cours et du planning éditable de l'étudiant
  useEffect(() => {
    saveStudentCourses(userStorageKey, studyCourses);
  }, [userStorageKey, studyCourses]);

  useEffect(() => {
    saveStudentStudyPlan(userStorageKey, studyPlanRows);
  }, [userStorageKey, studyPlanRows]);

  useEffect(() => {
    return () => {
      andreaVoice.stopHandsFreeListener();
    };
  }, []);

  const EN_STARTERS: Record<string, string[]> = {
    entreprise: [
      'How to structure delegation and clear weekly priorities',
      'Build an autonomous and transparent team routine',
      'Break down a complex strategic decision step by step',
    ],
    independant: [
      'Behavioral psychology levers for client prospecting',
      'Frame your pricing clearly and defend your value',
      'Design a sustainable daily execution rhythm',
    ],
    createur: [
      'Retention psychology for high-performing 9:16 videos',
      'Analyze why a music track or viral video holds attention',
      'Create a rhythmic edit with illustrated templates & AI visuals',
    ],
    etudiant: [
      'How to retain complex coursework using cognitive science',
      'Organize my study schedule without mental overload',
      'Explain a difficult concept step by step',
    ],
    developpeur: [
      'Analyze the rhythm and structure of a visual story',
      'Break down a complex technical concept step by step',
      'Create a dynamic animated visual for a presentation',
    ],
  };

  const profileKey = STARTER_CARDS[userProfile] ? userProfile : 'createur';
  const starters =
    language === 'en' && EN_STARTERS[profileKey]
      ? EN_STARTERS[profileKey]
      : STARTER_CARDS[profileKey];

  const appendMessagesAndFocusLast = (newMsgs: ChatMessage[]) => {
    setMessages((prev) => [...prev, ...newMsgs]);
  };

  const handleSendMessage = async (
    customPrompt?: string,
    overrideMode?: 'video_or_assemble' | 'animated_visual'
  ) => {
    const rawText = (customPrompt ?? inputPrompt).trim();
    const hasStagedCreation =
      orderedFiles.length > 0 ||
      stagedAudioCues.length > 0 ||
      stagedTimedEffects.length > 0 ||
      Boolean(overrideMode);

    if ((!rawText && !hasStagedCreation) || isGenerating) return;

    const textToSend =
      rawText ||
      (overrideMode === 'animated_visual'
        ? `Crée un visuel animé interactif captivant${selectedTemplate ? ` dans le style ${selectedTemplate.name}` : ''}`
        : orderedFiles.length > 0
        ? `Assemble mes ${orderedFiles.length} fichiers dans leur ordre exact${selectedTemplate ? ` avec le modèle ${selectedTemplate.name}` : ''}`
        : selectedTemplate?.autoPromptTemplate ||
          'Crée une vidéo complète de zéro avec scènes IA et un biais d’attention comportemental');

    const matchedRoutine =
      pluginsState && !overrideMode ? findMatchingRoutineToRun(textToSend, pluginsState) : null;
    const effectiveText = matchedRoutine ? `${matchedRoutine.stepsCommand} (${textToSend})` : textToSend;

    const currentFile = attachedFile;
    const summaryLabel =
      orderedFiles.length > 0
        ? `${orderedFiles.length} média(s) ordonné(s)`
        : currentFile?.name;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: Date.now(),
      attachmentName: summaryLabel,
    };

    const historySnapshot = [...messages, userMsg];
    appendMessagesAndFocusLast([userMsg]);
    if (!customPrompt) setInputPrompt('');
    setAttachedFile(null);
    setShowPlusPopover(false);

    // 0. Filtres de sécurité d'Andrea (avant toute action, recherche ou génération)
    const safety = analyzeSafetyInput(textToSend);
    if (!safety.allowed) {
      appendMessagesAndFocusLast([
        {
          id: `andrea_safe_${Date.now()}`,
          sender: 'andrea',
          text: safety.replyMessage,
          safetyNotice:
            safety.helpContacts.length > 0
              ? {
                  category: safety.category,
                  helpContacts: safety.helpContacts,
                }
              : { category: safety.category },
          timestamp: Date.now(),
        },
      ]);
      return;
    }

    const safetyNoticeForReply =
      safety.hasPii || safety.prudentNote
        ? {
            category: safety.category,
            warning: safety.hasPii ? safety.piiWarning : safety.prudentNote,
          }
        : undefined;

    const hasDroppedVideoOrAudio = Boolean(
      (currentFile && (currentFile.type.startsWith('video/') || currentFile.type.startsWith('audio/'))) ||
      orderedFiles.some((f) => f.kind === 'video') ||
      stagedAudioCues.length > 0
    );

    // 1. Création directe d'une compétence / routine sur-mesure via message
    const parsedRoutine = parseCustomRoutineCommand(textToSend);
    if (parsedRoutine.isCreateCommand && parsedRoutine.name && parsedRoutine.stepsCommand && pluginsState && onUpdatePluginsState) {
      const createdRoutine = {
        id: `routine_${Date.now()}`,
        name: parsedRoutine.name,
        description: parsedRoutine.stepsCommand.slice(0, 90),
        stepsCommand: parsedRoutine.stepsCommand,
        enabled: true,
        createdAt: Date.now(),
      };
      onUpdatePluginsState({
        ...pluginsState,
        customRoutines: [createdRoutine, ...pluginsState.customRoutines],
      });
      appendMessagesAndFocusLast([
        {
          id: `andrea_routine_${Date.now()}`,
          sender: 'andrea',
          text: `Nouvelle compétence sur-mesure enregistrée : **${createdRoutine.name}**.\nTu peux maintenant l’exécuter en un clic depuis le menu **Plug-ins** ou en écrivant simplement « Lance la routine ${createdRoutine.name} ».`,
          timestamp: Date.now(),
        },
      ]);
      return;
    }

    // 2. Mode Caméléon : Andrea adapte en direct la disposition de l'espace de travail
    if (workspaceConfig && onUpdateWorkspaceConfig && !overrideMode && orderedFiles.length === 0) {
      const chameleon = interpretChameleonWorkspaceCommand(textToSend, workspaceConfig);
      if (chameleon.matched) {
        onUpdateWorkspaceConfig(chameleon.nextConfig);
        if (chameleon.suggestedAspectRatio) {
          setAtelierAspectRatio(chameleon.suggestedAspectRatio);
        }
        appendMessagesAndFocusLast([
          {
            id: `andrea_cam_${Date.now()}`,
            sender: 'andrea',
            text: chameleon.summary,
            timestamp: Date.now(),
          },
        ]);
        return;
      }
    }

    setIsGenerating(true);

    const lower = effectiveText.toLowerCase();

    // Un verbe explicite de création en début de phrase ou devant un média prime toujours sur isExplainIntent
    const GEN_VERB = '(génère|genere|générer|generer|crée|cree|créer|creer|fais|faire|produis|produire|réalise|realise|anime|animer|monte|monter|create|make|generate|build)';
    const asksToMake = (nouns: string) =>
      new RegExp(`\\b${GEN_VERB}\\b[^.!?\\n]{0,40}\\b(${nouns})`, 'i').test(lower);
    const hasExplicitVideoAsk =
      asksToMake('vidéo|video|vidéos|videos|reel|reels|short|shorts|clip|clips') ||
      /\b(nouvelle vidéo|une vidéo sur|une video sur|vidéo à propos|video about)\b/i.test(lower);

    // Questions / demandes d'explication : toujours une vraie réponse écrite, jamais une génération média
    const isExplainIntent =
      !hasExplicitVideoAsk &&
      (/^(comment|pourquoi|qu'est|qu’est|quel|quelle|quels|quelles|c'est quoi|explique|expliquer|peux-tu|peux tu|pourrais-tu|aide-moi|aide moi|donne-moi des (idées|conseils)|comprendre)/.test(lower.trim()) ||
        /(comprendre|psychologie|rétention|retention|stratégie|strategie|conseil|idées? de|script|pourquoi|comment )/.test(lower));

    const isIllustrateRequest =
      !isExplainIntent &&
      (lower.includes('illustrer') ||
        lower.includes('illustration animée') ||
        lower.includes('mini-film') ||
        lower.includes('film animé') ||
        lower.includes('schéma animé') ||
        asksToMake('croquis'));

    const isRemoveBgRequest =
      lower.includes('arrière-plan') ||
      lower.includes('arriere-plan') ||
      lower.includes('arriere plan') ||
      lower.includes('enlève le fond') ||
      lower.includes('enleve le fond') ||
      lower.includes('supprimer le fond') ||
      lower.includes('détoure') ||
      lower.includes('detoure');

    const isEnhanceQualityRequest =
      lower.includes('améliorer la qualité') ||
      lower.includes('ameliorer la qualite') ||
      lower.includes('améliore la qualité') ||
      lower.includes('ameliore la qualite') ||
      lower.includes('upscale') ||
      lower.includes('plus net') ||
      lower.includes('haute résolution');

    const isPhotoTextSkillRequest =
      !isRemoveBgRequest &&
      !isEnhanceQualityRequest &&
      (lower.includes('effacer le texte') ||
        lower.includes('gomme texte') ||
        lower.includes('gommer le texte') ||
        lower.includes('remplacer le texte') ||
        lower.includes('texte courbé') ||
        lower.includes('texte sur photo') ||
        lower.includes('retouche photo') ||
        lower.includes('retoucher la photo') ||
        lower.includes('retoucher cette image'));

    const isAvatarRequest =
      !isExplainIntent &&
      (lower.includes('avatar parlant') ||
        lower.includes('personnage parlant') ||
        lower.includes('visage qui parle') ||
        asksToMake('avatar'));

    const isImageRequest =
      !isRemoveBgRequest &&
      !isEnhanceQualityRequest &&
      !isPhotoTextSkillRequest &&
      !isIllustrateRequest &&
      (asksToMake('image|images|photo|photos|visuel|visuels|dessin|affiche|logo|miniature') ||
        lower.includes('génère une image') ||
        lower.includes('genere une image') ||
        lower.includes('créer une image') ||
        lower.includes('crée une image') ||
        lower.includes('générer une image') ||
        lower.includes('générer un visuel') ||
        lower.includes('créer un visuel') ||
        lower.includes('image hd'));

    const hasVideoOrAudioContext =
      Boolean(currentFile && (currentFile.type.startsWith('video/') || currentFile.type.startsWith('audio/'))) ||
      orderedFiles.some((f) => f.kind === 'video') ||
      stagedAudioCues.length > 0;

    const mentionsVideoOrMusic =
      /(vidéo|video|clip|musique|son\b|chanson|morceau|audio|beat|instrum|track|rythme|drop|montage)/.test(lower);

    const asksToAnalyzeMedia =
      (/\b(analyse|analyser|décortique|decortique|décompose|decompose|rétro-ingénierie|retro-ingenierie|reverse engineer)\b/.test(
        lower
      ) &&
        (mentionsVideoOrMusic || hasVideoOrAudioContext)) ||
      lower.includes('ce qui a marché') ||
      lower.includes('ce qui a marche') ||
      lower.includes('pourquoi ça marche') ||
      lower.includes('pourquoi ca marche') ||
      lower.includes('pourquoi cette vidéo') ||
      lower.includes('pourquoi cette video') ||
      lower.includes('pourquoi ce clip') ||
      lower.includes('pourquoi cette musique') ||
      lower.includes('mêmes méthodes') ||
      lower.includes('memes methodes') ||
      lower.includes('réutiliser cette méthode') ||
      lower.includes('reutiliser cette methode');

    const isReverseEngineerRequest = asksToAnalyzeMedia;

    const isAnimatedVisualRequest =
      overrideMode === 'animated_visual' ||
      (!isExplainIntent &&
        !isReverseEngineerRequest &&
        (lower.includes('visuel animé') ||
          lower.includes('visuel anime') ||
          lower.includes('visuel interactif') ||
          lower.includes('infographie animée') ||
          lower.includes('infographie animee') ||
          lower.includes('présentation animée') ||
          lower.includes('presentation animee') ||
          lower.includes('attire le regard') ||
          (selectedTemplate?.id === 'visuel_anime_interactif' && orderedFiles.length === 0)));

    const hasMediaAssemblyCue =
      orderedFiles.length > 0 &&
      !isReverseEngineerRequest &&
      (overrideMode === 'video_or_assemble' ||
        asksToMake('vidéo|video|montage|clip|visuel|assemblage|séquence') ||
        lower.includes('assemble') ||
        lower.includes('dans l’ordre') ||
        lower.includes("dans l'ordre") ||
        lower.includes('monte') ||
        stagedAudioCues.length > 0 ||
        stagedTimedEffects.length > 0);

    const isNaturalMontageRequest =
      !overrideMode &&
      !isExplainIntent &&
      !isReverseEngineerRequest &&
      !isAnimatedVisualRequest &&
      !isImageRequest &&
      !isAvatarRequest &&
      !isIllustrateRequest &&
      isMontageEditIntent(textToSend, orderedFiles.length > 0 || isAtelierOpen);

    const isVideoRequest =
      overrideMode === 'video_or_assemble' ||
      (!isNaturalMontageRequest &&
        hasMediaAssemblyCue &&
        lower.includes('exporte')) ||
      (!isIllustrateRequest &&
        !isAvatarRequest &&
        !isExplainIntent &&
        !isReverseEngineerRequest &&
        !isAnimatedVisualRequest &&
        hasExplicitVideoAsk);

    const isResearchRequest =
      !isRemoveBgRequest &&
      !isEnhanceQualityRequest &&
      !isPhotoTextSkillRequest &&
      !isImageRequest &&
      !isVideoRequest &&
      !isReverseEngineerRequest &&
      !isAnimatedVisualRequest &&
      !isIllustrateRequest &&
      /(recherche sur le web|cherche sur internet|cherche en ligne|fais une recherche|sources vérifiées|sources fiables|actualit[ée]s?|tendances? (du|actuel|202[4-9])|comparatif|statistiques|chiffres récents|sources sur)/i.test(
        lower
      );

    try {
      if (isRemoveBgRequest || isEnhanceQualityRequest) {
        const lastImgMsg = [...messages].reverse().find((m) => Boolean(m.imageUrl));
        let sourceUrl = '';
        if (currentFile && currentFile.type.startsWith('image/')) {
          sourceUrl = URL.createObjectURL(currentFile);
        } else if (lastImgMsg?.imageUrl) {
          sourceUrl = lastImgMsg.imageUrl;
        } else {
          const gen = await generateImageZImageTurbo(textToSend, undefined, aiParams);
          sourceUrl = gen.imageUrl || '';
        }

        if (isRemoveBgRequest && sourceUrl) {
          setLiveQueueStatus("Andrea supprime l'arrière-plan en transparence PNG...");
          const bgRes = await removeImageBackgroundAI(sourceUrl);
          setLiveQueueStatus(null);
          appendMessagesAndFocusLast([
            {
              id: `andrea_rmbg_${Date.now()}`,
              sender: 'andrea',
              text: `Arrière-plan supprimé avec succès (${bgRes.method}). Voici votre visuel détouré en PNG transparent.`,
              imageUrl: bgRes.dataUrl,
              timestamp: Date.now(),
            },
          ]);
        } else if (sourceUrl) {
          setLiveQueueStatus("Andrea améliore la netteté et la résolution HD de l'image...");
          const hdRes = await enhanceImageQualityHD(sourceUrl);
          setLiveQueueStatus(null);
          appendMessagesAndFocusLast([
            {
              id: `andrea_hd_${Date.now()}`,
              sender: 'andrea',
              text: `Qualité d'image améliorée et mise à l'échelle en HD (${hdRes.width}×${hdRes.height} px) avec netteté et micro-contraste.`,
              imageUrl: hdRes.dataUrl,
              timestamp: Date.now(),
            },
          ]);
        }
      } else if (isPhotoTextSkillRequest) {
        setLiveQueueStatus('Andrea applique sa compétence interne de retouche photo...');
        const { dataUrl, explanation } = await executeInternalPhotoTextSkill(textToSend, currentFile);
        setLiveQueueStatus(null);
        appendMessagesAndFocusLast([
          {
            id: `andrea_pt_${Date.now()}`,
            sender: 'andrea',
            text: explanation,
            imageUrl: dataUrl,
            timestamp: Date.now(),
          },
        ]);
      } else if (isAvatarRequest) {
        setLiveQueueStatus("Andrea anime l'avatar parlant 9:16...");
        const avatarRes = await generateTalkingAvatar(textToSend);
        const voiceRes = await generateVoice({ text: textToSend }, (s) => setLiveQueueStatus(s));
        const { cues, srtContent } = await generateWhisperSubtitles(textToSend, 4);
        setLiveQueueStatus(null);
        appendMessagesAndFocusLast([
          {
            id: `andrea_avatar_${Date.now()}`,
            sender: 'andrea',
            text: `${displayName}, voici votre avatar parlant 9:16 synchronisé (${avatarRes.provider}) avec voix off et sous-titres.`,
            video: {
              id: `av_${Date.now()}`,
              videoUrl: avatarRes.videoUrl,
              thumbnailUrl: avatarRes.videoUrl,
              prompt: textToSend,
              aspectRatio: '9:16',
              duration: 4,
              providerUsed: 'Studio Vidéo Andrea',
              audioUrl: voiceRes.audioUrl,
              subtitles: cues,
              srtContent,
              isCached: false,
              createdAt: Date.now(),
            },
            timestamp: Date.now(),
          },
        ]);
      } else if (isImageRequest) {
        setLiveQueueStatus('Création haute fidélité du visuel par Andrea...');
        const imgRes = await generateImageZImageTurbo(textToSend, undefined, aiParams);
        setLiveQueueStatus(null);
        if (imgRes.imageUrl) {
          appendMessagesAndFocusLast([
            {
              id: `andrea_img_${Date.now()}`,
              sender: 'andrea',
              text: `Voici le visuel haute définition que je viens de préparer pour toi.`,
              imageUrl: imgRes.imageUrl,
              ideaKind: 'image_studio',
              sourcePrompt: textToSend,
              safetyNotice: safetyNoticeForReply,
              timestamp: Date.now(),
            },
          ]);
        } else {
          appendMessagesAndFocusLast([
            {
              id: `andrea_img_err_${Date.now()}`,
              sender: 'andrea',
              text: imgRes.error || "Impossible de générer l'image pour le moment.",
              timestamp: Date.now(),
            },
          ]);
        }
      } else if (isIllustrateRequest) {
        let styleId: OpuscarStyleId = 'edit_documentary';
        if (lower.includes('croquis') || lower.includes('tableau')) styleId = 'sketch_board';
        else if (lower.includes('peinture')) styleId = 'painting_illustration';
        else if (lower.includes('schéma')) styleId = 'line_diagrams';
        else if (lower.includes('gravure')) styleId = 'print_printmaking';

        const animProject = await runOpuscarSkill(textToSend, styleId, (status) => setLiveQueueStatus(status));
        setLiveQueueStatus(null);
        appendMessagesAndFocusLast([
          {
            id: `andrea_anim_${Date.now()}`,
            sender: 'andrea',
            text: `Illustration vidéo générée dans le style **${animProject.styleLabel}** avec voix off et sous-titres synchronisés.`,
            opuscar: animProject,
            video: {
              id: animProject.id,
              videoUrl: animProject.videoUrl,
              thumbnailUrl: animProject.videoUrl,
              prompt: animProject.title,
              aspectRatio: '9:16',
              duration: animProject.totalDuration,
              providerUsed: 'Studio Vidéo Andrea',
              audioUrl: animProject.audioUrl,
              subtitles: animProject.subtitles,
              srtContent: animProject.srtContent,
              isCached: false,
              createdAt: animProject.createdAt,
            },
            timestamp: Date.now(),
          },
        ]);
      } else if (isReverseEngineerRequest) {
        const videoOrd = orderedFiles.find((f) => f.kind === 'video');
        const sourceFile =
          (currentFile && (currentFile.type.startsWith('video/') || currentFile.type.startsWith('audio/'))
            ? currentFile
            : null) ||
          (videoOrd ? rawMediaFilesRef.current[videoOrd.id] : null);
        const sourceTrack = stagedAudioCues[0]?.track || null;

        const analysisRes = await runVideoMusicReverseEngineering(
          {
            file: sourceFile,
            track: sourceTrack,
            query: textToSend,
            clientProjectGoal: textToSend,
            language,
          },
          (st) => setLiveQueueStatus(st)
        );
        setLiveQueueStatus(null);
        appendMessagesAndFocusLast([
          {
            id: `andrea_rev_${Date.now()}`,
            sender: 'andrea',
            text: `Voici la rétro-ingénierie complète pour **« ${analysisRes.sourceName} »** : j'ai extrait les mécanismes visuels, sonores et comportementaux pour que vous puissiez réutiliser exactement ces méthodes.`,
            mediaAnalysis: analysisRes,
            timestamp: Date.now(),
          },
        ]);
      } else if (isAnimatedVisualRequest) {
        const brandPrefix = pluginsState?.brandKit.enabled && pluginsState.brandKit.brandName
          ? `[Marque ${pluginsState.brandKit.brandName}, couleurs ${pluginsState.brandKit.primaryColor}/${pluginsState.brandKit.secondaryColor}] `
          : '';
        const ratioToUse =
          pluginsState?.exportKits.enabled
            ? getAspectRatioForExportKit(pluginsState.exportKits.selectedKit)
            : atelierAspectRatio;
        const visualProject = await buildInteractiveAnimatedVisual(
          `${brandPrefix}${effectiveText}`,
          {
            biasId: selectedBiasId,
            aspectRatio: ratioToUse,
            customImageUrl: orderedFiles.find((f) => f.kind === 'image')?.mediaUrl,
            aiParams,
          },
          (st) => setLiveQueueStatus(st)
        );
        setLiveQueueStatus(null);
        const auditNote =
          pluginsState?.accessibilityAudit.enabled
            ? `\n\n${runMontageAccessibilityAudit({
                config: pluginsState.accessibilityAudit,
                aspectRatio: ratioToUse,
                hasAudioOrVoice: false,
                hasTextOverlay: true,
                subtitlePreset: pluginsState.voiceSubtitlesPro.subtitlePreset,
              }).summary}`
            : '';

        appendMessagesAndFocusLast([
          {
            id: `andrea_animvis_${Date.now()}`,
            sender: 'andrea',
            text: `Voici votre **visuel animé interactif** conçu avec le levier **${visualProject.biasUsed}**. Cliquez sur chaque repère animé pour révéler les détails ou l'exporter en HTML interactif.${auditNote}`,
            hook: visualProject.hook,
            animatedVisual: visualProject,
            timestamp: Date.now(),
          },
        ]);
      } else if (isNaturalMontageRequest) {
        const { summaryLine, nextMarkers, nextAudio } = applyMontageNaturalLanguageEdit(
          textToSend,
          historySnapshot
        );
        setLiveQueueStatus(null);
        const replyMsg: ChatMessage = {
          id: `andrea_mont_${Date.now()}`,
          sender: 'andrea',
          text: `${summaryLine} La fenêtre de montage est ouverte à droite pour visualiser la piste et ajuster si tu veux.`,
          ideaKind: hasDroppedVideoOrAudio || montageMarkers.length > 0 ? 'media_edit' : undefined,
          sourceAttachmentName: summaryLabel,
          safetyNotice: safetyNoticeForReply,
          timestamp: Date.now(),
        };
        const updatedMsgs = [...historySnapshot, replyMsg];
        appendMessagesAndFocusLast([replyMsg]);
        persistMontageProject(nextMarkers, nextAudio, updatedMsgs);
      } else if (isVideoRequest) {
        const ratioToUse =
          pluginsState?.exportKits.enabled
            ? getAspectRatioForExportKit(pluginsState.exportKits.selectedKit)
            : atelierAspectRatio;
        const brandNotes =
          pluginsState?.brandKit.enabled && pluginsState.brandKit.brandName
            ? ` (style marque ${pluginsState.brandKit.brandName})`
            : '';

        // Application automatique du Détecteur de silences & rythme si activé
        const syncedFiles =
          pluginsState?.silenceRhythmDetector.enabled && orderedFiles.length > 0
            ? orderedFiles.map((f) => ({
                ...f,
                duration:
                  pluginsState.silenceRhythmDetector.beatSnapSensitivity === 'ultra'
                    ? Math.max(0.7, Math.min(1.8, Number((f.duration * 0.72).toFixed(2))))
                    : pluginsState.silenceRhythmDetector.beatSnapSensitivity === 'precis'
                    ? Math.max(0.85, Number((f.duration * 0.85).toFixed(2)))
                    : f.duration,
              }))
            : orderedFiles;

        const activeVideoTemplate =
          selectedTemplate ||
          CHAT_MONTAGE_TEMPLATES.find((t) => t.id === aiParams?.defaultVideoStyleId) ||
          CHAT_MONTAGE_TEMPLATES[0];

        const result =
          syncedFiles.length > 0
            ? await assembleDraggedFilesVideo(
                {
                  prompt: `${effectiveText}${brandNotes}`,
                  orderedFiles: syncedFiles,
                  template: activeVideoTemplate,
                  biasId: selectedBiasId,
                  audioCues: stagedAudioCues,
                  timedEffects: stagedTimedEffects,
                  aspectRatio: ratioToUse,
                },
                (status) => setLiveQueueStatus(status)
              )
            : await createVideoFromScratchWithZImage(
                {
                  prompt: `${effectiveText}${brandNotes}`,
                  template: activeVideoTemplate,
                  biasId: selectedBiasId,
                  audioCues: stagedAudioCues,
                  timedEffects: stagedTimedEffects,
                  aspectRatio: ratioToUse,
                  aiParams,
                },
                (status) => setLiveQueueStatus(status)
              );

        const auditNote =
          pluginsState?.accessibilityAudit.enabled
            ? `\n\n${runMontageAccessibilityAudit({
                config: pluginsState.accessibilityAudit,
                aspectRatio: ratioToUse,
                hasAudioOrVoice: Boolean(result.video.audioUrl || stagedAudioCues.length > 0),
                hasTextOverlay: Boolean(result.video.subtitles && result.video.subtitles.length > 0),
                subtitlePreset: pluginsState.voiceSubtitlesPro.subtitlePreset,
              }).summary}`
            : '';

        setLiveQueueStatus(null);
        appendMessagesAndFocusLast([
          {
            id: `andrea_${Date.now()}`,
            sender: 'andrea',
            text: `Ta vidéo est prête.${auditNote}\n\nSouhaites-tu changer le style d’animation ? Choisis un modèle illustré juste en dessous ou fais défiler vers la droite.`,
            hook: result.video.hookText,
            video: result.video,
            showStyleCarousel: true,
            sourcePrompt: effectiveText,
            montageSummary: {
              clipsCount: syncedFiles.length || 3,
              templateName: activeVideoTemplate?.name,
              timedEffects: result.timedEffectsLabels,
              musicLabels: result.musicLabels,
              biasUsed: undefined,
            },
            timestamp: Date.now(),
          },
        ]);
      } else if (isResearchRequest) {
        setLiveQueueStatus('Andrea effectue une recherche web sourcée en direct...');
        const res = await runResearchSkill(textToSend, language);
        setLiveQueueStatus(null);
        if (handsFreeMode) {
          andreaVoice.speak(res.answer, undefined, {
            lang: language,
            rate: pluginsState?.voiceSubtitlesPro.enabled ? pluginsState.voiceSubtitlesPro.voiceRate : undefined,
          });
        }
        appendMessagesAndFocusLast([
          {
            id: `andrea_res_${Date.now()}`,
            sender: 'andrea',
            text: res.answer,
            researchSources: res.sources,
            timestamp: Date.now(),
          },
        ]);
      } else if (/^(humanise|humaniser|rend[s]? plus humain|enlève les tics ia|enleve les tics ia|réécris de façon humaine|reecris de facon humaine)\b/i.test(lower.trim())) {
        const payload = textToSend
          .replace(/^(humanise|humaniser|rend[s]? plus humain|enlève les tics ia|enleve les tics ia|réécris de façon humaine|reecris de facon humaine)(\s+(ce texte|ça|ca|le texte suivant))?\s*:?\s*/i, '')
          .trim();
        if (!payload) {
          appendMessagesAndFocusLast([
            {
              id: `andrea_hum_${Date.now()}`,
              sender: 'andrea',
              text: 'Colle le texte à retravailler juste après « Humanise : » et je retire les tournures automatiques pour le rendre plus naturel.',
              timestamp: Date.now(),
            },
          ]);
        } else {
          const signs = detectAiWritingSigns(payload);
          const humanized = humanizeText(payload, language);
          const summary =
            signs.length > 0
              ? `Tics repérés et corrigés : ${signs.map((s) => s.match).slice(0, 4).join(', ')}.`
              : 'Aucun tic flagrant détecté, le rythme et la ponctuation ont été assouplis.';
          appendMessagesAndFocusLast([
            {
              id: `andrea_hum_${Date.now()}`,
              sender: 'andrea',
              text: `${humanized}\n\n${summary}`,
              timestamp: Date.now(),
            },
          ]);
        }
        setLiveQueueStatus(null);
      } else if (detectBehavioralCoachingIntent(textToSend, aiParams?.behavioralMode || 'auto')) {
        const offer = buildBehavioralOfferReply(textToSend, displayName);
        const cleanOfferReply = humanizeText(offer.replyText, language);
        const autoOpen = /(ouvre|ouvrir|crée|creer|créer)\s+(un|mon|l['’])?\s*espace/i.test(lower);
        setLiveQueueStatus(null);
        if (handsFreeMode) {
          andreaVoice.speak(cleanOfferReply, undefined, {
            lang: language,
            rate: pluginsState?.voiceSubtitlesPro.enabled ? pluginsState.voiceSubtitlesPro.voiceRate : undefined,
          });
        }
        appendMessagesAndFocusLast([
          {
            id: `andrea_coach_${Date.now()}`,
            sender: 'andrea',
            text: filterAndreaOutput(cleanOfferReply),
            coachingOffer: {
              situation: textToSend,
              label: `Ouvrir mon espace de concentration`,
              methodNames: offer.methods.map((m) => m.nom),
            },
            ideaKind: 'action_2min',
            sourcePrompt: textToSend,
            safetyNotice: safetyNoticeForReply,
            timestamp: Date.now(),
          },
        ]);
        if (autoOpen) {
          setIsAtelierOpen(false);
          setIsMontageFullscreen(false);
          setCoachSituation(textToSend);
          setCoachSituationVersion((v) => v + 1);
          setIsCoachPanelOpen(true);
          if (isLoggedIn && onLiveSaveAccompagnement) {
            onLiveSaveAccompagnement({
              situation: textToSend,
              methodName: offer.methods[0]?.nom,
              messages: historySnapshot,
            });
          }
        }
      } else {
        setLiveQueueStatus('Andrea réfléchit à votre demande...');
        const orReply = await sendOpenRouterChat({
          prompt: textToSend,
          displayName,
          userProfile,
          language,
          history: historySnapshot,
          modelChoice,
          smartReflection: aiParams?.smartReflection !== false,
          behavioralMode: aiParams?.behavioralMode || 'auto',
        });
        setLiveQueueStatus(null);

        let finalReplyText = orReply.text ? humanizeText(orReply.text, language) : '';
        if (orReply.quotaExceeded && orReply.quotaError) {
          finalReplyText = orReply.quotaError;
        } else if (!finalReplyText) {
          const prof = buildProfessorResponse(textToSend, {
            displayName,
            userProfile,
            language,
            history: historySnapshot,
            activeStyle: conversationStyle,
          });
          setConversationStyle(prof.nextStyle);
          finalReplyText = humanizeText(prof.text, language);
        }

        finalReplyText = filterAndreaOutput(finalReplyText);
        if (safety.prudentNote && !finalReplyText.toLowerCase().includes('professionnel')) {
          finalReplyText = `${finalReplyText}\n\n${safety.prudentNote}`;
        }

        const detectedIdeaKind = detectContextualIdeaKind({
          text: textToSend,
          hasDroppedVideoOrAudio,
        });

        if (handsFreeMode) {
          andreaVoice.speak(finalReplyText, undefined, {
            lang: language,
            rate: pluginsState?.voiceSubtitlesPro.enabled ? pluginsState.voiceSubtitlesPro.voiceRate : undefined,
          });
        }

        appendMessagesAndFocusLast([
          {
            id: `andrea_${Date.now()}`,
            sender: 'andrea',
            text: finalReplyText,
            ideaKind: detectedIdeaKind,
            sourcePrompt: textToSend,
            sourceAttachmentName: summaryLabel,
            safetyNotice: safetyNoticeForReply,
            timestamp: Date.now(),
          },
        ]);
      }
    } catch {
      setLiveQueueStatus(null);
      const prof = buildProfessorResponse(textToSend, {
        displayName,
        userProfile,
        language,
        history: historySnapshot,
        activeStyle: conversationStyle,
      });
      setConversationStyle(prof.nextStyle);
      appendMessagesAndFocusLast([
        {
          id: `andrea_fallback_${Date.now()}`,
          sender: 'andrea',
          text: humanizeText(prof.text, language),
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsGenerating(false);
      setLiveQueueStatus(null);
    }
  };

  const applyAnalysisBlueprintToState = async (analysis: VideoMusicAnalysisResult) => {
    const tpl =
      CHAT_MONTAGE_TEMPLATES.find((t) => t.id === analysis.recommendedTemplateId) ||
      CHAT_MONTAGE_TEMPLATES[0];
    setSelectedTemplate(tpl);
    setSelectedBiasId(analysis.recommendedBiasId || 'curiosite');
    setAtelierAspectRatio(analysis.recommendedAspectRatio || '9:16');
    setStagedTimedEffects(
      analysis.recommendedEffects.map((ef, idx) => ({
        id: `rev_ef_${Date.now()}_${idx}`,
        effectId: ef.effectId,
        label: ef.label,
        atSecond: ef.atSecond,
      }))
    );
    try {
      const tracks = await searchOnlineMusic(analysis.recommendedMusicQuery || 'dynamique');
      if (tracks[0]) {
        setStagedAudioCues([
          {
            id: `rev_aud_${Date.now()}`,
            track: tracks[0],
            startTime: 0,
            endTime: Math.max(8, Math.round(analysis.durationSec || 12)),
            isSfx: false,
          },
        ]);
      }
    } catch {
      // ignore offline audio catalog lookup
    }
    setInputPrompt(analysis.suggestedProjectPrompt);
    setIsAtelierOpen(true);
    return tpl;
  };

  const handleApplyAnalysisBlueprint = async (analysis: VideoMusicAnalysisResult) => {
    await applyAnalysisBlueprintToState(analysis);
  };

  const handleCreateVideoFromAnalysis = async (analysis: VideoMusicAnalysisResult) => {
    if (isGenerating) return;
    const tpl = await applyAnalysisBlueprintToState(analysis);
    const enrichedPrompt = `${analysis.suggestedProjectPrompt}. Scènes : ${analysis.zImageScenePrompts.join(' | ')}`;
    await handleSendMessage(enrichedPrompt || tpl.autoPromptTemplate, 'video_or_assemble');
  };

  const handleCreateVisualFromAnalysis = async (analysis: VideoMusicAnalysisResult) => {
    if (isGenerating) return;
    await applyAnalysisBlueprintToState(analysis);
    await handleSendMessage(analysis.suggestedProjectPrompt, 'animated_visual');
  };

  const speakMessage = (text: string) => {
    andreaVoice.playChime('reply');
    andreaVoice.speak(text, undefined, { lang: language });
  };

  const copyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const getSpeechLocale = (lang: AppLanguage): string => {
    const map: Record<AppLanguage, string> = {
      fr: 'fr-FR',
      en: 'en-US',
      es: 'es-ES',
      de: 'de-DE',
      pt: 'pt-PT',
      it: 'it-IT',
    };
    return map[lang] || 'fr-FR';
  };

  const toggleHandsFreeAssistant = () => {
    if (handsFreeMode || andreaVoice.isHandsFreeActive()) {
      andreaVoice.stopHandsFreeListener();
      andreaVoice.playChime('stop');
      setHandsFreeMode(false);
      setIsListening(false);
      return;
    }

    const started = andreaVoice.startHandsFreeListener(
      getSpeechLocale(language),
      (spokenText) => {
        setInputPrompt(spokenText);
        handleSendMessage(spokenText);
      },
      (active, notice) => {
        setHandsFreeMode(active);
        setIsListening(active);
        if (notice) {
          setVoiceNotice(notice);
          setTimeout(() => setVoiceNotice(null), 3200);
        }
      }
    );
    if (!started) {
      setHandsFreeMode(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      setVoiceNotice("La dictée vocale n'est pas prise en charge par ce navigateur.");
      setTimeout(() => setVoiceNotice(null), 3000);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = getSpeechLocale(language);
    recognition.interimResults = false;

    if (!isListening) {
      andreaVoice.playChime('activate');
      setIsListening(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setInputPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } else {
      setIsListening(false);
    }
  };

  const regenerateLast = () => {
    if (messages.length === 0) return;
    const lastUser = [...messages].reverse().find((m) => m.sender === 'user');
    if (lastUser) handleSendMessage(lastUser.text);
  };

  const exportConversation = () => {
    const lines = ['# Discussion avec Andrea\n\n'];
    messages.forEach((m) => {
      lines.push(`**${m.sender === 'user' ? displayName : 'Andrea'}** :\n${m.text}\n\n`);
    });
    const blob = new Blob([lines.join('')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `discussion_andrea_${Date.now()}.md`;
    a.click();
  };

  const openCoachCanvas = (situationText?: string, methodName?: string, fullscreen = false) => {
    setIsAtelierOpen(false);
    setIsMontageFullscreen(false);
    const cleaned = situationText?.trim() || '';
    if (cleaned) {
      setCoachSituation(cleaned);
      setCoachSituationVersion((v) => v + 1);
      if (isLoggedIn && onLiveSaveAccompagnement) {
        onLiveSaveAccompagnement({
          situation: cleaned,
          methodName,
          messages,
        });
      }
    }
    setIsCoachPanelOpen(true);
    setIsCoachFullscreen(fullscreen);
  };

  const openFullscreenSpaceForCategory = (kind: ContextualIdeaKind, seed?: FullscreenSpaceSeed) => {
    if (kind === 'media_edit') {
      setIsCoachPanelOpen(false);
      setIsCoachFullscreen(false);
      setIsAtelierOpen(true);
      setIsMontageFullscreen(true);
      return;
    }
    if (kind === 'action_2min' || kind === 'planning_methods') {
      openCoachCanvas(seed?.prompt, seed?.methodName, true);
      return;
    }
    if (kind === 'image_studio' || kind === 'text_tone') {
      setDedicatedSpace({
        kind,
        prompt: seed?.prompt,
        text: seed?.text,
      });
    }
  };

  const hasSideCanvas = isAtelierOpen || isCoachPanelOpen;
  const isAnySideFullscreen = (isCoachPanelOpen && isCoachFullscreen) || (isAtelierOpen && isMontageFullscreen);

  return (
    <div
      className={`flex h-full min-h-0 mx-auto w-full px-1.5 sm:px-4 gap-3 select-text overflow-hidden transition-all ${
        hasSideCanvas ? 'max-w-[1600px]' : 'max-w-[960px] sm:px-6'
      }`}
    >
      {/* Colonne Discussion principale (à gauche quand Accompagnement ou Montage est ouvert à droite) */}
      <div
        className={`min-w-0 flex flex-col h-full min-h-0 overflow-hidden ${
          hasSideCanvas
            ? isAnySideFullscreen
              ? 'hidden'
              : 'hidden lg:flex lg:w-[44%] xl:w-[42%] shrink-0'
            : 'flex flex-1'
        }`}
      >
        {/* Top Sub-Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 py-2.5 border-b border-[var(--andrea-border)] mb-2 text-xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[var(--andrea-accent)] font-bold truncate">
              <span className="truncate">Andrea · {displayName}</span>
            </span>
            <span className="text-[var(--andrea-text-sec)] hidden sm:inline">·</span>
            <span className="text-[var(--andrea-text-sec)] font-medium hidden sm:inline whitespace-nowrap">
              {conversationStyle === 'jeu_creatif'
                ? 'Idées de Jeu'
                : conversationStyle === 'ludique'
                ? 'Mode Ludique'
                : conversationStyle === 'concis'
                ? 'Mode Concis'
                : conversationStyle === 'socratique'
                ? 'Méthode Interactive'
                : language === 'en'
                ? 'Active session'
                : 'Discussion active'}
            </span>
            {isLoggedIn && messages.length > 0 && (
              <>
                <span className="text-[var(--andrea-text-sec)] hidden md:inline">·</span>
                <span className="text-[11px] text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)] font-mono tabular-nums hidden md:inline whitespace-nowrap">
                  {language === 'en' ? 'Live saved' : 'Enregistré en direct'}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowHintBanner((v) => !v)}
              className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border transition-colors ${
                showHintBanner
                  ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                  : 'bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
              }`}
              title={isStudentRole ? 'Biais cognitifs & planning de révisions' : 'Conseil psychologie du jour'}
            >
              <Lightbulb className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
              <span>{language === 'en' ? 'Psych Tip' : 'Conseil Psy'}</span>
            </button>

            {isStudentRole && (
              <button
                type="button"
                onClick={() => setIsRevisionPlannerOpen(true)}
                className="andrea-cta flex items-center gap-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 px-3 py-1.5 rounded-xl transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Organiser mes révisions avec Andrea</span>
              </button>
            )}

            <button
              onClick={exportConversation}
              aria-label="Partager la discussion"
              className="text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{language === 'en' ? 'Share' : 'Partager'}</span>
            </button>

            {/* Bouton discret pour ouvrir/fermer l'espace Accompagnement à côté du chat */}
            <button
              type="button"
              onClick={() => {
                if (isCoachPanelOpen) {
                  setIsCoachPanelOpen(false);
                  setIsCoachFullscreen(false);
                } else {
                  openCoachCanvas();
                }
              }}
              aria-label="Espace Accompagnement"
              title="Ouvrir l’espace de concentration et d’accompagnement"
              className={`flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border transition-colors ${
                isCoachPanelOpen
                  ? 'andrea-cta font-extrabold'
                  : 'bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] font-medium'
              }`}
            >
              <Compass className={`w-4 h-4 shrink-0 ${isCoachPanelOpen ? '' : 'text-[var(--andrea-accent)]'}`} />
              <span className="text-[11px]">{language === 'en' ? 'Focus Space' : 'Accompagnement'}</span>
            </button>
          </div>
        </div>

      {/* Case Indice avec Lampe (Rôle Étudiant : Biais cognitifs + Planning éditable | Autres rôles : Conseil psy quotidien) */}
      {showHintBanner && (
        <div className="shrink-0 mb-2.5 rounded-2xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface)] p-3 sm:p-3.5 shadow-sm">
          {isStudentRole ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] flex items-center justify-center text-[var(--andrea-accent)] shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-extrabold text-[var(--andrea-text)] flex flex-wrap items-center gap-1.5">
                    <span>{activeStudentMethod.biasName}</span>
                    <span className="text-[var(--andrea-text-sec)]">·</span>
                    <span className="text-[var(--andrea-accent)] font-semibold">{activeStudentMethod.category}</span>
                  </div>
                  <p className="text-[11px] text-[var(--andrea-text-sec)] leading-snug">
                    {activeStudentMethod.mechanism} <strong className="text-[var(--andrea-text)]">Application :</strong>{' '}
                    {activeStudentMethod.practiceTip}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setStudentMethodIdx((i) => (i + 1) % STUDENT_COGNITIVE_METHODS.length)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] font-semibold text-[var(--andrea-text)] cursor-pointer whitespace-nowrap"
                >
                  Autre méthode psy
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage(activeStudentMethod.andreaPrompt)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border-strong)] text-[11px] font-semibold text-[var(--andrea-accent)] cursor-pointer whitespace-nowrap"
                >
                  Expliquer avec Andrea
                </button>
                <button
                  type="button"
                  onClick={() => setIsRevisionPlannerOpen(true)}
                  className="andrea-cta px-3 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Organiser mes révisions avec Andrea</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] flex items-center justify-center text-[var(--andrea-accent)] shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-extrabold text-[var(--andrea-text)] flex flex-wrap items-center gap-1.5">
                    <span>{dailyPsychTip.title}</span>
                    <span className="text-[var(--andrea-text-sec)]">·</span>
                    <span className="text-[var(--andrea-accent)] font-semibold">{dailyPsychTip.trendTag}</span>
                    <span className="text-[var(--andrea-text-sec)]">·</span>
                    <span className="text-[10px] font-mono text-[var(--andrea-text-sec)] tabular-nums">{todayDateStr}</span>
                  </div>
                  <p className="text-[11px] text-[var(--andrea-text-sec)] leading-snug">
                    {dailyPsychTip.insight}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleRefreshDailyTip()}
                  disabled={isRefreshingTip}
                  title="Trouver une nouvelle technique récente"
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] font-semibold text-[var(--andrea-text)] flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 shrink-0 ${isRefreshingTip ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{language === 'en' ? 'New tip' : 'Actualiser'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage(dailyPsychTip.actionPrompt)}
                  className="andrea-cta px-3 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>{language === 'en' ? 'Apply with Andrea' : 'Appliquer avec Andrea'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowHintBanner(false)}
                  aria-label="Masquer le conseil psy"
                  className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {messages.length === 0 ? (
          <div className="flex-1 min-h-0 flex flex-col justify-start pt-3 sm:pt-6 overflow-y-auto overflow-x-hidden">
            <div className="bg-[var(--andrea-surface)] border border-[var(--andrea-border)] rounded-2xl p-3.5 sm:p-5 shadow-lg">
              <div className="flex items-center gap-3 mb-2">
                <img src="/logo_andrea.svg" alt="Andrea" className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0" />
                <div className="min-w-0">
                  <div className="font-extrabold text-[var(--andrea-text)] text-sm sm:text-base truncate">
                    {language === 'en'
                      ? `Hello ${displayName}, I am Andrea.`
                      : `Bonjour ${displayName}, je suis Andrea.`}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[var(--andrea-accent)] font-semibold">
                    {language === 'en'
                      ? 'Your strategic & creative assistant: clear explanations, rhythmic 9:16 editing, music analysis, and behavioral visuals.'
                      : 'Votre assistante stratégique & créative : explications détaillées, montage 9:16 rythmé, analyse vidéo/musique et visuels animés.'}
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[var(--andrea-text-sec)] leading-relaxed mt-2">
                {language === 'en' ? (
                  <>
                    Describe what you want to achieve, drag your videos or images directly into the chat for natural-language editing, or let me guide your focus in a dedicated space beside our conversation.
                  </>
                ) : (
                  <>
                    Décrivez simplement ce que vous voulez accomplir, glissez vos vidéos ou images ici pour demander un montage en langage naturel, ou laissez-moi vous proposer un espace de concentration adapté.
                  </>
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            {/* Barre d'actions */}
            <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={regenerateLast}
                  className="px-2 sm:px-2.5 py-1 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3 text-[var(--andrea-accent)]" />
                  <span>Régénérer</span>
                </button>
                <button
                  onClick={() => handleSendMessage('Approfondis encore plus ce point en détail')}
                  className="px-2 sm:px-2.5 py-1 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Play className="w-3 h-3 text-[var(--andrea-accent)]" />
                  <span>Approfondir</span>
                </button>
                <button
                  onClick={exportConversation}
                  className="px-2 sm:px-2.5 py-1 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Download className="w-3 h-3 text-[var(--andrea-accent)]" />
                  <span className="hidden xs:inline sm:inline">Exporter</span>
                </button>
                <button
                  onClick={() => {
                    setMessages([]);
                  }}
                  className="px-2 sm:px-2.5 py-1 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-soft)] dark:hover:bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3 text-[var(--andrea-text)]" />
                  <span>Effacer</span>
                </button>
              </div>
            </div>

            {/* Visible Messages */}
            <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto overflow-x-hidden pr-1 pb-2 scroll-smooth bea-scroll">
              {messages.map((m) => {
                const isUser = m.sender === 'user';
                const isEditing = editingMsgId === m.id;

                return (
                  <div
                    key={m.id}
                    className={`p-3.5 sm:p-4 rounded-2xl border shadow-sm shrink-0 ${
                      isUser
                        ? 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border-strong)] ml-auto max-w-[88%] sm:max-w-[80%]'
                        : 'bg-[var(--andrea-surface)] border-[var(--andrea-border)] w-full flex flex-col'
                    }`}
                  >
                    <div className="space-y-2 flex flex-col justify-start min-w-0">
                      <div className="flex items-center justify-between text-xs shrink-0">
                        <div className="flex items-center gap-2 font-bold text-[var(--andrea-text)]">
                          {isUser ? (
                            <>
                              <div className="w-5 h-5 rounded-full bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border)] flex items-center justify-center text-[var(--andrea-accent)]">
                                <User className="w-3 h-3" />
                              </div>
                              <span>{displayName}</span>
                            </>
                          ) : (
                            <>
                              <img src="/logo_andrea.svg" alt="Andrea" className="w-5 h-5 object-contain" />
                              <span>Andrea</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[var(--andrea-text-sec)] font-mono tabular-nums">
                            {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {m.hook && (
                        <div className="p-2 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-accent)] text-xs flex items-center gap-2 shrink-0">
                          <Sparkles className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                          <span className="italic font-bold truncate">“{m.hook}”</span>
                        </div>
                      )}

                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="andrea-input w-full p-2 rounded-xl text-xs"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end text-xs">
                            <button
                              onClick={() => {
                                m.text = editingText;
                                setEditingMsgId(null);
                              }}
                              className="andrea-cta px-2.5 py-1 font-extrabold rounded-lg cursor-pointer"
                            >
                              Sauvegarder
                            </button>
                            <button
                              onClick={() => setEditingMsgId(null)}
                              className="px-2.5 py-1 bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] rounded-lg cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-[var(--andrea-text)] whitespace-pre-wrap break-words leading-relaxed">
                          {m.text}
                        </p>
                      )}

                      {m.imageUrl && (
                        <div className="pt-1 flex items-center gap-3 shrink-0">
                          <img
                            src={m.imageUrl}
                            alt="Visuel généré par Andrea"
                            className="h-44 w-44 rounded-xl object-cover border border-[var(--andrea-border)] shadow-lg"
                          />
                          <a
                            href={m.imageUrl}
                            download={`andrea_visuel_${m.id}.png`}
                            className="andrea-cta px-3 py-1.5 text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Télécharger PNG</span>
                          </a>
                        </div>
                      )}

                      {m.video && (
                        <div className="pt-1 flex justify-center shrink-0">
                          <VideoPlayer916 video={m.video} />
                        </div>
                      )}

                      {m.video && (m.showStyleCarousel ?? true) && (
                        <VideoStyleCarousel
                          selectedTemplateId={selectedTemplate?.id || aiParams?.defaultVideoStyleId}
                          disabled={isGenerating}
                          onSelectTemplate={(tpl) => {
                            setSelectedTemplate(tpl);
                            const promptForStyle = m.sourcePrompt || m.video?.prompt || 'Crée une vidéo dynamique';
                            void handleSendMessage(
                              `Crée une vidéo dans le style ${tpl.name} : ${promptForStyle}`,
                              'video_or_assemble'
                            );
                          }}
                        />
                      )}

                      {m.animatedVisual && (
                        <div className="pt-1 shrink-0">
                          <AnimatedVisualCard
                            visual={m.animatedVisual}
                            onAskAndreaToRefine={(instr) => handleSendMessage(instr, 'video_or_assemble')}
                          />
                        </div>
                      )}

                      {m.mediaAnalysis && (
                        <div className="pt-1 shrink-0">
                          <VideoMusicAnalysisCard
                            analysis={m.mediaAnalysis}
                            disabled={isGenerating}
                            onApplyBlueprintToAtelier={(an) => void handleApplyAnalysisBlueprint(an)}
                            onCreateVideoFromAnalysis={(an) => void handleCreateVideoFromAnalysis(an)}
                            onCreateVisualFromAnalysis={(an) => void handleCreateVisualFromAnalysis(an)}
                          />
                        </div>
                      )}

                      {m.montageSummary && (
                        <div className="text-[11px] text-[var(--andrea-text-sec)] pt-1.5 border-t border-[var(--andrea-border)] flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
                          <span>{m.montageSummary.clipsCount} plan(s)</span>
                          {m.montageSummary.templateName && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--andrea-accent)]">{m.montageSummary.templateName}</span>
                            </>
                          )}
                          {m.montageSummary.biasUsed && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--andrea-text)] font-semibold">{m.montageSummary.biasUsed}</span>
                            </>
                          )}
                        </div>
                      )}

                      {m.researchSources && m.researchSources.length > 0 && (
                        <div className="pt-2 border-t border-[var(--andrea-border)] space-y-1.5">
                          <div className="text-[11px] font-bold text-[var(--andrea-accent)] flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            <span>Sources vérifiées en direct</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {m.researchSources
                              .filter((src) => /^https?:\/\//i.test(src.url))
                              .map((src, idx) => (
                                <a
                                  key={idx}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-xl bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-left transition-colors flex items-start justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-[var(--andrea-text)] truncate">
                                      {src.title}
                                    </div>
                                    {src.snippet && (
                                      <div className="text-[10px] text-[var(--andrea-text-sec)] line-clamp-2 mt-0.5">
                                        {src.snippet}
                                      </div>
                                    )}
                                  </div>
                                  <ExternalLink className="w-3 h-3 text-[var(--andrea-accent)] shrink-0 mt-0.5" />
                                </a>
                              ))}
                          </div>
                        </div>
                      )}
                      {m.coachingOffer && (
                        <div className="pt-2 border-t border-[var(--andrea-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="text-[11px] text-[var(--andrea-text-sec)] leading-snug">
                            <span className="font-semibold text-[var(--andrea-accent)]">Espace dédié disponible</span>
                            {' · '}
                            <span>{m.coachingOffer.methodNames.slice(0, 2).join(', ')}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openCoachCanvas(m.coachingOffer?.situation, m.coachingOffer?.methodNames?.[0])}
                            className="andrea-cta px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Compass className="w-3.5 h-3.5 shrink-0" />
                            <span>{m.coachingOffer.label}</span>
                          </button>
                        </div>
                      )}
                      {m.safetyNotice && (m.safetyNotice.warning || (m.safetyNotice.helpContacts && m.safetyNotice.helpContacts.length > 0)) && (
                        <div className="pt-2 border-t border-[var(--andrea-border)] space-y-2">
                          {m.safetyNotice.warning && (
                            <div className="rounded-xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-bg)] px-3 py-2 text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
                              {m.safetyNotice.warning}
                            </div>
                          )}
                          {m.safetyNotice.helpContacts && m.safetyNotice.helpContacts.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {m.safetyNotice.helpContacts.map((c) => (
                                <a
                                  key={c.number}
                                  href={`tel:${c.number}`}
                                  className="rounded-xl border border-[var(--andrea-accent)]/50 bg-[var(--andrea-bg)] px-3 py-2 flex flex-col gap-0.5 hover:border-[var(--andrea-accent)] transition-colors"
                                >
                                  <span className="text-sm font-black text-[var(--andrea-accent)] tabular-nums">
                                    {c.label}
                                  </span>
                                  <span className="text-[11px] text-[var(--andrea-text-sec)]">
                                    {c.desc}
                                  </span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {m.ideaKind && (
                        <ContextualIdeaCards
                          kind={m.ideaKind}
                          sourcePrompt={m.sourcePrompt}
                          sourceText={m.text}
                          attachmentName={m.sourceAttachmentName}
                          disabled={isGenerating}
                          onSendPrompt={(prompt) => void handleSendMessage(prompt)}
                          onOpenCoaching={(situation, methodName) => openCoachCanvas(situation, methodName)}
                          onOpenFullscreenSpace={openFullscreenSpaceForCategory}
                        />
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-[var(--andrea-border)] flex items-center justify-between text-xs text-[var(--andrea-text-sec)] shrink-0">
                      <div className="flex items-center gap-1">
                        {!isUser && (
                          <>
                            <button
                              onClick={() => speakMessage(m.text)}
                              className="p-1.5 hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)] rounded-lg cursor-pointer transition-colors"
                              title="Écouter"
                              aria-label="Écouter la réponse"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                            </button>
                            <button
                              onClick={() => copyMessage(m.text)}
                              className="p-1.5 hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)] rounded-lg cursor-pointer transition-colors"
                              title="Copier"
                              aria-label="Copier le message"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => (m.feedback = 1)}
                              aria-label="Utile"
                              className="p-1.5 hover:text-[var(--andrea-accent)] hover:bg-[var(--andrea-surface-hover)] rounded-lg cursor-pointer transition-colors"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => (m.feedback = -1)}
                              aria-label="À améliorer"
                              className="p-1.5 hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)] rounded-lg cursor-pointer transition-colors"
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>

                      {isUser && (
                        <button
                          onClick={() => {
                            setEditingMsgId(m.id);
                            setEditingText(m.text);
                          }}
                          className="px-2 py-0.5 hover:text-[var(--andrea-text)] rounded text-[11px] cursor-pointer flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Modifier</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {isGenerating && (
                <div className="p-3 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] text-xs text-[var(--andrea-accent)] flex items-center gap-2.5 animate-pulse shrink-0">
                  <RefreshCw className="w-4 h-4 text-[var(--andrea-accent)] animate-spin shrink-0" />
                  <span>{liveQueueStatus || 'Traitement en cours...'}</span>
                </div>
              )}
              <div ref={messagesEndRef} className="h-px shrink-0" />
            </div>
          </div>
        )}
      </div>

      {voiceNotice && (
        <div className="shrink-0 mb-1.5 px-3 py-1.5 rounded-xl bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] text-xs">
          {voiceNotice}
        </div>
      )}

      {/* Zone de saisie : toujours visible en bas + support direct du glisser-déposer ordonné */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsComposerDragOver(true);
        }}
        onDragLeave={() => setIsComposerDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsComposerDragOver(false);
          if (e.dataTransfer.files?.length) {
            handleAddOrderedFiles(e.dataTransfer.files);
          }
        }}
        className="shrink-0 w-full pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-30"
      >
        <div
          className={`relative w-full bg-[var(--andrea-surface)] border rounded-3xl shadow-xl p-2.5 transition-all ${
            isComposerDragOver
              ? 'border-[var(--andrea-accent)] shadow-[0_0_0_4px_var(--andrea-accent-soft)]'
              : 'border-[var(--andrea-border)] focus-within:border-[var(--andrea-accent)] focus-within:shadow-[0_0_0_3px_var(--andrea-accent-soft)]'
          }`}
        >
          {/* Éléments préparés dans le message (fichiers, audio, effets) */}
          {(attachedFile ||
            orderedFiles.length > 0 ||
            stagedAudioCues.length > 0 ||
            stagedTimedEffects.length > 0) && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5 px-1 text-[11px]">

              {orderedFiles.map((f, idx) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text)]"
                >
                  <span className="font-mono font-bold text-[var(--andrea-accent)]">#{idx + 1}</span>
                  <span className="truncate max-w-[110px]">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveOrderedFile(f.id)}
                    className="hover:text-[var(--andrea-text)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {stagedAudioCues.map((ac) => (
                <span
                  key={ac.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--andrea-accent-soft)] dark:bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]"
                >
                  <Music className="w-3 h-3" />
                  <span className="truncate max-w-[120px]">{ac.track.title}</span>
                  <span className="font-mono text-[10px] tabular-nums">
                    {ac.startTime}s–{ac.endTime}s
                  </span>
                  <button
                    type="button"
                    onClick={() => setStagedAudioCues((prev) => prev.filter((x) => x.id !== ac.id))}
                    className="hover:text-[var(--andrea-text)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {stagedTimedEffects.map((ef) => (
                <span
                  key={ef.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-text)]"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>{ef.label}</span>
                  <span className="font-mono text-[10px] tabular-nums">@{ef.atSecond}s</span>
                  <button
                    type="button"
                    onClick={() => setStagedTimedEffects((prev) => prev.filter((x) => x.id !== ef.id))}
                    className="hover:text-[var(--andrea-text)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {attachedFile && (
                <span className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]">
                  <Paperclip className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[180px]">{attachedFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    aria-label="Retirer le fichier joint"
                    className="p-0.5 hover:bg-[var(--andrea-surface-hover)] cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          <textarea
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={`Glissez vos images/vidéos ici ou écrivez à Andrea (ex : assemble dans l'ordre avec flash à 3s)...`}
            className="w-full bg-transparent text-[var(--andrea-text)] placeholder-[var(--andrea-text-sec)] text-sm outline-none resize-none px-2 pt-1 leading-relaxed min-h-[44px] max-h-36"
            rows={2}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
            <div className="relative flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setShowPlusPopover(!showPlusPopover)}
                className="w-9 h-9 shrink-0 rounded-full bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] flex items-center justify-center text-lg font-bold cursor-pointer transition-colors"
                title="Actions & Fichiers"
                aria-label="Actions et fichiers"
                aria-expanded={showPlusPopover}
              >
                +
              </button>

              <button
                type="button"
                onClick={() => setModelChoice(modelChoice === 'puissant' ? 'rapide' : 'puissant')}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] font-bold text-[var(--andrea-text)] cursor-pointer whitespace-nowrap transition-colors"
                title="Changer de mode (Instant / Puissant)"
                aria-label="Changer de mode"
              >
                <Zap className="w-3 h-3 text-[var(--andrea-accent)] shrink-0" />
                <span>{modelChoice === 'puissant' ? 'Puissant' : 'Instant'}</span>
              </button>

              {showPlusPopover && (
                <>
                  <button
                    type="button"
                    aria-label="Fermer le menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setShowPlusPopover(false)}
                  />
                  <div className="absolute bottom-full mb-2 left-0 w-[min(18rem,calc(100vw-3rem))] max-h-[60vh] overflow-y-auto bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] rounded-2xl p-3.5 shadow-2xl z-50 text-xs space-y-2.5">
                    <div className="space-y-1">
                      <div className="font-bold text-[var(--andrea-text)]">Modèle</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => setModelChoice('rapide')}
                          className={`py-1.5 px-2 rounded-lg font-bold cursor-pointer ${
                            modelChoice === 'rapide'
                              ? 'andrea-cta'
                              : 'bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)]'
                          }`}
                        >
                          Instant
                        </button>
                        <button
                          onClick={() => setModelChoice('puissant')}
                          className={`py-1.5 px-2 rounded-lg font-bold cursor-pointer ${
                            modelChoice === 'puissant'
                              ? 'andrea-cta'
                              : 'bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)]'
                          }`}
                        >
                          Puissant
                        </button>
                      </div>
                    </div>

                    <div className="h-px bg-[var(--andrea-border)]" />

                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.length) {
                            handleAddOrderedFiles(e.target.files);
                            setShowPlusPopover(false);
                            e.target.value = '';
                          }
                        }}
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-1.5 px-3 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)] rounded-xl border border-[var(--andrea-border)] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Joindre / glisser des médias dans l’ordre</span>
                      </button>
                    </div>

                    <div className="h-px bg-[var(--andrea-border)]" />

                    <div className="space-y-1.5">
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          const base = inputPrompt.trim();
                          handleSendMessage(
                            base ? `Crée un visuel animé interactif sur : ${base}` : undefined,
                            'animated_visual'
                          );
                        }}
                        className="w-full py-1.5 px-2.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-left text-[var(--andrea-text)] rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                        <span>Créer un visuel animé interactif</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          const base = inputPrompt.trim();
                          handleSendMessage(
                            base ? `Crée une vidéo de zéro avec scènes IA sur : ${base}` : undefined,
                            'video_or_assemble'
                          );
                        }}
                        className="w-full py-1.5 px-2.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-left text-[var(--andrea-text)] rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                        <span>Créer une vidéo par IA de zéro</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          const base = inputPrompt.trim();
                          if (base) {
                            handleSendMessage(`Génère une image : ${base}`);
                          } else {
                            setInputPrompt('Génère une image : ');
                          }
                        }}
                        className="w-full py-1.5 px-2.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-left text-[var(--andrea-text)] rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                        <span>Générer une image HD</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          handleSendMessage('Illustrer mon texte en vidéo animée');
                        }}
                        className="w-full py-1.5 px-2.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-left text-[var(--andrea-text)] rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                        <span>Illustrer votre texte</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          const base = inputPrompt.trim();
                          if (base) {
                            handleSendMessage(`Fais une recherche sur le web avec sources : ${base}`);
                          } else {
                            setInputPrompt('Fais une recherche sur le web avec sources : ');
                          }
                        }}
                        className="w-full py-1.5 px-2.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-left text-[var(--andrea-text)] rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                        <span>Recherche web sourcée</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleHandsFreeAssistant}
                className={`h-9 px-2.5 rounded-full flex items-center gap-1.5 cursor-pointer text-[11px] font-bold transition-colors whitespace-nowrap ${
                  handsFreeMode
                    ? 'bg-[var(--andrea-accent-soft)] text-[#F5F1EB] shadow-md animate-pulse'
                    : 'bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] hover:text-[var(--andrea-text)]'
                }`}
                title="Mode dialogue mains-libres"
                aria-label="Activer le mode dialogue"
              >
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{handsFreeMode ? 'Dialogue actif' : 'Dialogue'}</span>
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isListening && !handsFreeMode
                    ? 'bg-[var(--andrea-surface-soft)] text-[#F5F1EB] animate-pulse'
                    : 'bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] hover:text-[var(--andrea-text)]'
                }`}
                title="Dictée vocale"
                aria-label="Activer la dictée vocale"
              >
                <Mic className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={
                  (!inputPrompt.trim() &&
                    orderedFiles.length === 0 &&
                    stagedAudioCues.length === 0 &&
                    stagedTimedEffects.length === 0) ||
                  isGenerating
                }
                className="bea-send-btn w-9 h-9 rounded-full disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                title="Envoyer"
                aria-label="Envoyer le message"
              >
                <Send className="w-4 h-4 -rotate-45 ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modale Planning de Révisions Éditable avec Andrea (Rôle Étudiant) */}
      {isRevisionPlannerOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface)] shadow-2xl overflow-hidden">
            <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-5 h-5 text-[var(--andrea-accent)] shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[var(--andrea-text)] truncate">
                    Organiser mes révisions avec Andrea
                  </h2>
                  <p className="text-[11px] text-[var(--andrea-text-sec)] truncate">
                    Renseignez vos cours directement ci-dessous, générez votre planning et modifiez chaque créneau librement.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRevisionPlannerOpen(false)}
                aria-label="Fermer le planning"
                className="p-1.5 rounded-lg bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-4 sm:p-6 space-y-5">
              {/* Étape 1 : Saisie directe des cours et paramètres */}
              <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--andrea-text)]">
                    1. Vos cours &amp; matières à réviser ({studyCourses.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setStudyCourses((prev) => [
                        ...prev,
                        { id: `c_${Date.now()}`, name: '', priority: 'Normale', examDate: '' },
                      ])
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-xs font-semibold text-[var(--andrea-accent)] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ajouter un cours</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {studyCourses.map((course) => (
                    <div
                      key={course.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={course.name}
                        onChange={(e) =>
                          setStudyCourses((prev) =>
                            prev.map((c) => (c.id === course.id ? { ...c, name: e.target.value } : c))
                          )
                        }
                        placeholder="Nom du cours (ex : Anatomie, Droit civil, Algorithmique...)"
                        className="andrea-input sm:col-span-6 px-3 py-1.5 rounded-lg text-xs"
                      />
                      <select
                        value={course.priority}
                        onChange={(e) =>
                          setStudyCourses((prev) =>
                            prev.map((c) =>
                              c.id === course.id
                                ? { ...c, priority: e.target.value as StudyCourseInput['priority'] }
                                : c
                            )
                          )
                        }
                        className="andrea-input sm:col-span-2 px-2 py-1.5 rounded-lg text-xs"
                      >
                        <option value="Haute">Priorité Haute</option>
                        <option value="Normale">Normale</option>
                        <option value="Révision">Rappel léger</option>
                      </select>
                      <input
                        type="date"
                        value={course.examDate}
                        onChange={(e) =>
                          setStudyCourses((prev) =>
                            prev.map((c) => (c.id === course.id ? { ...c, examDate: e.target.value } : c))
                          )
                        }
                        className="andrea-input sm:col-span-3 px-2 py-1.5 rounded-lg text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setStudyCourses((prev) =>
                            prev.length > 1 ? prev.filter((c) => c.id !== course.id) : prev
                          )
                        }
                        title="Retirer ce cours"
                        className="sm:col-span-1 p-1.5 rounded-lg bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-soft)] dark:hover:bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] flex items-center justify-center cursor-pointer border border-[var(--andrea-border)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[var(--andrea-border)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--andrea-text-sec)]">
                    <label className="flex items-center gap-2">
                      <span>Heures / jour :</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={studyHoursPerDay}
                        onChange={(e) => setStudyHoursPerDay(Math.max(1, Math.min(10, Number(e.target.value) || 2)))}
                        className="andrea-input w-16 px-2 py-1 rounded-lg text-xs font-mono tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span>Moment :</span>
                      <select
                        value={studyPreferredSlot}
                        onChange={(e) =>
                          setStudyPreferredSlot(e.target.value as 'Matin' | 'Après-midi' | 'Soir' | 'Mixte')
                        }
                        className="andrea-input px-2.5 py-1 rounded-lg text-xs"
                      >
                        <option value="Mixte">Mixte (équilibré)</option>
                        <option value="Matin">Matin</option>
                        <option value="Après-midi">Après-midi</option>
                        <option value="Soir">Soir</option>
                      </select>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const generated = generateStudentStudyPlan(
                        studyCourses,
                        studyHoursPerDay,
                        studyPreferredSlot
                      );
                      setStudyPlanRows(generated);
                    }}
                    className="andrea-cta px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Générer / Recalculer le planning</span>
                  </button>
                </div>
              </div>

              {/* Étape 2 : Planning généré entièrement éditable */}
              <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[var(--andrea-text)]">
                      2. Votre planning personnalisé (modifiable directement)
                    </span>
                    <p className="text-[11px] text-[var(--andrea-text-sec)]">
                      Cliquez dans n’importe quelle case pour modifier le jour, l’horaire, la matière, la durée ou la méthode.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setStudyPlanRows((prev) => [
                        ...prev,
                        {
                          id: `plan_custom_${Date.now()}`,
                          day: 'Dimanche',
                          timeSlot: '10:00 – 10:45',
                          course: studyCourses[0]?.name || 'Révision libre',
                          durationMin: 45,
                          method: 'Récupération active (feuille blanche)',
                          done: false,
                        },
                      ])
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-xs font-semibold text-[var(--andrea-accent)] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ajouter un créneau</span>
                  </button>
                </div>

                {studyPlanRows.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--andrea-text-sec)]">
                    Ajoutez vos matières ci-dessus puis cliquez sur <strong className="text-[var(--andrea-text)]">Générer / Recalculer le planning</strong>.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {studyPlanRows.map((row) => (
                      <div
                        key={row.id}
                        className={`grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2 rounded-lg border ${
                          row.done
                            ? 'bg-[var(--andrea-accent-soft)] dark:bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)]'
                            : 'bg-[var(--andrea-surface)] border-[var(--andrea-border)]'
                        }`}
                      >
                        <div className="md:col-span-2 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setStudyPlanRows((prev) =>
                                prev.map((r) => (r.id === row.id ? { ...r, done: !r.done } : r))
                              )
                            }
                            aria-label="Marquer comme terminé"
                            className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 cursor-pointer ${
                              row.done
                                ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                                : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <input
                            type="text"
                            value={row.day}
                            onChange={(e) =>
                              setStudyPlanRows((prev) =>
                                prev.map((r) => (r.id === row.id ? { ...r, day: e.target.value } : r))
                              )
                            }
                            className="andrea-input w-full px-2 py-1 rounded text-xs"
                          />
                        </div>

                        <input
                          type="text"
                          value={row.timeSlot}
                          onChange={(e) =>
                            setStudyPlanRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, timeSlot: e.target.value } : r))
                            )
                          }
                          className="andrea-input md:col-span-2 px-2 py-1 rounded text-xs text-[var(--andrea-accent)] font-mono tabular-nums"
                        />

                        <input
                          type="text"
                          value={row.course}
                          onChange={(e) =>
                            setStudyPlanRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, course: e.target.value } : r))
                            )
                          }
                          className="andrea-input md:col-span-3 px-2 py-1 rounded text-xs font-semibold"
                        />

                        <input
                          type="number"
                          min={10}
                          max={240}
                          value={row.durationMin}
                          onChange={(e) =>
                            setStudyPlanRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, durationMin: Number(e.target.value) || 30 } : r
                              )
                            )
                          }
                          className="andrea-input md:col-span-1 px-2 py-1 rounded text-xs font-mono tabular-nums"
                        />

                        <input
                          type="text"
                          value={row.method}
                          onChange={(e) =>
                            setStudyPlanRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, method: e.target.value } : r))
                            )
                          }
                          className="andrea-input md:col-span-3 px-2 py-1 rounded text-[11px]"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setStudyPlanRows((prev) => prev.filter((r) => r.id !== row.id))
                          }
                          aria-label="Supprimer ce créneau"
                          className="md:col-span-1 p-1.5 rounded bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-soft)] dark:hover:bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <footer className="shrink-0 px-4 sm:px-6 py-3 border-t border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]">
                Planning enregistré automatiquement pour vos prochaines sessions.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const courseList = studyCourses
                      .filter((c) => c.name.trim())
                      .map((c) => `${c.name} (${c.priority}${c.examDate ? `, examen ${c.examDate}` : ''})`)
                      .join(', ');
                    setIsRevisionPlannerOpen(false);
                    handleSendMessage(
                      `Voici mes cours : ${courseList || 'révisions générales'} à raison de ${studyHoursPerDay}h/jour (${studyPreferredSlot}). Donne-moi ta stratégie cognitive exacte pour retenir chaque cours sans surcharge.`
                    );
                  }}
                  className="andrea-cta px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer"
                >
                  Demander le coaching d’Andrea
                </button>
                <button
                  type="button"
                  onClick={() => setIsRevisionPlannerOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-xs font-semibold text-[var(--andrea-text)] cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
      </div>

      {/* Fenêtre Montage guidé à DROITE (vidéo au-dessus + piste unique des demandes + son de fond) */}
      {isAtelierOpen && !isCoachPanelOpen && (
        <div
          className={`min-w-0 h-full min-h-0 flex-1 ${
            isMontageFullscreen ? 'w-full' : 'lg:w-[56%] xl:w-[58%]'
          }`}
        >
          <MontageTimelinePane
            files={orderedFiles}
            markers={montageMarkers}
            backgroundAudio={backgroundAudioTrack}
            audioVolume={audioVolume}
            isFullscreen={isMontageFullscreen}
            onToggleFullscreen={() => setIsMontageFullscreen((v) => !v)}
            onChangeAudioVolume={setAudioVolume}
            onSelectBackgroundAudio={(track) => {
              setBackgroundAudioTrack(track);
              setMontageMarkers((prev) => {
                const filtered = prev.filter((m) => m.effectKind !== 'audio');
                const next: MontageTimelineMarker[] = [
                  ...filtered,
                  {
                    id: `mk_au_${Date.now()}`,
                    atSec: 0,
                    endSec: 45,
                    label: `${track.title} (fond sonore)`,
                    effectKind: 'audio',
                  },
                ];
                persistMontageProject(next, track, messages);
                return next;
              });
            }}
            onUploadAudioFile={(file) => {
              const uploadedTrack: OnlineMusicTrack = {
                id: `up_${Date.now()}`,
                title: file.name.replace(/\.\w+$/, ''),
                artist: 'Fichier importé',
                category: 'Musiques',
                duration: 30,
                previewUrl: URL.createObjectURL(file),
                freq: 260,
              };
              setBackgroundAudioTrack(uploadedTrack);
              setMontageMarkers((prev) => {
                const filtered = prev.filter((m) => m.effectKind !== 'audio');
                const next: MontageTimelineMarker[] = [
                  ...filtered,
                  {
                    id: `mk_au_${Date.now()}`,
                    atSec: 0,
                    endSec: 45,
                    label: `${uploadedTrack.title} (fond sonore)`,
                    effectKind: 'audio',
                  },
                ];
                persistMontageProject(next, uploadedTrack, messages);
                return next;
              });
            }}
            onRemoveBackgroundAudio={() => {
              setBackgroundAudioTrack(null);
              setMontageMarkers((prev) => {
                const next = prev.filter((m) => m.effectKind !== 'audio');
                persistMontageProject(next, null, messages);
                return next;
              });
            }}
            onRemoveMarker={(id) => {
              setMontageMarkers((prev) => {
                const target = prev.find((m) => m.id === id);
                const next = prev.filter((m) => m.id !== id);
                const nextAudio = target?.effectKind === 'audio' ? null : backgroundAudioTrack;
                if (target?.effectKind === 'audio') setBackgroundAudioTrack(null);
                persistMontageProject(next, nextAudio, messages);
                return next;
              });
            }}
            onRemoveFile={handleRemoveOrderedFile}
            onAddMediaFiles={handleAddOrderedFiles}
            onSubmitModification={(text) => void handleSendMessage(text)}
            onClose={() => {
              setIsAtelierOpen(false);
              setIsMontageFullscreen(false);
            }}
            isBusy={isGenerating}
          />
        </div>
      )}

      {/* Panneau latéral Accompagnement (façon Bolt / Gemini Canvas) */}
      {isCoachPanelOpen && (
        <div
          className={`min-w-0 h-full min-h-0 flex-1 ${
            isCoachFullscreen ? 'w-full' : 'lg:w-[56%] xl:w-[58%]'
          }`}
        >
          <AccompagnementPage
            displayName={displayName}
            initialSituation={coachSituation}
            situationVersion={coachSituationVersion}
            embedded
            isFullscreen={isCoachFullscreen}
            onToggleFullscreen={() => setIsCoachFullscreen((v) => !v)}
            onClose={() => {
              setIsCoachPanelOpen(false);
              setIsCoachFullscreen(false);
            }}
          />
        </div>
      )}
      {/* Espace dédié plein écran (Studio visuel / Espace rédaction) */}
      {dedicatedSpace && (
        <DedicatedSpaceModal
          kind={dedicatedSpace.kind}
          initialPrompt={dedicatedSpace.prompt}
          initialText={dedicatedSpace.text}
          disabled={isGenerating}
          aiParams={aiParams}
          onClose={() => setDedicatedSpace(null)}
          onSendPrompt={(prompt) => void handleSendMessage(prompt)}
        />
      )}
    </div>
  );
};
