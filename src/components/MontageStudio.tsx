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
  ChevronLeft,
  ChevronRight,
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
  Image as ImageIcon,
  Italic,
  KeyRound,
  Layers,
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
  Redo2,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  Send,
  Shapes,
  Sliders,
  Smile,
  Snowflake,
  Sparkles,
  Square,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Undo2,
  Video,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  AspectRatio,
  ClipTransitionType,
  LumetriConfig,
  PhototextEraseBox,
  SubtitleCue,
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
  VISUAL_ELEMENTS,
  VISUAL_FRAMES,
  VisualLibraryElement,
} from '../services/visualElementsLibrary';
import {
  GifKeyboardCategory,
  LiveGifItem,
  fetchLiveGifKeyboard,
  getRecentGifs,
  loadMoreLiveGifs,
  saveRecentGif,
} from '../services/gifSearchService';
import {
  DEFAULT_CHROMA_KEY,
  DEFAULT_LUMETRI,
  DEFAULT_TRANSFORM,
  LUMETRI_PRESETS,
  buildLumetriCssFilter,
  computeDualClipTransitionCss,
  exportCompositedMontageVideo,
  getDimensionsForRatio,
} from '../services/videoCompositorService';
import {
  StudioPlacedElement,
  StudioSlidePage,
  StudioTextItem,
  executeAndreaMontageInstruction,
} from '../services/andreaMontageAgent';

type WriterMenuId =
  | 'fichier'
  | 'edition'
  | 'insertion'
  | 'format'
  | 'effets'
  | 'montage_pro'
  | 'transitions'
  | 'audio';

type InspectorTabId =
  | 'montage_pro'
  | 'effets_lumetri'
  | 'transitions'
  | 'audio'
  | 'texte'
  | 'cadres'
  | 'elements'
  | 'gifs';

type PremiereToolId =
  | 'select'
  | 'razor'
  | 'ripple'
  | 'slip'
  | 'pen_mask'
  | 'text'
  | 'shapes'
  | 'eraser'
  | 'eyedropper';

interface StudioChatMessage {
  id: string;
  sender: 'user' | 'andrea';
  text: string;
  timestamp: number;
}

interface MontageStudioProps {
  initialViewMode?: 'montage' | 'fullscreen_studio';
  onViewModeChange?: (mode: 'montage' | 'fullscreen_studio') => void;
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
  { id: 'fade', label: 'Fondu enchaîné', desc: 'Dissolution fluide entre Vidéo 1 et Vidéo 2' },
  { id: 'white_flash', label: 'Flash blanc', desc: 'Éclat lumineux sur le cut pour rythme fort' },
  { id: 'slide', label: 'Glisser latéral', desc: 'La vidéo 2 glisse par-dessus la vidéo 1' },
  { id: 'push', label: 'Pousser (Push)', desc: 'La vidéo 2 pousse la vidéo 1 hors cadre' },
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
  { id: 'none', label: 'Aucun effet', cat: 'Base' },
  { id: 'glow', label: 'Halo Cinéma', cat: 'Mouvement' },
  { id: 'blur', label: 'Flou Gaussien', cat: 'Flou' },
  { id: 'shake', label: 'Secousse Caméra', cat: 'Mouvement' },
  { id: 'vignette', label: 'Vignette Sombre', cat: 'Distorsion' },
  { id: 'prism', label: 'Prisme Chromatique', cat: 'Distorsion' },
];

