import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  Bold,
  Check,
  ChevronDown,
  Clock,
  Contrast,
  Copy,
  CopyPlus,
  Crop,
  Crosshair,
  Disc,
  Download,
  Eraser,
  Film,
  Flame,
  FolderOpen,
  Heart,
  Highlighter,
  Italic,
  KeyRound,
  Lightbulb,
  Loader2,
  Maximize2,
  Minimize2,
  MousePointer,
  Move,
  Music,
  Package,
  Pause,
  PenTool,
  Pipette,
  Play,
  Plus,
  Puzzle,
  Redo2,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  Send,
  Shapes,
  Slash,
  Sliders,
  Smile,
  Snowflake,
  Sparkles,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  AspectRatio,
  AudioTrackClip,
  ClipTransitionType,
  LumetriConfig,
  PhototextEraseBox,
  SubtitleCue,
  VideoMusicAnalysisResult,
  VideoScene,
} from '../types';
import { generateWhisperSubtitles } from '../services/voiceService';
import {
  BUILTIN_MUSIC_TRACKS,
  BUILTIN_SFX_TRACKS,
  OnlineMusicTrack,
  createSynthesizedSfxUrl,
  searchOnlineMusic,
  searchOnlineSoundEffects,
} from '../services/musicSearchService';
import {
  SLIDE_BACKGROUNDS,
  VISUAL_FRAMES,
} from '../services/visualElementsLibrary';
import {
  DEFAULT_CHROMA_KEY,
  DEFAULT_LUMETRI,
  DEFAULT_TRANSFORM,
  buildGradientFromHex,
  buildLumetriCssFilter,
  computeDualClipTransitionCss,
  exportCompositedMontageVideo,
  extractVideoSceneGallery,
  getDimensionsForRatio,
} from '../services/videoCompositorService';
import {
  StudioSlidePage,
  StudioTextItem,
  executeAndreaMontageInstruction,
} from '../services/andreaMontageAgent';
import { MONTAGE_ATTENTION_HINTS } from '../services/andreaHintsService';
import { MontageProjectSnapshot } from '../services/projectStorageService';
import { GradientColorGaugePicker } from './GradientColorGaugePicker';
import {
  DEFAULT_WORKSPACE_CONFIG,
  SHORTCUT_DEFINITIONS,
  WorkspaceConfig,
  interpretChameleonWorkspaceCommand,
} from '../services/workspaceConfigService';
import {
  PluginsState,
  findMatchingRoutineToRun,
  getAspectRatioForExportKit,
  getSubtitleStyleFromPlugin,
  parseCustomRoutineCommand,
  triggerExportWebhooks,
} from '../services/pluginsService';

type TopWriterPanelId =
  | null
  | 'fichier'
  | 'edition'
  | 'insertion'
  | 'fonds_cadres'
  | 'couleurs';

interface StudioChatMessage {
  id: string;
  sender: 'user' | 'andrea';
  text: string;
  timestamp: number;
  mediaAnalysis?: VideoMusicAnalysisResult;
}

interface MontageStudioProps {
  initialViewMode?: 'montage' | 'fullscreen_studio';
  onViewModeChange?: (mode: 'montage' | 'fullscreen_studio') => void;
  isLoggedIn?: boolean;
  initialSnapshot?: MontageProjectSnapshot;
  onLiveSave?: (snapshot: MontageProjectSnapshot) => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
  pluginsState?: PluginsState;
  onUpdatePluginsState?: (next: PluginsState) => void;
  onOpenPlugins?: () => void;
  onOpenCustomizer?: () => void;
  queuedAction?:
    | { id: number; kind: 'routine'; command: string; label: string }
    | { id: number; kind: 'import_url'; url: string; label: string }
    | null;
  onConsumeQueuedAction?: () => void;
}

const FONT_OPTIONS = [
  { label: 'Plus Jakarta', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'Bricolage', value: "'Bricolage Grotesque', sans-serif" },
  { label: 'Manrope', value: "'Manrope', sans-serif" },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', monospace" },
  { label: 'Playfair', value: "'Playfair Display', Georgia, serif" },
  { label: 'Impact Cinéma', value: 'Impact, Charcoal, sans-serif' },
];

const TRANSITION_OPTIONS: Array<{ id: ClipTransitionType; label: string; desc: string }> = [
  { id: 'fade', label: 'Fondu enchaîné', desc: 'Dissolution fluide entre deux scènes ou vidéos' },
  { id: 'white_flash', label: 'Flash blanc', desc: 'Éclat lumineux sur la coupe pour rythme fort' },
  { id: 'slide', label: 'Glisser latéral', desc: 'Le clip suivant glisse par-dessus le premier' },
  { id: 'push', label: 'Pousser (Push)', desc: 'Le nouveau plan pousse le précédent hors cadre' },
  { id: 'zoom_in', label: 'Zoom avant', desc: 'Grossissement dynamique vers le plan suivant' },
  { id: 'zoom_out', label: 'Zoom arrière', desc: 'Recul optique fluide vers la scène suivante' },
  { id: 'masking', label: 'Masquage rideau', desc: 'Ouverture géométrique progressive entre plans' },
  { id: 'whip_pan', label: 'Whip Pan', desc: 'Balayage rapide avec flou de mouvement' },
  { id: 'cut', label: 'Cut net', desc: 'Coupe franche sans recouvrement' },
];

const ESSENTIAL_GRAPHICS = [
  {
    id: 'lower_third',
    name: 'Bandeau Lower-Third',
    text: 'Nom & Titre — Intervenant',
    x: 42,
    y: 82,
    fontSize: 18,
    color: '#ffffff',
    highlightColor: '#2563eb',
  },
  {
    id: 'cinema_title',
    name: 'Titre Cinéma Centré',
    text: 'CHAPITRE 01 · OUVERTURE',
    x: 50,
    y: 22,
    fontSize: 28,
    color: '#ffffff',
    highlightColor: 'transparent',
  },
  {
    id: 'cta_pill',
    name: 'Carton Appel Action',
    text: 'ABONNE-TOI · PARTAGE',
    x: 50,
    y: 86,
    fontSize: 16,
    color: '#0f172a',
    highlightColor: '#facc15',
  },
  {
    id: 'badge_live',
    name: 'Étiquette Sujet',
    text: 'ANALYSE STUDIO HD',
    x: 28,
    y: 14,
    fontSize: 14,
    color: '#f8fafc',
    highlightColor: '#7c3aed',
  },
];

const VIDEO_EFFECT_LIST = [
  { id: 'none', label: 'Aucun effet' },
  { id: 'glow', label: 'Halo Cinéma' },
  { id: 'blur', label: 'Flou Gaussien' },
  { id: 'shake', label: 'Secousse Caméra' },
  { id: 'vignette', label: 'Vignette Sombre' },
  { id: 'prism', label: 'Prisme Chromatique' },
];

const BODY_EFFECT_LIST = [
  { id: 'aura_neon', label: 'Contour Néon Sujet' },
  { id: 'clone_echo', label: 'Écho Mouvement' },
  { id: 'halo_lumiere', label: 'Halo Énergétique' },
];

const FILTER_LIST = [
  { id: 'none', label: 'Original' },
  { id: 'film', label: 'Film Cinéma' },
  { id: 'retro', label: 'Rétro 35mm' },
  { id: 'bw', label: 'N&B Contraste' },
  { id: 'cyber', label: 'Vibrant MMV' },
];

const SPEED_CURVE_PRESETS: Array<{ id: VideoScene['speedCurve']; label: string; speed: number }> = [
  { id: 'normal', label: 'Linéaire 1.0x', speed: 1.0 },
  { id: 'montage', label: 'Montage 1.35x', speed: 1.35 },
  { id: 'hero', label: 'Héroïque 0.65x', speed: 0.65 },
  { id: 'bullet', label: 'Bullet Time 0.45x', speed: 0.45 },
  { id: 'jump', label: 'Jump Cut 1.6x', speed: 1.6 },
  { id: 'flash', label: 'Flash 2.0x', speed: 2.0 },
];

const WAVEFORM_BARS = [28, 52, 74, 42, 88, 65, 34, 92, 58, 46, 80, 68, 36, 84, 62, 48, 76, 54, 90, 44, 66, 38, 72, 50];

