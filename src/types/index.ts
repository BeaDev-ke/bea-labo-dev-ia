export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5';

export type CameraMovementId =
  | 'orbit'
  | 'crash_zoom'
  | 'fpv_drone'
  | 'dolly_in'
  | 'dolly_out'
  | 'whip_pan'
  | 'dutch_angle'
  | 'vertigo_zoom'
  | 'tilt_up'
  | 'tracking_shot';

export interface CameraMovement {
  id: CameraMovementId;
  name: string;
  frenchName: string;
  description: string;
  promptModifier: string;
  intensity: 'subtle' | 'dynamic' | 'intense';
  category: 'rotation' | 'zoom' | 'motion' | 'angle';
}

export interface SubtitleCue {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
}

export interface VideoGenerationOptions {
  prompt: string;
  cameraMovement?: CameraMovementId;
  aspectRatio?: AspectRatio;
  durationSeconds?: number;
  enableAudioVoiceover?: boolean;
  voiceText?: string;
  modelPreference?: 'auto' | 'wan2.1' | 'cogvideox' | 'ltx_video' | 'mochi_1' | 'animatediff';
  negativePrompt?: string;
  numFrames?: number;
  guidanceScale?: number;
  guidanceRescale?: number;
}

export interface VideoGenerationResult {
  id: string;
  videoUrl: string;
  thumbnailUrl: string;
  prompt: string;
  cameraMovement?: CameraMovement;
  aspectRatio: AspectRatio;
  duration: number;
  providerUsed: 'Moteur Vidéo Andrea' | 'Studio Vidéo Andrea';
  hookText?: string;
  subtitles?: SubtitleCue[];
  srtContent?: string;
  audioUrl?: string;
  timedAudioTracks?: AudioTrackClip[];
  isCached: boolean;
  createdAt: number;
}

export interface VoiceGenerationOptions {
  text: string;
  language?: string;
  gender?: 'feminine' | 'masculine';
  voiceStyle?: 'natural_french_female' | 'natural_french_male' | 'energetic_creator' | 'deep_narrator';
}

export interface VoiceGenerationResult {
  id: string;
  audioUrl: string;
  providerUsed: 'Voix Neurale Andrea' | 'Synthèse Vocale Andrea';
  duration: number;
  text: string;
  createdAt: number;
}

export type ClipTransitionType =
  | 'cut'
  | 'masking'
  | 'slide'
  | 'push'
  | 'zoom_in'
  | 'zoom_out'
  | 'fade'
  | 'white_flash'
  | 'whip_pan';

export interface MaskConfig {
  type: 'none' | 'rect' | 'circle';
  feather: number;
  scale: number;
  x: number;
  y: number;
}

export interface KeyframePoint {
  id: string;
  time: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  rotation: number;
}

export interface SceneAnimationConfig {
  inAnim: string;
  outAnim: string;
  comboAnim: string;
  duration: number;
}

export interface LumetriConfig {
  exposure: number; // -100 to 100
  contrast: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  whites: number; // -100 to 100
  blacks: number; // -100 to 100
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  vibrance: number; // -100 to 100
  saturation: number; // 0 to 200
  vignette: number; // 0 to 100
}

export interface ChromaKeyConfig {
  enabled: boolean;
  keyColor: string;
  tolerance: number; // 5 to 80
  edgeFeather: number; // 0 to 20
}

export interface ClipTransformConfig {
  x: number; // -100 to 100 (%)
  y: number; // -100 to 100 (%)
  scale: number; // 20 to 300 (%)
  rotation: number; // -180 to 180 (deg)
  opacity: number; // 0 to 100 (%)
  anchorX: number; // 0 to 100 (%)
  anchorY: number; // 0 to 100 (%)
}