const BODY_EFFECT_LIST = [
  { id: 'none', label: 'Aucun effet corporel' },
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

export const MontageStudio: React.FC<MontageStudioProps> = ({
  initialViewMode = 'montage',
  onViewModeChange,
}) => {
  const [isExpandedWorkspace, setIsExpandedWorkspace] = useState(
    initialViewMode === 'fullscreen_studio'
  );
  useEffect(() => {
    onViewModeChange?.(isExpandedWorkspace ? 'fullscreen_studio' : 'montage');
  }, [isExpandedWorkspace, onViewModeChange]);

  // Menus & Navigation LibreOffice Writer / Draw + Premiere Pro
  const [activeWriterMenu, setActiveWriterMenu] = useState<WriterMenuId>('format');
  const [isInsertDropdownOpen, setIsInsertDropdownOpen] = useState(false);
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTabId>('cadres');
  const [activeTool, setActiveTool] = useState<PremiereToolId>('select');
  const [mobilePanel, setMobilePanel] = useState<'canvas' | 'proprietes' | 'andrea'>('canvas');

  // Ratio & Export
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  // Scènes / Pistes Vidéo (Multi-vidéos réelles : Clip 1, Clip 2...)
  const [scenes, setScenes] = useState<VideoScene[]>([
    {
      id: 'sc_1',
      sceneNumber: 1,
      startTime: 0,
      endTime: 4,
      duration: 4,
      thumbnailUrl: '',
      trackLayer: 1,
      description: 'Vidéo 1 — Ouverture',
      cameraMovement: 'Plan fixe',
      colorGrade: 'Neutre Rec.709',
      subtitleSnippet: 'Bienvenue dans votre montage multi-pistes.',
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
    {
      id: 'sc_2',
      sceneNumber: 2,
      startTime: 4,
      endTime: 8,
      duration: 4,
      thumbnailUrl: '',
      trackLayer: 2,
      description: 'Vidéo 2 — Enchaînement',
      cameraMovement: 'Travelling fluide',
      colorGrade: 'Neutre Rec.709',
      subtitleSnippet: 'Transition dynamique vers la deuxième séquence.',
      transitionToNext: 'fade',
      transitionDuration: 0.7,
      speed: 1,
      speedCurve: 'normal',
      lumetri: { ...DEFAULT_LUMETRI },
      transform: { ...DEFAULT_TRANSFORM },
      chromaKey: { ...DEFAULT_CHROMA_KEY },
      mask: { type: 'none', feather: 10, scale: 100, x: 50, y: 50 },
      animation: { inAnim: 'Aucun', outAnim: 'Aucun', comboAnim: 'Aucun', duration: 0.6 },
    },
  ]);
  const [selectedSceneId, setSelectedSceneId] = useState<string>('sc_1');

  // Pages / Diaporamas (LibreOffice Draw + Visuels)
  const [slides, setSlides] = useState<StudioSlidePage[]>([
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
  ]);
  const [activeSlideId, setActiveSlideId] = useState<string>('slide_1');
  const [selectedTextId, setSelectedTextId] = useState<string>('txt_intro_1');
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
  const [subtitles, setSubtitles] = useState<SubtitleCue[]>([]);
  const primaryVideoRef = useRef<HTMLVideoElement | null>(null);
  const secondaryVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const stageCanvasRef = useRef<HTMLDivElement | null>(null);

  // Inputs cachés d'import (+ Insertion -> Vidéo 1 / Vidéo 2 / Image / Audio)
  const video1InputRef = useRef<HTMLInputElement | null>(null);
  const video2InputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Audio & Mixage Premiere Pro
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState<OnlineMusicTrack[]>(BUILTIN_MUSIC_TRACKS);
  const [sfxResults, setSfxResults] = useState<OnlineMusicTrack[]>(BUILTIN_SFX_TRACKS);
  const [activeMusicTrack, setActiveMusicTrack] = useState<OnlineMusicTrack | null>(null);
  const [activeSfxTrack, setActiveSfxTrack] = useState<OnlineMusicTrack | null>(null);
  const [isSearchingAudio, setIsSearchingAudio] = useState(false);
  const [audioSubTab, setAudioSubTab] = useState<'mixer' | 'musique' | 'bruitages' | 'rythme'>('mixer');
  const [audioMixer, setAudioMixer] = useState({
    v1Volume: 90,
    v2Volume: 90,
    musicVolume: 65,
    sfxVolume: 80,
    voiceVolume: 100,
    pan: 0,
    fadeIn: 0.5,
    fadeOut: 0.8,
    muteV1: false,
    muteMusic: false,
    vocalEnhance: true,
    beatMatchEnabled: false,
  });

  // GIFs Live Clavier Smartphone (centaines de GIFs existants auto-actualisés)
  const [gifCategory, setGifCategory] = useState<GifKeyboardCategory>('trending');
  const [gifQuery, setGifQuery] = useState('');
  const [liveGifs, setLiveGifs] = useState<LiveGifItem[]>([]);
  const [recentGifs, setRecentGifs] = useState<LiveGifItem[]>(() => getRecentGifs());
  const [isLoadingGifs, setIsLoadingGifs] = useState(false);
  const [isLoadingMoreGifs, setIsLoadingMoreGifs] = useState(false);
  const [gifVisibleLimit, setGifVisibleLimit] = useState(120);
  const [gifUpdatedAt, setGifUpdatedAt] = useState<number>(Date.now());

  // Andrea IA — Assistant conversationnel de montage & création visuelle (zéro bouton de skill !)
  const [andreaInput, setAndreaInput] = useState('');
  const [isAndreaWorking, setIsAndreaWorking] = useState(false);
  const [andreaMessages, setAndreaMessages] = useState<StudioChatMessage[]>([
    {
      id: 'andrea_welcome_1',
      sender: 'andrea',
      text: 'Bonjour ! Je suis connectée à votre plan de montage et à vos pages visuelles. Demandez-moi par exemple de créer une transition entre vos deux vidéos, d’illustrer un texte sur plusieurs pages, d’étalonner l’image ou d’ajouter des GIFs et de la musique.',
      timestamp: Date.now(),
    },
  ]);
  const andreaScrollRef = useRef<HTMLDivElement | null>(null);

  // Drag sur le canevas LibreOffice Draw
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

  // Calcule quel clip A + clip B + progression de transition sont actifs au playhead courant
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

  // Boucle de lecture fluide 30fps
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
        if (nextVal >= totalDuration) {
          return 0;
        }
        return Number(nextVal.toFixed(2));
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, playbackFrameState.current?.speed]);

  // Synchronise les éléments <video> réels avec le playhead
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
  }, [isPlaying, playhead, playbackFrameState]);

  // Chargement & actualisation auto du clavier GIFs
  const loadGifsForCurrentFilter = async (forceRefresh = false) => {
    setIsLoadingGifs(true);
    try {
      const res = await fetchLiveGifKeyboard({
        category: gifCategory,
        query: gifQuery,
        forceRefresh,
      });
      setLiveGifs(res.items);
      setGifUpdatedAt(res.updatedAt);
      setGifVisibleLimit(120);
    } finally {
      setIsLoadingGifs(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadGifsForCurrentFilter(false);
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gifCategory, gifQuery]);

  // Mise à jour automatique en arrière-plan toutes les 60 secondes quand l'onglet GIFs est actif
  useEffect(() => {
    if (activeInspectorTab !== 'gifs') return;
    const interval = setInterval(() => {
      loadGifsForCurrentFilter(true);
    }, 60000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeInspectorTab, gifCategory, gifQuery]);

  useEffect(() => {
    if (andreaScrollRef.current) {
      andreaScrollRef.current.scrollTop = andreaScrollRef.current.scrollHeight;
    }
  }, [andreaMessages]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 3200);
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

  // Imports via "+ Insertion"
  const handleImportClipFile = (slotIndex: 0 | 1, file: File | undefined) => {
    if (!file) return;
    pushSnapshot();
    const url = URL.createObjectURL(file);
    const isImage = file.type.startsWith('image/');

    setScenes((prev) => {
      const copy = [...prev];
      const existing = copy[slotIndex];
      const baseStart = slotIndex === 0 ? 0 : copy[0]?.endTime || 4;
      const defaultDur = isImage ? 3.5 : 5;
      const updated: VideoScene = {
        ...(existing || {
          id: `sc_${slotIndex + 1}_${Date.now()}`,
          sceneNumber: slotIndex + 1,
          startTime: baseStart,
          endTime: baseStart + defaultDur,
          duration: defaultDur,
          thumbnailUrl: '',
          cameraMovement: 'Plan réel importé',
          colorGrade: 'Neutre Rec.709',
          transitionToNext: 'white_flash',
          transitionDuration: 0.8,
          speed: 1,
          speedCurve: 'normal',
          lumetri: { ...DEFAULT_LUMETRI },
          transform: { ...DEFAULT_TRANSFORM },
          chromaKey: { ...DEFAULT_CHROMA_KEY },
        }),
        mediaUrl: url,
        mediaType: isImage ? 'image' : 'video',
        thumbnailUrl: isImage ? url : existing?.thumbnailUrl || '',
        description: file.name.replace(/\.[^.]+$/, '').slice(0, 32),
        trackLayer: slotIndex === 0 ? 1 : 2,
      };
      if (slotIndex < copy.length) {
        copy[slotIndex] = updated;
      } else {
        copy.push(updated);
      }
      // Recalcule les startTime / endTime
      let acc = 0;
      return copy.map((s, idx) => {
        const start = Number(acc.toFixed(1));
        const end = Number((acc + s.duration).toFixed(1));
        acc = end;
        return { ...s, sceneNumber: idx + 1, startTime: start, endTime: end };
      });
    });

    setSelectedSceneId(scenes[slotIndex]?.id || 'sc_1');
    setIsInsertDropdownOpen(false);
    showToast(
      `${slotIndex === 0 ? 'Vidéo 1' : 'Vidéo 2'} insérée : ${file.name}`
    );
  };

  const handleImportImageToCanvas = (file: File | undefined) => {
    if (!file) return;
    pushSnapshot();
    const url = URL.createObjectURL(file);
    const uid = `img_${Date.now()}`;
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
                  size: 38,
                  rotation: 0,
                },
              ],
            }
          : sl
      )
    );
    setSelectedElementUid(uid);
    setIsInsertDropdownOpen(false);
    showToast(`Image insérée sur ${activeSlide?.title}`);
  };

  const handleImportAudioFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const customTrack: OnlineMusicTrack = {
      id: `local_aud_${Date.now()}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: 'Import Audio Local',
      category: 'Musiques',
      duration: 20,
      previewUrl: url,
      freq: 260,
    };
    setActiveMusicTrack(customTrack);
    setIsInsertDropdownOpen(false);
    showToast(`Audio inséré sur la piste A1 : ${customTrack.title}`);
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
    setIsInsertDropdownOpen(false);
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
    const partA: VideoScene = {
      ...target,
      duration: Number(splitPoint.toFixed(1)),
      description: `${target.description} (A)`,
    };
    const partB: VideoScene = {
      ...target,
      id: `sc_split_${Date.now()}`,
      duration: Number((target.duration - splitPoint).toFixed(1)),
      description: `${target.description} (B)`,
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
    showToast(`Clip divisé en deux au repère ${playhead.toFixed(1)}s`);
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
    showToast('Clip dupliqué sur la timeline');
  };

  const handleDeleteSelectedScene = () => {
    if (scenes.length <= 1) {
      showToast('Impossible de supprimer le dernier clip');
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
    const newTxt: StudioTextItem = {
      id,
      text: preset?.text || 'Nouveau texte',
      style: preset?.style || 'titre',
      startTime: Number(playhead.toFixed(1)),
      duration: 3.5,
      x: preset?.x ?? 50,
      y: preset?.y ?? 48,
      fontSize: preset?.fontSize ?? 22,
      color: preset?.color || '#ffffff',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      isBold: true,
      textAlign: 'center',
      highlightColor: preset?.highlightColor || 'transparent',
      inAnimation: 'Fondu doux',
    };
    updateActiveSlide((sl) => ({ ...sl, texts: [...sl.texts, newTxt] }));
    setSelectedTextId(id);
    setIsInsertDropdownOpen(false);
    setActiveInspectorTab('texte');
  };

  const handleInsertVisualElement = (el: VisualLibraryElement | LiveGifItem) => {
    pushSnapshot();
    const uid = `el_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const isGif = el.kind === 'gif' || ('url' in el);
    const src = 'url' in el ? el.url : el.src;

    if ('url' in el) {
      const nextRecents = saveRecentGif(el);
      setRecentGifs(nextRecents);
    }

    updateActiveSlide((sl) => ({
      ...sl,
      elements: [
        ...sl.elements,
        {
          uid,
          elementId: el.id,
          name: el.name,
          kind: isGif ? 'gif' : 'image',
          src,
          x: 50,
          y: 50,
          size: isGif ? 26 : 24,
          rotation: 0,
        },
      ],
    }));
    setSelectedElementUid(uid);
    setIsInsertDropdownOpen(false);
    showToast(`Ajouté sur la page : ${el.name}`);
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
    showToast('Zone gomme photo ajoutée — ajuste ou pose ton texte dessus');
  };

  const handleGenerateAutoSubtitles = async () => {
    const fullScript = scenes.map((s) => s.subtitleSnippet || s.description).join('. ');
    const { cues } = await generateWhisperSubtitles(fullScript, totalDuration);
    setSubtitles(cues);
    showToast(`${cues.length} sous-titres générés et synchronisés`);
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
      track.previewUrl || createSynthesizedSfxUrl(track.sfxKind || (isSfx ? 'whoosh' : 'bell'), track.freq, Math.min(2.5, track.duration));
    if (isSfx) setActiveSfxTrack({ ...track, previewUrl: url });
    else setActiveMusicTrack({ ...track, previewUrl: url });

    if (url && audioPlayerRef.current) {
      audioPlayerRef.current.src = url;
      audioPlayerRef.current.volume = (audioMixer.musicVolume / 100);
      audioPlayerRef.current.play().catch(() => {});
    }
    showToast(`Piste ${isSfx ? 'bruitage' : 'musique'} ajoutée : ${track.title}`);
  };

  const handleLoadMoreGifs = async () => {
    if (gifVisibleLimit < liveGifs.length) {
      setGifVisibleLimit((prev) => prev + 120);
      return;
    }
    setIsLoadingMoreGifs(true);
    try {
      const existing = new Set(liveGifs.map((g) => g.url));
      const extra = await loadMoreLiveGifs(gifCategory, existing, gifQuery);
      if (extra.length > 0) {
        setLiveGifs((prev) => [...prev, ...extra]);
        setGifVisibleLimit((prev) => prev + extra.length);
        setGifUpdatedAt(Date.now());
      }
    } finally {
      setIsLoadingMoreGifs(false);
    }
  };

  const handleExportPng = () => {
    const { width, height } = getDimensionsForRatio(aspectRatio);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#172152');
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
    showToast('Image PNG exportée avec succès');
  };

  const handleExportVideoWebm = async () => {
    if (isExportingVideo) return;
    setIsExportingVideo(true);
    setExportProgress(5);
    try {
      const blobUrl = await exportCompositedMontageVideo({
        scenes,
        aspectRatio,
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
        a.download = `andrea_montage_${Date.now()}.webm`;
        a.click();
        showToast('Vidéo compositée (.webm) téléchargée');
      }
    } finally {
      setIsExportingVideo(false);
      setExportProgress(0);
    }
  };

  // Envoi d'une instruction naturelle à Andrea (sans aucun bouton de compétence !)
  const handleSendAndreaPrompt = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const prompt = andreaInput.trim();
    if (!prompt || isAndreaWorking) return;

    setAndreaMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: prompt, timestamp: Date.now() },
    ]);
    setAndreaInput('');
    setIsAndreaWorking(true);

    try {
      pushSnapshot();
      const mutation = await executeAndreaMontageInstruction(prompt, {
        scenes,
        selectedSceneId,
        slides,
        activeSlideId,
        aspectRatio,
        musicTrack: activeMusicTrack,
      });

      if (mutation.nextScenes) setScenes(mutation.nextScenes);
      if (mutation.nextSelectedSceneId) setSelectedSceneId(mutation.nextSelectedSceneId);
      if (mutation.nextSlides) setSlides(mutation.nextSlides);
      if (mutation.nextActiveSlideId) setActiveSlideId(mutation.nextActiveSlideId);
      if (mutation.nextAspectRatio) setAspectRatio(mutation.nextAspectRatio);
      if (mutation.nextMusicTrack) setActiveMusicTrack(mutation.nextMusicTrack);
      if (mutation.nextSubtitles) setSubtitles(mutation.nextSubtitles);
      if (typeof mutation.previewTransitionAtSec === 'number') {
        setPlayhead(mutation.previewTransitionAtSec);
      }
      if (mutation.triggerPlay) {
        setIsPlaying(true);
      }

      setAndreaMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, sender: 'andrea', text: mutation.reply, timestamp: Date.now() },
      ]);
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

  // Drag direct sur la feuille LibreOffice Draw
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

  const handleStagePointerUp = () => {
    setDraggingTarget(null);
  };

  // Synchronisation Clic Menu LibreOffice Writer -> Onglet Propriétés pertinent
  const handleWriterMenuSelect = (menu: WriterMenuId) => {
    setActiveWriterMenu(menu);
    if (menu === 'insertion') {
      setIsInsertDropdownOpen((o) => !o);
      return;
    }
    setIsInsertDropdownOpen(false);
    if (menu === 'format') setActiveInspectorTab('cadres');
    else if (menu === 'effets') setActiveInspectorTab('effets_lumetri');
    else if (menu === 'montage_pro') setActiveInspectorTab('montage_pro');
    else if (menu === 'transitions') setActiveInspectorTab('transitions');
    else if (menu === 'audio') setActiveInspectorTab('audio');
    else if (menu === 'edition') setActiveInspectorTab('texte');
  };

  // Calcul des dimensions CSS du cadre central Draw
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

  // Style transition entre Vidéo 1 et Vidéo 2 en temps réel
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

  const displayedGifs = useMemo(() => {
    const base = gifCategory === 'recent' && !gifQuery.trim() ? recentGifs : liveGifs;
    return base.slice(0, gifVisibleLimit);
  }, [gifCategory, gifQuery, recentGifs, liveGifs, gifVisibleLimit]);

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-[#1e2754] bg-[#090d1f] overflow-hidden select-none">
      {/* Inputs cachés d'insertion médias */}
      <input
        ref={video1InputRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => handleImportClipFile(0, e.target.files?.[0])}
      />
      <input
        ref={video2InputRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => handleImportClipFile(1, e.target.files?.[0])}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImportImageToCanvas(e.target.files?.[0])}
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
          1. BARRE SUPÉRIEURE STYLE LIBREOFFICE WRITER (Menus + Barre de formatage)
         ======================================================================== */}
      <header className="shrink-0 bg-[#0d122c] border-b border-[#1e2754]">
        {/* Ligne 1 : Barre de Menus LibreOffice Writer */}
        <div className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-[#1a2248] overflow-x-auto bea-scroll relative">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'fichier', label: 'Fichier' },
                { id: 'edition', label: 'Édition' },
                { id: 'insertion', label: 'Insertion', isPlus: true },
                { id: 'format', label: 'Format' },
                { id: 'effets', label: 'Effets & Filtres' },
                { id: 'montage_pro', label: 'Montage Pro' },
                { id: 'transitions', label: 'Transitions' },
                { id: 'audio', label: 'Audio' },
              ] as Array<{ id: WriterMenuId; label: string; isPlus?: boolean }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleWriterMenuSelect(m.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap flex items-center gap-1 transition-colors ${
                  m.isPlus
                    ? isInsertDropdownOpen || activeWriterMenu === 'insertion'
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-[#172152] text-sky-300 border border-[#2b3a82] hover:bg-[#1f2e70]'
                    : activeWriterMenu === m.id
                    ? 'bg-[#1b2766] text-white'
                    : 'text-slate-300 hover:bg-[#141b3d] hover:text-white'
                }`}
              >
                {m.isPlus && <Plus className="w-3.5 h-3.5" />}
                <span>{m.label}</span>
                {m.isPlus && <ChevronDown className="w-3 h-3 opacity-80" />}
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
              title={isExpandedWorkspace ? 'Afficher la barre latérale complète' : 'Agrandir la feuille de travail'}
              className="px-2 py-1 rounded-md text-[11px] font-medium bg-[#141b3d] border border-[#273473] text-slate-200 hover:text-white flex items-center gap-1"
            >
              {isExpandedWorkspace ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{isExpandedWorkspace ? 'Réduire' : 'Plein espace'}</span>
            </button>
          </div>
        </div>

        {/* Menu déroulant "+ Insertion" (remplace complètement la vieille case glisser un fichier) */}
        {isInsertDropdownOpen && (
          <div className="px-3 py-2 bg-[#11173b] border-b border-[#28346e] flex flex-wrap items-center gap-1.5 z-30">
            <span className="text-[11px] font-semibold text-sky-300 mr-1 flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Insérer sur la scène :
            </span>
            <button
              type="button"
              onClick={() => video1InputRef.current?.click()}
              className="px-2.5 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-xs text-white flex items-center gap-1.5"
            >
              <Video className="w-3.5 h-3.5 text-sky-300" /> + Vidéo 1
            </button>
            <button
              type="button"
              onClick={() => video2InputRef.current?.click()}
              className="px-2.5 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-xs text-white flex items-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5 text-indigo-300" /> + Vidéo 2 (Transition)
            </button>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5 text-emerald-300" /> + Photo / Image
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
                setActiveInspectorTab('audio');
                setAudioSubTab('musique');
                setIsInsertDropdownOpen(false);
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
              onClick={() => {
                setActiveInspectorTab('gifs');
                setIsInsertDropdownOpen(false);
              }}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Smile className="w-3.5 h-3.5 text-yellow-300" /> + GIFs Live
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveInspectorTab('elements');
                setIsInsertDropdownOpen(false);
              }}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Shapes className="w-3.5 h-3.5 text-purple-300" /> + Élément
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

        {/* Ligne 2 : Barre d'outils de formatage LibreOffice Writer */}
        <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 bg-[#0b1024]">
          <div className="flex flex-wrap items-center gap-1">
            {/* Annuler / Rétablir */}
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

            {/* Police & Taille (Style LibreOffice Writer) */}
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

            {/* G / I / S / Barré */}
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

            {/* Alignements */}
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

            {/* Couleur texte & Surlignage */}
            <label title="Couleur du texte" className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[#172152] cursor-pointer">
              <span className="text-[11px] font-bold text-slate-200 underline decoration-2" style={{ textDecorationColor: selectedText?.color || '#ffffff' }}>
                A
              </span>
              <input
                type="color"
                value={selectedText?.color || '#ffffff'}
                onChange={(e) => updateSelectedText({ color: e.target.value })}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
            <label title="Couleur de surlignage" className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[#172152] cursor-pointer">
              <Highlighter className="w-3.5 h-3.5 text-amber-300" />
              <input
                type="color"
                value={
                  selectedText?.highlightColor && selectedText.highlightColor.startsWith('#')
                    ? selectedText.highlightColor
                    : '#2563eb'
                }
                onChange={(e) => updateSelectedText({ highlightColor: e.target.value })}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>

            <span className="h-4 w-px bg-[#232f6b] mx-1 hidden lg:inline" />

            {/* Ratio rapide */}
            <div className="hidden lg:flex items-center gap-1">
              {(['9:16', '16:9', '1:1', '4:5'] as AspectRatio[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setAspectRatio(r);
                    updateActiveSlide((sl) => ({ ...sl, frameId: r }));
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                    aspectRatio === r
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-[#141b3d] text-slate-300 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Actions Export à droite */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExportPng}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-semibold text-slate-100 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-sky-300" />
              <span>Exporter PNG</span>
            </button>
            <button
              type="button"
              onClick={handleExportVideoWebm}
              disabled={isExportingVideo}
              className="px-2.5 py-1 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-[11px] font-semibold text-white flex items-center gap-1.5 disabled:opacity-60"
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{exportProgress}%</span>
                </>
              ) : (
                <>
                  <Film className="w-3.5 h-3.5" />
                  <span>Exporter Vidéo</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Sélecteur mobile pour éviter toute superposition sur téléphone */}
      <div className="flex lg:hidden border-b border-[#1e2754] bg-[#0c1024] shrink-0">
        {(
          [
            { id: 'canvas', label: 'Feuille & Timeline' },
            { id: 'proprietes', label: 'Propriétés Pro' },
            { id: 'andrea', label: 'Andrea IA' },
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
          2. CORPS PRINCIPAL LIBREOFFICE DRAW + PREMIERE PRO (Aéré, 3 Zones)
         ======================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* GAUCHE : Boîte à outils Premiere/Draw + Volet Pages/Diapos */}
        <aside className="hidden md:flex shrink-0 border-r border-[#1e2754] bg-[#0b1024] min-h-0">
          {/* Barre d'outils verticale (Premiere + Draw) */}
          <div className="w-10 border-r border-[#182047] py-2 flex flex-col items-center gap-1.5 bg-[#090d1f]">
            {(
              [
                { id: 'select', label: 'Sélection (V)', icon: MousePointer },
                { id: 'razor', label: 'Lame / Diviser (C)', icon: Scissors, action: handleSplitSceneAtPlayhead },
                { id: 'ripple', label: 'Raccord propagé (B)', icon: ArrowLeftRight },
                { id: 'slip', label: 'Déplacement dessous (Y)', icon: Move },
                { id: 'pen_mask', label: 'Plume / Masque (P)', icon: PenTool, tab: 'montage_pro' as InspectorTabId },
                { id: 'text', label: 'Texte (T)', icon: Type, action: () => handleInsertText() },
                { id: 'shapes', label: 'Formes & Éléments', icon: Shapes, tab: 'elements' as InspectorTabId },
                { id: 'eraser', label: 'Gomme Photo', icon: Eraser, action: handleAddEraseBox },
                { id: 'eyedropper', label: 'Pipette Chroma Key', icon: Pipette, tab: 'montage_pro' as InspectorTabId },
              ] as const
            ).map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.label}
                  onClick={() => {
                    setActiveTool(tool.id);
                    if ('tab' in tool && tool.tab) setActiveInspectorTab(tool.tab);
                    if ('action' in tool && tool.action) tool.action();
                  }}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === tool.id
                      ? 'bg-[#2563eb] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-[#141b3d]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          {/* Volet Pages / Diapos (façon LibreOffice Draw) */}
          <div className="w-36 lg:w-44 flex flex-col min-h-0 p-2.5 gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
                Pages ({slides.length})
              </span>
              <button
                type="button"
                onClick={handleAddSlide}
                title="Ajouter une page"
                className="p-1 rounded bg-[#172152] hover:bg-[#203075] text-sky-300"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto bea-scroll space-y-2 pr-0.5">
              {slides.map((sl, idx) => (
                <div
                  key={sl.id}
                  onClick={() => setActiveSlideId(sl.id)}
                  className={`group rounded-lg p-1.5 border cursor-pointer transition-colors ${
                    sl.id === activeSlideId
                      ? 'border-[#2563eb] bg-[#141b3d]'
                      : 'border-[#1e2754] bg-[#0e1329] hover:border-[#2e3c82]'
                  }`}
                >
                  <div
                    className="w-full h-16 rounded border border-white/10 overflow-hidden relative flex items-center justify-center p-1 studio-artwork-canvas"
                    style={{ background: sl.bgCss }}
                  >
                    <span className="text-[9px] text-white/90 font-semibold text-center line-clamp-2">
                      {sl.texts[0]?.text || sl.title}
                    </span>
                    <span className="absolute top-1 left-1 text-[9px] font-mono px-1 rounded bg-black/50 text-slate-200">
                      {idx + 1}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-300 truncate">{sl.title}</span>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSlideId(sl.id);
                          handleDuplicateSlide();
                        }}
                        title="Dupliquer"
                        className="p-0.5 text-slate-400 hover:text-white"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSlide(sl.id);
                        }}
                        title="Supprimer"
                        className="p-0.5 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTRE : Feuille LibreOffice Draw Aérée + Moniteur Vidéo Dual-Piste + Timeline */}
        <section
          className={`flex-1 min-w-0 min-h-0 flex-col bg-[#080c1c] ${
            mobilePanel === 'canvas' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Sous-barre d'outils rapide au-dessus de la feuille */}
          <div className="shrink-0 px-4 py-2 border-b border-[#182047] flex items-center justify-between gap-2 bg-[#0a0f24]/90">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-200 truncate">
                {activeSlide?.title}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-[11px] font-mono text-sky-300 tabular-nums">
                {aspectRatio}
              </span>
              {activeClip?.mediaUrl && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="text-[11px] text-emerald-300 truncate">
                    {scenes.filter((s) => Boolean(s.mediaUrl)).length} vidéo(s) active(s)
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsInsertDropdownOpen((v) => !v)}
                className="px-2.5 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-[11px] font-semibold text-white flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-sky-300" />
                <span>Insertion</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const clip1End = scenes[0]?.endTime || 4;
                  const startPreview = Math.max(0, clip1End - (scenes[0]?.transitionDuration || 0.7) - 0.5);
                  setPlayhead(Number(startPreview.toFixed(2)));
                  setIsPlaying(true);
                }}
                title="Lire la transition entre Vidéo 1 et Vidéo 2"
                className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-medium text-sky-300 flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tester transition 1→2</span>
              </button>
            </div>
          </div>

          {/* Tapis aéré LibreOffice Draw entourant la Feuille / Scène active */}
          <div className="flex-1 min-h-0 p-4 sm:p-6 flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,_#111838_0%,_#070a17_100%)]">
            <div
              ref={stageCanvasRef}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerLeave={handleStagePointerUp}
              style={{
                ...stageAspectStyle,
                background: activeSlide?.bgCss,
              }}
              className="relative rounded-xl border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden studio-artwork-canvas flex items-center justify-center"
            >
              {/* Couche 1 : Clip Sortant (Vidéo 1 ou Diapo active) */}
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
                    <img
                      src={activeClip.mediaUrl}
                      alt={activeClip.description}
                      className="w-full h-full object-cover"
                    />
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

              {/* Couche 2 : Clip Entrant (Vidéo 2 pendant la transition réelle) */}
              {nextClip?.mediaUrl && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{
                    ...dualTransitionStyles.incomingStyle,
                    filter: buildLumetriCssFilter(nextClip.lumetri, activeSlide?.filterId),
                  }}
                >
                  {nextClip.mediaType === 'image' ? (
                    <img
                      src={nextClip.mediaUrl}
                      alt={nextClip.description}
                      className="w-full h-full object-cover"
                    />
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

              {/* Flash blanc réel lors des transitions white_flash */}
              {dualTransitionStyles.flashOpacity > 0.01 && (
                <div
                  className="absolute inset-0 bg-white pointer-events-none z-20"
                  style={{ opacity: dualTransitionStyles.flashOpacity }}
                />
              )}

              {/* Vignette Lumetri */}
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

              {/* Structure de collage Visuel (Duo / Grille / Polaroïd / Cercle / Arche / PiP) */}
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

              {/* Bouton discret d'insertion rapide uniquement s'il n'y a aucune vidéo importée (zéro grosse case glisser-déposer !) */}
              {!activeClip?.mediaUrl && (
                <div className="absolute top-3 left-3 right-3 flex justify-center z-10 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => setIsInsertDropdownOpen(true)}
                    className="px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-sm border border-white/20 text-[11px] font-medium text-white flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-sky-300" />
                    <span>Insérer Vidéo 1, Vidéo 2 ou Photo</span>
                  </button>
                </div>
              )}

              {/* Zones gommées (retouche texte arrière-plan) */}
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

              {/* Éléments visuels & GIFs réels posés sur la feuille */}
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
                  <img
                    src={el.src}
                    alt={el.name}
                    draggable={false}
                    className="w-full h-auto object-contain rounded-md pointer-events-none"
                  />
                </div>
              ))}

              {/* Textes déplaçables LibreOffice Draw */}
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

              {/* Sous-titres synchronisés */}
              {activeSubtitleCue && (
                <div className="absolute bottom-5 inset-x-4 flex justify-center pointer-events-none z-30">
                  <span className="px-3 py-1 rounded-md bg-black/75 text-white text-xs font-bold text-center shadow">
                    {activeSubtitleCue.text}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================================
              TIMELINE MULTI-PISTES PREMIERE PRO (V1, V2, Transition 1⇄2, Audio, Texte)
             ======================================================================== */}
          <div className="shrink-0 border-t border-[#1e2754] bg-[#0b1024] px-3 py-2 space-y-2">
            {/* Transport & Scrubbing */}
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                  className="px-3 py-1 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Lecture'}</span>
                </button>
                <span className="text-[11px] font-mono text-sky-300 tabular-nums ml-1">
                  {playhead.toFixed(1)}s / {totalDuration.toFixed(1)}s
                </span>
              </div>

              <div className="flex-1 min-w-[140px] max-w-md flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={totalDuration}
                  step={0.05}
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
                  title="Diviser le clip au repère"
                  className="px-2 py-1 rounded bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] text-slate-200 flex items-center gap-1"
                >
                  <Scissors className="w-3 h-3 text-sky-300" />
                  <span className="hidden sm:inline">Diviser</span>
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateSelectedScene}
                  title="Dupliquer le clip"
                  className="p-1.5 rounded bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-slate-200"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelectedScene}
                  title="Supprimer le clip"
                  className="p-1.5 rounded bg-[#141b3d] hover:bg-rose-950 border border-[#273473] text-slate-300 hover:text-rose-300"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Pistes clips V1 / V2 + Transitions + Audio A1 */}
            <div className="flex items-center gap-1.5 overflow-x-auto bea-scroll pb-0.5">
              <span className="text-[10px] font-mono text-slate-400 shrink-0 w-7">V1/V2</span>
              {scenes.map((sc, idx) => (
                <React.Fragment key={sc.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSceneId(sc.id);
                      setPlayhead(sc.startTime);
                    }}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-left transition-colors min-w-[120px] ${
                      sc.id === selectedScene.id
                        ? 'bg-[#172152] border-[#2563eb] text-white'
                        : 'bg-[#11173b] border-[#232f6b] text-slate-300 hover:border-[#3b4fa8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold truncate">
                        {sc.sceneNumber}. {sc.description}
                      </span>
                      <span className="text-[10px] font-mono text-sky-300 tabular-nums">
                        {sc.duration}s
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">
                      {sc.mediaUrl ? 'Média chargé ✓' : 'Emplacement prêt (+ Insertion)'} · {sc.speed || 1}x
                    </div>
                  </button>

                  {idx < scenes.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSceneId(sc.id);
                        setActiveInspectorTab('transitions');
                        setActiveWriterMenu('transitions');
                      }}
                      title={`Transition entre Clip ${idx + 1} et Clip ${idx + 2}`}
                      className="shrink-0 px-2 py-1 rounded-md bg-[#1e1b4b] hover:bg-[#2d2775] border border-[#4c3fc4] text-[10px] font-semibold text-purple-200 flex items-center gap-1"
                    >
                      <ArrowLeftRight className="w-3 h-3 text-purple-300" />
                      <span>
                        {TRANSITION_OPTIONS.find((t) => t.id === (sc.transitionToNext || 'fade'))?.label.split(' ')[0]}
                      </span>
                    </button>
                  )}
                </React.Fragment>
              ))}

              {activeMusicTrack && (
                <button
                  type="button"
                  onClick={() => setActiveInspectorTab('audio')}
                  className="shrink-0 ml-2 px-2.5 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-700/60 text-[10px] text-emerald-200 flex items-center gap-1.5"
                >
                  <Music className="w-3 h-3 text-emerald-400" />
                  <span className="max-w-[120px] truncate">{activeMusicTrack.title}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* DROITE : Panneau Propriétés Pro + Case Andrea IA toujours disponible */}
        <aside
          className={`w-full lg:w-[350px] xl:w-[380px] shrink-0 border-l border-[#1e2754] bg-[#0d122c] flex-col min-h-0 ${
            mobilePanel === 'proprietes' || mobilePanel === 'andrea' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Onglets compacts de Propriétés */}
          <div
            className={`px-2 py-1.5 border-b border-[#1e2754] bg-[#0b1024] flex flex-wrap gap-1 ${
              mobilePanel === 'andrea' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {(
              [
                { id: 'cadres', label: 'Cadres' },
                { id: 'texte', label: 'Texte' },
                { id: 'elements', label: 'Éléments' },
                { id: 'gifs', label: 'GIFs' },
                { id: 'montage_pro', label: 'Montage Pro' },
                { id: 'effets_lumetri', label: 'Lumetri' },
                { id: 'transitions', label: 'Transitions' },
                { id: 'audio', label: 'Audio' },
              ] as Array<{ id: InspectorTabId; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveInspectorTab(t.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  activeInspectorTab === t.id
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-[#141b3d] text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Contenu Propriétés Pro */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto bea-scroll p-3 space-y-3 ${
              mobilePanel === 'andrea' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* 1. CADRES & FONDS DE PAGE */}
            {activeInspectorTab === 'cadres' && (
              <div className="space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-white mb-2">Fonds de diapo & Page</h3>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SLIDE_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => updateActiveSlide((sl) => ({ ...sl, bgCss: bg.css }))}
                        className={`h-9 rounded-lg border text-[10px] font-medium overflow-hidden relative ${
                          activeSlide?.bgCss === bg.css ? 'border-sky-400 ring-1 ring-sky-400' : 'border-[#273473]'
                        }`}
                        style={{ background: bg.css }}
                        title={bg.label}
                      >
                        <span className="sr-only">{bg.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-white mb-2">Cadres & Collages ({VISUAL_FRAMES.length})</h3>
                  <div className="grid grid-cols-2 gap-1.5">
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
                        className={`p-2 rounded-lg border text-left transition-colors ${
                          activeSlide?.frameId === fr.id
                            ? 'bg-[#172152] border-[#2563eb] text-white'
                            : 'bg-[#11173b] border-[#202959] text-slate-300 hover:border-[#3b4fa8]'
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

            {/* 2. TEXTE & GRAPHIQUES ESSENTIELS PREMIERE + GOMME PHOTO */}
            {activeInspectorTab === 'texte' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleInsertText()}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter un texte
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateAutoSubtitles}
                    className="py-1.5 px-2.5 rounded-lg bg-[#172152] border border-[#2b3c8a] text-sky-300 text-xs font-semibold"
                  >
                    Sous-titres auto
                  </button>
                </div>

                {selectedText && (
                  <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-sky-300">Texte sélectionné</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSlide((sl) => ({
                            ...sl,
                            texts: sl.texts.filter((t) => t.id !== selectedText.id),
                          }))
                        }
                        className="text-[11px] text-rose-400 hover:text-rose-300"
                      >
                        Supprimer
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={selectedText.text}
                      onChange={(e) => updateSelectedText({ text: e.target.value })}
                      className="w-full rounded-lg bg-[#0b1024] border border-[#273473] px-2.5 py-1.5 text-xs text-white"
                    />
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <label className="text-slate-300">
                        Rotation ({selectedText.rotateZ || 0}°)
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          value={selectedText.rotateZ || 0}
                          onChange={(e) => updateSelectedText({ rotateZ: Number(e.target.value) })}
                          className="w-full accent-[#2563eb]"
                        />
                      </label>
                      <label className="text-slate-300">
                        Animation Entrée
                        <select
                          value={selectedText.inAnimation || 'Fondu doux'}
                          onChange={(e) => updateSelectedText({ inAnimation: e.target.value })}
                          className="w-full mt-0.5 rounded bg-[#0b1024] border border-[#273473] px-1.5 py-1 text-[11px]"
                        >
                          <option>Fondu doux</option>
                          <option>Glissement haut</option>
                          <option>Rebond Pop</option>
                          <option>Machine à écrire</option>
                        </select>
                      </label>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-[11px] font-bold text-slate-200 mb-1.5">
                    Graphiques essentiels (Premiere)
                  </h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ESSENTIAL_GRAPHICS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          handleInsertText({
                            text: g.text,
                            x: g.x,
                            y: g.y,
                            fontSize: g.fontSize,
                            color: g.color,
                            highlightColor: g.highlightColor,
                            style: g.id,
                          })
                        }
                        className="p-2 rounded-lg bg-[#11173b] hover:bg-[#172152] border border-[#232f6b] text-left"
                      >
                        <div className="text-[11px] font-semibold text-white">{g.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{g.text}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-white">Gomme texte d’image</div>
                    <div className="text-[10px] text-slate-400">Masque l’ancien texte du fond pour le remplacer</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddEraseBox}
                    className="px-2.5 py-1 rounded-md bg-[#172152] border border-[#2b3c8a] text-[11px] font-semibold text-sky-300 shrink-0"
                  >
                    + Gomme
                  </button>
                </div>
              </div>
            )}

            {/* 3. ÉLÉMENTS VISUELS */}
            {activeInspectorTab === 'elements' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Éléments graphiques</span>
                  {selectedElementUid && (
                    <button
                      type="button"
                      onClick={() => {
                        updateActiveSlide((sl) => ({
                          ...sl,
                          elements: sl.elements.filter((el) => el.uid !== selectedElementUid),
                        }));
                        setSelectedElementUid(null);
                      }}
                      className="text-[11px] text-rose-400"
                    >
                      Retirer l’élément sélectionné
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {VISUAL_ELEMENTS.map((el) => (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => handleInsertVisualElement(el)}
                      className="p-2 rounded-lg bg-[#11173b] hover:bg-[#172152] border border-[#232f6b] flex flex-col items-center gap-1"
                    >
                      <img src={el.src} alt={el.name} className="w-10 h-10 object-contain" />
                      <span className="text-[10px] text-slate-200 truncate w-full text-center">{el.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. CLAVIER GIFS LIVE AUTO-ACTUALISÉ (CENTAINES DE GIFS RÉELS) */}
            {activeInspectorTab === 'gifs' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={gifQuery}
                      onChange={(e) => setGifQuery(e.target.value)}
                      placeholder="Rechercher un GIF (bravo, mdr, feu, chat...)"
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => loadGifsForCurrentFilter(true)}
                    title="Actualiser le flux de GIFs en direct"
                    className="p-1.5 rounded-lg bg-[#172152] border border-[#2b3c8a] text-sky-300"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGifs ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* Catégories type clavier mobile */}
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'trending', label: 'Tendances', icon: Flame },
                      { id: 'reactions', label: 'Réactions', icon: Smile },
                      { id: 'love_party', label: 'Amour & Fête', icon: Heart },
                      { id: 'stickers', label: 'Stickers', icon: Sparkles },
                      { id: 'packs', label: 'Packs', icon: Package },
                      { id: 'recent', label: 'Récents', icon: Clock },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setGifCategory(id)}
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                        gifCategory === id
                          ? 'bg-[#2563eb] text-white'
                          : 'bg-[#11173b] text-slate-300 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>
                    {displayedGifs.length} affichés sur {gifCategory === 'recent' ? recentGifs.length : liveGifs.length} GIFs en direct
                  </span>
                  <span className="font-mono tabular-nums">
                    MAJ {new Date(gifUpdatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {isLoadingGifs && displayedGifs.length === 0 ? (
                  <div className="py-10 flex flex-col items-center gap-2 text-xs text-slate-300">
                    <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
                    <span>Chargement des GIFs en direct...</span>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-4 gap-1.5">
                      {displayedGifs.map((gif) => (
                        <button
                          key={gif.id}
                          type="button"
                          onClick={() => handleInsertVisualElement(gif)}
                          title={`${gif.name} · ${gif.source}`}
                          className="aspect-square rounded-lg bg-[#11173b] hover:bg-[#1b2766] border border-[#232f6b] hover:border-sky-400 overflow-hidden p-1 flex items-center justify-center transition-colors"
                        >
                          <img
                            src={gif.url}
                            alt={gif.name}
                            loading="lazy"
                            className="w-full h-full object-contain rounded"
                          />
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleLoadMoreGifs}
                      disabled={isLoadingMoreGifs}
                      className="w-full py-1.5 rounded-lg bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-semibold text-sky-300 flex items-center justify-center gap-1.5"
                    >
                      {isLoadingMoreGifs ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Charger + de GIFs en direct</span>
                    </button>
                  </>
                )}
              </div>
            )}

            {/* 5. MONTAGE PRO (PREMIERE PRO : Options d'effet, Vitesse/Courbe, Masque, Chroma Key, Stabilisation) */}
            {activeInspectorTab === 'montage_pro' && (
              <div className="space-y-3">
                {/* Options d'effet / Transformation */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5 text-sky-400" /> Options d’effet ({selectedScene.description})
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSelectedScene({ transform: { ...DEFAULT_TRANSFORM } })}
                      className="text-[10px] text-sky-300 hover:underline"
                    >
                      Réinit.
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <label className="text-slate-300">
                      Échelle ({selectedScene.transform?.scale ?? 100}%)
                      <input
                        type="range"
                        min={40}
                        max={220}
                        value={selectedScene.transform?.scale ?? 100}
                        onChange={(e) =>
                          updateSelectedScene({
                            transform: {
                              ...DEFAULT_TRANSFORM,
                              ...(selectedScene.transform || {}),
                              scale: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#2563eb]"
                      />
                    </label>
                    <label className="text-slate-300">
                      Opacité ({selectedScene.transform?.opacity ?? 100}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selectedScene.transform?.opacity ?? 100}
                        onChange={(e) =>
                          updateSelectedScene({
                            transform: {
                              ...DEFAULT_TRANSFORM,
                              ...(selectedScene.transform || {}),
                              opacity: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#2563eb]"
                      />
                    </label>
                    <label className="text-slate-300">
                      Position X ({selectedScene.transform?.x ?? 0}%)
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={selectedScene.transform?.x ?? 0}
                        onChange={(e) =>
                          updateSelectedScene({
                            transform: {
                              ...DEFAULT_TRANSFORM,
                              ...(selectedScene.transform || {}),
                              x: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#2563eb]"
                      />
                    </label>
                    <label className="text-slate-300">
                      Rotation ({selectedScene.transform?.rotation ?? 0}°)
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedScene.transform?.rotation ?? 0}
                        onChange={(e) =>
                          updateSelectedScene({
                            transform: {
                              ...DEFAULT_TRANSFORM,
                              ...(selectedScene.transform || {}),
                              rotation: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#2563eb]"
                      />
                    </label>
                  </div>
                </div>

                {/* Vitesse & Courbes + Figer / Inverser */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-amber-300" /> Vitesse, Courbe & Temps
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SPEED_CURVE_PRESETS.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => updateSelectedScene({ speedCurve: sp.id, speed: sp.speed })}
                        className={`px-2 py-1 rounded text-[11px] font-medium border text-left ${
                          selectedScene.speedCurve === sp.id
                            ? 'bg-[#2563eb] border-[#3b82f6] text-white'
                            : 'bg-[#0b1024] border-[#273473] text-slate-300'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => updateSelectedScene({ isReversed: !selectedScene.isReversed })}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                        selectedScene.isReversed
                          ? 'bg-[#2563eb] border-[#3b82f6] text-white'
                          : 'bg-[#0b1024] border-[#273473] text-slate-300'
                      }`}
                    >
                      Inverser
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedScene({ isFrozen: !selectedScene.isFrozen })}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border flex items-center gap-1 ${
                        selectedScene.isFrozen
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-[#0b1024] border-[#273473] text-slate-300'
                      }`}
                    >
                      <Snowflake className="w-3 h-3" /> Figer image
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedScene({
                          keyframes: [
                            ...(selectedScene.keyframes || []),
                            {
                              id: `kf_${Date.now()}`,
                              time: Number(playhead.toFixed(2)),
                              x: selectedScene.transform?.x || 0,
                              y: selectedScene.transform?.y || 0,
                              scale: selectedScene.transform?.scale || 100,
                              opacity: selectedScene.transform?.opacity || 100,
                              rotation: selectedScene.transform?.rotation || 0,
                            },
                          ],
                        })
                      }
                      className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#0b1024] border border-[#273473] text-sky-300 flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" /> + Image clé ({selectedScene.keyframes?.length || 0})
                    </button>
                  </div>
                </div>

                {/* Masque & Incrustation Chroma Key */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Crop className="w-3.5 h-3.5 text-purple-300" /> Masque & Incrustation Chroma Key
                  </div>
                  <div className="flex gap-1.5">
                    {(['none', 'rect', 'circle'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          updateSelectedScene({
                            mask: {
                              type: m,
                              feather: selectedScene.mask?.feather ?? 10,
                              scale: selectedScene.mask?.scale ?? 75,
                              x: 50,
                              y: 50,
                            },
                          })
                        }
                        className={`flex-1 py-1 rounded text-[11px] font-semibold border ${
                          (selectedScene.mask?.type || 'none') === m
                            ? 'bg-[#2563eb] border-[#3b82f6] text-white'
                            : 'bg-[#0b1024] border-[#273473] text-slate-300'
                        }`}
                      >
                        {m === 'none' ? 'Sans masque' : m === 'rect' ? 'Rectangle' : 'Circulaire'}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1 border-t border-[#1e2754] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-emerald-300">
                        Chroma Key (Fond vert / bleu)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedScene({
                            chromaKey: {
                              ...DEFAULT_CHROMA_KEY,
                              ...(selectedScene.chromaKey || {}),
                              enabled: !selectedScene.chromaKey?.enabled,
                            },
                          })
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          selectedScene.chromaKey?.enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#0b1024] border border-[#273473] text-slate-300'
                        }`}
                      >
                        {selectedScene.chromaKey?.enabled ? 'Activé' : 'Désactivé'}
                      </button>
                    </div>
                    {selectedScene.chromaKey?.enabled && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <input
                          type="color"
                          value={selectedScene.chromaKey.keyColor}
                          onChange={(e) =>
                            updateSelectedScene({
                              chromaKey: { ...selectedScene.chromaKey!, keyColor: e.target.value },
                            })
                          }
                          className="w-7 h-6 bg-transparent border-0 cursor-pointer"
                        />
                        <label className="flex-1 text-slate-300">
                          Tolérance ({selectedScene.chromaKey.tolerance})
                          <input
                            type="range"
                            min={5}
                            max={80}
                            value={selectedScene.chromaKey.tolerance}
                            onChange={(e) =>
                              updateSelectedScene({
                                chromaKey: {
                                  ...selectedScene.chromaKey!,
                                  tolerance: Number(e.target.value),
                                },
                              })
                            }
                            className="w-full accent-emerald-500"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Stabilisation & Fluidité optique */}
                  <div className="flex items-center gap-2 pt-1 border-t border-[#1e2754]">
                    <button
                      type="button"
                      onClick={() => updateSelectedScene({ stabilize: !selectedScene.stabilize })}
                      className={`flex-1 py-1 rounded text-[11px] font-medium border ${
                        selectedScene.stabilize
                          ? 'bg-[#2563eb] border-[#3b82f6] text-white'
                          : 'bg-[#0b1024] border-[#273473] text-slate-300'
                      }`}
                    >
                      Stabilisation {selectedScene.stabilize ? '✓' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedScene({ opticalFlow: !selectedScene.opticalFlow })}
                      className={`flex-1 py-1 rounded text-[11px] font-medium border ${
                        selectedScene.opticalFlow
                          ? 'bg-[#2563eb] border-[#3b82f6] text-white'
                          : 'bg-[#0b1024] border-[#273473] text-slate-300'
                      }`}
                    >
                      Fluidité optique {selectedScene.opticalFlow ? '✓' : ''}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 6. COULEUR LUMETRI & EFFETS / FILTRES */}
            {activeInspectorTab === 'effets_lumetri' && (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5">
                    <Contrast className="w-3.5 h-3.5 text-sky-400" /> Couleur Lumetri (Premiere Pro)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mb-2.5">
                    {LUMETRI_PRESETS.map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => {
                          updateSelectedLumetri(pr.lumetri);
                          updateSelectedScene({ colorGrade: pr.label });
                        }}
                        className="px-2 py-1 rounded bg-[#11173b] hover:bg-[#172152] border border-[#232f6b] text-[10px] font-medium text-slate-200 text-left truncate"
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] grid grid-cols-2 gap-2 text-[11px]">
                    {(
                      [
                        { key: 'exposure', label: 'Exposition', min: -60, max: 60 },
                        { key: 'contrast', label: 'Contraste', min: -60, max: 60 },
                        { key: 'highlights', label: 'Hautes lum.', min: -60, max: 60 },
                        { key: 'shadows', label: 'Ombres', min: -60, max: 60 },
                        { key: 'temperature', label: 'Température', min: -60, max: 60 },
                        { key: 'tint', label: 'Teinte', min: -60, max: 60 },
                        { key: 'saturation', label: 'Saturation', min: 0, max: 200 },
                        { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
                      ] as const
                    ).map((slider) => {
                      const val = selectedScene.lumetri?.[slider.key] ?? DEFAULT_LUMETRI[slider.key];
                      return (
                        <label key={slider.key} className="text-slate-300">
                          <span className="flex justify-between">
                            <span>{slider.label}</span>
                            <span className="font-mono text-sky-300 tabular-nums">{val}</span>
                          </span>
                          <input
                            type="range"
                            min={slider.min}
                            max={slider.max}
                            value={val}
                            onChange={(e) => updateSelectedLumetri({ [slider.key]: Number(e.target.value) })}
                            className="w-full accent-[#2563eb]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-white mb-1">Filtres MMV & Cinéma</div>
                  <div className="flex flex-wrap gap-1.5">
                    {FILTER_LIST.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateActiveSlide((sl) => ({ ...sl, filterId: f.id }))}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium border ${
                          activeSlide?.filterId === f.id
                            ? 'bg-[#2563eb] border-[#3b82f6] text-white'
                            : 'bg-[#11173b] border-[#232f6b] text-slate-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-white mb-1">Effets Vidéo & Corporels</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {VIDEO_EFFECT_LIST.map((ef) => (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => updateActiveSlide((sl) => ({ ...sl, effectId: ef.id }))}
                        className={`px-2 py-1 rounded text-[11px] border text-left ${
                          activeSlide?.effectId === ef.id
                            ? 'bg-[#172152] border-[#2563eb] text-white'
                            : 'bg-[#11173b] border-[#232f6b] text-slate-300'
                        }`}
                      >
                        {ef.label}
                      </button>
                    ))}
                    {BODY_EFFECT_LIST.slice(1).map((bf) => (
                      <button
                        key={bf.id}
                        type="button"
                        onClick={() => updateActiveSlide((sl) => ({ ...sl, bodyEffectId: bf.id }))}
                        className={`px-2 py-1 rounded text-[11px] border text-left ${
                          activeSlide?.bodyEffectId === bf.id
                            ? 'bg-purple-900/60 border-purple-400 text-white'
                            : 'bg-[#11173b] border-[#232f6b] text-slate-300'
                        }`}
                      >
                        {bf.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 7. TRANSITIONS ENTRE VIDÉO 1 & VIDÉO 2 */}
            {activeInspectorTab === 'transitions' && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Transition après : {selectedScene.description}
                    </span>
                    <span className="text-[11px] font-mono text-sky-300 tabular-nums">
                      {(selectedScene.transitionDuration || 0.8).toFixed(1)}s
                    </span>
                  </div>
                  <label className="block text-[11px] text-slate-300">
                    Durée de la transition
                    <input
                      type="range"
                      min={0.3}
                      max={2.0}
                      step={0.1}
                      value={selectedScene.transitionDuration || 0.8}
                      onChange={(e) => updateSelectedScene({ transitionDuration: Number(e.target.value) })}
                      className="w-full accent-[#2563eb]"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  {TRANSITION_OPTIONS.map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => {
                        updateSelectedScene({ transitionToNext: tr.id });
                        const cutAt = Math.max(0, selectedScene.endTime - (selectedScene.transitionDuration || 0.7) - 0.3);
                        setPlayhead(Number(cutAt.toFixed(2)));
                        setIsPlaying(true);
                      }}
                      className={`w-full p-2 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                        (selectedScene.transitionToNext || 'fade') === tr.id
                          ? 'bg-[#172152] border-[#2563eb] text-white'
                          : 'bg-[#11173b] border-[#232f6b] text-slate-300 hover:border-[#3b4fa8]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">{tr.label}</div>
                        <div className="text-[10px] text-slate-400">{tr.desc}</div>
                      </div>
                      {(selectedScene.transitionToNext || 'fade') === tr.id && (
                        <Check className="w-4 h-4 text-sky-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 8. AUDIO & MIXAGE PISTES PREMIERE PRO */}
            {activeInspectorTab === 'audio' && (
              <div className="space-y-3">
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'mixer', label: 'Mixage Pro' },
                      { id: 'musique', label: 'Musiques' },
                      { id: 'bruitages', label: 'Bruitages' },
                      { id: 'rythme', label: 'Battements' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setAudioSubTab(st.id)}
                      className={`flex-1 py-1 rounded text-[11px] font-semibold ${
                        audioSubTab === st.id ? 'bg-[#2563eb] text-white' : 'bg-[#11173b] text-slate-300'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {audioSubTab === 'mixer' && (
                  <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Mixeur des pistes audio</span>
                      <button
                        type="button"
                        onClick={() => setAudioMixer((m) => ({ ...m, muteV1: !m.muteV1 }))}
                        className="px-2 py-0.5 rounded bg-[#0b1024] border border-[#273473] text-slate-200 flex items-center gap-1"
                      >
                        {audioMixer.muteV1 ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-sky-300" />}
                        <span>{audioMixer.muteV1 ? 'V1 Muet' : 'V1 Actif'}</span>
                      </button>
                    </div>
                    {(
                      [
                        { key: 'v1Volume', label: 'Piste Vidéo 1' },
                        { key: 'v2Volume', label: 'Piste Vidéo 2' },
                        { key: 'musicVolume', label: 'Musique de fond' },
                        { key: 'sfxVolume', label: 'Bruitages & Impacts' },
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
                          setActiveMusicTrack({
                            id: `extracted_${Date.now()}`,
                            title: `Audio extrait — ${selectedScene.description}`,
                            artist: 'Piste Vidéo',
                            category: 'Ambiance',
                            duration: selectedScene.duration,
                            freq: 220,
                          });
                          showToast('Audio extrait sur une piste A1 dédiée');
                        }}
                        className="px-2.5 py-1 rounded bg-[#172152] border border-[#2b3c8a] text-sky-300 font-semibold"
                      >
                        Extraire son de la vidéo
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
                )}

                {(audioSubTab === 'musique' || audioSubTab === 'bruitages') && (
                  <div className="space-y-2">
                    <form onSubmit={handleSearchAudio} className="flex gap-1.5">
                      <input
                        type="text"
                        value={musicQuery}
                        onChange={(e) => setMusicQuery(e.target.value)}
                        placeholder={
                          audioSubTab === 'musique'
                            ? 'Chercher une musique (artiste, titre, ambiance)...'
                            : 'Chercher un bruitage (whoosh, impact, pluie...)'
                        }
                        className="flex-1 rounded-lg bg-[#11173b] border border-[#273473] px-2.5 py-1.5 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={isSearchingAudio}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] text-white text-xs font-semibold"
                      >
                        {isSearchingAudio ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                      </button>
                    </form>

                    <div className="space-y-1.5">
                      {(audioSubTab === 'musique' ? musicResults : sfxResults).map((track) => (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => handlePlayPreviewTrack(track, audioSubTab === 'bruitages')}
                          className={`w-full p-2 rounded-lg border text-left flex items-center justify-between gap-2 ${
                            (audioSubTab === 'musique' ? activeMusicTrack?.id : activeSfxTrack?.id) === track.id
                              ? 'bg-[#172152] border-[#2563eb] text-white'
                              : 'bg-[#11173b] border-[#232f6b] text-slate-200 hover:border-[#3b4fa8]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{track.title}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {track.artist} · {track.duration}s {track.bpm ? `· ${track.bpm} BPM` : ''}
                            </div>
                          </div>
                          <Play className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {audioSubTab === 'rythme' && (
                  <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Disc className="w-3.5 h-3.5 text-purple-300" /> Correspondance automatique des battements
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Aligne automatiquement les coupes et transitions entre vos vidéos sur les temps forts de la bande-son.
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
                        showToast('Cuts calés automatiquement sur le tempo');
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#2563eb] text-white text-xs font-semibold"
                    >
                      Caler les cuts sur le beat
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ========================================================================
              CASE CONVERSATIONNELLE ANDREA IA (Compétences internes invisibles en UI)
             ======================================================================== */}
          <div
            className={`border-t border-[#1e2754] bg-[#0a0f24] flex flex-col ${
              mobilePanel === 'andrea' ? 'flex-1 min-h-0' : 'h-[245px] shrink-0'
            }`}
          >
            <div className="px-3 py-1.5 border-b border-[#182047] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-[#8B70FF]" />
                <span className="text-xs font-bold text-white">Andrea · Améliorer le montage</span>
              </div>
              <span className="text-[10px] text-slate-400">Contrôle direct</span>
            </div>

            <div ref={andreaScrollRef} className="flex-1 min-h-0 overflow-y-auto bea-scroll p-2.5 space-y-2">
              {andreaMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl px-2.5 py-2 text-[11px] leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-[#172152] text-white ml-6 border border-[#2b3c8a]'
                      : 'bg-[#131838] text-slate-200 mr-4 border border-[#232f6b]'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
              {isAndreaWorking && (
                <div className="rounded-xl px-2.5 py-2 text-[11px] bg-[#131838] text-sky-300 border border-[#232f6b] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Andrea applique les réglages sur votre projet...</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSendAndreaPrompt} className="p-2 border-t border-[#182047] flex items-center gap-1.5">
              <input
                type="text"
                value={andreaInput}
                onChange={(e) => setAndreaInput(e.target.value)}
                placeholder="Ex : Flash blanc entre mes 2 vidéos, illustre ce texte..."
                className="flex-1 rounded-lg bg-[#11173b] border border-[#273473] px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={!andreaInput.trim() || isAndreaWorking}
                className="bea-send-btn p-2 rounded-lg disabled:opacity-45 shrink-0"
                aria-label="Envoyer à Andrea"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
};
