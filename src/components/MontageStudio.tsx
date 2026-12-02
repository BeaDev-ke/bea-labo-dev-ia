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
  Redo2,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  Send,
  Shapes,
  Smile,
  Snowflake,
  Sparkles,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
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
  buildGradientFromHex,
  buildLumetriCssFilter,
  computeDualClipTransitionCss,
  enhanceImageQualityHD,
  exportCompositedMontageVideo,
  extractVideoSceneGallery,
  getDimensionsForRatio,
  removeImageBackgroundAI,
} from '../services/videoCompositorService';
import {
  StudioSlidePage,
  StudioTextItem,
  executeAndreaMontageInstruction,
} from '../services/andreaMontageAgent';
import { MONTAGE_ATTENTION_HINTS } from '../services/andreaHintsService';
import { MontageProjectSnapshot } from '../services/projectStorageService';
import { GradientColorGaugePicker } from './GradientColorGaugePicker';

type TopWriterPanelId =
  | null
  | 'fichier'
  | 'edition'
  | 'insertion'
  | 'fonds_cadres'
  | 'couleurs';

type InspectorTabId =
  | 'montage_pro'
  | 'rythme_retention'
  | 'effets_lumetri'
  | 'transitions'
  | 'audio'
  | 'texte'
  | 'elements'
  | 'gifs';