export interface VideoScene {
  id: string;
  sceneNumber: number;
  startTime: number;
  endTime: number;
  duration: number;
  thumbnailUrl: string;
  mediaUrl?: string;
  mediaType?: 'video' | 'image';
  sceneFrames?: string[];
  trackLayer?: 1 | 2;
  description: string;
  cameraMovement: string;
  colorGrade: string;
  subtitleSnippet?: string;
  transitionToNext?: ClipTransitionType;
  transitionDuration?: number;
  speed?: number;
  speedCurve?: 'normal' | 'montage' | 'hero' | 'bullet' | 'jump' | 'flash';
  isReversed?: boolean;
  isFrozen?: boolean;
  cropRatio?: AspectRatio;
  mask?: MaskConfig;
  animation?: SceneAnimationConfig;
  keyframes?: KeyframePoint[];
  motionBlur?: number;
  pipOverlayUrl?: string;
  pipOpacity?: number;
  lumetri?: LumetriConfig;
  chromaKey?: ChromaKeyConfig;
  transform?: ClipTransformConfig;
  stabilize?: boolean;
  opticalFlow?: boolean;
}

export type OpuscarStyleId =
  | 'edit_documentary'
  | 'painting_illustration'
  | 'sketch_board'
  | 'line_diagrams'
  | 'print_printmaking';

export interface OpuscarScene {
  id: string;
  sceneNumber: number;
  title: string;
  narration: string;
  visualDirective: string;
  duration: number;
  accentColor: string;
}

export interface OpuscarProject {
  id: string;
  title: string;
  style: OpuscarStyleId;
  styleLabel: string;
  scenes: OpuscarScene[];
  videoUrl: string;
  audioUrl?: string;
  subtitles?: SubtitleCue[];
  srtContent?: string;
  totalDuration: number;
  createdAt: number;
}

export interface PhototextEraseBox {
  id: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width: number; // percentage 0-100
  height: number; // percentage 0-100
  sampledColor: string;
  label?: string;
}

export interface PhototextLayer {
  id: string;
  text: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  fontSize: number;
  fontFamily: string;
  color: string;
  gradientEnabled: boolean;
  gradientStart: string;
  gradientEnd: string;
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
  shadowEnabled: boolean;
  shadowColor: string;
  curveAngle: number; // -120 to 120
  rotateX: number; // -45 to 45
  rotateY: number; // -45 to 45
  rotateZ: number; // -180 to 180
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  replacedOriginalText?: string;
}

export interface AudioTrackClip {
  id: string;
  title: string;
  artist?: string;
  category: 'music' | 'sfx' | 'voice' | 'uploaded';
  audioUrl?: string;
  startTime: number; // seconds on timeline (e.g. 10)
  endTime: number;   // seconds on timeline (e.g. 32)
  duration: number;  // intrinsic audio duration in seconds
  volume: number;    // 0 to 100
  muted: boolean;
  solo?: boolean;
  color?: string;
  waveformSeed?: number;
}

export interface AnimatedVisualHotspot {
  id: string;
  label: string;
  detail: string;
  x: number; // 10..90 %
  y: number; // 15..85 %
  biasTag: string;
  animationStyle: 'pulse' | 'slide-up' | 'zoom-reveal' | 'flip';
}

export interface AnimatedVisualProject {
  id: string;
  title: string;
  hook: string;
  biasUsed: string;
  backdropUrl: string;
  paletteAccent: string;
  aspectRatio: AspectRatio;
  motionPreset: 'kinetic_reveal' | 'spotlight_focus' | 'card_cascade' | 'pulse_grid';
  hotspots: AnimatedVisualHotspot[];
  ctaLabel: string;
  createdAt: number;
}

export interface VideoMusicAnalysisKeyframe {
  timestampSec: number;
  label: string;
  dataUrl: string;
  dominantColors: string[];
  luminancePct: number;
}

