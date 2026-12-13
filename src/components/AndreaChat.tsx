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
  Code2,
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
  Clapperboard,
  Music,
  Layers,
  Wand2,
} from 'lucide-react';
import { AspectRatio, ChatMessage, OpuscarStyleId, AppLanguage, ClipTransitionType, VideoMusicAnalysisResult } from '../types';
import {
  generateImageZImageTurbo,
  generateTalkingAvatar,
} from '../services/videoService';
import { generateVoice, generateWhisperSubtitles } from '../services/voiceService';
import { runOpuscarSkill, runReplicaSkill, generateAppCodeFromPrompt, runResearchSkill } from '../services/andreaSkillsService';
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
import { searchOnlineMusic } from '../services/musicSearchService';
import {
  STUDENT_COGNITIVE_METHODS,
  StudyCourseInput,
  StudyPlanRow,
  generateStudentStudyPlan,
  getDailyPsychologyTip,
  getTodayIsoDate,
  loadStudentCourses,
  loadStudentStudyPlan,
  saveStudentCourses,
  saveStudentStudyPlan,
} from '../services/andreaHintsService';
import { andreaVoice } from '../utils/speech';
import { VideoPlayer916 } from './VideoPlayer916';
import { AnimatedVisualCard } from './AnimatedVisualCard';
import { VideoMusicAnalysisCard } from './VideoMusicAnalysisCard';
import { ChatCreativeDrawer } from './ChatCreativeDrawer';
import { ActiveCodeProject } from './CodeWorkspacePage';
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
  isLoggedIn?: boolean;
  userEmail?: string;
  initialMessages?: ChatMessage[];
  onLiveSaveMessages?: (messages: ChatMessage[]) => void;
  onOpenCodeBuilder?: (project: ActiveCodeProject) => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
  pluginsState?: PluginsState;
  onUpdatePluginsState?: (next: PluginsState) => void;
  onOpenPlugins?: () => void;
  onOpenCustomizer?: () => void;
  initialAtelierOpen?: boolean;
  onAtelierOpenChange?: (isOpen: boolean) => void;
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
    'Donne-moi des idées de jeu originales et interactives',
    'Créer un site vitrine ou une application web interactive',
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
  isLoggedIn = false,
  userEmail = '',
  initialMessages = [],
  onLiveSaveMessages,
  onOpenCodeBuilder,
  workspaceConfig,
  onUpdateWorkspaceConfig,
  pluginsState,
  onUpdatePluginsState,
  initialAtelierOpen = false,
  onAtelierOpenChange,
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

  // Atelier Créatif & Montage déplacé à gauche lorsqu'il est ouvert
  const [isAtelierOpen, setIsAtelierOpen] = useState(initialAtelierOpen);
  const [orderedFiles, setOrderedFiles] = useState<OrderedChatMediaItem[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<ChatMontageTemplate | null>(null);
  const [selectedBiasId, setSelectedBiasId] = useState<string>('curiosite');
  const [atelierAspectRatio, setAtelierAspectRatio] = useState<AspectRatio>('9:16');
  const [stagedAudioCues, setStagedAudioCues] = useState<StagedAudioCue[]>([]);
  const [stagedTimedEffects, setStagedTimedEffects] = useState<StagedTimedEffect[]>([]);
  const [isComposerDragOver, setIsComposerDragOver] = useState(false);
  const rawMediaFilesRef = useRef<Record<string, File>>({});

  const handleAddOrderedFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const mediaOnly = incoming.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
    const audioFiles = incoming.filter((f) => f.type.startsWith('audio/'));
    const otherDocs = incoming.filter(
      (f) => !f.type.startsWith('image/') && !f.type.startsWith('video/') && !f.type.startsWith('audio/')
    );
    if (audioFiles[0]) {
      setAttachedFile(audioFiles[0]);
      setStagedAudioCues((prev) => [
        ...prev,
        {
          id: `aud_up_${Date.now()}`,
          track: {
            id: `up_${Date.now()}`,
            title: audioFiles[0].name,
            artist: 'Fichier importé',
            category: 'Musiques',
            duration: 15,
            previewUrl: URL.createObjectURL(audioFiles[0]),
            freq: 260,
          },
          startTime: 0,
          endTime: 15,
          isSfx: false,
        },
      ]);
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
          duration: selectedTemplate?.defaultDurationPerClip || (file.type.startsWith('video/') ? 3.0 : 2.2),
          transitionToNext: defaultTrans,
        };
      });
      return [...prev, ...created];
    });
    setIsAtelierOpen(true);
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
  const dailyPsychTip = getDailyPsychologyTip(userProfile, todayDateStr, language);
  const activeStudentMethod = STUDENT_COGNITIVE_METHODS[studentMethodIdx % STUDENT_COGNITIVE_METHODS.length];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isGenerating]);

  useEffect(() => {
    onAtelierOpenChange?.(isAtelierOpen);
  }, [isAtelierOpen, onAtelierOpenChange]);

  // Sauvegarde automatique en direct de la discussion lorsqu'un projet / échange démarre
  useEffect(() => {
    if (!isLoggedIn || !onLiveSaveMessages || messages.length === 0) return;
    onLiveSaveMessages(messages);
  }, [isLoggedIn, messages, onLiveSaveMessages]);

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
      'Give me original interactive game concepts',
      'Create a modern landing page or web application',
    ],
    etudiant: [
      'How to retain complex coursework using cognitive science',
      'Organize my study schedule without mental overload',
      'Explain a difficult concept step by step',
    ],
    developpeur: [
      'Architect a clean full-stack web application',
      'Debug and simplify a complex component step by step',
      'Create a custom interactive web app in live preview',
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
          'Crée une vidéo complète de zéro avec Z-Image et un biais d’attention comportemental');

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

    const isSiteOrAppRequest =
      lower.includes('créer un site') ||
      lower.includes('crée un site') ||
      lower.includes('cree un site') ||
      lower.includes('fais un site') ||
      lower.includes('site web') ||
      lower.includes('page web') ||
      lower.includes('landing page') ||
      lower.includes('créer une app') ||
      lower.includes('crée une app') ||
      lower.includes('cree une app') ||
      lower.includes('créer une application') ||
      lower.includes('crée une application') ||
      lower.includes('fais une app') ||
      lower.includes('application web') ||
      lower.includes('code un site') ||
      lower.includes('code une app') ||
      lower.includes('cloner') ||
      lower.includes('reproduire') ||
      lower.includes('rebrand');

    // Questions / demandes d'explication : toujours une vraie réponse écrite, jamais une génération média
    const isExplainIntent =
      /^(comment|pourquoi|qu'est|qu’est|quel|quelle|quels|quelles|c'est quoi|explique|expliquer|peux-tu|peux tu|pourrais-tu|aide-moi|aide moi|donne-moi des (idées|conseils)|comprendre)/.test(lower.trim()) ||
      /(comprendre|psychologie|rétention|retention|stratégie|strategie|conseil|idées? de|script|pourquoi|comment )/.test(lower);

    // Une génération média n'est lancée que si l'utilisateur la demande explicitement (verbe d'action + média)
    const GEN_VERB = '(génère|genere|générer|generer|crée|cree|créer|creer|fais|faire|produis|produire|réalise|realise|anime|animer|monte|monter)';
    const asksToMake = (nouns: string) =>
      new RegExp(`\\b${GEN_VERB}\\b[^.!?\\n]{0,35}\\b(${nouns})`, 'i').test(lower);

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
      !isSiteOrAppRequest &&
      !isIllustrateRequest &&
      (asksToMake('image|images|photo|photos|visuel|visuels|dessin|affiche|logo|miniature') ||
        lower.includes('génère une image') ||
        lower.includes('genere une image') ||
        lower.includes('créer une image') ||
        lower.includes('crée une image') ||
        lower.includes('générer une image') ||
        lower.includes('générer un visuel') ||
        lower.includes('créer un visuel') ||
        lower.includes('z-image'));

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

    const isReverseEngineerRequest = !isSiteOrAppRequest && asksToAnalyzeMedia;

    const isAnimatedVisualRequest =
      overrideMode === 'animated_visual' ||
      (!isSiteOrAppRequest &&
        !isExplainIntent &&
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

    const isVideoRequest =
      overrideMode === 'video_or_assemble' ||
      hasMediaAssemblyCue ||
      (!isSiteOrAppRequest &&
        !isIllustrateRequest &&
        !isAvatarRequest &&
        !isExplainIntent &&
        !isReverseEngineerRequest &&
        !isAnimatedVisualRequest &&
        (asksToMake('vidéo|video|vidéos|videos|clip|reel|short|montage') ||
          lower.includes('de zéro') ||
          lower.includes('de zero') ||
          /(mouvement de caméra|mouvement de camera|travelling|plan orbital)/.test(lower)));

    const isResearchRequest =
      !isSiteOrAppRequest &&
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
      if (isSiteOrAppRequest) {
        const isCloneIntent =
          lower.includes('cloner') ||
          lower.includes('reproduire') ||
          lower.includes('rebrand') ||
          lower.includes('replica');
        setLiveQueueStatus(
          isCloneIntent
            ? "Andrea analyse et reconstruit l'architecture complète du projet..."
            : "Andrea conçoit l'architecture et le code interactif..."
        );
        await new Promise((r) => setTimeout(r, 350));
        const replicaPlan = isCloneIntent ? await runReplicaSkill(textToSend) : undefined;
        const { title, html, files, summary, audit } = generateAppCodeFromPrompt(textToSend);
        setLiveQueueStatus(null);

        const project: ActiveCodeProject = {
          id: `proj_${Date.now()}`,
          title: replicaPlan?.brandName || title,
          prompt: textToSend,
          html: replicaPlan?.generatedHtml || html,
          files,
          audit,
          history: [
            { role: 'user', text: textToSend },
            { role: 'andrea', text: summary },
          ],
        };

        appendMessagesAndFocusLast([
          {
            id: `andrea_code_${Date.now()}`,
            sender: 'andrea',
            text: `${displayName}, j'ai généré votre projet **${project.title}** et ouvert l'espace Code & Aperçu en direct.`,
            replica: replicaPlan,
            attachmentName: 'code_project_opened',
            timestamp: Date.now(),
          },
        ]);

        if (onOpenCodeBuilder) {
          onOpenCodeBuilder(project);
        }
      } else if (isRemoveBgRequest || isEnhanceQualityRequest) {
        const lastImgMsg = [...messages].reverse().find((m) => Boolean(m.imageUrl));
        let sourceUrl = '';
        if (currentFile && currentFile.type.startsWith('image/')) {
          sourceUrl = URL.createObjectURL(currentFile);
        } else if (lastImgMsg?.imageUrl) {
          sourceUrl = lastImgMsg.imageUrl;
        } else {
          const gen = await generateImageZImageTurbo(textToSend);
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
              providerUsed: 'Client Synthesis Fallback',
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
        setLiveQueueStatus('Création haute fidélité du visuel (Z-Image-Turbo)...');
        const imgRes = await generateImageZImageTurbo(textToSend);
        setLiveQueueStatus(null);
        if (imgRes.imageUrl) {
          appendMessagesAndFocusLast([
            {
              id: `andrea_img_${Date.now()}`,
              sender: 'andrea',
              text: `Voici votre image haute définition (${imgRes.modelUsed || 'Z-Image-Turbo'}) pour « ${textToSend.slice(0, 60)} ».`,
              imageUrl: imgRes.imageUrl,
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
              providerUsed: 'Client Synthesis Fallback',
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

        const result =
          syncedFiles.length > 0
            ? await assembleDraggedFilesVideo(
                {
                  prompt: `${effectiveText}${brandNotes}`,
                  orderedFiles: syncedFiles,
                  template: selectedTemplate,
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
                  template: selectedTemplate,
                  biasId: selectedBiasId,
                  audioCues: stagedAudioCues,
                  timedEffects: stagedTimedEffects,
                  aspectRatio: ratioToUse,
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
            text: `${result.summaryText}${auditNote}`,
            hook: result.video.hookText,
            video: result.video,
            montageSummary: {
              clipsCount: syncedFiles.length || 3,
              templateName: selectedTemplate?.name,
              timedEffects: result.timedEffectsLabels,
              musicLabels: result.musicLabels,
              biasUsed: result.biasUsed,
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
      } else {
        setLiveQueueStatus('Andrea réfléchit à votre demande...');
        const orReply = await sendOpenRouterChat({
          prompt: textToSend,
          displayName,
          userProfile,
          language,
          history: historySnapshot,
          modelChoice,
        });
        setLiveQueueStatus(null);

        let finalReplyText = orReply.text;
        if (!finalReplyText) {
          const prof = buildProfessorResponse(textToSend, {
            displayName,
            userProfile,
            language,
            history: historySnapshot,
            activeStyle: conversationStyle,
          });
          setConversationStyle(prof.nextStyle);
          finalReplyText = prof.text;
        }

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
          text: prof.text,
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

  return (
    <div
      className={`flex h-full min-h-0 mx-auto w-full px-1.5 sm:px-4 gap-3 select-text overflow-hidden transition-all ${
        isAtelierOpen ? 'max-w-[1520px]' : 'max-w-[960px] sm:px-6'
      }`}
    >
      {/* Fenêtre Montage & Modèles déplacée à GAUCHE lorsqu'on clique sur Montage */}
      {isAtelierOpen && (
        <ChatCreativeDrawer
          onClose={() => setIsAtelierOpen(false)}
          orderedFiles={orderedFiles}
          onAddFiles={handleAddOrderedFiles}
          onAddGeneratedScene={(item) => setOrderedFiles((prev) => [...prev, item])}
          onUpdateOrderedFile={handleUpdateOrderedFile}
          onMoveOrderedFile={handleMoveOrderedFile}
          onRemoveOrderedFile={handleRemoveOrderedFile}
          selectedTemplate={selectedTemplate}
          onSelectTemplate={setSelectedTemplate}
          selectedBiasId={selectedBiasId}
          onSelectBiasId={setSelectedBiasId}
          aspectRatio={atelierAspectRatio}
          onChangeAspectRatio={setAtelierAspectRatio}
          audioCues={stagedAudioCues}
          onAddAudioCue={(cue) => setStagedAudioCues((prev) => [...prev, cue])}
          onRemoveAudioCue={(id) => setStagedAudioCues((prev) => prev.filter((c) => c.id !== id))}
          timedEffects={stagedTimedEffects}
          onAddTimedEffect={(ef) => setStagedTimedEffects((prev) => [...prev, ef])}
          onRemoveTimedEffect={(id) => setStagedTimedEffects((prev) => prev.filter((e) => e.id !== id))}
          onInjectPromptText={(txt) => setInputPrompt(txt)}
          onTriggerExecute={(mode) => void handleSendMessage(undefined, mode)}
          isGenerating={isGenerating}
        />
      )}

      {/* Colonne Discussion principale (à droite quand Montage est ouvert à gauche) */}
      <div
        className={`flex-1 min-w-0 flex flex-col h-full min-h-0 overflow-hidden ${
          isAtelierOpen ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {/* Top Sub-Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 py-2.5 border-b border-[#5A33FF33] mb-2 text-xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[#c4b5fd] font-bold truncate">
              <span className="truncate">Andrea · {displayName}</span>
            </span>
            <span className="text-slate-400 hidden sm:inline">·</span>
            <span className="text-slate-300 font-medium hidden sm:inline whitespace-nowrap">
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
                <span className="text-slate-500 hidden md:inline">·</span>
                <span className="text-[11px] text-emerald-400 font-mono tabular-nums hidden md:inline whitespace-nowrap">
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
                  ? 'bg-[#2a2057] border-amber-400/60 text-amber-300'
                  : 'bg-[#231a4a] hover:bg-[#2a2057] border-[#5A33FF55] text-slate-200'
              }`}
              title={isStudentRole ? 'Biais cognitifs & planning de révisions' : 'Indice psychologie du jour'}
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{language === 'en' ? 'Hint' : 'Indice'}</span>
            </button>

            {isStudentRole && (
              <button
                type="button"
                onClick={() => setIsRevisionPlannerOpen(true)}
                className="flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 px-3 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Organiser mes révisions avec Andrea</span>
              </button>
            )}

            <button
              onClick={exportConversation}
              aria-label="Partager la discussion"
              className="text-slate-200 hover:text-white flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl bg-[#231a4a] hover:bg-[#2a2057] border border-[#5A33FF55] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{language === 'en' ? 'Share' : 'Partager'}</span>
            </button>

            {/* Bouton épuré Montage : logo clapper/film + placeholder discret "Montage" */}
            <button
              type="button"
              onClick={() => setIsAtelierOpen((v) => !v)}
              aria-label="Montage"
              title="Montage"
              className={`flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border transition-colors ${
                isAtelierOpen
                  ? 'bg-[#2563eb] border-sky-300 text-white'
                  : 'bg-[#141b3d] hover:bg-[#1c2654] border-[#273473] text-slate-300 hover:text-white'
              }`}
            >
              <Clapperboard className="w-4 h-4 shrink-0 text-sky-400" />
              <span className="text-[11px] text-slate-300/90">
                {language === 'en' ? 'Montage' : 'Montage'}
                {orderedFiles.length + stagedAudioCues.length + stagedTimedEffects.length > 0
                  ? ` (${orderedFiles.length + stagedAudioCues.length + stagedTimedEffects.length})`
                  : ''}
              </span>
            </button>
          </div>
        </div>

      {/* Case Indice avec Lampe (Rôle Étudiant : Biais cognitifs + Planning éditable | Autres rôles : Conseil psy quotidien) */}
      {showHintBanner && (
        <div className="shrink-0 mb-2.5 rounded-2xl border border-[#5A33FF55] bg-[#1A1930] p-3 sm:p-3.5">
          {isStudentRole ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#231a4a] border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-extrabold text-white flex flex-wrap items-center gap-1.5">
                    <span>{activeStudentMethod.biasName}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-sky-300 font-semibold">{activeStudentMethod.category}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {activeStudentMethod.mechanism} <strong className="text-slate-100">Application :</strong>{' '}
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
                  className="px-2.5 py-1.5 rounded-lg bg-[#231a4a] hover:bg-[#2a2057] border border-[#5A33FF44] text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Autre méthode psy
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage(activeStudentMethod.andreaPrompt)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#231a4a] hover:bg-[#2a2057] border border-[#5A33FF66] text-[11px] font-semibold text-[#c4b5fd] cursor-pointer whitespace-nowrap"
                >
                  Expliquer avec Andrea
                </button>
                <button
                  type="button"
                  onClick={() => setIsRevisionPlannerOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-[11px] font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Organiser mes révisions avec Andrea</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#231a4a] border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-extrabold text-white flex flex-wrap items-center gap-1.5">
                    <span>{dailyPsychTip.title}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-sky-300 font-semibold">{dailyPsychTip.trendTag}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">{todayDateStr}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {dailyPsychTip.insight}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSendMessage(dailyPsychTip.actionPrompt)}
                  className="px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>{language === 'en' ? 'Apply with Andrea' : 'Appliquer avec Andrea'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowHintBanner(false)}
                  aria-label="Masquer l’indice"
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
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
          <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto overflow-x-hidden py-1">
            <div className="bg-[#231a4a] border border-[#5A33FF55] rounded-2xl p-3.5 sm:p-5 shadow-xl">
              <div className="flex items-center gap-3 mb-2">
                <img src="/logo_andrea.svg" alt="Andrea" className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0" />
                <div className="min-w-0">
                  <div className="font-extrabold text-white text-sm sm:text-base truncate">
                    {language === 'en'
                      ? `Hello ${displayName}, I am Andrea.`
                      : `Bonjour ${displayName}, je suis Andrea.`}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[#c4b5fd]">
                    {language === 'en'
                      ? 'Your strategic & creative assistant: clear explanations, real-time style adaptation, 9:16 video creation, and web app building.'
                      : "Votre assistante stratégique & créative : explications détaillées, adaptation du style en direct, création de vidéos 9:16 et d'applications."}
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed mt-2">
                {language === 'en' ? (
                  <>
                    Ask any question for an in-depth explanation, adjust my style anytime, illustrate text into video, or open <strong>Code &amp; Preview</strong> to build a website or web app.
                  </>
                ) : (
                  <>
                    Posez votre question pour recevoir une explication approfondie, demandez-moi d'ajuster mon style (idées de jeu, quiz, plus court), d'illustrer votre texte en vidéo ou d'ouvrir l'espace <strong>Code &amp; Aperçu</strong> pour créer un site ou une application.
                  </>
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {starters.map((st, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(st)}
                  className="p-3 rounded-2xl bg-[#161233] hover:bg-[#211a4a] border border-[#5A33FF44] text-left text-xs text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <div className="font-bold text-sky-300 mb-1">
                    {language === 'en' ? `Idea #${idx + 1}` : `Piste #${idx + 1}`}
                  </div>
                  <div className="line-clamp-2">{st}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            {/* Barre d'actions */}
            <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#1A1930] border border-[#5A33FF33] text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={regenerateLast}
                  className="px-2 sm:px-2.5 py-1 bg-[#231a4a] hover:bg-[#2e2260] text-slate-200 rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3 text-[#8B70FF]" />
                  <span>Régénérer</span>
                </button>
                <button
                  onClick={() => handleSendMessage('Approfondis encore plus ce point en détail')}
                  className="px-2 sm:px-2.5 py-1 bg-[#231a4a] hover:bg-[#2e2260] text-slate-200 rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Play className="w-3 h-3 text-emerald-400" />
                  <span>Approfondir</span>
                </button>
                <button
                  onClick={exportConversation}
                  className="px-2 sm:px-2.5 py-1 bg-[#231a4a] hover:bg-[#2e2260] text-slate-200 rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Download className="w-3 h-3 text-sky-400" />
                  <span className="hidden xs:inline sm:inline">Exporter</span>
                </button>
                <button
                  onClick={() => {
                    setMessages([]);
                  }}
                  className="px-2 sm:px-2.5 py-1 bg-[#231a4a] hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 rounded-lg cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3 text-rose-400" />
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
                    className={`p-3.5 sm:p-4 rounded-2xl border shadow-lg shrink-0 ${
                      isUser
                        ? 'bg-[#201844] border-[#5A33FF44] ml-auto max-w-[88%] sm:max-w-[80%]'
                        : 'bg-[#231a4a] border-[#5A33FF55] w-full flex flex-col'
                    }`}
                  >
                    <div className="space-y-2 flex flex-col justify-start min-w-0">
                      <div className="flex items-center justify-between text-xs shrink-0">
                        <div className="flex items-center gap-2 font-bold text-white">
                          {isUser ? (
                            <>
                              <div className="w-5 h-5 rounded-full bg-[#372b6e] flex items-center justify-center text-[#c4b5fd]">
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
                          <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                            {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {m.hook && (
                        <div className="p-2 rounded-xl bg-[#140E2D] border border-amber-500/40 text-amber-300 text-xs flex items-center gap-2 shrink-0">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="italic font-bold truncate">“{m.hook}”</span>
                        </div>
                      )}

                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full p-2 bg-[#1A1930] border border-[#5A33FF66] rounded-xl text-xs text-white focus:outline-none"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end text-xs">
                            <button
                              onClick={() => {
                                m.text = editingText;
                                setEditingMsgId(null);
                              }}
                              className="px-2.5 py-1 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                            >
                              Sauvegarder
                            </button>
                            <button
                              onClick={() => setEditingMsgId(null)}
                              className="px-2.5 py-1 bg-slate-800 text-slate-300 rounded-lg cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                          {m.text}
                        </p>
                      )}

                      {m.imageUrl && (
                        <div className="pt-1 flex items-center gap-3 shrink-0">
                          <img
                            src={m.imageUrl}
                            alt="Visuel généré par Andrea"
                            className="h-44 w-44 rounded-xl object-cover border border-[#5A33FF44] shadow-lg"
                          />
                          <a
                            href={m.imageUrl}
                            download={`andrea_visuel_${m.id}.png`}
                            className="px-3 py-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5"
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
                        <div className="text-[11px] text-slate-300 pt-1.5 border-t border-[#5A33FF33] flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
                          <span>{m.montageSummary.clipsCount} plan(s)</span>
                          {m.montageSummary.templateName && (
                            <>
                              <span>·</span>
                              <span className="text-sky-300">{m.montageSummary.templateName}</span>
                            </>
                          )}
                          {m.montageSummary.biasUsed && (
                            <>
                              <span>·</span>
                              <span className="text-amber-300">{m.montageSummary.biasUsed}</span>
                            </>
                          )}
                        </div>
                      )}

                      {m.researchSources && m.researchSources.length > 0 && (
                        <div className="pt-2 border-t border-[#5A33FF33] space-y-1.5">
                          <div className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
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
                                  className="p-2 rounded-xl bg-[#161233] hover:bg-[#1f1947] border border-[#5A33FF44] text-left transition-colors flex items-start justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-white truncate">
                                      {src.title}
                                    </div>
                                    {src.snippet && (
                                      <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">
                                        {src.snippet}
                                      </div>
                                    )}
                                  </div>
                                  <ExternalLink className="w-3 h-3 text-sky-400 shrink-0 mt-0.5" />
                                </a>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-[#5A33FF33] flex items-center justify-between text-xs text-slate-400 shrink-0">
                      <div className="flex items-center gap-1">
                        {!isUser && (
                          <>
                            <button
                              onClick={() => speakMessage(m.text)}
                              className="p-1.5 hover:text-white hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
                              title="Écouter"
                              aria-label="Écouter la réponse"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-[#8B70FF]" />
                            </button>
                            <button
                              onClick={() => copyMessage(m.text)}
                              className="p-1.5 hover:text-white hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
                              title="Copier"
                              aria-label="Copier le message"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => (m.feedback = 1)}
                              aria-label="Utile"
                              className="p-1.5 hover:text-emerald-400 hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => (m.feedback = -1)}
                              aria-label="À améliorer"
                              className="p-1.5 hover:text-rose-400 hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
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
                          className="px-2 py-0.5 hover:text-white rounded text-[11px] cursor-pointer flex items-center gap-1"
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
                <div className="p-3 rounded-2xl bg-[#231a4a] border border-[#5A33FF66] text-xs text-[#c4b5fd] flex items-center gap-2.5 animate-pulse shrink-0">
                  <RefreshCw className="w-4 h-4 text-[#8B70FF] animate-spin shrink-0" />
                  <span>{liveQueueStatus || 'Traitement en cours...'}</span>
                </div>
              )}
              <div ref={messagesEndRef} className="h-px shrink-0" />
            </div>
          </div>
        )}
      </div>

      {voiceNotice && (
        <div className="shrink-0 mb-1.5 px-3 py-1.5 rounded-xl bg-[#1e1b4b] border border-amber-500/40 text-amber-200 text-xs">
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
          className={`relative w-full bg-[#1A1930] border rounded-3xl shadow-2xl p-2.5 transition-all ${
            isComposerDragOver
              ? 'border-[#38bdf8] shadow-[0_0_0_4px_rgba(56,189,248,0.22)]'
              : 'border-[#5A33FF55] focus-within:border-[#8B70FF] focus-within:shadow-[0_0_0_3px_rgba(90,51,255,0.18)]'
          }`}
        >
          {/* Éléments préparés dans le message (modèle, fichiers dans l'ordre, musiques, effets) */}
          {(attachedFile ||
            selectedTemplate ||
            orderedFiles.length > 0 ||
            stagedAudioCues.length > 0 ||
            stagedTimedEffects.length > 0) && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5 px-1 text-[11px]">
              {selectedTemplate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#172152] border border-[#3b82f6] text-sky-200 font-semibold">
                  <Clapperboard className="w-3 h-3" />
                  <span>{selectedTemplate.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedTemplate(null)}
                    className="hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {orderedFiles.map((f, idx) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#201844] border border-[#5A33FF66] text-slate-200"
                >
                  <span className="font-mono font-bold text-sky-300">#{idx + 1}</span>
                  <span className="truncate max-w-[110px]">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveOrderedFile(f.id)}
                    className="hover:text-rose-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {stagedAudioCues.map((ac) => (
                <span
                  key={ac.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0d2438] border border-emerald-500/50 text-emerald-200"
                >
                  <Music className="w-3 h-3" />
                  <span className="truncate max-w-[120px]">{ac.track.title}</span>
                  <span className="font-mono text-[10px] tabular-nums">
                    {ac.startTime}s–{ac.endTime}s
                  </span>
                  <button
                    type="button"
                    onClick={() => setStagedAudioCues((prev) => prev.filter((x) => x.id !== ac.id))}
                    className="hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {stagedTimedEffects.map((ef) => (
                <span
                  key={ef.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#271b45] border border-amber-400/50 text-amber-200"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>{ef.label}</span>
                  <span className="font-mono text-[10px] tabular-nums">@{ef.atSecond}s</span>
                  <button
                    type="button"
                    onClick={() => setStagedTimedEffects((prev) => prev.filter((x) => x.id !== ef.id))}
                    className="hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {attachedFile && (
                <span className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#231a4a] border border-[#5A33FF55] text-emerald-300">
                  <Paperclip className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[180px]">{attachedFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    aria-label="Retirer le fichier joint"
                    className="p-0.5 hover:bg-white/10 cursor-pointer shrink-0"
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
            className="w-full bg-transparent text-white placeholder-slate-400 text-sm outline-none resize-none px-2 pt-1 leading-relaxed min-h-[44px] max-h-36"
            rows={2}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
            <div className="relative flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setShowPlusPopover(!showPlusPopover)}
                className="w-9 h-9 shrink-0 rounded-full bg-[#231a4a] hover:bg-[#2a2057] border border-[#5A33FF66] text-slate-200 hover:text-white flex items-center justify-center text-lg font-bold cursor-pointer transition-colors"
                title="Actions & Fichiers"
                aria-label="Actions et fichiers"
                aria-expanded={showPlusPopover}
              >
                +
              </button>

              <button
                type="button"
                onClick={() => setModelChoice(modelChoice === 'puissant' ? 'rapide' : 'puissant')}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#231a4a] hover:bg-[#2a2057] border border-[#5A33FF44] text-[11px] font-bold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap transition-colors"
                title="Changer de mode (Instant / Puissant)"
                aria-label="Changer de mode"
              >
                <Zap className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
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
                  <div className="absolute bottom-full mb-2 left-0 w-[min(18rem,calc(100vw-3rem))] max-h-[60vh] overflow-y-auto bg-[#1A1930] border border-[#5A33FF55] rounded-2xl p-3.5 shadow-2xl z-50 text-xs space-y-2.5">
                    <div className="space-y-1">
                      <div className="font-bold text-white">Modèle</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => setModelChoice('rapide')}
                          className={`py-1.5 px-2 rounded-lg font-bold cursor-pointer ${
                            modelChoice === 'rapide' ? 'bg-[#2563eb] text-white' : 'bg-[#201844] text-slate-300'
                          }`}
                        >
                          Instant
                        </button>
                        <button
                          onClick={() => setModelChoice('puissant')}
                          className={`py-1.5 px-2 rounded-lg font-bold cursor-pointer ${
                            modelChoice === 'puissant' ? 'bg-[#2563eb] text-white' : 'bg-[#201844] text-slate-300'
                          }`}
                        >
                          Puissant
                        </button>
                      </div>
                    </div>

                    <div className="h-px bg-[#5A33FF22]" />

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
                        className="w-full py-1.5 px-3 bg-[#201844] hover:bg-[#2a2057] text-[#c4b5fd] rounded-xl border border-[#5A33FF44] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Joindre / glisser des médias dans l’ordre</span>
                      </button>
                    </div>

                    <div className="h-px bg-[#5A33FF22]" />

                    <div className="space-y-1.5">
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          setIsAtelierOpen(true);
                        }}
                        className="w-full py-1.5 px-2.5 bg-[#172152] hover:bg-[#203075] text-left text-sky-200 rounded-lg font-semibold flex items-center gap-2 cursor-pointer"
                      >
                        <Clapperboard className="w-3.5 h-3.5 text-sky-400" />
                        <span>Ouvrir Atelier Modèles &amp; Musiques</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          const base = inputPrompt.trim();
                          handleSendMessage(
                            base ? `Crée un visuel animé interactif sur : ${base}` : undefined,
                            'animated_visual'
                          );
                        }}
                        className="w-full py-1.5 px-2.5 bg-[#201844] hover:bg-[#2a2057] text-left text-slate-200 rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 text-amber-300" />
                        <span>Créer un visuel animé interactif</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          const base = inputPrompt.trim();
                          handleSendMessage(
                            base ? `Crée une vidéo de zéro avec Z-Image sur : ${base}` : undefined,
                            'video_or_assemble'
                          );
                        }}
                        className="w-full py-1.5 px-2.5 bg-[#201844] hover:bg-[#2a2057] text-left text-slate-200 rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5 text-purple-400" />
                        <span>Créer une vidéo Z-Image de zéro</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          handleSendMessage('Créer un site web moderne pour mon activité');
                        }}
                        className="w-full py-1.5 px-2.5 bg-[#201844] hover:bg-[#2a2057] text-left text-slate-200 rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Code2 className="w-3.5 h-3.5 text-sky-400" />
                        <span>Créer un site ou une app</span>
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
                        className="w-full py-1.5 px-2.5 bg-[#201844] hover:bg-[#2a2057] text-left text-slate-200 rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Générer une image (Z-Image-Turbo)</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowPlusPopover(false);
                          handleSendMessage('Illustrer mon texte en vidéo animée');
                        }}
                        className="w-full py-1.5 px-2.5 bg-[#201844] hover:bg-[#2a2057] text-left text-slate-200 rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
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
                        className="w-full py-1.5 px-2.5 bg-[#201844] hover:bg-[#2a2057] text-left text-slate-200 rounded-lg font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 text-cyan-400" />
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
                    ? 'bg-emerald-600 text-white shadow-md animate-pulse'
                    : 'bg-[#231a4a] hover:bg-[#2a2057] border border-[#5A33FF66] text-[#c4b5fd] hover:text-white'
                }`}
                title="Dialogue vocal continu mains-libres (style assistant vocal)"
                aria-label="Activer le mode dialogue vocal continu"
              >
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{handsFreeMode ? 'Vocal actif' : 'Vocal continu'}</span>
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isListening && !handsFreeMode
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-[#2a2057] hover:bg-[#372b6e] border border-[#5A33FF66] text-[#c4b5fd] hover:text-white'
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
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#5A33FF66] bg-[#11173b] shadow-2xl overflow-hidden">
            <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-[#273473] bg-[#0d122c] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                    Organiser mes révisions avec Andrea
                  </h2>
                  <p className="text-[11px] text-slate-400 truncate">
                    Renseignez vos cours directement ci-dessous, générez votre planning et modifiez chaque créneau librement.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRevisionPlannerOpen(false)}
                aria-label="Fermer le planning"
                className="p-1.5 rounded-lg bg-[#141b3d] hover:bg-[#1b2766] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-4 sm:p-6 space-y-5">
              {/* Étape 1 : Saisie directe des cours et paramètres */}
              <div className="rounded-xl border border-[#273473] bg-[#0d122c] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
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
                    className="px-2.5 py-1 rounded-lg bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-xs font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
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
                        className="sm:col-span-6 px-3 py-1.5 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white"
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
                        className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white"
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
                        className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setStudyCourses((prev) =>
                            prev.length > 1 ? prev.filter((c) => c.id !== course.id) : prev
                          )
                        }
                        title="Retirer ce cours"
                        className="sm:col-span-1 p-1.5 rounded-lg bg-[#141b3d] hover:bg-rose-950 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#1e2754] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                    <label className="flex items-center gap-2">
                      <span>Heures / jour :</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={studyHoursPerDay}
                        onChange={(e) => setStudyHoursPerDay(Math.max(1, Math.min(10, Number(e.target.value) || 2)))}
                        className="w-16 px-2 py-1 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white font-mono tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span>Moment :</span>
                      <select
                        value={studyPreferredSlot}
                        onChange={(e) =>
                          setStudyPreferredSlot(e.target.value as 'Matin' | 'Après-midi' | 'Soir' | 'Mixte')
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white"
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
                    className="px-3.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Générer / Recalculer le planning</span>
                  </button>
                </div>
              </div>

              {/* Étape 2 : Planning généré entièrement éditable */}
              <div className="rounded-xl border border-[#273473] bg-[#0d122c] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white">
                      2. Votre planning personnalisé (modifiable directement)
                    </span>
                    <p className="text-[11px] text-slate-400">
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
                    className="px-2.5 py-1 rounded-lg bg-[#172152] border border-[#2b3c8a] text-xs font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ajouter un créneau</span>
                  </button>
                </div>

                {studyPlanRows.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    Ajoutez vos matières ci-dessus puis cliquez sur <strong>Générer / Recalculer le planning</strong>.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {studyPlanRows.map((row) => (
                      <div
                        key={row.id}
                        className={`grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2 rounded-lg border ${
                          row.done
                            ? 'bg-emerald-950/30 border-emerald-500/40'
                            : 'bg-[#11173b] border-[#232f6b]'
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
                                ? 'bg-emerald-600 border-emerald-400 text-white'
                                : 'bg-[#0d122c] border-[#273473] text-transparent'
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
                            className="w-full px-2 py-1 rounded bg-[#0d122c] border border-[#273473] text-xs text-white"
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
                          className="md:col-span-2 px-2 py-1 rounded bg-[#0d122c] border border-[#273473] text-xs text-sky-300 font-mono tabular-nums"
                        />

                        <input
                          type="text"
                          value={row.course}
                          onChange={(e) =>
                            setStudyPlanRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, course: e.target.value } : r))
                            )
                          }
                          className="md:col-span-3 px-2 py-1 rounded bg-[#0d122c] border border-[#273473] text-xs font-semibold text-white"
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
                          className="md:col-span-1 px-2 py-1 rounded bg-[#0d122c] border border-[#273473] text-xs text-white font-mono tabular-nums"
                        />

                        <input
                          type="text"
                          value={row.method}
                          onChange={(e) =>
                            setStudyPlanRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, method: e.target.value } : r))
                            )
                          }
                          className="md:col-span-3 px-2 py-1 rounded bg-[#0d122c] border border-[#273473] text-[11px] text-slate-200"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setStudyPlanRows((prev) => prev.filter((r) => r.id !== row.id))
                          }
                          aria-label="Supprimer ce créneau"
                          className="md:col-span-1 p-1.5 rounded bg-[#0d122c] hover:bg-rose-950 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <footer className="shrink-0 px-4 sm:px-6 py-3 border-t border-[#273473] bg-[#0d122c] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-emerald-400">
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
                  className="px-3.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold cursor-pointer"
                >
                  Demander le coaching d’Andrea
                </button>
                <button
                  type="button"
                  onClick={() => setIsRevisionPlannerOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#141b3d] border border-[#273473] text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