type StudioToolId =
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
  isLoggedIn?: boolean;
  initialSnapshot?: MontageProjectSnapshot;
  onLiveSave?: (snapshot: MontageProjectSnapshot) => void;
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
}) => {
  const [isExpandedWorkspace, setIsExpandedWorkspace] = useState(
    initialViewMode === 'fullscreen_studio'
  );
  useEffect(() => {
    onViewModeChange?.(isExpandedWorkspace ? 'fullscreen_studio' : 'montage');
  }, [isExpandedWorkspace, onViewModeChange]);

  // Barre supérieure d'édition (menus disjoints du panneau de droite !)
  const [openTopPanel, setOpenTopPanel] = useState<TopWriterPanelId>(null);
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTabId>('montage_pro');
  const [activeTool, setActiveTool] = useState<StudioToolId>('select');
  const [mobilePanel, setMobilePanel] = useState<'canvas' | 'proprietes' | 'andrea'>('canvas');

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

  // Audio & Mixage Studio
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState<OnlineMusicTrack[]>(BUILTIN_MUSIC_TRACKS);
  const [sfxResults, setSfxResults] = useState<OnlineMusicTrack[]>(BUILTIN_SFX_TRACKS);
  const [activeMusicTrack, setActiveMusicTrack] = useState<OnlineMusicTrack | null>(
    initialSnapshot?.activeMusicTrack || null
  );
  const [activeSfxTrack, setActiveSfxTrack] = useState<OnlineMusicTrack | null>(null);
  const [isSearchingAudio, setIsSearchingAudio] = useState(false);
  const [audioSubTab, setAudioSubTab] = useState<'mixer' | 'musique' | 'bruitages' | 'rythme'>('mixer');
  const [audioMixer, setAudioMixer] = useState({
    v1Volume: 90,
    v2Volume: 90,
    musicVolume: 65,
    sfxVolume: 80,
    voiceVolume: 100,
    muteV1: false,
    vocalEnhance: true,
    beatMatchEnabled: false,
  });

  // GIFs Live Clavier (centaines de GIFs existants auto-actualisés)
  const [gifCategory, setGifCategory] = useState<GifKeyboardCategory>('trending');
  const [gifQuery, setGifQuery] = useState('');
  const [liveGifs, setLiveGifs] = useState<LiveGifItem[]>([]);
  const [recentGifs, setRecentGifs] = useState<LiveGifItem[]>(() => getRecentGifs());
  const [isLoadingGifs, setIsLoadingGifs] = useState(false);
  const [isLoadingMoreGifs, setIsLoadingMoreGifs] = useState(false);
  const [gifVisibleLimit, setGifVisibleLimit] = useState(120);
  const [gifUpdatedAt, setGifUpdatedAt] = useState<number>(Date.now());

  // Andrea IA — Assistant conversationnel (compétences internes invisibles, zéro bouton de skill)
  const [andreaInput, setAndreaInput] = useState('');
  const [isAndreaWorking, setIsAndreaWorking] = useState(false);
  const [andreaMessages, setAndreaMessages] = useState<StudioChatMessage[]>(
    initialSnapshot?.andreaMessages && initialSnapshot.andreaMessages.length > 0
      ? initialSnapshot.andreaMessages
      : [
          {
            id: 'andrea_welcome_1',
            sender: 'andrea',
            text: 'Bonjour ! Je suis directement reliée à votre montage et à vos pages visuelles. Demandez-moi d’ajouter une transition entre deux vidéos, d’illustrer un texte en plusieurs pages, d’étalonner les couleurs ou d’ajouter des GIFs et de la musique.',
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

  const showTimeline = hasInsertedMultimedia || Boolean(activeMusicTrack);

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
        if (nextVal >= totalDuration) return 0;
        return Number(nextVal.toFixed(2));
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, playbackFrameState.current?.speed]);

  // Synchronisation lecture <video>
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

  // Chargement & actualisation auto des GIFs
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

  // Insertion unifiée "+ Fichier multimédia" (vidéos & photos multiples + extraction galerie de scènes)
  const handleInsertMultimediaFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    pushSnapshot();
    const files = Array.from(fileList);
    setOpenTopPanel(null);
    setHasInsertedMultimedia(true);

    const baseScenes = scenes.some((s) => Boolean(s.mediaUrl)) ? [...scenes] : [];
    const newClipIds: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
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
        // Ajoute aussi la photo sur la page visuelle active si souhaité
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
    showToast(`${files.length} fichier(s) multimédia inséré(s) — galerie des scènes prête`);
  };

  const handleImportAudioFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const customTrack: OnlineMusicTrack = {
      id: `local_aud_${Date.now()}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: 'Audio Importé',
      category: 'Musiques',
      duration: 20,
      previewUrl: url,
      freq: 260,
    };
    setActiveMusicTrack(customTrack);
    setHasInsertedMultimedia(true);
    setOpenTopPanel(null);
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
    setOpenTopPanel(null);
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
    setOpenTopPanel(null);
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
    showToast('Zone gomme photo ajoutée');
  };

  const [isProcessingAiEffect, setIsProcessingAiEffect] = useState(false);
  const [abThumbnailMode, setAbThumbnailMode] = useState(false);

  const viralRetentionScore = useMemo(() => {
    const avgDur = scenes.reduce((acc, s) => acc + s.duration, 0) / Math.max(1, scenes.length);
    let score = 58;
    if (avgDur <= 2.6) score += 14;
    if (scenes.length >= 2) score += 8;
    if (subtitles.length > 0) score += 10;
    if (activeMusicTrack || activeSfxTrack) score += 6;
    if (scenes.some((s) => (s.transform?.scale || 100) > 105)) score += 4;
    return Math.min(99, score);
  }, [scenes, subtitles.length, activeMusicTrack, activeSfxTrack]);

  const handleGenerateAutoSubtitles = async () => {
    const fullScript = scenes.map((s) => s.subtitleSnippet || s.description).join('. ');
    const { cues } = await generateWhisperSubtitles(fullScript, totalDuration);
    setSubtitles(cues);
    showToast(`${cues.length} sous-titres synchronisés`);
  };

  const handleRunViralAutoCut = async () => {
    pushSnapshot();
    const viralPreset = LUMETRI_PRESETS[4];
    let acc = 0;
    const updatedScenes: VideoScene[] = scenes.map((sc, idx) => {
      const dur = Math.max(1.8, Math.min(2.3, sc.duration || 2.1));
      const st = Number(acc.toFixed(1));
      const en = Number((acc + dur).toFixed(1));
      acc = en;
      return {
        ...sc,
        sceneNumber: idx + 1,
        startTime: st,
        endTime: en,
        duration: dur,
        speed: 1.15,
        speedCurve: 'montage',
        transitionToNext: idx < scenes.length - 1 ? (idx % 2 === 0 ? 'white_flash' : 'whip_pan') : sc.transitionToNext,
        transitionDuration: 0.35,
        colorGrade: 'Viral CTR Boost',
        transform: {
          ...DEFAULT_TRANSFORM,
          ...(sc.transform || {}),
          scale: idx % 2 === 0 ? 114 : 100,
        },
        lumetri: {
          ...DEFAULT_LUMETRI,
          ...viralPreset.lumetri,
        },
      };
    });
    setScenes(updatedScenes);
    const fullScript = updatedScenes.map((s) => s.subtitleSnippet || s.description).join('. ');
    const { cues } = await generateWhisperSubtitles(fullScript, Math.max(2, acc));
    setSubtitles(cues);
    updateActiveSlide((sl) => ({
      ...sl,
      texts: sl.texts.map((t) => ({
        ...t,
        color: '#facc15',
        isBold: true,
        fontFamily: 'Impact, Charcoal, sans-serif',
        inAnimation: 'Rebond Pop',
      })),
    }));
    const sfxUrl = createSynthesizedSfxUrl('whoosh', 360, 0.45);
    if (sfxUrl && audioPlayerRef.current) {
      audioPlayerRef.current.src = sfxUrl;
      audioPlayerRef.current.play().catch(() => {});
    }
    setPlayhead(0);
    setIsPlaying(true);
    showToast('Rythme Viral activé : coupes rapides, Punch Zoom & sous-titres pop');
  };

  const handleRemoveElementBgAI = async () => {
    const targetEl =
      activeSlide?.elements.find((e) => e.uid === selectedElementUid) ||
      activeSlide?.elements.find((e) => e.kind === 'image') ||
      activeSlide?.elements[0];
    const srcUrl = targetEl?.src || selectedScene.mediaUrl || selectedScene.thumbnailUrl;
    if (!srcUrl) {
      showToast('Ajoutez d’abord une image ou un élément sur la page');
      return;
    }
    setIsProcessingAiEffect(true);
    try {
      pushSnapshot();
      const res = await removeImageBackgroundAI(srcUrl);
      if (targetEl) {
        updateActiveSlide((sl) => ({
          ...sl,
          elements: sl.elements.map((el) =>
            el.uid === targetEl.uid ? { ...el, src: res.dataUrl, name: `${el.name} (sans fond)` } : el
          ),
        }));
      } else if (selectedScene.mediaType === 'image' || selectedScene.thumbnailUrl) {
        updateSelectedScene({
          mediaUrl: res.dataUrl,
          thumbnailUrl: res.dataUrl,
        });
      }
      showToast(`Arrière-plan supprimé (${res.method})`);
    } finally {
      setIsProcessingAiEffect(false);
    }
  };

  const handleEnhanceImageHD = async () => {
    const targetEl =
      activeSlide?.elements.find((e) => e.uid === selectedElementUid) ||
      activeSlide?.elements.find((e) => e.kind === 'image') ||
      activeSlide?.elements[0];
    const srcUrl = targetEl?.src || selectedScene.mediaUrl || selectedScene.thumbnailUrl;
    if (!srcUrl) {
      updateSelectedLumetri({ contrast: 18, vibrance: 26, highlights: 8, shadows: 12 });
      showToast('Clarté HD Lumetri appliquée à la scène');
      return;
    }
    setIsProcessingAiEffect(true);
    try {
      pushSnapshot();
      const hd = await enhanceImageQualityHD(srcUrl);
      if (targetEl) {
        updateActiveSlide((sl) => ({
          ...sl,
          elements: sl.elements.map((el) =>
            el.uid === targetEl.uid ? { ...el, src: hd.dataUrl, name: `${el.name} (HD)` } : el
          ),
        }));
      } else {
        updateSelectedScene({
          mediaUrl: hd.dataUrl,
          thumbnailUrl: hd.dataUrl,
        });
      }
      showToast(`Qualité améliorée en HD (${hd.width}×${hd.height})`);
    } finally {
      setIsProcessingAiEffect(false);
    }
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
    else {
      setActiveMusicTrack({ ...track, previewUrl: url });
      setHasInsertedMultimedia(true);
    }

    if (url && audioPlayerRef.current) {
      audioPlayerRef.current.src = url;
      audioPlayerRef.current.volume = audioMixer.musicVolume / 100;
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

  const runAndreaInstruction = async (promptText: string) => {
    const prompt = promptText.trim();
    if (!prompt || isAndreaWorking) return;

    setAndreaMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: prompt, timestamp: Date.now() },
    ]);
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

      if (mutation.nextScenes) {
        setScenes(mutation.nextScenes);
        if (mutation.nextScenes.some((s) => Boolean(s.mediaUrl)) || mutation.nextScenes.length > 1) {
          setHasInsertedMultimedia(true);
        }
      }
      if (mutation.nextSelectedSceneId) setSelectedSceneId(mutation.nextSelectedSceneId);
      if (mutation.nextSlides) setSlides(mutation.nextSlides);
      if (mutation.nextActiveSlideId) setActiveSlideId(mutation.nextActiveSlideId);
      if (mutation.nextAspectRatio) setAspectRatio(mutation.nextAspectRatio);
      if (mutation.nextMusicTrack) {
        setActiveMusicTrack(mutation.nextMusicTrack);
        setHasInsertedMultimedia(true);
      }
      if (mutation.nextSubtitles) setSubtitles(mutation.nextSubtitles);
      if (typeof mutation.previewTransitionAtSec === 'number') {
        setPlayhead(mutation.previewTransitionAtSec);
      }
      if (mutation.triggerPlay) setIsPlaying(true);

      setAndreaMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, sender: 'andrea', text: mutation.reply, timestamp: Date.now() },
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
  const displayedGifs = useMemo(() => {
    const base = gifCategory === 'recent' && !gifQuery.trim() ? recentGifs : liveGifs;
    return base.slice(0, gifVisibleLimit);
  }, [gifCategory, gifQuery, recentGifs, liveGifs, gifVisibleLimit]);

  const toggleTopPanel = (panel: Exclude<TopWriterPanelId, null>) => {
    setOpenTopPanel((curr) => (curr === panel ? null : panel));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-[#1e2754] bg-[#090d1f] overflow-hidden select-none">
      {/* Inputs cachés d'import unifié (+ Fichier multimédia & Audio) */}
      <input
        ref={multimediaInputRef}
        type="file"
        accept="video/*,image/*"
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
        {/* Ligne 1 : Menus principaux (Fonds & Cadres en haut à la place de Transitions) */}
        <div className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-[#1a2248] overflow-x-auto bea-scroll">
          <div className="flex items-center gap-1">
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
                setActiveInspectorTab('audio');
                setAudioSubTab('musique');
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
              onClick={() => {
                setActiveInspectorTab('gifs');
                setOpenTopPanel(null);
              }}
              className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs text-slate-100 flex items-center gap-1.5"
            >
              <Smile className="w-3.5 h-3.5 text-yellow-300" /> + GIFs Live
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveInspectorTab('elements');
                setOpenTopPanel(null);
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

      {/* Sélecteur mobile */}
      <div className="flex lg:hidden border-b border-[#1e2754] bg-[#0c1024] shrink-0">
        {(
          [
            { id: 'canvas', label: 'Feuille & Scènes' },
            { id: 'proprietes', label: 'Outils Pro' },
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
          2. CORPS DU STUDIO MULTI-PAGES & MONTAGE VIDÉO
         ======================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* GAUCHE : Barre outils de montage + Pages de la présentation */}
        <aside className="hidden md:flex shrink-0 border-r border-[#1e2754] bg-[#0b1024] min-h-0">
          <div className="w-10 border-r border-[#182047] py-2 flex flex-col items-center gap-1.5 bg-[#090d1f]">
            {(
              [
                { id: 'select', label: 'Sélection (V)', icon: MousePointer },
                { id: 'razor', label: 'Lame / Diviser (C)', icon: Scissors, action: handleSplitSceneAtPlayhead },
                { id: 'ripple', label: 'Raccord propagé (B)', icon: ArrowLeftRight, tab: 'transitions' as InspectorTabId },
                { id: 'slip', label: 'Déplacement dessous (Y)', icon: Move },
                { id: 'pen_mask', label: 'Plume / Masque (P)', icon: PenTool, tab: 'montage_pro' as InspectorTabId },
                { id: 'text', label: 'Texte (T)', icon: Type, action: () => handleInsertText() },
                { id: 'shapes', label: 'Éléments & Formes', icon: Shapes, tab: 'elements' as InspectorTabId },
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

        {/* CENTRE : Feuille de travail aérée + Timeline Studio Audio/Vidéo conditionnelle */}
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
              {hasInsertedMultimedia && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="text-[11px] text-emerald-300 truncate">
                    {scenes.filter((s) => Boolean(s.mediaUrl)).length} média(s) actif(s)
                  </span>
                </>
              )}
              {isLoggedIn && lastLiveSavedAt && (
                <>
                  <span className="text-slate-500 hidden sm:inline">·</span>
                  <span className="text-[11px] text-emerald-400 font-mono tabular-nums hidden sm:inline whitespace-nowrap">
                    Enregistré en direct ·{' '}
                    {new Date(lastLiveSavedAt).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowMontageHintBox((v) => !v)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  showMontageHintBox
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
                className="px-2.5 py-1 rounded-md bg-[#172152] hover:bg-[#203075] border border-[#2b3c8a] text-[11px] font-semibold text-white flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-sky-300" />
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
                  className="px-2.5 py-1 rounded-md bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] font-medium text-sky-300 flex items-center gap-1 whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Lire transition</span>
                </button>
              )}
            </div>
          </div>

          {/* Case Indice avec Lampe (Conseils d'attention & Peaufinage avec Andrea) */}
          {showMontageHintBox && (() => {
            const currentHint = MONTAGE_ATTENTION_HINTS[montageHintIdx % MONTAGE_ATTENTION_HINTS.length];
            return (
              <div className="shrink-0 mx-3 sm:mx-4 mt-2.5 rounded-xl border border-[#273473] bg-[#11173b] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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
                    Autre indice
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
                    aria-label="Fermer l’indice"
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Tapis aéré central */}
          <div className="flex-1 min-h-0 p-4 sm:p-6 flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,_#111838_0%,_#070a17_100%)]">
            <div
              ref={stageCanvasRef}
              onPointerMove={handleStagePointerMove}
              onPointerUp={() => setDraggingTarget(null)}
              onPointerLeave={() => setDraggingTarget(null)}
              style={{
                ...stageAspectStyle,
                background: activeSlide?.bgCss,
              }}
              className="relative rounded-xl border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden studio-artwork-canvas flex items-center justify-center"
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

              {/* Sous-titres */}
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
              TIMELINE STUDIO DE MUSIQUE (APPARAÎT DÈS QU'UN FICHIER MULTIMÉDIA EST INSÉRÉ)
              Avec Galerie horizontale des scènes pour chaque vidéo importée !
             ======================================================================== */}
          {showTimeline && (
            <div className="shrink-0 border-t border-[#1e2754] bg-[#0b1024] px-3 py-2 space-y-2">
              {/* Contrôles Transport */}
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
                    className="px-2 py-1 rounded bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-[11px] text-slate-200 flex items-center gap-1"
                  >
                    <Scissors className="w-3 h-3 text-sky-300" />
                    <span className="hidden sm:inline">Diviser</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateSelectedScene}
                    className="p-1.5 rounded bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-slate-200"
                    title="Dupliquer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedScene}
                    className="p-1.5 rounded bg-[#141b3d] hover:bg-rose-950 border border-[#273473] text-slate-300 hover:text-rose-300"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Piste V1/V2 façon DAW + Galerie de scènes extraites par vidéo */}
              <div className="space-y-1.5">
                <div className="flex items-stretch gap-1.5 overflow-x-auto bea-scroll pb-0.5">
                  <span className="text-[10px] font-mono text-slate-400 shrink-0 w-9 flex items-center">
                    Scènes
                  </span>
                  {scenes.map((sc, idx) => (
                    <React.Fragment key={sc.id}>
                      <div
                        onClick={() => {
                          setSelectedSceneId(sc.id);
                          setPlayhead(sc.startTime);
                        }}
                        className={`shrink-0 rounded-lg border p-1.5 cursor-pointer transition-colors ${
                          sc.id === selectedScene.id
                            ? 'bg-[#172152] border-[#2563eb]'
                            : 'bg-[#11173b] border-[#232f6b] hover:border-[#3b4fa8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-semibold text-white truncate max-w-[140px]">
                            {sc.sceneNumber}. {sc.description}
                          </span>
                          <span className="text-[10px] font-mono text-sky-300 tabular-nums">
                            {sc.duration}s
                          </span>
                        </div>

                        {/* Galerie des scènes extraites pour chaque vidéo */}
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
                                title={`Scène ${fIdx + 1}`}
                                className="w-14 h-9 rounded overflow-hidden border border-white/15 hover:border-sky-400 shrink-0"
                              >
                                <img src={frameSrc} alt={`Scène ${fIdx + 1}`} className="w-full h-full object-cover" />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="h-9 min-w-[120px] rounded bg-[#0b1024] border border-white/10 flex items-center justify-center text-[10px] text-slate-400 px-2">
                            Clip prêt · {sc.speed || 1}x
                          </div>
                        )}
                      </div>

                      {idx < scenes.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSceneId(sc.id);
                            setActiveInspectorTab('transitions');
                          }}
                          title="Régler la transition"
                          className="shrink-0 self-center px-2 py-1.5 rounded-md bg-[#1e1b4b] hover:bg-[#2d2775] border border-[#4c3fc4] text-[10px] font-semibold text-purple-200 flex items-center gap-1"
                        >
                          <ArrowLeftRight className="w-3 h-3 text-purple-300" />
                          <span>
                            {TRANSITION_OPTIONS.find((t) => t.id === (sc.transitionToNext || 'fade'))?.label.split(' ')[0]}
                          </span>
                        </button>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Piste Audio Studio (forme d'onde musicale DAW) */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-400 shrink-0 w-9">Audio</span>
                  <div
                    onClick={() => setActiveInspectorTab('audio')}
                    className="flex-1 h-7 rounded-md bg-[#0e1533] border border-[#232f6b] px-2.5 flex items-center justify-between gap-3 cursor-pointer hover:border-sky-500/60"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Music className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="text-[10px] font-medium text-slate-200 truncate">
                        {activeMusicTrack ? activeMusicTrack.title : 'Piste son & audio vidéo actif'}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 h-4 shrink-0">
                      {WAVEFORM_BARS.map((h, i) => (
                        <span
                          key={i}
                          className="w-1 rounded-full bg-sky-400/70"
                          style={{ height: `${Math.max(20, h)}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* DROITE : Panneau d'outils (sans doublons avec les menus du haut) + Case Andrea IA */}
        <aside
          className={`w-full lg:w-[350px] xl:w-[380px] shrink-0 border-l border-[#1e2754] bg-[#0d122c] flex-col min-h-0 ${
            mobilePanel === 'proprietes' || mobilePanel === 'andrea' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Onglets de droite strictement distincts de la barre supérieure */}
          <div
            className={`px-2 py-1.5 border-b border-[#1e2754] bg-[#0b1024] flex flex-wrap gap-1 ${
              mobilePanel === 'andrea' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {(
              [
                { id: 'montage_pro', label: 'Montage Pro' },
                { id: 'rythme_retention', label: 'Rythme & Rétention' },
                { id: 'effets_lumetri', label: 'Lumetri' },
                { id: 'transitions', label: 'Transitions' },
                { id: 'audio', label: 'Audio' },
                { id: 'texte', label: 'Texte' },
                { id: 'elements', label: 'Éléments' },
                { id: 'gifs', label: 'GIFs' },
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
            {/* 1. MONTAGE PRO */}
            {activeInspectorTab === 'montage_pro' && (
              <div className="space-y-3">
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

                  <div className="pt-1 border-t border-[#1e2754] space-y-2">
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
                      <div className="space-y-2 text-[11px]">
                        <GradientColorGaugePicker
                          label="Couleur Chroma Key"
                          value={selectedScene.chromaKey.keyColor}
                          compact
                          onChange={(hex) =>
                            updateSelectedScene({
                              chromaKey: { ...selectedScene.chromaKey!, keyColor: hex },
                            })
                          }
                        />
                        <label className="block text-slate-300">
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

            {/* 1B. RYTHME & RÉTENTION (Outils haute performance & Effets IA image) */}
            {activeInspectorTab === 'rythme_retention' && (
              <div className="space-y-3">
                {/* Score de rétention en direct */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Indice Rétention & Hook 0–3s
                    </span>
                    <span className="font-mono font-extrabold text-emerald-400 tabular-nums">
                      {viralRetentionScore}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#0b1024] overflow-hidden border border-[#232f6b]">
                    <div
                      className="h-full bg-gradient-to-r from-[#2563eb] to-emerald-400 transition-all"
                      style={{ width: `${viralRetentionScore}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRunViralAutoCut}
                    className="w-full py-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Auto-Cut Silences & Punch Zoom 2s</span>
                  </button>
                </div>

                {/* Effets IA sur image / élément */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-sky-400" /> Effets IA sur Image & Sujet
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      disabled={isProcessingAiEffect}
                      onClick={handleRemoveElementBgAI}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-[#141b3d] hover:bg-[#1b2766] border border-[#273473] text-xs font-semibold text-white flex items-center justify-between cursor-pointer disabled:opacity-50"
                    >
                      <span>Supprimer l’arrière-plan (Détourage PNG)</span>
                      {isProcessingAiEffect ? <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" /> : <Scissors className="w-3.5 h-3.5 text-sky-300" />}
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingAiEffect}
                      onClick={handleEnhanceImageHD}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-[#141b3d] hover:bg-[#1b2766] border border-[#273473] text-xs font-semibold text-white flex items-center justify-between cursor-pointer disabled:opacity-50"
                    >
                      <span>Améliorer la qualité & Netteté HD</span>
                      {isProcessingAiEffect ? <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-300" /> : <Sparkles className="w-3.5 h-3.5 text-emerald-300" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddEraseBox}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-[#141b3d] hover:bg-[#1b2766] border border-[#273473] text-xs font-semibold text-white flex items-center justify-between cursor-pointer"
                    >
                      <span>Flouter / Masquer une zone (Censure)</span>
                      <Eraser className="w-3.5 h-3.5 text-amber-300" />
                    </button>
                  </div>
                </div>

                {/* Bruitages d'impact instantanés */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-pink-300" /> Bruitages d’Impact Instantanés
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { label: 'Whoosh Cut', kind: 'whoosh', freq: 420 },
                        { label: 'Boom Cinéma', kind: 'impact', freq: 95 },
                        { label: 'Cash Ding', kind: 'bell', freq: 980 },
                        { label: 'Pop Sous-titre', kind: 'pop', freq: 620 },
                      ] as const
                    ).map((sfx) => (
                      <button
                        key={sfx.kind}
                        type="button"
                        onClick={() => {
                          const track: OnlineMusicTrack = BUILTIN_SFX_TRACKS.find((t) => t.sfxKind === sfx.kind) || {
                            id: `viral_${sfx.kind}`,
                            title: sfx.label,
                            artist: 'Studio Impact',
                            category: 'Impacts',
                            duration: 0.7,
                            freq: sfx.freq,
                            sfxKind: sfx.kind,
                          };
                          handlePlayPreviewTrack(track, true);
                        }}
                        className="py-1.5 px-2 rounded-lg bg-[#0b1024] hover:bg-[#172152] border border-[#273473] text-[11px] font-semibold text-slate-100 flex items-center justify-between cursor-pointer"
                      >
                        <span className="truncate">{sfx.label}</span>
                        <Play className="w-3 h-3 text-sky-300 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Testeur Miniature CTR A/B */}
                <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Miniature CTR & Sous-titres Pop</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAbThumbnailMode((v) => !v);
                        setAspectRatio('16:9');
                        updateActiveSlide((sl) => ({ ...sl, frameId: '16:9' }));
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        abThumbnailMode ? 'bg-amber-500 text-slate-950' : 'bg-[#0b1024] border border-[#273473] text-sky-300'
                      }`}
                    >
                      {abThumbnailMode ? 'Aperçu CTR Actif' : 'Tester 16:9 CTR'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    Bascule la feuille en format Miniature 16:9 avec contraste maximal et texte gros impact pour tester l’accroche avant export.
                  </p>
                </div>
              </div>
            )}

            {/* 2. LUMETRI & EFFETS */}
            {activeInspectorTab === 'effets_lumetri' && (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5">
                    <Contrast className="w-3.5 h-3.5 text-sky-400" /> Couleur Lumetri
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
                  <div className="text-[11px] font-bold text-white mb-1">Filtres Cinéma, Rétro & N&B</div>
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
                    {BODY_EFFECT_LIST.map((bf) => (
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

            {/* 3. TRANSITIONS (Uniquement à droite — retiré de la barre supérieure) */}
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

            {/* 4. AUDIO & MIXAGE */}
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
                        <span>{audioMixer.muteV1 ? 'Vidéo Muet' : 'Vidéo Actif'}</span>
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
                          setHasInsertedMultimedia(true);
                          showToast('Audio extrait sur une piste dédiée');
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
                            ? 'Chercher une musique...'
                            : 'Chercher un bruitage...'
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
                      Aligne automatiquement les coupes et transitions entre vos vidéos sur les temps forts musicaux.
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
                )}
              </div>
            )}

            {/* 5. TEXTE & COULEUR POLICE (AVEC CARRÉ + JAUGE) */}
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
                  <div className="p-2.5 rounded-xl bg-[#11173b] border border-[#232f6b] space-y-2.5">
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

                    <GradientColorGaugePicker
                      label="Couleur de police"
                      value={selectedText.color || '#ffffff'}
                      compact
                      onChange={(hex) => updateSelectedText({ color: hex })}
                    />

                    <GradientColorGaugePicker
                      label="Couleur de fond du texte"
                      value={
                        selectedText.highlightColor && selectedText.highlightColor.startsWith('#')
                          ? selectedText.highlightColor
                          : '#2563eb'
                      }
                      compact
                      onChange={(hex) => updateSelectedText({ highlightColor: hex })}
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
                    Graphiques essentiels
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

            {/* 6. ÉLÉMENTS VISUELS */}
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

            {/* 7. GIFS LIVE AUTO-ACTUALISÉS (CENTAINES DE GIFS RÉELS) */}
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
                    title="Actualiser les GIFs en direct"
                    className="p-1.5 rounded-lg bg-[#172152] border border-[#2b3c8a] text-sky-300"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGifs ? 'animate-spin' : ''}`} />
                  </button>
                </div>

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
                    {displayedGifs.length} affichés sur {gifCategory === 'recent' ? recentGifs.length : liveGifs.length} GIFs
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
                          <img src={gif.url} alt={gif.name} loading="lazy" className="w-full h-full object-contain rounded" />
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
          </div>

          {/* ========================================================================
              CASE CONVERSATIONNELLE ANDREA IA (Compétences internes, aucun bouton de skill)
             ======================================================================== */}
          <div
            className={`border-t border-[#1e2754] bg-[#0a0f24] flex flex-col ${
              mobilePanel === 'andrea' ? 'flex-1 min-h-0' : 'h-[240px] shrink-0'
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
                  <span>Andrea applique les réglages...</span>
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