export interface VideoMusicAnalysisResult {
  id: string;
  sourceName: string;
  mediaKind: 'video' | 'audio' | 'concept';
  clientProjectGoal: string;
  durationSec: number;
  aspectRatio: AspectRatio;
  resolutionLabel: string;
  estimatedBpm: number;
  peakMomentSec: number;
  cutPacingSec: number;
  tempoLabel: string;
  waveformBars: number[];
  paletteColors: string[];
  keyframes: VideoMusicAnalysisKeyframe[];
  hookAnalysis: string;
  whyItWorked: string[];
  pacingNotes: string;
  musicBreakdown: {
    bpmNote: string;
    dropStrategy: string;
    psychoacousticReason: string;
  };
  behavioralBiases: Array<{ name: string; mechanism: string }>;
  replicationSteps: string[];
  recommendedTemplateId: string;
  recommendedBiasId: string;
  recommendedAspectRatio: AspectRatio;
  recommendedEffects: Array<{
    effectId: string;
    label: string;
    atSecond: number;
  }>;
  recommendedMusicQuery: string;
  suggestedProjectPrompt: string;
  zImageScenePrompts: string[];
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'andrea';
  text: string;
  timestamp: number;
  hook?: string;
  video?: VideoGenerationResult;
  imageUrl?: string;
  animatedVisual?: AnimatedVisualProject;
  mediaAnalysis?: VideoMusicAnalysisResult;
  montageSummary?: {
    clipsCount: number;
    templateName?: string;
    timedEffects: string[];
    musicLabels: string[];
    biasUsed?: string;
  };
  opuscar?: OpuscarProject;
  researchSources?: Array<{ title: string; url: string; snippet?: string }>;
  coachingOffer?: {
    situation: string;
    label: string;
    methodNames: string[];
  };
  showStyleCarousel?: boolean;
  ideaKind?: 'image_studio' | 'media_edit' | 'action_2min' | 'planning_methods' | 'text_tone';
  sourceAttachmentName?: string;
  safetyNotice?: {
    category: string;
    warning?: string;
    helpContacts?: Array<{ label: string; number: string; desc: string }>;
  };
  sourcePrompt?: string;
  queueStatus?: string;
  isLoading?: boolean;
  attachmentName?: string;
  feedback?: 1 | -1;
}

export interface MemoryItem {
  id: string;
  content: string;
  createdAt?: string;
  category?: string;
  date?: string;
}

export type AppLanguage = 'fr' | 'en' | 'es' | 'de' | 'pt' | 'it';
export type AppTheme = 'dark' | 'light';

export interface UserPreferences {
  displayName: string;
  style?: 'Direct' | 'Doux' | 'Détaillé' | 'Expert comportemental';
  goal?: string;
  profileType?: 'entreprise' | 'independant' | 'salarie' | 'etudiant' | 'createur' | 'developpeur' | 'recherche_emploi' | 'parent' | 'enseignant' | 'autre';
  useCase?: 'clients' | 'contenu' | 'site' | 'code' | 'scolaire' | 'general';
  schoolCountry?: string;
  studyCountry?: string;
  studyLevel?: string;
  profile?: string;
  customProfile?: string;
  focusDomain?: string;
  customFocusDomain?: string;
  mainObstacle?: string;
  bestMoment?: string;
  sessionDuration?: string;
  voiceEnabled?: boolean;
  gender?: 'masculin' | 'feminin' | '';
  tone?: string;
  objective?: string;
  language?: AppLanguage;
}

export interface AIParameters {
  model?: 'rapide' | 'puissant';
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  frequencyPenalty?: number;
  streaming?: boolean;
  systemInstructions?: string;
  modelSpeed?: 'rapide' | 'puissant';
  creativity?: number;
  useMemory?: boolean;
  smartReflection?: boolean;
  behavioralMode?: 'auto' | 'always' | 'off';
  defaultVideoStyleId?: string;
  // Paramètres internes des modèles IA image, vidéo, 3D PBR (Hunyuan3D) et boucle visuelle (dream-loop)
  imageModelPreference?: 'auto' | 'z_image_turbo' | 'flux_schnell' | 'flux_dev' | 'sd35_turbo' | 'sdxl';
  videoModelPreference?: 'auto' | 'wan2.1' | 'cogvideox' | 'ltx_video' | 'mochi_1' | 'animatediff';
  imageInferenceSteps?: number;
  guidanceScale?: number;
  guidanceRescale?: number;
  videoFrames?: number;
  enable3dRelief?: boolean;
  pbrFinish?: 'photo' | 'ceramic' | 'bronze' | 'marble';
  maxNumView?: number;
  pbrResolution?: 512 | 1024;
  reliefDepth?: number;
  studioLighting?: 'studio' | 'museum' | 'night';
  inspectionMode3d?: 'pbr' | 'clay' | 'wireframe';
  enableDreamLoop?: boolean;
  dreamLoopPasses?: number;
  dreamLoopThreshold?: number;
  hfToken?: string;
  language?: AppLanguage;
  posture?: string;
  theme?: AppTheme;
}

export type PlanType = 'free' | 'bea' | 'pro' | 'abo';