export const MontageStudio: React.FC<MontageStudioProps> = ({
  initialViewMode = 'montage',
  onViewModeChange,
  isLoggedIn = false,
  initialSnapshot,
  onLiveSave,
  workspaceConfig,
  onUpdateWorkspaceConfig,
  pluginsState,
  onUpdatePluginsState,
  onOpenPlugins,
  onOpenCustomizer,
  queuedAction,
  onConsumeQueuedAction,
}) => {
  const effectiveConfig = workspaceConfig || DEFAULT_WORKSPACE_CONFIG;
  const [isExpandedWorkspace, setIsExpandedWorkspace] = useState(
    initialViewMode === 'fullscreen_studio'
  );
  useEffect(() => {
    onViewModeChange?.(isExpandedWorkspace ? 'fullscreen_studio' : 'montage');
  }, [isExpandedWorkspace, onViewModeChange]);

  // Barre supérieure d'édition + panneaux Studio (Gauche: Andrea, Centre: Dropzone & Timeline DAW, Droite: Musiques)
  const [openTopPanel, setOpenTopPanel] = useState<TopWriterPanelId>(null);
  const [mobilePanel, setMobilePanel] = useState<'canvas' | 'musiques' | 'andrea'>('canvas');
  const [isDragOverStage, setIsDragOverStage] = useState(false);
  const [isFloatingChatMinimized, setIsFloatingChatMinimized] = useState(false);

  // Case Indice (Lampe) & Enregistrement en direct
  const [showMontageHintBox, setShowMontageHintBox] = useState(true);
  const [montageHintIdx, setMontageHintIdx] = useState(0);
  const [lastLiveSavedAt, setLastLiveSavedAt] = useState<number | null>(null);
  const hasHydratedRef = useRef(false);

  // Ratio & Export
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(initialSnapshot?.aspectRatio || '9:16');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [customBgHex, setCustomBgHex] = useState(initialSnapshot?.customBgHex || '#2563eb');

  // Timeline studio de musique masquée par défaut jusqu'à l'insertion d'un fichier multimédia
  const [hasInsertedMultimedia, setHasInsertedMultimedia] = useState(
    initialSnapshot?.hasInsertedMultimedia ?? false
  );

  // Scènes / Pistes Multimédia
  const [scenes, setScenes] = useState<VideoScene[]>(
    initialSnapshot?.scenes && initialSnapshot.scenes.length > 0
      ? initialSnapshot.scenes
      : [
          {
            id: 'sc_1',
            sceneNumber: 1,
            startTime: 0,
            endTime: 4,
            duration: 4,
            thumbnailUrl: '',
            trackLayer: 1,
            description: 'Scène 1',
            cameraMovement: 'Plan fixe',
            colorGrade: 'Neutre Rec.709',
            subtitleSnippet: 'Séquence d’ouverture',
            transitionToNext: 'white_flash',
            transitionDuration: 0.8,
            speed: 1,
            speedCurve: 'normal',
            lumetri: { ...DEFAULT_LUMETRI },
            transform: { ...DEFAULT_TRANSFORM },
            chromaKey: { ...DEFAULT_CHROMA_KEY },
            mask: { type: 'none', feather: 10, scale: 100, x: 50, y: 50 },
            animation: { inAnim: 'Aucun', outAnim: 'Aucun', comboAnim: 'Aucun', duration: 0.6 },
          },
        ]
  );
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    initialSnapshot?.scenes?.[0]?.id || 'sc_1'
  );

  // Pages / Diapos de la présentation
  const [slides, setSlides] = useState<StudioSlidePage[]>(
    initialSnapshot?.slides && initialSnapshot.slides.length > 0
      ? initialSnapshot.slides
      : [
          {
            id: 'slide_1',
            title: 'Page 1 · Scène principale',
            frameId: '9:16',
            bgCss: SLIDE_BACKGROUNDS[0].css,
            filterId: 'none',
            effectId: 'none',
            bodyEffectId: 'none',
            texts: [
              {
                id: 'txt_intro_1',
                text: 'Titre de votre création',
                style: 'titre',
                startTime: 0,
                duration: 4,
                x: 50,
                y: 20,
                fontSize: 24,
                color: '#ffffff',
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                isBold: true,
                textAlign: 'center',
                highlightColor: 'transparent',
              },
            ],
            elements: [],
            eraseBoxes: [],
          },
        ]
  );
  const [activeSlideId, setActiveSlideId] = useState<string>(
    initialSnapshot?.activeSlideId || initialSnapshot?.slides?.[0]?.id || 'slide_1'
  );
  const [selectedTextId, setSelectedTextId] = useState<string>(
    initialSnapshot?.slides?.[0]?.texts?.[0]?.id || 'txt_intro_1'
  );
  const [selectedElementUid, setSelectedElementUid] = useState<string | null>(null);

  // Historique Undo / Redo
  const [historyPast, setHistoryPast] = useState<Array<{ scenes: VideoScene[]; slides: StudioSlidePage[] }>>([]);
  const [historyFuture, setHistoryFuture] = useState<Array<{ scenes: VideoScene[]; slides: StudioSlidePage[] }>>([]);

  const pushSnapshot = () => {
    setHistoryPast((prev) => [
      ...prev.slice(-18),
      {
        scenes: scenes.map((s) => ({ ...s })),
        slides: slides.map((sl) => ({ ...sl, texts: [...sl.texts], elements: [...sl.elements] })),
      },
    ]);
    setHistoryFuture([]);
  };

  // Transport & Timeline Playback
  const [isPlaying, setIsPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [subtitles, setSubtitles] = useState<SubtitleCue[]>(initialSnapshot?.subtitles || []);
  const primaryVideoRef = useRef<HTMLVideoElement | null>(null);
  const secondaryVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const stageCanvasRef = useRef<HTMLDivElement | null>(null);

  // Inputs cachés d'import (+ Insertion -> Fichier multimédia / Audio local)
  const multimediaInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Audio & Mixage Studio multi-pistes (1 piste par élément audible)
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState<OnlineMusicTrack[]>(BUILTIN_MUSIC_TRACKS);
  const [sfxResults, setSfxResults] = useState<OnlineMusicTrack[]>(BUILTIN_SFX_TRACKS);
  const [activeMusicTrack, setActiveMusicTrack] = useState<OnlineMusicTrack | null>(
    initialSnapshot?.activeMusicTrack || null
  );
  const [audioTracks, setAudioTracks] = useState<AudioTrackClip[]>(() => {
    if (initialSnapshot?.audioTracks && initialSnapshot.audioTracks.length > 0) {
      return initialSnapshot.audioTracks;
    }
    if (initialSnapshot?.activeMusicTrack) {
      const m = initialSnapshot.activeMusicTrack;
      return [
        {
          id: `aud_init_${m.id}`,
          title: m.title,
          artist: m.artist,
          category: m.category === 'Transitions' || m.category === 'Impacts' ? 'sfx' : 'music',
          startTime: 0,
          endTime: Math.max(4, Number((m.duration || 15).toFixed(1))),
          duration: m.duration || 15,
          audioUrl: m.previewUrl || '',
          volume: 75,
          muted: false,
          solo: false,
          color: '#2563eb',
        },
      ];
    }
    return [];
  });
  const [trackStartSecInput, setTrackStartSecInput] = useState<number>(0);
  const [trackEndSecInput, setTrackEndSecInput] = useState<number>(15);
  const [isSearchingAudio, setIsSearchingAudio] = useState(false);
  const [audioSubTab, setAudioSubTab] = useState<'musique' | 'bruitages' | 'mixer'>('musique');
  const [audioMixer, setAudioMixer] = useState({
    v1Volume: 90,
    v2Volume: 90,
    musicVolume: 75,
    sfxVolume: 85,
    voiceVolume: 100,
    muteV1: false,
    vocalEnhance: true,
    beatMatchEnabled: false,
  });
  const audioTrackElementsRef = useRef<Record<string, HTMLAudioElement>>({});

  // Andrea IA — Assistant conversationnel à gauche (toutes les compétences sauf Musiques)
  const [andreaInput, setAndreaInput] = useState('');
  const [isAndreaWorking, setIsAndreaWorking] = useState(false);
  const [andreaMessages, setAndreaMessages] = useState<StudioChatMessage[]>(
    initialSnapshot?.andreaMessages && initialSnapshot.andreaMessages.length > 0
      ? initialSnapshot.andreaMessages
      : [
          {
            id: 'andrea_welcome_1',
            sender: 'andrea',
            text: 'Bonjour ! Je monte directement vos vidéos et visuels ici. Déposez vos médias au centre, puis demandez-moi des transitions entre deux vidéos, l’étalonnage Lumetri, le détourage, la netteté HD, des GIFs, des sous-titres ou de placer une musique à un moment précis.',
            timestamp: Date.now(),
          },
        ]
  );
  const andreaScrollRef = useRef<HTMLDivElement | null>(null);

  // Enregistrement automatique en direct dès le commencement du projet (si connecté)
  useEffect(() => {
    if (!isLoggedIn || !onLiveSave) return;
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      if (!initialSnapshot) {
        return;
      }
    }
    const timer = setTimeout(() => {
      onLiveSave({
        scenes,
        slides,
        activeSlideId,
        aspectRatio,
        subtitles,
        activeMusicTrack,
        audioTracks,
        hasInsertedMultimedia,
        customBgHex,
        andreaMessages: andreaMessages.slice(-20),
      });
      setLastLiveSavedAt(Date.now());
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isLoggedIn,
    scenes,
    slides,
    activeSlideId,
    aspectRatio,
    subtitles,
    activeMusicTrack,
    audioTracks,
    hasInsertedMultimedia,
    customBgHex,
    andreaMessages,
  ]);

  // Drag sur la feuille de travail
  const [draggingTarget, setDraggingTarget] = useState<
    | { kind: 'text'; id: string }
    | { kind: 'element'; uid: string }
    | null
  >(null);

  const activeSlide = useMemo(
    () => slides.find((s) => s.id === activeSlideId) || slides[0],
    [slides, activeSlideId]
  );
  const selectedScene = useMemo(
    () => scenes.find((s) => s.id === selectedSceneId) || scenes[0],
    [scenes, selectedSceneId]
  );
  const selectedText = useMemo(
    () => activeSlide?.texts.find((t) => t.id === selectedTextId) || activeSlide?.texts[0] || null,
    [activeSlide, selectedTextId]
  );

  const totalDuration = useMemo(
    () => Math.max(1, scenes.reduce((acc, s) => acc + (s.duration || 3), 0)),
    [scenes]
  );

  const timelineSpanSec = useMemo(() => {
    const maxAudioEnd = audioTracks.reduce((mx, t) => Math.max(mx, t.endTime || 0), 0);
    return Math.max(totalDuration, maxAudioEnd, 35);
  }, [totalDuration, audioTracks]);

  // Calcul Clip A + Clip B + progression de transition en temps réel
  const playbackFrameState = useMemo(() => {
    let cursor = 0;
    let activeIdx = 0;
    for (let i = 0; i < scenes.length; i++) {
      const dur = scenes[i].duration || 3;
      if (playhead <= cursor + dur || i === scenes.length - 1) {
        activeIdx = i;
        break;
      }
      cursor += dur;
    }
    const current = scenes[activeIdx] || scenes[0];
    const next = scenes[activeIdx + 1] || null;
    const dur = current?.duration || 3;
    const localTime = Math.max(0, playhead - cursor);
    const transDur = Math.min(dur * 0.45, current?.transitionDuration || 0.7);
    const transType = current?.transitionToNext || 'fade';
    const inTransition = Boolean(next && localTime >= dur - transDur && transType !== 'cut');
    const transitionProgress = inTransition
      ? Math.max(0, Math.min(1, (localTime - (dur - transDur)) / Math.max(0.05, transDur)))
      : 0;

    return {
      current,
      next,
      activeIdx,
      localTime,
      inTransition,
      transitionType: transType,
      transitionProgress,
    };
  }, [scenes, playhead]);

  const effectivePlaybackSpan = audioTracks.length > 0 ? Math.max(totalDuration, ...audioTracks.map((t) => t.endTime)) : totalDuration;

  // Boucle de lecture fluide
  useEffect(() => {
    if (!isPlaying) return;
    let lastTs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setPlayhead((prev) => {
        const speedMult = playbackFrameState.current?.speed || 1;
        const nextVal = prev + dt * speedMult;
        if (nextVal >= effectivePlaybackSpan) return 0;
        return Number(nextVal.toFixed(2));
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, effectivePlaybackSpan, playbackFrameState.current?.speed]);

  // Synchronisation lecture <video> et pistes audio multiples (type beatbox DAW)
  useEffect(() => {
    const v1 = primaryVideoRef.current;
    if (v1 && playbackFrameState.current?.mediaType === 'video' && playbackFrameState.current.mediaUrl) {
      if (isPlaying && v1.paused && !playbackFrameState.current.isFrozen) {
        v1.play().catch(() => {});
      } else if ((!isPlaying || playbackFrameState.current.isFrozen) && !v1.paused) {
        v1.pause();
      }
      if (!isPlaying && v1.readyState >= 1) {
        const dur = v1.duration || 4;
        const targetT = playbackFrameState.current.isReversed
          ? Math.max(0, dur - playbackFrameState.localTime)
          : playbackFrameState.localTime % Math.max(0.2, dur);
        if (Math.abs(v1.currentTime - targetT) > 0.25) {
          v1.currentTime = targetT;
        }
      }
    }
    const v2 = secondaryVideoRef.current;
    if (v2 && playbackFrameState.next?.mediaType === 'video' && playbackFrameState.next.mediaUrl) {
      if (playbackFrameState.inTransition && isPlaying && v2.paused) {
        v2.currentTime = 0;
        v2.play().catch(() => {});
      } else if (!playbackFrameState.inTransition && !v2.paused) {
        v2.pause();
      }
    }

    // Lecture simultanée de chaque piste audio selon son intervalle [startTime..endTime]
    const anySolo = audioTracks.some((t) => t.solo);
    const activeIds = new Set(audioTracks.map((t) => t.id));
    Object.keys(audioTrackElementsRef.current).forEach((id) => {
      if (!activeIds.has(id)) {
        audioTrackElementsRef.current[id]?.pause();
        delete audioTrackElementsRef.current[id];
      }
    });

    audioTracks.forEach((clip) => {
      if (!clip.audioUrl) return;
      let el = audioTrackElementsRef.current[clip.id];
      if (!el) {
        el = new Audio(clip.audioUrl);
        audioTrackElementsRef.current[clip.id] = el;
      } else if (el.src !== clip.audioUrl) {
        el.src = clip.audioUrl;
      }

      const masterScale = clip.category === 'sfx' ? audioMixer.sfxVolume / 100 : audioMixer.musicVolume / 100;
      const shouldMute = clip.muted || (anySolo && !clip.solo);
      el.volume = shouldMute ? 0 : Math.max(0, Math.min(1, (clip.volume / 100) * masterScale));

      const inRange = playhead >= clip.startTime && playhead <= clip.endTime;
      if (isPlaying && inRange && !shouldMute) {
        const localOffset = Math.max(0, playhead - clip.startTime);
        const modOffset = el.duration && Number.isFinite(el.duration) && el.duration > 0 ? localOffset % el.duration : localOffset;
        if (Math.abs(el.currentTime - modOffset) > 0.45) {
          try {
            el.currentTime = modOffset;
          } catch {}
        }
        if (el.paused) {
          el.play().catch(() => {});
        }
      } else if (!el.paused) {
        el.pause();
      }
    });
  }, [isPlaying, playhead, playbackFrameState, audioTracks, audioMixer.musicVolume, audioMixer.sfxVolume]);

  useEffect(() => {
    if (andreaScrollRef.current) {
      andreaScrollRef.current.scrollTop = andreaScrollRef.current.scrollHeight;
    }
  }, [andreaMessages]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 3400);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const last = historyPast[historyPast.length - 1];
    setHistoryFuture((f) => [
      { scenes: scenes.map((s) => ({ ...s })), slides: slides.map((sl) => ({ ...sl })) },
      ...f.slice(0, 18),
    ]);
    setHistoryPast((p) => p.slice(0, -1));
    setScenes(last.scenes);
    setSlides(last.slides);
    showToast('Action annulée');
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryPast((p) => [
      ...p.slice(-18),
      { scenes: scenes.map((s) => ({ ...s })), slides: slides.map((sl) => ({ ...sl })) },
    ]);
    setHistoryFuture((f) => f.slice(1));
    setScenes(next.scenes);
    setSlides(next.slides);
    showToast('Action rétablie');
  };

  const TRACK_PALETTE = ['#2563eb', '#7c3aed', '#0891b2', '#059669', '#d97706', '#db2777'];

  const handleAddAudioTrackClip = (
    track: OnlineMusicTrack,
    isSfx = false,
    customStart?: number,
    customEnd?: number
  ) => {
    const resolvedUrl: string =
      track.previewUrl ||
      createSynthesizedSfxUrl(
        track.sfxKind || (isSfx ? 'whoosh' : 'bell'),
        track.freq,
        Math.min(2.8, track.duration || 2.0)
      ) ||
      '';

    const start = Math.max(0, Number((customStart ?? trackStartSecInput ?? 0).toFixed(1)));
    const defaultSpan = isSfx ? Math.max(1.5, track.duration || 2) : Math.max(5, track.duration || 15);
    const end = Math.max(
      start + 0.8,
      Number((customEnd ?? (trackEndSecInput > start ? trackEndSecInput : start + defaultSpan)).toFixed(1))
    );

    const newClip: AudioTrackClip = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: track.title,
      artist: track.artist,
      category: isSfx ? 'sfx' : 'music',
      startTime: start,
      endTime: end,
      duration: track.duration || Number((end - start).toFixed(1)),
      audioUrl: resolvedUrl,
      volume: isSfx ? 85 : 75,
      muted: false,
      solo: false,
      color: TRACK_PALETTE[audioTracks.length % TRACK_PALETTE.length],
    };

    setAudioTracks((prev) => [...prev, newClip]);
    if (!isSfx) setActiveMusicTrack({ ...track, previewUrl: resolvedUrl });
    setHasInsertedMultimedia(true);

    if (resolvedUrl && audioPlayerRef.current) {
      audioPlayerRef.current.src = resolvedUrl;
      audioPlayerRef.current.volume = audioMixer.musicVolume / 100;
      audioPlayerRef.current.play().catch(() => {});
    }
    showToast(`Piste audio ajoutée (${start}s → ${end}s) : ${track.title}`);
  };

  const handleUpdateAudioTrack = (id: string, patch: Partial<AudioTrackClip>) => {
    setAudioTracks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        if (next.startTime < 0) next.startTime = 0;
        if (next.endTime <= next.startTime) next.endTime = Number((next.startTime + 0.5).toFixed(1));
        return next;
      })
    );
  };

  const handleDeleteAudioTrack = (id: string) => {
    audioTrackElementsRef.current[id]?.pause();
    delete audioTrackElementsRef.current[id];
    setAudioTracks((prev) => prev.filter((t) => t.id !== id));
    showToast('Piste audio retirée');
  };

  // Insertion unifiée "+ Fichier multimédia" ou Drag & Drop (vidéos, images & fichiers audio multiples)
  const handleInsertMultimediaFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    pushSnapshot();
    const files = Array.from(fileList);
    setOpenTopPanel(null);
    setHasInsertedMultimedia(true);

    const visualFiles = files.filter((f) => !f.type.startsWith('audio/'));
    const audioFiles = files.filter((f) => f.type.startsWith('audio/'));

    audioFiles.forEach((audFile) => {
      const url = URL.createObjectURL(audFile);
      handleAddAudioTrackClip(
        {
          id: `drop_aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          title: audFile.name.replace(/\.[^.]+$/, ''),
          artist: 'Fichier audio local',
          category: 'Musiques',
          duration: 20,
          previewUrl: url,
          freq: 260,
        },
        false
      );
    });

    if (visualFiles.length === 0) return;

    const baseScenes = scenes.some((s) => Boolean(s.mediaUrl)) ? [...scenes] : [];
    const newClipIds: string[] = [];

    for (let i = 0; i < visualFiles.length; i++) {
      const file = visualFiles[i];
      const url = URL.createObjectURL(file);
      const isImage = file.type.startsWith('image/');
      const clipId = `media_${Date.now()}_${i}`;
      newClipIds.push(clipId);

      let duration = isImage ? 3.5 : 5.0;
      let sceneFrames: string[] = isImage ? [url] : [];

      if (!isImage) {
        const extracted = await extractVideoSceneGallery(url, 5);
        if (extracted.frames.length > 0) sceneFrames = extracted.frames;
        if (extracted.duration > 0) duration = Math.min(30, Math.max(1.5, extracted.duration));
      } else {
        const uid = `img_${Date.now()}_${i}`;
        setSlides((prev) =>
          prev.map((sl) =>
            sl.id === activeSlideId
              ? {
                  ...sl,
                  elements: [
                    ...sl.elements,
                    {
                      uid,
                      elementId: uid,
                      name: file.name.replace(/\.[^.]+$/, ''),
                      kind: 'image',
                      src: url,
                      x: 50,
                      y: 50,
                      size: 46,
                      rotation: 0,
                    },
                  ],
                }
              : sl
          )
        );
      }

      baseScenes.push({
        id: clipId,
        sceneNumber: baseScenes.length + 1,
        startTime: 0,
        endTime: duration,
        duration,
        thumbnailUrl: sceneFrames[0] || (isImage ? url : ''),
        mediaUrl: url,
        mediaType: isImage ? 'image' : 'video',
        sceneFrames,
        trackLayer: baseScenes.length % 2 === 0 ? 1 : 2,
        description: file.name.replace(/\.[^.]+$/, '').slice(0, 30),
        cameraMovement: isImage ? 'Image fixe' : 'Piste vidéo',
        colorGrade: 'Neutre Rec.709',
        transitionToNext: 'white_flash',
        transitionDuration: 0.7,
        speed: 1,
        speedCurve: 'normal',
        lumetri: { ...DEFAULT_LUMETRI },
        transform: { ...DEFAULT_TRANSFORM },
        chromaKey: { ...DEFAULT_CHROMA_KEY },
      });
    }

    let acc = 0;
    const normalized = baseScenes.map((sc, idx) => {
      const start = Number(acc.toFixed(1));
      const end = Number((acc + sc.duration).toFixed(1));
      acc = end;
      return { ...sc, sceneNumber: idx + 1, startTime: start, endTime: end };
    });

    setScenes(normalized);
    if (newClipIds[0]) setSelectedSceneId(newClipIds[0]);
    showToast(`${visualFiles.length} fichier(s) multimédia inséré(s) — galerie des scènes prête`);
  };

  const handleImportAudioFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    handleAddAudioTrackClip(
      {
        id: `local_aud_${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        artist: 'Audio Importé',
        category: 'Musiques',
        duration: 20,
        previewUrl: url,
        freq: 260,
      },
      false
    );
    setOpenTopPanel(null);
  };

  const updateSelectedScene = (patch: Partial<VideoScene>) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === selectedScene.id ? { ...s, ...patch } : s))
    );
  };

  const updateSelectedLumetri = (patch: Partial<LumetriConfig>) => {
    setScenes((prev) =>
      prev.map((s) =>
        s.id === selectedScene.id
          ? { ...s, lumetri: { ...DEFAULT_LUMETRI, ...(s.lumetri || {}), ...patch } }
          : s
      )
    );
  };

  const updateActiveSlide = (updater: (slide: StudioSlidePage) => StudioSlidePage) => {
    setSlides((prev) => prev.map((sl) => (sl.id === activeSlideId ? updater(sl) : sl)));
  };

  const updateSelectedText = (patch: Partial<StudioTextItem>) => {
    if (!selectedText) return;
    updateActiveSlide((sl) => ({
      ...sl,
      texts: sl.texts.map((t) => (t.id === selectedText.id ? { ...t, ...patch } : t)),
    }));
  };

  const handleAddSlide = () => {
    pushSnapshot();
    const newId = `slide_${Date.now()}`;
    const newSlide: StudioSlidePage = {
      id: newId,
      title: `Page ${slides.length + 1}`,
      frameId: activeSlide?.frameId || '9:16',
      bgCss: SLIDE_BACKGROUNDS[(slides.length + 1) % SLIDE_BACKGROUNDS.length].css,
      filterId: 'none',
      effectId: 'none',
      bodyEffectId: 'none',
      texts: [
        {
          id: `txt_${Date.now()}`,
          text: `Séquence ${slides.length + 1}`,
          style: 'titre',
          startTime: 0,
          duration: 3.5,
          x: 50,
          y: 28,
          fontSize: 22,
          color: '#ffffff',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          isBold: true,
          textAlign: 'center',
        },
      ],
      elements: [],
      eraseBoxes: [],
    };
    setSlides((prev) => [...prev, newSlide]);
    setActiveSlideId(newId);
    setSelectedTextId(newSlide.texts[0].id);
    setOpenTopPanel(null);
    showToast(`Nouvelle page ajoutée (${newSlide.title})`);
  };

  const handleDuplicateSlide = () => {
    if (!activeSlide) return;
    pushSnapshot();
    const cloneId = `slide_dup_${Date.now()}`;
    const cloned: StudioSlidePage = {
      ...activeSlide,
      id: cloneId,
      title: `${activeSlide.title} (copie)`,
      texts: activeSlide.texts.map((t, i) => ({ ...t, id: `txt_dup_${Date.now()}_${i}` })),
      elements: activeSlide.elements.map((e, i) => ({ ...e, uid: `el_dup_${Date.now()}_${i}` })),
      eraseBoxes: [...(activeSlide.eraseBoxes || [])],
    };
    setSlides((prev) => [...prev, cloned]);
    setActiveSlideId(cloneId);
    showToast('Page dupliquée');
  };

  const handleDeleteSlide = (id: string) => {
    if (slides.length <= 1) {
      showToast('Au moins une page doit rester active');
      return;
    }
    pushSnapshot();
    const remaining = slides.filter((s) => s.id !== id);
    setSlides(remaining);
    if (activeSlideId === id) {
      setActiveSlideId(remaining[0].id);
    }
  };

  const handleSplitSceneAtPlayhead = () => {
    pushSnapshot();
    const idx = playbackFrameState.activeIdx;
    const target = scenes[idx];
    if (!target || target.duration < 1.2) {
      showToast('Clip trop court pour être divisé ici');
      return;
    }
    const splitPoint = Math.max(0.6, Math.min(target.duration - 0.6, playbackFrameState.localTime || target.duration / 2));
    const frames = target.sceneFrames || [];
    const midFrame = Math.max(1, Math.floor(frames.length / 2));

    const partA: VideoScene = {
      ...target,
      duration: Number(splitPoint.toFixed(1)),
      description: `${target.description} (A)`,
      sceneFrames: frames.length > 1 ? frames.slice(0, midFrame) : frames,
    };
    const partB: VideoScene = {
      ...target,
      id: `sc_split_${Date.now()}`,
      duration: Number((target.duration - splitPoint).toFixed(1)),
      description: `${target.description} (B)`,
      sceneFrames: frames.length > 1 ? frames.slice(midFrame) : frames,
      transitionToNext: target.transitionToNext || 'fade',
    };
    const rebuilt: VideoScene[] = [];
    scenes.forEach((s, i) => {
      if (i === idx) rebuilt.push(partA, partB);
      else rebuilt.push(s);
    });
    let acc = 0;
    const normalized = rebuilt.map((s, i) => {
      const st = Number(acc.toFixed(1));
      const en = Number((acc + s.duration).toFixed(1));
      acc = en;
      return { ...s, sceneNumber: i + 1, startTime: st, endTime: en };
    });
    setScenes(normalized);
    setSelectedSceneId(partB.id);
    showToast(`Clip divisé au repère ${playhead.toFixed(1)}s`);
  };

  const handleDuplicateSelectedScene = () => {
    pushSnapshot();
    const clone: VideoScene = {
      ...selectedScene,
      id: `sc_dup_${Date.now()}`,
      description: `${selectedScene.description} (copie)`,
    };
    let acc = 0;
    const next = [...scenes, clone].map((s, i) => {
      const st = Number(acc.toFixed(1));
      const en = Number((acc + s.duration).toFixed(1));
      acc = en;
      return { ...s, sceneNumber: i + 1, startTime: st, endTime: en };
    });
    setScenes(next);
    setSelectedSceneId(clone.id);
    showToast('Clip dupliqué');
  };

  const handleDeleteSelectedScene = () => {
    if (scenes.length <= 1) {
      setScenes([
        {
          ...scenes[0],
          mediaUrl: undefined,
          mediaType: undefined,
          sceneFrames: [],
          thumbnailUrl: '',
          description: 'Scène 1',
        },
      ]);
      setHasInsertedMultimedia(false);
      showToast('Média retiré');
      return;
    }
    pushSnapshot();
    const filtered = scenes.filter((s) => s.id !== selectedScene.id);
    let acc = 0;
    const normalized = filtered.map((s, i) => {
      const st = Number(acc.toFixed(1));
      const en = Number((acc + s.duration).toFixed(1));
      acc = en;
      return { ...s, sceneNumber: i + 1, startTime: st, endTime: en };
    });
    setScenes(normalized);
    setSelectedSceneId(normalized[0].id);
    showToast('Clip supprimé');
  };

  const handleInsertText = (preset?: { text: string; x: number; y: number; fontSize: number; color: string; highlightColor: string; style: string }) => {
    pushSnapshot();
    const id = `txt_${Date.now()}`;
    const brandKitActive = pluginsState?.brandKit.enabled;
    const newTxt: StudioTextItem = {
      id,
      text: preset?.text || 'Nouveau texte',
      style: preset?.style || 'titre',
      startTime: Number(playhead.toFixed(1)),
      duration: 3.5,
      x: preset?.x ?? 50,
      y: preset?.y ?? 48,
      fontSize: preset?.fontSize ?? 22,
      color: preset?.color || (brandKitActive ? pluginsState?.brandKit.secondaryColor : undefined) || '#ffffff',
      fontFamily: (brandKitActive && pluginsState?.brandKit.fontFamily) || "'Plus Jakarta Sans', sans-serif",
      isBold: true,
      textAlign: 'center',
      highlightColor: preset?.highlightColor || (brandKitActive ? pluginsState?.brandKit.primaryColor : undefined) || 'transparent',
      inAnimation: 'Fondu doux',
    };
    updateActiveSlide((sl) => ({ ...sl, texts: [...sl.texts, newTxt] }));
    setSelectedTextId(id);
    setOpenTopPanel(null);
  };

  const handleAddEraseBox = () => {
    pushSnapshot();
    const box: PhototextEraseBox = {
      id: `erase_${Date.now()}`,
      x: 24,
      y: 72,
      width: 52,
      height: 15,
      sampledColor: '#131b3d',
      label: 'Zone gommée',
    };
    updateActiveSlide((sl) => ({
      ...sl,
      eraseBoxes: [...(sl.eraseBoxes || []), box],
    }));
    showToast('Zone gomme photo ajoutée');
  };

  const handleSearchAudio = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSearchingAudio(true);
    try {
      const [mus, sfx] = await Promise.all([
        searchOnlineMusic(musicQuery),
        searchOnlineSoundEffects(musicQuery),
      ]);
      setMusicResults(mus);
      setSfxResults(sfx);
    } finally {
      setIsSearchingAudio(false);
    }
  };

  const handlePlayPreviewTrack = (track: OnlineMusicTrack, isSfx = false) => {
    const url =
      track.previewUrl ||
      createSynthesizedSfxUrl(track.sfxKind || (isSfx ? 'whoosh' : 'bell'), track.freq, Math.min(2.5, track.duration));
    if (url && audioPlayerRef.current) {
      audioPlayerRef.current.src = url;
      audioPlayerRef.current.volume = audioMixer.musicVolume / 100;
      audioPlayerRef.current.play().catch(() => {});
    }
    showToast(`Préécoute : ${track.title}`);
  };

  const handleExportPng = () => {
    const { width, height } = getDimensionsForRatio(aspectRatio);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, customBgHex);
    grad.addColorStop(1, '#0d122c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (primaryVideoRef.current && primaryVideoRef.current.readyState >= 2) {
      ctx.drawImage(primaryVideoRef.current, 0, 0, width, height);
    }

    for (const box of activeSlide?.eraseBoxes || []) {
      ctx.fillStyle = box.sampledColor;
      ctx.fillRect((box.x / 100) * width, (box.y / 100) * height, (box.width / 100) * width, (box.height / 100) * height);
    }

    for (const txt of activeSlide?.texts || []) {
      const px = (txt.x / 100) * width;
      const py = (txt.y / 100) * height;
      const fz = Math.round(txt.fontSize * (width / 380));
      ctx.font = `${txt.isBold ? '800' : '600'} ${fz}px ${txt.fontFamily || 'sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = txt.color || '#ffffff';
      ctx.fillText(txt.text, px, py);
    }

    const link = document.createElement('a');
    link.download = `andrea_visuel_${aspectRatio.replace(':', 'x')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Image PNG exportée');
  };

  const handleExportVideoWebm = async () => {
    if (isExportingVideo) return;
    setIsExportingVideo(true);
    setExportProgress(5);
    const targetRatio =
      pluginsState?.exportKits.enabled
        ? getAspectRatioForExportKit(pluginsState.exportKits.selectedKit)
        : aspectRatio;
    try {
      const blobUrl = await exportCompositedMontageVideo({
        scenes,
        aspectRatio: targetRatio,
        filterId: activeSlide?.filterId,
        texts: activeSlide?.texts.map((t) => ({
          text: t.text,
          x: t.x,
          y: t.y,
          fontSize: t.fontSize,
          color: t.color,
          fontFamily: t.fontFamily,
          isBold: t.isBold,
          highlightColor: t.highlightColor,
          startTime: t.startTime,
          duration: t.duration,
        })),
        elements: activeSlide?.elements.map((e) => ({
          src: e.src,
          x: e.x,
          y: e.y,
          size: e.size,
          rotation: e.rotation,
        })),
        onProgress: (pct, status) => {
          setExportProgress(pct);
          setStatusMessage(status);
        },
      });
      if (blobUrl) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `andrea_montage_${targetRatio.replace(':', 'x')}_${Date.now()}.webm`;
        a.click();

        if (
          pluginsState?.exportKits.enabled &&
          pluginsState.exportKits.autoDownloadSrt &&
          subtitles.length > 0
        ) {
          const toSrtTime = (s: number) => {
            const ms = Math.round((s % 1) * 1000);
            const totalSec = Math.floor(s);
            const sec = totalSec % 60;
            const min = Math.floor(totalSec / 60) % 60;
            const hr = Math.floor(totalSec / 3600);
            const pad = (n: number, w = 2) => String(n).padStart(w, '0');
            return `${pad(hr)}:${pad(min)}:${pad(sec)},${pad(ms, 3)}`;
          };
          const srtBody = subtitles
            .map(
              (cue, idx) =>
                `${idx + 1}\n${toSrtTime(cue.startTime)} --> ${toSrtTime(cue.endTime)}\n${cue.text}\n`
            )
            .join('\n');
          const srtBlob = new Blob([srtBody], { type: 'text/plain;charset=utf-8' });
          const srtUrl = URL.createObjectURL(srtBlob);
          const srtLink = document.createElement('a');
          srtLink.href = srtUrl;
          srtLink.download = `andrea_subtitles_${Date.now()}.srt`;
          srtLink.click();
        }

        if (pluginsState?.cloudWebhooks.enabled) {
          const webhookRes = await triggerExportWebhooks(pluginsState, {
            title: activeSlide?.title || 'Montage Andrea',
            aspectRatio: targetRatio,
            durationSec: scenes.reduce((sum, s) => sum + s.duration, 0),
            scenesCount: scenes.length,
          });
          if (webhookRes.sent > 0) {
            showToast(`Vidéo exportée · ${webhookRes.sent} webhook(s) notifié(s)`);
            return;
          }
        }

        showToast(`Vidéo compositée (${targetRatio}) téléchargée`);
      }
    } finally {
      setIsExportingVideo(false);
      setExportProgress(0);
    }
  };

  const runAndreaInstruction = async (promptText: string) => {
    const prompt = promptText.trim();
    if (!prompt || isAndreaWorking) return;

    setAndreaMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: prompt, timestamp: Date.now() },
    ]);

    // 1. Enregistrement direct d'une compétence / routine sur-mesure depuis le chat Montage
    const parsedRoutine = parseCustomRoutineCommand(prompt);
    if (
      parsedRoutine.isCreateCommand &&
      parsedRoutine.name &&
      parsedRoutine.stepsCommand &&
      pluginsState &&
      onUpdatePluginsState
    ) {
      const created = {
        id: `routine_${Date.now()}`,
        name: parsedRoutine.name,
        description: parsedRoutine.stepsCommand.slice(0, 90),
        stepsCommand: parsedRoutine.stepsCommand,
        enabled: true,
        createdAt: Date.now(),
      };
      onUpdatePluginsState({
        ...pluginsState,
        customRoutines: [created, ...pluginsState.customRoutines],
      });
      setAndreaMessages((prev) => [
        ...prev,
        {
          id: `a_routine_${Date.now()}`,
          sender: 'andrea',
          text: `Compétence sur-mesure enregistrée : **${created.name}**. Lance-la à tout moment depuis Plug-ins ou en écrivant « Lance la routine ${created.name} ».`,
          timestamp: Date.now(),
        },
      ]);
      showToast(`Routine « ${created.name} » créée`);
      return;
    }

    // 2. Mode Caméléon : Andrea adapte en direct la disposition du studio
    if (onUpdateWorkspaceConfig) {
      const chameleon = interpretChameleonWorkspaceCommand(prompt, effectiveConfig);
      if (chameleon.matched) {
        onUpdateWorkspaceConfig(chameleon.nextConfig);
        if (chameleon.suggestedAspectRatio) {
          setAspectRatio(chameleon.suggestedAspectRatio);
        }
        setAndreaMessages((prev) => [
          ...prev,
          {
            id: `a_cam_${Date.now()}`,
            sender: 'andrea',
            text: chameleon.summary,
            timestamp: Date.now(),
          },
        ]);
        showToast('Espace adapté (Mode Caméléon)');
        return;
      }
    }

    const matchedRoutine = pluginsState ? findMatchingRoutineToRun(prompt, pluginsState) : null;
    const brandHint =
      pluginsState?.brandKit.enabled && pluginsState.brandKit.brandName
        ? ` (applique les couleurs de marque ${pluginsState.brandKit.primaryColor}/${pluginsState.brandKit.secondaryColor} et le titre ${pluginsState.brandKit.brandName})`
        : '';
    const effectiveInstruction = matchedRoutine
      ? `${matchedRoutine.stepsCommand}${brandHint}`
      : `${prompt}${brandHint}`;

    setIsAndreaWorking(true);

    try {
      pushSnapshot();
      const mutation = await executeAndreaMontageInstruction(effectiveInstruction, {
        scenes,
        selectedSceneId,
        slides,
        activeSlideId,
        aspectRatio,
        musicTrack: activeMusicTrack,
      });

      if (mutation.nextScenes) {
        setScenes(mutation.nextScenes);
        if (mutation.nextScenes.some((s) => Boolean(s.mediaUrl)) || mutation.nextScenes.length > 1) {
          setHasInsertedMultimedia(true);
        }
      }
      if (mutation.nextSelectedSceneId) setSelectedSceneId(mutation.nextSelectedSceneId);
      if (mutation.nextSlides) {
        if (pluginsState?.brandKit.enabled) {
          const bk = pluginsState.brandKit;
          setSlides(
            mutation.nextSlides.map((sl) => ({
              ...sl,
              texts: sl.texts.map((t) => ({
                ...t,
                fontFamily: bk.fontFamily || t.fontFamily,
              })),
            }))
          );
        } else {
          setSlides(mutation.nextSlides);
        }
      }
      if (mutation.nextActiveSlideId) setActiveSlideId(mutation.nextActiveSlideId);
      if (mutation.nextAspectRatio) setAspectRatio(mutation.nextAspectRatio);
      if (mutation.nextAudioClip) {
        handleAddAudioTrackClip(
          mutation.nextAudioClip.track,
          false,
          mutation.nextAudioClip.startTime,
          mutation.nextAudioClip.endTime
        );
      } else if (mutation.nextMusicTrack) {
        handleAddAudioTrackClip(mutation.nextMusicTrack, false);
      }
      if (mutation.nextSubtitles) setSubtitles(mutation.nextSubtitles);
      if (typeof mutation.previewTransitionAtSec === 'number') {
        setPlayhead(mutation.previewTransitionAtSec);
      }
      if (mutation.triggerPlay) setIsPlaying(true);

      setAndreaMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          sender: 'andrea',
          text: matchedRoutine
            ? `Routine **${matchedRoutine.name}** exécutée : ${mutation.reply}`
            : mutation.reply,
          timestamp: Date.now(),
          mediaAnalysis: mutation.mediaAnalysis,
        },
      ]);
      showToast('Montage peaufiné avec Andrea');
    } catch {
      setAndreaMessages((prev) => [
        ...prev,
        {
          id: `a_err_${Date.now()}`,
          sender: 'andrea',
          text: 'Une erreur passagère est survenue lors de l’application sur le montage. Réessaie ta demande.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsAndreaWorking(false);
    }
  };

  useEffect(() => {
    if (!queuedAction) return;
    if (queuedAction.kind === 'routine') {
      onConsumeQueuedAction?.();
      void runAndreaInstruction(queuedAction.command);
    } else if (queuedAction.kind === 'import_url') {
      onConsumeQueuedAction?.();
      const isVid = /\.(mp4|webm|mov)(\?|$)/i.test(queuedAction.url);
      const newClip: VideoScene = {
        id: `web_media_${Date.now()}`,
        sceneNumber: scenes.length + 1,
        startTime: 0,
        endTime: 4,
        duration: 4,
        thumbnailUrl: isVid ? '' : queuedAction.url,
        mediaUrl: queuedAction.url,
        mediaType: isVid ? 'video' : 'image',
        sceneFrames: isVid ? [] : [queuedAction.url],
        trackLayer: 1,
        description: queuedAction.label.slice(0, 30),
        cameraMovement: isVid ? 'Flux externe' : 'Image web',
        colorGrade: 'Neutre Rec.709',
        transitionToNext: 'white_flash',
        transitionDuration: 0.7,
        speed: 1,
        speedCurve: 'normal',
        lumetri: { ...DEFAULT_LUMETRI },
        transform: { ...DEFAULT_TRANSFORM },
        chromaKey: { ...DEFAULT_CHROMA_KEY },
      };
      const base = scenes.some((s) => Boolean(s.mediaUrl)) ? [...scenes, newClip] : [newClip];
      let acc = 0;
      const normalized = base.map((sc, idx) => {
        const st = Number(acc.toFixed(1));
        const en = Number((acc + sc.duration).toFixed(1));
        acc = en;
        return { ...sc, sceneNumber: idx + 1, startTime: st, endTime: en };
      });
      setScenes(normalized);
      setSelectedSceneId(newClip.id);
      setHasInsertedMultimedia(true);
      showToast(`Média « ${queuedAction.label} » importé depuis Flux Web`);
    }
  }, [queuedAction?.id]);

  const handleSendAndreaPrompt = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const prompt = andreaInput.trim();
    if (!prompt || isAndreaWorking) return;
    setAndreaInput('');
    await runAndreaInstruction(prompt);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingTarget || !stageCanvasRef.current) return;
    const rect = stageCanvasRef.current.getBoundingClientRect();
    const xPct = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100));

    if (draggingTarget.kind === 'text') {
      updateActiveSlide((sl) => ({
        ...sl,
        texts: sl.texts.map((t) =>
          t.id === draggingTarget.id ? { ...t, x: Number(xPct.toFixed(1)), y: Number(yPct.toFixed(1)) } : t
        ),
      }));
    } else if (draggingTarget.kind === 'element') {
      updateActiveSlide((sl) => ({
        ...sl,
        elements: sl.elements.map((el) =>
          el.uid === draggingTarget.uid ? { ...el, x: Number(xPct.toFixed(1)), y: Number(yPct.toFixed(1)) } : el
        ),
      }));
    }
  };

  const stageAspectStyle = useMemo(() => {
    switch (aspectRatio) {
      case '16:9':
        return { aspectRatio: '16 / 9', width: 'min(100%, 580px)', maxHeight: '100%' };
      case '1:1':
        return { aspectRatio: '1 / 1', height: 'min(100%, 420px)', maxWidth: '100%' };
      case '4:5':
        return { aspectRatio: '4 / 5', height: 'min(100%, 440px)', maxWidth: '100%' };
      case '9:16':
      default:
        return { aspectRatio: '9 / 16', height: 'min(100%, 460px)', maxWidth: '100%' };
    }
  }, [aspectRatio]);

  const dualTransitionStyles = useMemo(() => {
    if (!playbackFrameState.inTransition) {
      return {
        outgoingStyle: { opacity: 1 } as React.CSSProperties,
        incomingStyle: { opacity: 0, pointerEvents: 'none' } as React.CSSProperties,
        flashOpacity: 0,
      };
    }
    return computeDualClipTransitionCss(
      playbackFrameState.transitionType,
      playbackFrameState.transitionProgress
    );
  }, [playbackFrameState]);

  const activeClip = playbackFrameState.current;
  const nextClip = playbackFrameState.next;
  const activeFrameDef = useMemo(
    () => VISUAL_FRAMES.find((f) => f.id === activeSlide?.frameId) || VISUAL_FRAMES[0],
    [activeSlide?.frameId]
  );
  const activeSubtitleCue = useMemo(
    () => subtitles.find((c) => playhead >= c.startTime && playhead <= c.endTime) || null,
    [subtitles, playhead]
  );

  const toggleTopPanel = (panel: Exclude<TopWriterPanelId, null>) => {
    setOpenTopPanel((curr) => (curr === panel ? null : panel));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-[#1e2754] bg-[#090d1f] overflow-hidden select-none">
      {/* Inputs cachés d'import unifié (+ Fichier multimédia & Audio) */}
      <input
        ref={multimediaInputRef}
        type="file"
        accept="video/*,image/*,audio/*"
        multiple
        className="hidden"
        onChange={(e) => handleInsertMultimediaFiles(e.target.files)}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => handleImportAudioFile(e.target.files?.[0])}
      />
      <audio ref={audioPlayerRef} className="hidden" />

      {/* ========================================================================
          1. BARRE SUPÉRIEURE D'ÉDITION (Menus uniques sans doublons à droite)
         ======================================================================== */}
      <header className="shrink-0 bg-[#0d122c] border-b border-[#1e2754] relative">
        {/* Ligne 1 : Menus principaux (sans coupure grâce à flex-wrap) */}
        <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#1a2248]">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'fichier', label: 'Fichier' },
                { id: 'edition', label: 'Édition' },
                { id: 'insertion', label: 'Insertion', isPlus: true },
                { id: 'fonds_cadres', label: 'Fonds & Cadres' },
                { id: 'couleurs', label: 'Styles & Couleur' },
              ] as Array<{ id: Exclude<TopWriterPanelId, null>; label: string; isPlus?: boolean }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleTopPanel(m.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap flex items-center gap-1 transition-colors ${
                  m.isPlus
                    ? openTopPanel === 'insertion'
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-[#172152] text-sky-300 border border-[#2b3a82] hover:bg-[#1f2e70]'
                    : openTopPanel === m.id
                    ? 'bg-[#1b2766] text-white'
                    : 'text-slate-300 hover:bg-[#141b3d] hover:text-white'
                }`}
              >
                {m.isPlus && <Plus className="w-3.5 h-3.5" />}
                <span>{m.label}</span>
                <ChevronDown className="w-3 h-3 opacity-75" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {statusMessage && (
              <span className="text-[11px] text-sky-300 bg-[#141b3d] border border-[#273473] px-2.5 py-0.5 rounded-md hidden sm:inline">
                {statusMessage}
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsExpandedWorkspace((v) => !v)}
              title={isExpandedWorkspace ? 'Afficher la barre latérale' : 'Agrandir la feuille de travail'}
              className="px-2 py-1 rounded-md text-[11px] font-medium bg-[#141b3d] border border-[#273473] text-slate-200 hover:text-white flex items-center gap-1"
            >
              {isExpandedWorkspace ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{isExpandedWorkspace ? 'Réduire' : 'Plein espace'}</span>
            </button>
          </div>
        </div>

        {/* Panneaux contextuels des menus du haut */}
        {openTopPanel === 'fichier' && (
          <div className="px-3 py-2 bg-[#11173b] border-b border-[#28346e] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                handleAddSlide();
                setOpenTopPanel(null);
              }}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <CopyPlus className="w-3.5 h-3.5 text-sky-300" /> Nouvelle page
            </button>
            <button
              type="button"
              onClick={() => {
                handleExportPng();
                setOpenTopPanel(null);
              }}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-sky-300" /> Exporter PNG
            </button>
            <button
              type="button"
              onClick={() => {
                handleExportVideoWebm();
                setOpenTopPanel(null);
              }}
              className="px-2.5 py-1 rounded-md bg-[#2563eb] text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5" /> Exporter Vidéo (.webm)
            </button>
          </div>
        )}

        {openTopPanel === 'edition' && (
          <div className="px-3 py-2 bg-[#11173b] border-b border-[#28346e] flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={handleUndo} className="px-2.5 py-1 rounded bg-[#141b3d] border border-[#273473] text-xs text-slate-100">
              Annuler
            </button>
            <button type="button" onClick={handleRedo} className="px-2.5 py-1 rounded bg-[#141b3d] border border-[#273473] text-xs text-slate-100">
              Rétablir
            </button>
            <button type="button" onClick={handleSplitSceneAtPlayhead} className="px-2.5 py-1 rounded bg-[#141b3d] border border-[#273473] text-xs text-slate-100">
              Diviser la scène
            </button>
            <button type="button" onClick={handleDuplicateSelectedScene} className="px-2.5 py-1 rounded bg-[#141b3d] border border-[#273473] text-xs text-slate-100">
              Dupliquer
            </button>
            <button type="button" onClick={() => updateSelectedScene({ isReversed: !selectedScene.isReversed })} className="px-2.5 py-1 rounded bg-[#141b3d] border border-[#273473] text-xs text-slate-100">
              Inverser
            </button>
            <button type="button" onClick={() => updateSelectedScene({ isFrozen: !selectedScene.isFrozen })} className="px-2.5 py-1 rounded bg-[#141b3d] border border-[#273473] text-xs text-slate-100">
              Figer l’image
            </button>
            <button type="button" onClick={handleDeleteSelectedScene} className="px-2.5 py-1 rounded bg-rose-950/70 border border-rose-700/60 text-xs text-rose-200">
              Supprimer
            </button>
          </div>
        )}

        {openTopPanel === 'insertion' && (
          <div className="px-3 py-2 bg-[#11173b] border-b border-[#28346e] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-sky-300 mr-1 flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Insérer :
            </span>
            <button
              type="button"
              onClick={() => multimediaInputRef.current?.click()}
              className="px-3 py-1 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5" /> + Fichier multimédia
            </button>
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-300" /> + Audio local
            </button>
            <button
              type="button"
              onClick={() => {
                setAudioSubTab('musique');
                setMobilePanel('musiques');
                setOpenTopPanel(null);
              }}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Music className="w-3.5 h-3.5 text-pink-300" /> + Musique / Bruitage
            </button>
            <button
              type="button"
              onClick={() => handleInsertText()}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Type className="w-3.5 h-3.5 text-sky-300" /> + Texte
            </button>
            <button
              type="button"
              onClick={handleAddEraseBox}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Eraser className="w-3.5 h-3.5 text-amber-300" /> + Gomme texte
            </button>
            <button
              type="button"
              onClick={handleAddSlide}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <CopyPlus className="w-3.5 h-3.5 text-sky-300" /> + Nouvelle page
            </button>
          </div>
        )}

        {/* MENU DU HAUT : FONDS & CADRES (remplace Transitions en haut, absent de la barre de droite) */}
        {openTopPanel === 'fonds_cadres' && (
          <div className="p-3 bg-[#11173b] border-b border-[#28346e] grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Couleur de fond</span>
                <button type="button" onClick={() => setOpenTopPanel(null)} className="text-slate-400 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <GradientColorGaugePicker
                label="Fond de page (carré + jauge)"
                value={customBgHex}
                compact
                onChange={(hex) => {
                  setCustomBgHex(hex);
                  updateActiveSlide((sl) => ({ ...sl, bgCss: buildGradientFromHex(hex) }));
                }}
              />
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {SLIDE_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => updateActiveSlide((sl) => ({ ...sl, bgCss: bg.css }))}
                    className={`h-7 rounded-md border ${
                      activeSlide?.bgCss === bg.css ? 'border-sky-400 ring-1 ring-sky-400' : 'border-[#273473]'
                    }`}
                    style={{ background: bg.css }}
                    title={bg.label}
                  />
                ))}
              </div>
            </div>

            <div className="md:col-span-8 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">Cadres, Collages & Ratios ({VISUAL_FRAMES.length})</span>
                <div className="flex items-center gap-1">
                  {(['9:16', '16:9', '1:1', '4:5'] as AspectRatio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setAspectRatio(r);
                        updateActiveSlide((sl) => ({ ...sl, frameId: r }));
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        aspectRatio === r ? 'bg-[#2563eb] text-white' : 'bg-[#0b1024] text-slate-300'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto bea-scroll pr-1">
                {VISUAL_FRAMES.map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => {
                      updateActiveSlide((sl) => ({ ...sl, frameId: fr.id }));
                      if (fr.ratio === '16/9') setAspectRatio('16:9');
                      else if (fr.ratio === '1/1') setAspectRatio('1:1');
                      else if (fr.ratio === '4/5') setAspectRatio('4:5');
                      else if (fr.ratio === '9/16') setAspectRatio('9:16');
                    }}
                    className={`p-1.5 rounded-lg border text-left transition-colors ${
                      activeSlide?.frameId === fr.id
                        ? 'bg-[#172152] border-[#2563eb] text-white'
                        : 'bg-[#0b1024] border-[#202959] text-slate-300 hover:border-[#3b4fa8]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold truncate">{fr.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{fr.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MENU DU HAUT : STYLES & COULEUR (Carré + barre de jauge claire/foncée) */}
        {openTopPanel === 'couleurs' && (
          <div className="p-3 bg-[#11173b] border-b border-[#28346e] grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <GradientColorGaugePicker
              label="Couleur de police du texte"
              value={selectedText?.color || '#ffffff'}
              compact
              onChange={(hex) => updateSelectedText({ color: hex })}
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Couleur de surlignage</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateSelectedText({ highlightColor: 'transparent' })}
                    className="text-[10px] text-slate-300 hover:text-white underline"
                  >
                    Transparent
                  </button>
                  <button type="button" onClick={() => setOpenTopPanel(null)} className="text-slate-400 hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <GradientColorGaugePicker
                label="Surlignage texte (carré + jauge)"
                value={
                  selectedText?.highlightColor && selectedText.highlightColor.startsWith('#')
                    ? selectedText.highlightColor
                    : '#2563eb'
                }
                compact
                onChange={(hex) => updateSelectedText({ highlightColor: hex })}
              />
            </div>
          </div>
        )}

        {/* Ligne 2 : Barre d'outils de mise en forme */}
        <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 bg-[#0b1024]">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              title="Annuler"
              className="p-1.5 rounded hover:bg-[#172152] text-slate-300 disabled:opacity-35"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              title="Rétablir"
              className="p-1.5 rounded hover:bg-[#172152] text-slate-300 disabled:opacity-35"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>

            <span className="h-4 w-px bg-[#232f6b] mx-1" />

            <select
              value={selectedText?.fontFamily || FONT_OPTIONS[0].value}
              onChange={(e) => updateSelectedText({ fontFamily: e.target.value })}
              className="px-2 py-1 rounded text-[11px] bg-[#141b3d] border border-[#273473] text-slate-100"
              aria-label="Police"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>

            <select
              value={selectedText?.fontSize || 24}
              onChange={(e) => updateSelectedText({ fontSize: Number(e.target.value) })}
              className="px-1.5 py-1 rounded text-[11px] bg-[#141b3d] border border-[#273473] text-slate-100 w-14"
              aria-label="Taille"
            >
              {[12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 42, 48].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>

            <span className="h-4 w-px bg-[#232f6b] mx-0.5 hidden sm:inline" />

            <button
              type="button"
              onClick={() => updateSelectedText({ isBold: !selectedText?.isBold })}
              title="Gras"
              className={`p-1.5 rounded ${
                selectedText?.isBold ? 'bg-[#2563eb] text-white' : 'text-slate-300 hover:bg-[#172152]'
              }`}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateSelectedText({ isItalic: !selectedText?.isItalic })}
              title="Italique"
              className={`p-1.5 rounded ${
                selectedText?.isItalic ? 'bg-[#2563eb] text-white' : 'text-slate-300 hover:bg-[#172152]'
              }`}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateSelectedText({ isUnderline: !selectedText?.isUnderline })}
              title="Souligné"
              className={`p-1.5 rounded ${
                selectedText?.isUnderline ? 'bg-[#2563eb] text-white' : 'text-slate-300 hover:bg-[#172152]'
              }`}
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateSelectedText({ isStrikethrough: !selectedText?.isStrikethrough })}
              title="Barré"
              className={`p-1.5 rounded ${
                selectedText?.isStrikethrough ? 'bg-[#2563eb] text-white' : 'text-slate-300 hover:bg-[#172152]'
              }`}
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <div className="hidden md:flex items-center gap-0.5 ml-1">
              {(
                [
                  { id: 'left', icon: AlignLeft },
                  { id: 'center', icon: AlignCenter },
                  { id: 'right', icon: AlignRight },
                  { id: 'justify', icon: AlignJustify },
                ] as const
              ).map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateSelectedText({ textAlign: id })}
                  className={`p-1.5 rounded ${
                    selectedText?.textAlign === id ? 'bg-[#1b2766] text-white' : 'text-slate-300 hover:bg-[#172152]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {/* Boutons déclencheurs vers le sélecteur carré + barre de jauge */}
            <button
              type="button"
              onClick={() => toggleTopPanel('couleurs')}
              title="Couleur de police & surlignage (carré + jauge)"
              className="px-2 py-1 rounded hover:bg-[#172152] border border-[#273473] flex items-center gap-1.5 text-[11px] text-slate-200"
            >
              <span
                className="font-bold underline decoration-2"
                style={{ textDecorationColor: selectedText?.color || '#ffffff' }}
              >
                A
              </span>
              <Highlighter className="w-3 h-3 text-amber-300" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportPng}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-semibold text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>Exporter PNG</span>
            </button>
            <button
              type="button"
              onClick={handleExportVideoWebm}
              disabled={isExportingVideo}
              className="px-2.5 py-1 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-[11px] font-semibold text-white flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{exportProgress}%</span>
                </>
              ) : (
                <>
                  <Film className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Exporter Vidéo
                    {pluginsState?.exportKits.enabled
                      ? ` (${getAspectRatioForExportKit(pluginsState.exportKits.selectedKit)})`
                      : ''}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Ligne 3 : Dock de Raccourcis Personnalisables & Plug-ins */}
        {effectiveConfig.visibleModules.shortcuts_dock && (
          <div className="px-3 py-1.5 border-t border-[#182047] bg-[#0a0f24] flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {SHORTCUT_DEFINITIONS.filter((def) =>
                effectiveConfig.pinnedShortcuts.includes(def.id)
              ).map((def) => (
                <button
                  key={def.id}
                  type="button"
                  disabled={isAndreaWorking || (def.id === 'export_video' && isExportingVideo)}
                  onClick={() => {
                    if (def.id === 'export_video') {
                      void handleExportVideoWebm();
                    } else {
                      void runAndreaInstruction(def.andreaInstruction);
                    }
                  }}
                  title={def.description}
                  className="px-2 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-semibold text-slate-200 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
                  <span>{def.shortLabel}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {onOpenCustomizer && (
                <button
                  type="button"
                  onClick={onOpenCustomizer}
                  className="px-2 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-[11px] font-semibold text-sky-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sliders className="w-3 h-3 shrink-0" />
                  <span>Disposition</span>
                </button>
              )}
              {onOpenPlugins && (
                <button
                  type="button"
                  onClick={onOpenPlugins}
                  className="px-2 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-[11px] font-semibold text-sky-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Puzzle className="w-3 h-3 shrink-0" />
                  <span>Plug-ins</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Sélecteur mobile */}
      <div className="flex lg:hidden border-b border-[#1e2754] bg-[#0c1024] shrink-0">
        {(
          [
            { id: 'andrea', label: 'Andrea Monte' },
            { id: 'canvas', label: 'Média & Timeline' },
            { id: 'musiques', label: 'Musiques' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMobilePanel(m.id)}
            className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors ${
              mobilePanel === m.id
                ? 'border-[#2563eb] text-white bg-[#141b3d]'
                : 'border-transparent text-slate-400'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* ========================================================================
          2. CORPS DU STUDIO : MODULABLE (GAUCHE/DROITE/FLOTTANT)
         ======================================================================== */}
      <div
        className="flex-1 min-h-0 flex overflow-hidden relative"
        style={
          {
            '--left-panel-w': `${effectiveConfig.leftPanelWidth}px`,
            '--right-panel-w': `${effectiveConfig.rightPanelWidth}px`,
          } as React.CSSProperties
        }
      >
        {/* DISCUSSION AVEC ANDREA (Gauche, Droite, ou Fenêtre Flottante selon WorkspaceConfig) */}
        {effectiveConfig.visibleModules.andrea_chat && (
          <aside
            className={
              effectiveConfig.chatPosition === 'floating'
                ? `fixed bottom-4 right-4 z-40 w-[340px] max-w-[calc(100vw-2rem)] ${
                    isFloatingChatMinimized ? 'h-12' : 'h-[430px] max-h-[68vh]'
                  } rounded-2xl border border-[#2b3c8a] bg-[#0a0f24] shadow-2xl flex flex-col overflow-hidden`
                : `w-full lg:w-[var(--left-panel-w)] shrink-0 ${
                    effectiveConfig.chatPosition === 'right'
                      ? 'order-3 border-l border-[#1e2754]'
                      : 'order-1 border-r border-[#1e2754]'
                  } bg-[#0a0f24] flex-col min-h-0 ${
                    mobilePanel === 'andrea' ? 'flex' : 'hidden lg:flex'
                  }`
            }
          >
          {/* Bande compacte des Pages / Diapos */}
          <div className="shrink-0 p-2 border-b border-[#182047] bg-[#0d122c] space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-300">
                Pages ({slides.length})
              </span>
              <button
                type="button"
                onClick={handleAddSlide}
                title="Ajouter une page"
                className="px-2 py-0.5 rounded bg-[#172152] hover:bg-[#203075] text-sky-300 text-[10px] font-semibold flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Page
              </button>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto bea-scroll pb-0.5">
              {slides.map((sl, idx) => (
                <div
                  key={sl.id}
                  onClick={() => setActiveSlideId(sl.id)}
                  className={`group shrink-0 w-24 rounded-lg p-1 border cursor-pointer transition-colors ${
                    sl.id === activeSlideId
                      ? 'border-[#2563eb] bg-[#141b3d]'
                      : 'border-[#1e2754] bg-[#0e1329] hover:border-[#2e3c82]'
                  }`}
                >
                  <div
                    className="w-full h-10 rounded border border-white/10 overflow-hidden relative flex items-center justify-center p-1 studio-artwork-canvas"
                    style={{ background: sl.bgCss }}
                  >
                    <span className="text-[8px] text-white/90 font-semibold text-center line-clamp-1">
                      {sl.texts[0]?.text || sl.title}
                    </span>
                    <span className="absolute top-0.5 left-1 text-[8px] font-mono px-1 rounded bg-black/60 text-slate-200">
                      {idx + 1}
                    </span>
                    {slides.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSlide(sl.id);
                        }}
                        title="Supprimer cette page"
                        className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 p-0.5 rounded bg-black/60 text-slate-300 hover:text-rose-400"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Case Discussion Andrea — Monte directement vos vidéos & visuels */}
          <div className="flex-1 min-h-0 flex flex-col bg-[#0a0f24]">
            <div className="px-3 py-2 border-b border-[#182047] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Wand2 className="w-4 h-4 text-[#8B70FF] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">Discussion avec Andrea</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Transitions, Lumetri, détourage, GIFs, rythme &amp; HD
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] text-emerald-400 font-semibold whitespace-nowrap">En direct</span>
                {effectiveConfig.chatPosition === 'floating' && (
                  <button
                    type="button"
                    onClick={() => setIsFloatingChatMinimized((v) => !v)}
                    className="p-1 rounded bg-[#141b3d] text-slate-300 hover:text-white cursor-pointer"
                    title={isFloatingChatMinimized ? 'Agrandir le chat' : 'Réduire le chat'}
                  >
                    {isFloatingChatMinimized ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>

            <div ref={andreaScrollRef} className="flex-1 min-h-0 overflow-y-auto bea-scroll p-3 space-y-2.5">
              {andreaMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line space-y-2 ${
                    msg.sender === 'user'
                      ? 'bg-[#172152] text-white ml-5 border border-[#2b3c8a]'
                      : 'bg-[#131838] text-slate-200 mr-3 border border-[#232f6b]'
                  }`}
                >
                  <div>{msg.text}</div>
                  {msg.mediaAnalysis && (
                    <div className="rounded-lg bg-[#0c1129] border border-[#2b3c8a] p-2.5 text-[11px] space-y-1.5">
                      <div className="font-bold text-sky-300 font-mono tabular-nums">
                        {msg.mediaAnalysis.estimatedBpm} BPM · Pic {msg.mediaAnalysis.peakMomentSec}s · Coupes ~{msg.mediaAnalysis.cutPacingSec}s
                      </div>
                      <p className="text-slate-200">{msg.mediaAnalysis.hookAnalysis}</p>
                      <div className="space-y-0.5 text-slate-300">
                        {msg.mediaAnalysis.replicationSteps.slice(0, 3).map((st, idx) => (
                          <div key={idx}>• {st}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {isAndreaWorking && (
                <div className="rounded-xl px-3 py-2 text-xs bg-[#131838] text-sky-300 border border-[#232f6b] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Andrea applique les réglages sur le montage...</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSendAndreaPrompt} className="p-2.5 border-t border-[#182047] flex items-center gap-1.5 shrink-0 bg-[#0c1129]">
              <input
                type="text"
                value={andreaInput}
                onChange={(e) => setAndreaInput(e.target.value)}
                placeholder="Ex : Transition flash, adapte mon espace, détourage..."
                className="flex-1 min-w-0 rounded-xl bg-[#11173b] border border-[#273473] px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#3b82f6]"
              />
              <button
                type="submit"
                disabled={!andreaInput.trim() || isAndreaWorking}
                className="bea-send-btn p-2.5 rounded-xl disabled:opacity-45 shrink-0 cursor-pointer"
                aria-label="Envoyer à Andrea"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </aside>
        )}

        {/* CENTRE : Case Glisser un fichier / une image + Scène + Grosse Timeline DAW multi-pistes */}
        <section
          className={`flex-1 min-w-0 min-h-0 order-2 flex-col bg-[#080c1c] ${
            mobilePanel === 'canvas' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Sous-barre d'outils rapide au-dessus de la feuille (avec flex-wrap anti-coupure) */}
          <div className="shrink-0 px-3 sm:px-4 py-1.5 border-b border-[#182047] flex flex-wrap items-center justify-between gap-2 bg-[#0a0f24]/90">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-200 truncate">
                {activeSlide?.title}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-[11px] font-mono text-sky-300 tabular-nums">
                {aspectRatio}
              </span>
              {hasInsertedMultimedia && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="text-[11px] text-emerald-300 truncate">
                    {scenes.filter((s) => Boolean(s.mediaUrl)).length} média(s) · {audioTracks.length} piste(s) son
                  </span>
                </>
              )}
              {isLoggedIn && lastLiveSavedAt && (
                <>
                  <span className="text-slate-500 hidden sm:inline">·</span>
                  <span className="text-[11px] text-emerald-400 font-mono tabular-nums hidden sm:inline whitespace-nowrap">
                    Enregistré ·{' '}
                    {new Date(lastLiveSavedAt).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const nextVis = !showMontageHintBox;
                  setShowMontageHintBox(nextVis);
                  if (onUpdateWorkspaceConfig) {
                    onUpdateWorkspaceConfig({
                      ...effectiveConfig,
                      visibleModules: { ...effectiveConfig.visibleModules, hint_banner: nextVis },
                    });
                  }
                }}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  showMontageHintBox && effectiveConfig.visibleModules.hint_banner
                    ? 'bg-[#172152] border-amber-400/60 text-amber-300'
                    : 'bg-[#141b3d] border-[#273473] text-slate-200 hover:text-amber-300'
                }`}
                title="Indice & conseils d’attention avec Andrea"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Indice</span>
              </button>
              <button
                type="button"
                onClick={() => multimediaInputRef.current?.click()}
                className="px-2.5 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-[11px] font-semibold text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>Fichier multimédia</span>
              </button>
              {scenes.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const clip1End = scenes[0]?.endTime || 4;
                    const startPreview = Math.max(0, clip1End - (scenes[0]?.transitionDuration || 0.7) - 0.5);
                    setPlayhead(Number(startPreview.toFixed(2)));
                    setIsPlaying(true);
                  }}
                  className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-medium text-sky-300 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Lire transition</span>
                </button>
              )}
            </div>
          </div>

          {/* Case Indice avec Lampe */}
          {effectiveConfig.visibleModules.hint_banner && showMontageHintBox && (() => {
            const currentHint = MONTAGE_ATTENTION_HINTS[montageHintIdx % MONTAGE_ATTENTION_HINTS.length];
            return (
              <div className="shrink-0 mx-3 sm:mx-4 mt-2 rounded-xl border border-[#273473] bg-[#11173b] px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#172152] border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                    <Lightbulb className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-bold text-white flex flex-wrap items-center gap-1.5">
                      <span>{currentHint.title}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-sky-300 font-semibold">{currentHint.focusArea}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {currentHint.tip}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setMontageHintIdx((i) => (i + 1) % MONTAGE_ATTENTION_HINTS.length)
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#0d122c] hover:bg-[#172152] border border-[#273473] text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    Autre conseil
                  </button>
                  <button
                    type="button"
                    disabled={isAndreaWorking}
                    onClick={() => runAndreaInstruction(currentHint.andreaCommand)}
                    className="px-2.5 py-1 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    <Wand2 className="w-3 h-3 shrink-0" />
                    <span>Peaufiner avec Andrea</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMontageHintBox(false)}
                    aria-label="Fermer le conseil"
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Zone centrale : Case Glisser un fichier / une image + Scène */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOverStage(true);
            }}
            onDragLeave={() => setIsDragOverStage(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOverStage(false);
              handleInsertMultimediaFiles(e.dataTransfer.files);
            }}
            className={`flex-1 min-h-0 p-3 flex flex-col items-center justify-center gap-2.5 overflow-hidden transition-colors ${
              isDragOverStage
                ? 'bg-[#172554]/60 ring-2 ring-inset ring-sky-400'
                : 'bg-[radial-gradient(circle_at_center,_#111838_0%,_#070a17_100%)]'
            }`}
          >
            {/* Case visible au milieu : Glisser un fichier / une image */}
            <button
              type="button"
              onClick={() => multimediaInputRef.current?.click()}
              className={`shrink-0 w-full max-w-xl px-4 py-2 rounded-xl border border-dashed flex items-center justify-center gap-2.5 text-xs transition-colors cursor-pointer ${
                isDragOverStage
                  ? 'border-sky-400 bg-[#172554] text-white'
                  : 'border-[#3b4fa8] bg-[#0e1533]/85 hover:bg-[#141e47] text-slate-200'
              }`}
            >
              <Upload className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="font-semibold">
                Glisser un fichier ou une image ici (vidéo, photo, son) — ou cliquer pour importer
              </span>
            </button>

            <div
              ref={stageCanvasRef}
              onPointerMove={handleStagePointerMove}
              onPointerUp={() => setDraggingTarget(null)}
              onPointerLeave={() => setDraggingTarget(null)}
              style={{
                ...stageAspectStyle,
                background: activeSlide?.bgCss,
              }}
              className="relative flex-1 min-h-0 rounded-xl border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden studio-artwork-canvas flex items-center justify-center"
            >
              {/* Couche 1 : Média Sortant */}
              {activeClip?.mediaUrl && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{
                    ...dualTransitionStyles.outgoingStyle,
                    filter: buildLumetriCssFilter(activeClip.lumetri, activeSlide?.filterId),
                    transform: `${dualTransitionStyles.outgoingStyle.transform || ''} translate(${
                      activeClip.transform?.x || 0
                    }%, ${activeClip.transform?.y || 0}%) scale(${
                      (activeClip.transform?.scale || 100) / 100
                    }) rotate(${activeClip.transform?.rotation || 0}deg)`,
                    opacity:
                      (Number(dualTransitionStyles.outgoingStyle.opacity ?? 1) *
                        (activeClip.transform?.opacity ?? 100)) /
                      100,
                    clipPath:
                      activeClip.mask?.type === 'circle'
                        ? `circle(${(activeClip.mask.scale || 70) / 2}% at ${activeClip.mask.x}% ${activeClip.mask.y}%)`
                        : activeClip.mask?.type === 'rect'
                        ? `inset(${Math.max(0, 50 - (activeClip.mask.scale || 80) / 2)}% round 14px)`
                        : dualTransitionStyles.outgoingStyle.clipPath,
                  }}
                >
                  {activeClip.mediaType === 'image' ? (
                    <img src={activeClip.mediaUrl} alt={activeClip.description} className="w-full h-full object-cover" />
                  ) : (
                    <video
                      ref={primaryVideoRef}
                      src={activeClip.mediaUrl}
                      className="w-full h-full object-cover"
                      playsInline
                      muted={audioMixer.muteV1}
                      loop
                    />
                  )}
                </div>
              )}

              {/* Couche 2 : Média Entrant pendant la transition */}
              {nextClip?.mediaUrl && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{
                    ...dualTransitionStyles.incomingStyle,
                    filter: buildLumetriCssFilter(nextClip.lumetri, activeSlide?.filterId),
                  }}
                >
                  {nextClip.mediaType === 'image' ? (
                    <img src={nextClip.mediaUrl} alt={nextClip.description} className="w-full h-full object-cover" />
                  ) : (
                    <video
                      ref={secondaryVideoRef}
                      src={nextClip.mediaUrl}
                      className="w-full h-full object-cover"
                      playsInline
                      muted
                      loop
                    />
                  )}
                </div>
              )}

              {dualTransitionStyles.flashOpacity > 0.01 && (
                <div
                  className="absolute inset-0 bg-white pointer-events-none z-20"
                  style={{ opacity: dualTransitionStyles.flashOpacity }}
                />
              )}

              {(activeClip?.lumetri?.vignette || 0) > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle, transparent 45%, rgba(0,0,0,${Math.min(
                      0.85,
                      (activeClip?.lumetri?.vignette || 0) / 100
                    )}) 100%)`,
                  }}
                />
              )}

              {/* Guides de collage actifs */}
              {activeFrameDef.previewLayout !== 'single' && (
                <div className="absolute inset-3 pointer-events-none grid gap-1.5 opacity-45">
                  {activeFrameDef.previewLayout === 'duo_h' && (
                    <div className="grid grid-cols-2 gap-1.5 h-full">
                      <div className="rounded-lg border border-dashed border-white/40" />
                      <div className="rounded-lg border border-dashed border-white/40" />
                    </div>
                  )}
                  {activeFrameDef.previewLayout === 'duo_v' && (
                    <div className="grid grid-rows-2 gap-1.5 h-full">
                      <div className="rounded-lg border border-dashed border-white/40" />
                      <div className="rounded-lg border border-dashed border-white/40" />
                    </div>
                  )}
                  {(activeFrameDef.previewLayout === 'grid_4' ||
                    activeFrameDef.previewLayout === 'grid_6' ||
                    activeFrameDef.previewLayout === 'grid_9') && (
                    <div
                      className={`grid gap-1.5 h-full ${
                        activeFrameDef.previewLayout === 'grid_9' ? 'grid-cols-3' : 'grid-cols-2'
                      }`}
                    >
                      {Array.from({
                        length:
                          activeFrameDef.previewLayout === 'grid_9'
                            ? 9
                            : activeFrameDef.previewLayout === 'grid_6'
                            ? 6
                            : 4,
                      }).map((_, i) => (
                        <div key={i} className="rounded-lg border border-dashed border-white/35" />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Zones gommées */}
              {(activeSlide?.eraseBoxes || []).map((box) => (
                <div
                  key={box.id}
                  style={{
                    left: `${box.x}%`,
                    top: `${box.y}%`,
                    width: `${box.width}%`,
                    height: `${box.height}%`,
                    backgroundColor: box.sampledColor,
                    boxShadow: `0 0 12px ${box.sampledColor}`,
                  }}
                  className="absolute rounded-md pointer-events-none z-10"
                />
              ))}

              {/* Éléments & GIFs */}
              {activeSlide?.elements.map((el) => (
                <div
                  key={el.uid}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedElementUid(el.uid);
                    setDraggingTarget({ kind: 'element', uid: el.uid });
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.size}%`,
                    transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
                  }}
                  className={`absolute cursor-move z-20 ${
                    selectedElementUid === el.uid ? 'ring-2 ring-sky-400 rounded-lg' : ''
                  }`}
                >
                  <img src={el.src} alt={el.name} draggable={false} className="w-full h-auto object-contain rounded-md pointer-events-none" />
                </div>
              ))}

              {/* Textes déplaçables */}
              {activeSlide?.texts.map((txt) => (
                <div
                  key={txt.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedTextId(txt.id);
                    setDraggingTarget({ kind: 'text', id: txt.id });
                  }}
                  style={{
                    left: `${txt.x}%`,
                    top: `${txt.y}%`,
                    transform: `translate(-50%, -50%) rotate(${txt.rotateZ || 0}deg)`,
                    fontFamily: txt.fontFamily || "'Plus Jakarta Sans', sans-serif",
                    fontSize: `${txt.fontSize}px`,
                    color: txt.color,
                    fontWeight: txt.isBold ? 800 : 500,
                    fontStyle: txt.isItalic ? 'italic' : 'normal',
                    textDecoration: [
                      txt.isUnderline ? 'underline' : '',
                      txt.isStrikethrough ? 'line-through' : '',
                    ]
                      .filter(Boolean)
                      .join(' '),
                    textAlign: txt.textAlign || 'center',
                    backgroundColor:
                      txt.highlightColor && txt.highlightColor !== 'transparent'
                        ? txt.highlightColor
                        : undefined,
                    textShadow: '0 2px 10px rgba(0,0,0,0.75)',
                  }}
                  className={`absolute px-2.5 py-1 rounded max-w-[86%] cursor-move z-30 leading-snug ${
                    selectedTextId === txt.id ? 'ring-1 ring-sky-400/90' : ''
                  }`}
                >
                  {txt.text}
                </div>
              ))}

              {/* Logo & Signature Charte Marque (Plug-in Brand Kit actif) */}
              {pluginsState?.brandKit.enabled && (pluginsState.brandKit.logoUrl || pluginsState.brandKit.brandName) && (
                <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/55 border border-white/15 pointer-events-none">
                  {pluginsState.brandKit.logoUrl && (
                    <img
                      src={pluginsState.brandKit.logoUrl}
                      alt={pluginsState.brandKit.brandName || 'Logo'}
                      className="w-5 h-5 rounded object-contain"
                    />
                  )}
                  {pluginsState.brandKit.brandName && (
                    <span
                      className="text-[10px] font-extrabold tracking-tight"
                      style={{ color: pluginsState.brandKit.secondaryColor || '#ffffff' }}
                    >
                      {pluginsState.brandKit.brandName}
                    </span>
                  )}
                </div>
              )}

              {/* Sous-titres (stylisés par Voix & Sous-titres Pro si activé) */}
              {activeSubtitleCue && (() => {
                const subStyle = pluginsState?.voiceSubtitlesPro.enabled
                  ? getSubtitleStyleFromPlugin(pluginsState.voiceSubtitlesPro.subtitlePreset)
                  : { bg: 'rgba(0,0,0,0.75)', color: '#ffffff', accent: '#ffffff' };
                return (
                  <div className="absolute bottom-5 inset-x-4 flex justify-center pointer-events-none z-30">
                    <span
                      style={{ backgroundColor: subStyle.bg, color: subStyle.color }}
                      className="px-3 py-1 rounded-md text-xs font-extrabold text-center shadow"
                    >
                      {activeSubtitleCue.text}
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* ========================================================================
              GROSSE TIMELINE DAW MULTI-PISTES EN DESSOUS (HAUTEUR PERSONNALISABLE)
             ======================================================================== */}
          {effectiveConfig.visibleModules.timeline && (
          <div
            style={{ height: `${effectiveConfig.timelineHeight}px` }}
            className="shrink-0 border-t-2 border-[#2563eb]/50 bg-[#0b1024] px-3 py-2 flex flex-col gap-2"
          >
            {/* Transport + Règle temporelle */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPlayhead(0);
                    setIsPlaying(false);
                  }}
                  title="Revenir au début"
                  className="p-1.5 rounded bg-[#141b3d] hover:bg-[#1c2654] text-slate-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="px-3 py-1 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Lecture'}</span>
                </button>
                <span className="text-[11px] font-mono text-sky-300 tabular-nums ml-1">
                  {playhead.toFixed(1)}s / {timelineSpanSec.toFixed(1)}s
                </span>
              </div>

              <div className="flex-1 min-w-[150px] max-w-md flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={timelineSpanSec}
                  step={0.1}
                  value={playhead}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setPlayhead(Number(e.target.value));
                  }}
                  className="w-full accent-[#2563eb] cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSplitSceneAtPlayhead}
                  className="px-2 py-1 rounded bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] text-slate-200 flex items-center gap-1"
                >
                  <Scissors className="w-3 h-3 text-sky-300" />
                  <span className="hidden sm:inline">Diviser</span>
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateSelectedScene}
                  className="p-1.5 rounded bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-slate-200"
                  title="Dupliquer scène"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelectedScene}
                  className="p-1.5 rounded bg-[#141b3d] hover:bg-rose-950 border border-[#273473] text-slate-300 hover:text-rose-300"
                  title="Supprimer scène"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Pistes empilées : Scènes Vidéo + 1 piste indépendante par élément audible */}
            <div className="flex-1 min-h-0 overflow-y-auto bea-scroll space-y-1.5 pr-1">
              {/* Piste V1 : Galerie horizontale des scènes */}
              <div className="flex items-stretch gap-2">
                <div className="w-44 shrink-0 rounded-lg bg-[#10173a] border border-[#232f6b] px-2 py-1 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Film className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="text-[11px] font-bold text-white truncate">Vidéo &amp; Scènes</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioMixer((m) => ({ ...m, muteV1: !m.muteV1 }))}
                    title={audioMixer.muteV1 ? 'Activer le son vidéo' : 'Couper le son vidéo'}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      audioMixer.muteV1 ? 'bg-rose-900/70 text-rose-200' : 'bg-[#172152] text-sky-300'
                    }`}
                  >
                    {audioMixer.muteV1 ? 'Muet' : 'Son V1'}
                  </button>
                </div>

                <div className="flex-1 min-w-0 flex items-stretch gap-1.5 overflow-x-auto bea-scroll">
                  {scenes.map((sc, idx) => (
                    <React.Fragment key={sc.id}>
                      <div
                        onClick={() => {
                          setSelectedSceneId(sc.id);
                          setPlayhead(sc.startTime);
                        }}
                        className={`shrink-0 rounded-lg border p-1 cursor-pointer transition-colors ${
                          sc.id === selectedScene.id
                            ? 'bg-[#172152] border-[#2563eb]'
                            : 'bg-[#11173b] border-[#232f6b] hover:border-[#3b4fa8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-[10px] font-semibold text-white truncate max-w-[130px]">
                            {sc.sceneNumber}. {sc.description}
                          </span>
                          <span className="text-[10px] font-mono text-sky-300 tabular-nums">
                            {sc.duration}s
                          </span>
                        </div>
                        {sc.sceneFrames && sc.sceneFrames.length > 0 ? (
                          <div className="flex items-center gap-1">
                            {sc.sceneFrames.map((frameSrc, fIdx) => (
                              <button
                                key={fIdx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSceneId(sc.id);
                                  const ratio = fIdx / Math.max(1, sc.sceneFrames!.length);
                                  setPlayhead(Number((sc.startTime + ratio * sc.duration).toFixed(2)));
                                }}
                                className="w-12 h-7 rounded overflow-hidden border border-white/15 hover:border-sky-400 shrink-0"
                              >
                                <img src={frameSrc} alt={`Scène ${fIdx + 1}`} className="w-full h-full object-cover" />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="h-7 min-w-[110px] rounded bg-[#0b1024] border border-white/10 flex items-center justify-center text-[10px] text-slate-400 px-2">
                            Clip prêt · {sc.speed || 1}x
                          </div>
                        )}
                      </div>

                      {idx < scenes.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSceneId(sc.id);
                            setAndreaInput('Applique une transition flash blanc entre ces deux vidéos');
                          }}
                          className="shrink-0 self-center px-1.5 py-1 rounded bg-[#1e1b4b] hover:bg-[#2d2775] border border-[#4c3fc4] text-[10px] font-semibold text-purple-200 flex items-center gap-1"
                        >
                          <ArrowLeftRight className="w-3 h-3 text-purple-300" />
                          <span>{sc.transitionToNext || 'fade'}</span>
                        </button>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Pistes Audio Multiples : 1 piste horizontale par élément audible (style Beatbox DAW) */}
              {audioTracks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#273473] bg-[#0d1430]/70 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                  <div className="flex items-center gap-2">
                    <Music className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Chaque musique ou bruitage ajouté à droite crée ici sa propre piste temporelle superposable (ex. de 10s à 32s).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="px-2.5 py-1 rounded bg-[#172152] hover:bg-[#203075] text-sky-300 font-semibold shrink-0"
                  >
                    + Audio local
                  </button>
                </div>
              ) : (
                audioTracks.map((clip, trackIdx) => {
                  const leftPct = Math.max(0, Math.min(98, (clip.startTime / timelineSpanSec) * 100));
                  const widthPct = Math.max(4, Math.min(100 - leftPct, ((clip.endTime - clip.startTime) / timelineSpanSec) * 100));
                  const playheadPct = Math.max(0, Math.min(100, (playhead / timelineSpanSec) * 100));

                  return (
                    <div key={clip.id} className="flex items-stretch gap-2">
                      {/* Contrôles de piste individuels */}
                      <div className="w-44 shrink-0 rounded-lg bg-[#10173a] border border-[#232f6b] px-2 py-1 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-white truncate">
                            A{trackIdx + 1} · {clip.title}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUpdateAudioTrack(clip.id, { muted: !clip.muted })}
                              title="Muet"
                              className={`px-1 rounded text-[9px] font-bold ${
                                clip.muted ? 'bg-rose-600 text-white' : 'bg-[#172152] text-slate-300'
                              }`}
                            >
                              M
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateAudioTrack(clip.id, { solo: !clip.solo })}
                              title="Solo"
                              className={`px-1 rounded text-[9px] font-bold ${
                                clip.solo ? 'bg-amber-500 text-slate-950' : 'bg-[#172152] text-slate-300'
                              }`}
                            >
                              S
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAudioTrack(clip.id)}
                              title="Supprimer cette piste"
                              className="p-0.5 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-[9px] text-slate-300">
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={clip.startTime}
                            onChange={(e) =>
                              handleUpdateAudioTrack(clip.id, { startTime: Number(e.target.value) })
                            }
                            aria-label="Début en secondes"
                            className="w-11 bg-[#0b1024] border border-[#273473] rounded px-1 py-0.5 text-white font-mono tabular-nums"
                          />
                          <span>→</span>
                          <input
                            type="number"
                            min={0.5}
                            step={0.5}
                            value={clip.endTime}
                            onChange={(e) =>
                              handleUpdateAudioTrack(clip.id, { endTime: Number(e.target.value) })
                            }
                            aria-label="Fin en secondes"
                            className="w-11 bg-[#0b1024] border border-[#273473] rounded px-1 py-0.5 text-white font-mono tabular-nums"
                          />
                          <span>s</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={clip.volume}
                            onChange={(e) =>
                              handleUpdateAudioTrack(clip.id, { volume: Number(e.target.value) })
                            }
                            title={`Volume ${clip.volume}%`}
                            className="flex-1 min-w-[36px] accent-sky-400"
                          />
                        </div>
                      </div>

                      {/* Bande temporelle proportionnelle (ex: 10s -> 32s) */}
                      <div className="flex-1 min-w-0 relative rounded-lg bg-[#0d1330] border border-[#1e2754] h-12 overflow-hidden">
                        <div
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            backgroundColor: clip.muted ? '#334155' : clip.color || '#2563eb',
                          }}
                          className="absolute top-1.5 bottom-1.5 rounded-md px-2 flex items-center justify-between gap-2 overflow-hidden border border-white/25 shadow"
                        >
                          <span className="text-[10px] font-bold text-white truncate">
                            {clip.title} ({clip.startTime}s–{clip.endTime}s)
                          </span>
                          <div className="flex items-center gap-0.5 h-5 shrink-0 opacity-85">
                            {WAVEFORM_BARS.slice(0, 14).map((h, i) => (
                              <span
                                key={i}
                                className="w-0.5 rounded-full bg-white/80"
                                style={{ height: `${Math.max(25, h)}%` }}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Tête de lecture verticale */}
                        <div
                          style={{ left: `${playheadPct}%` }}
                          className="absolute top-0 bottom-0 w-0.5 bg-amber-400 pointer-events-none"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          )}
        </section>

        {/* DROITE : Uniquement Musiques & Sons (masquable via Mon Espace / Mode Caméléon) */}
        {effectiveConfig.visibleModules.audio_panel && (
        <aside
          className={`w-full lg:w-[var(--right-panel-w)] shrink-0 ${
            effectiveConfig.chatPosition === 'right' ? 'order-2' : 'order-3'
          } border-l border-[#1e2754] bg-[#0d122c] flex-col min-h-0 ${
            mobilePanel === 'musiques' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="px-3 py-2 border-b border-[#1e2754] bg-[#0b1024] space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Music className="w-4 h-4 text-emerald-400" />
                <span>Musiques &amp; Sons</span>
              </span>
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="px-2 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-[10px] font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
              >
                <FolderOpen className="w-3 h-3" />
                <span>Importer audio</span>
              </button>
            </div>

            <div className="flex gap-1">
              {(
                [
                  { id: 'musique', label: 'Musiques' },
                  { id: 'bruitages', label: 'Bruitages' },
                  { id: 'mixer', label: 'Mixeur' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setAudioSubTab(st.id)}
                  className={`flex-1 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    audioSubTab === st.id ? 'bg-[#2563eb] text-white' : 'bg-[#141b3d] text-slate-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Plage temporelle par défaut pour placer le son sur sa piste */}
            {audioSubTab !== 'mixer' && (
              <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-300 bg-[#11173b] border border-[#232f6b] rounded-lg p-1.5">
                <label className="flex items-center justify-between gap-1">
                  <span>Début (s)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={trackStartSecInput}
                    onChange={(e) => setTrackStartSecInput(Math.max(0, Number(e.target.value)))}
                    className="w-14 bg-[#0b1024] border border-[#273473] rounded px-1.5 py-0.5 text-white font-mono tabular-nums"
                  />
                </label>
                <label className="flex items-center justify-between gap-1">
                  <span>Fin (s)</span>
                  <input
                    type="number"
                    min={1}
                    step={0.5}
                    value={trackEndSecInput}
                    onChange={(e) => setTrackEndSecInput(Math.max(0.5, Number(e.target.value)))}
                    className="w-14 bg-[#0b1024] border border-[#273473] rounded px-1.5 py-0.5 text-white font-mono tabular-nums"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-3 space-y-3">
            {(audioSubTab === 'musique' || audioSubTab === 'bruitages') && (
              <div className="space-y-2.5">
                <form onSubmit={handleSearchAudio} className="flex gap-1.5">
                  <input
                    type="text"
                    value={musicQuery}
                    onChange={(e) => setMusicQuery(e.target.value)}
                    placeholder={
                      audioSubTab === 'musique'
                        ? 'Rechercher une musique...'
                        : 'Rechercher un bruitage...'
                    }
                    className="flex-1 rounded-lg bg-[#11173b] border border-[#273473] px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={isSearchingAudio}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isSearchingAudio ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  </button>
                </form>

                <div className="space-y-1.5">
                  {(audioSubTab === 'musique' ? musicResults : sfxResults).map((track) => (
                    <div
                      key={track.id}
                      className="p-2 rounded-xl border border-[#232f6b] bg-[#11173b] hover:border-[#3b4fa8] flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handlePlayPreviewTrack(track, audioSubTab === 'bruitages')}
                        className="min-w-0 flex-1 text-left flex items-center gap-2 cursor-pointer"
                        title="Préécouter"
                      >
                        <Play className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{track.title}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {track.artist} · {track.duration}s {track.bpm ? `· ${track.bpm} BPM` : ''}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddAudioTrackClip(track, audioSubTab === 'bruitages')}
                        className="px-2 py-1 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                        title={`Ajouter sur une piste (${trackStartSecInput}s → ${trackEndSecInput}s)`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>Piste</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {audioSubTab === 'mixer' && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Mixeur Principal</span>
                    <button
                      type="button"
                      onClick={() => setAudioMixer((m) => ({ ...m, muteV1: !m.muteV1 }))}
                      className="px-2 py-0.5 rounded bg-[#0b1024] border border-[#273473] text-slate-200 flex items-center gap-1"
                    >
                      {audioMixer.muteV1 ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-sky-300" />}
                      <span>{audioMixer.muteV1 ? 'Vidéo Muet' : 'Vidéo Actif'}</span>
                    </button>
                  </div>
                  {(
                    [
                      { key: 'v1Volume', label: 'Audio Vidéo V1' },
                      { key: 'musicVolume', label: 'Master Musiques' },
                      { key: 'sfxVolume', label: 'Master Bruitages' },
                      { key: 'voiceVolume', label: 'Voix off' },
                    ] as const
                  ).map((fader) => (
                    <label key={fader.key} className="block text-slate-300">
                      <span className="flex justify-between">
                        <span>{fader.label}</span>
                        <span className="font-mono text-sky-300 tabular-nums">{audioMixer[fader.key]}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={audioMixer[fader.key]}
                        onChange={(e) => setAudioMixer((m) => ({ ...m, [fader.key]: Number(e.target.value) }))}
                        className="w-full accent-[#2563eb]"
                      />
                    </label>
                  ))}
                  <div className="flex items-center justify-between pt-1 border-t border-[#1e2754]">
                    <button
                      type="button"
                      onClick={() => {
                        handleAddAudioTrackClip(
                          {
                            id: `extracted_${Date.now()}`,
                            title: `Son extrait — ${selectedScene.description}`,
                            artist: 'Piste Vidéo',
                            category: 'Ambiance',
                            duration: selectedScene.duration,
                            freq: 220,
                          },
                          false,
                          selectedScene.startTime,
                          selectedScene.endTime
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-[#172152] border border-[#2b3c8a] text-sky-300 font-semibold"
                    >
                      Extraire son vidéo
                    </button>
                    <button
                      type="button"
                      onClick={() => setAudioMixer((m) => ({ ...m, vocalEnhance: !m.vocalEnhance }))}
                      className={`px-2 py-1 rounded border font-semibold ${
                        audioMixer.vocalEnhance
                          ? 'bg-emerald-700 border-emerald-500 text-white'
                          : 'bg-[#0b1024] border-[#273473] text-slate-300'
                      }`}
                    >
                      Clarté vocale
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Disc className="w-3.5 h-3.5 text-purple-300" /> Synchronisation Tempo
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Aligne automatiquement vos scènes vidéo sur le rythme de vos pistes audio.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAudioMixer((m) => ({ ...m, beatMatchEnabled: !m.beatMatchEnabled }));
                      const bpmDur = 2.4;
                      let acc = 0;
                      setScenes((prev) =>
                        prev.map((s, i) => {
                          const st = Number(acc.toFixed(1));
                          const en = Number((acc + bpmDur).toFixed(1));
                          acc = en;
                          return { ...s, sceneNumber: i + 1, startTime: st, endTime: en, duration: bpmDur };
                        })
                      );
                      showToast('Cuts calés sur le tempo');
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#2563eb] text-white text-xs font-semibold"
                  >
                    Caler les cuts sur le beat
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
        )}
      </div>
    </div>
  );
};
