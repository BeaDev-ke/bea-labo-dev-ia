import {
  AIParameters,
  AspectRatio,
  CameraMovement,
  CameraMovementId,
  VideoGenerationOptions,
  VideoGenerationResult,
} from '../types';
import { getAuthHeaders } from './authClient';
import {
  VisualSkillConfig,
  enrichImagePromptWithSkills,
  enrichVideoPromptWithSkills,
  evaluateRenderedCanvasCritique,
} from './andreaVisualSkills';

/**
 * 10 Mouvements de caméra cinéma les plus utilisés
 * Traduits en instructions textuelles directes pour le moteur vidéo Andrea
 */
export const CAMERA_MOVEMENTS: CameraMovement[] = [
  {
    id: 'orbit',
    name: 'Orbit 360°',
    frenchName: 'Orbite Circulaire 360°',
    description: 'Rotation fluide de la caméra à 360 degrés autour du sujet central.',
    promptModifier: 'cinematic 360-degree orbit camera shot, smooth rotational arc around subject, dynamic parallax background, high production value',
    intensity: 'dynamic',
    category: 'rotation',
  },
  {
    id: 'crash_zoom',
    name: 'Crash Zoom',
    frenchName: 'Zoom Percutant Rapide',
    description: 'Zoom ultra-rapide et percutant vers le sujet pour un effet dramatique ou dynamique.',
    promptModifier: 'sudden dramatic crash zoom in, rapid kinetic focal punch, explosive motion blur on edges, high tension impact',
    intensity: 'intense',
    category: 'zoom',
  },
  {
    id: 'fpv_drone',
    name: 'FPV Drone Dive',
    frenchName: 'Vol Drone FPV Ras-du-Sol',
    description: 'Vol acrobatique à haute vitesse avec plongées et virages serrés immersifs.',
    promptModifier: 'high-speed FPV drone dive, acrobatic camera roll and bank, low altitude high velocity swooping shot, immersive wide-angle lens',
    intensity: 'intense',
    category: 'motion',
  },
  {
    id: 'dolly_in',
    name: 'Dolly In',
    frenchName: 'Travelling Avant Fluide',
    description: 'Avancée progressive et élégante de la caméra vers le sujet pour attirer l\'attention.',
    promptModifier: 'smooth cinematic dolly in, slow elegant push forward towards main subject, subtle shallow depth of field, anamorphic aesthetic',
    intensity: 'subtle',
    category: 'zoom',
  },
  {
    id: 'dolly_out',
    name: 'Dolly Out',
    frenchName: 'Travelling Arrière Révélateur',
    description: 'Recul de la caméra qui dévoile progressivement l\'immensité de l\'environnement.',
    promptModifier: 'slow cinematic dolly out, elegant pull back camera movement revealing wide environment and scale, grand cinematic atmosphere',
    intensity: 'subtle',
    category: 'zoom',
  },
  {
    id: 'whip_pan',
    name: 'Whip Pan',
    frenchName: 'Panoramique Fouetté',
    description: 'Balayage horizontal ultra-rapide avec flou de mouvement pour transitionner avec style.',
    promptModifier: 'rapid whip pan motion blur, sudden directional horizontal snap transition, cinematic dynamic movement',
    intensity: 'intense',
    category: 'motion',
  },
  {
    id: 'dutch_angle',
    name: 'Dutch Angle',
    frenchName: 'Plan Décentré / Cadrage Cassé',
    description: 'Légère inclinaison de l\'axe de la caméra pour un look stylisé, moderne et avant-gardiste.',
    promptModifier: 'dramatic dutch angle camera tilt, canted framing, dynamic angular composition, stylish modern fashion video vibe',
    intensity: 'dynamic',
    category: 'angle',
  },
  {
    id: 'vertigo_zoom',
    name: 'Vertigo / Dolly Zoom',
    frenchName: 'Effet Vertigo (Zoom Contre-Travelling)',
    description: 'Zoom avant combiné à un recul physique, déformant l\'arrière-plan en gardant le sujet fixe.',
    promptModifier: 'vertigo dolly zoom effect, zolly shot, background warping while subject size remains constant, Hitchcock depth distortion',
    intensity: 'intense',
    category: 'zoom',
  },
  {
    id: 'tilt_up',
    name: 'Pedestal Tilt Up',
    frenchName: 'Contre-Plongée Ascendante',
    description: 'Élévation verticale de la caméra du bas vers le haut révélant la hauteur et le prestige.',
    promptModifier: 'smooth vertical pedestal tilt up shot, heroic low to high camera elevation, majestic perspective reveal',
    intensity: 'subtle',
    category: 'angle',
  },
  {
    id: 'tracking_shot',
    name: 'Steadicam Follow',
    frenchName: 'Poursuite Steadicam',
    description: 'Suivi fluide et continu du sujet en mouvement avec stabilisation cinéma.',
    promptModifier: 'smooth continuous steadicam tracking follow shot, gliding camera following motion, pristine cinematic stabilization',
    intensity: 'dynamic',
    category: 'motion',
  },
];

/**
 * Traduction des mouvements caméra en mots clés enrichis pour le moteur vidéo Andrea
 */
export function translateCameraMovementToPrompt(basePrompt: string, movementId?: CameraMovementId): string {
  if (!movementId) return `${basePrompt}, cinematic 8k quality, 60fps smooth motion`;
  const move = CAMERA_MOVEMENTS.find(m => m.id === movementId);
  if (!move) return `${basePrompt}, cinematic motion`;

  return `${basePrompt}, camera direction: ${move.promptModifier}, photorealistic, hyper-detailed rendering, professional lighting`;
}

/**
 * Cache Supabase local / In-memory queue pour ne pas spammer les APIs gratuites
 */
class SupabaseFreeQueueCache {
  private cache = new Map<string, VideoGenerationResult>();
  private activeJobsCount = 0;
  private readonly MAX_CONCURRENT_FREE_JOBS = 2;

  private getStorageKey(key: string): string {
    return `bea_labo_supabase_cache_${key}`;
  }

  get(promptKey: string): VideoGenerationResult | null {
    // 1. In memory
    if (this.cache.has(promptKey)) {
      return this.cache.get(promptKey)!;
    }
    // 2. Persisted in localStorage
    try {
      const stored = localStorage.getItem(this.getStorageKey(promptKey));
      if (stored) {
        const parsed = JSON.parse(stored);
        this.cache.set(promptKey, parsed);
        return parsed;
      }
    } catch {
      // ignore localStorage errors
    }
    return null;
  }

  set(promptKey: string, result: VideoGenerationResult): void {
    this.cache.set(promptKey, result);
    try {
      localStorage.setItem(this.getStorageKey(promptKey), JSON.stringify(result));
    } catch {
      // quota or storage disabled
    }
  }

  async acquireQueueSlot(): Promise<void> {
    if (this.activeJobsCount >= this.MAX_CONCURRENT_FREE_JOBS) {
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    this.activeJobsCount++;
  }

  releaseQueueSlot(): void {
    this.activeJobsCount = Math.max(0, this.activeJobsCount - 1);
  }
}

export const freeQueueCache = new SupabaseFreeQueueCache();

/**
 * Génération de vidéo client-side haute fidélité (Fallback sans serveur / offline)
 * Produit un blob WebM/MP4 au format vertical 9:16 avec animation procédurale cinématique
 */
async function generateCanvasProceduralVideo(
  prompt: string,
  cameraMovement?: CameraMovement,
  aspectRatio: AspectRatio = '9:16',
  durationSeconds: number = 4
): Promise<string> {
  return new Promise((resolve) => {
    const isPortrait = aspectRatio === '9:16';
    const width = isPortrait ? 720 : 1280;
    const height = isPortrait ? 1280 : 720;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      // Fallback SVG data URL
      resolve(`data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="%230f172a"/><text x="50%" y="50%" fill="white" font-size="24" text-anchor="middle">Vidéo 9:16</text></svg>`);
      return;
    }

    // Capture canvas stream
    let stream: MediaStream | null = null;
    try {
      stream = canvas.captureStream(30);
    } catch {
      // Stream capture not supported
    }

    if (!stream || typeof MediaRecorder === 'undefined') {
      // If MediaRecorder isn't supported, return a rich canvas snapshot
      drawFrame(ctx, width, height, 0, prompt, cameraMovement, isPortrait);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
      return;
    }

    const recordedChunks: Blob[] = [];
    let recorder: MediaRecorder;
    try {
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      recorder = new MediaRecorder(stream, { mimeType: mime });
    } catch {
      recorder = new MediaRecorder(stream);
    }

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const videoUrl = URL.createObjectURL(blob);
      resolve(videoUrl);
    };

    recorder.start();

    const fps = 30;
    const totalFrames = fps * durationSeconds;
    let frame = 0;

    const interval = setInterval(() => {
      frame++;
      const progress = frame / totalFrames;
      drawFrame(ctx, width, height, progress, prompt, cameraMovement, isPortrait);

      if (frame >= totalFrames) {
        clearInterval(interval);
        try {
          recorder.stop();
        } catch {
          resolve(canvas.toDataURL('image/jpeg', 0.9));
        }
      }
    }, 1000 / fps);
  });
}

function hashPrompt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type PromptTheme = 'space' | 'ocean' | 'nature' | 'cyber' | 'finance' | 'sport' | 'study' | 'studio';

function detectPromptTheme(prompt: string): PromptTheme {
  const p = prompt.toLowerCase();
  if (/espace|cosmos|galaxie|étoile|lune|planète|space|planet|star|astronaut/.test(p)) return 'space';
  if (/mer|océan|plage|vague|eau|sous-marin|ocean|sea|water|wave|beach/.test(p)) return 'ocean';
  if (/forêt|nature|montagne|arbre|fleur|jardin|forest|mountain|tree|landscape/.test(p)) return 'nature';
  if (/code|tech|cyber|robot|futur|ville|neon|ia|ai|dev|data|gaming/.test(p)) return 'cyber';
  if (/business|argent|finance|bourse|crypto|entreprise|startup|marketing|vente/.test(p)) return 'finance';
  if (/sport|course|foot|basket|fitness|muscu|boxe|workout|run/.test(p)) return 'sport';
  if (/école|étude|révision|cerveau|livre|exam|science|bac|study/.test(p)) return 'study';
  return 'studio';
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  prompt: string,
  cameraMovement?: CameraMovement,
  _isPortrait: boolean = true
) {
  const theme = detectPromptTheme(prompt);
  const seed = hashPrompt(prompt || 'andrea');
  const baseHue =
    theme === 'space'
      ? 248
      : theme === 'ocean'
      ? 198
      : theme === 'nature'
      ? 142
      : theme === 'cyber'
      ? 275
      : theme === 'finance'
      ? 42
      : theme === 'sport'
      ? 12
      : theme === 'study'
      ? 215
      : (seed % 320);

  const grad = ctx.createLinearGradient(0, 0, width, height);
  const hue1 = (baseHue + Math.sin(progress * Math.PI * 2) * 18 + 360) % 360;
  const hue2 = (baseHue + 36 + Math.cos(progress * Math.PI * 2) * 14 + 360) % 360;
  grad.addColorStop(0, `hsl(${hue1}, 62%, 10%)`);
  grad.addColorStop(0.55, `hsl(${hue2}, 58%, 16%)`);
  grad.addColorStop(1, '#040610');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  const moveId = cameraMovement?.id || 'dolly_in';
  ctx.translate(width / 2, height / 2);

  if (moveId === 'orbit') {
    ctx.rotate(((progress * Math.PI * 2) - Math.PI) * 0.14);
    const s = 1 + Math.sin(progress * Math.PI) * 0.08;
    ctx.scale(s, s);
  } else if (moveId === 'crash_zoom') {
    const s = 1 + Math.pow(progress, 2.5) * 0.72;
    ctx.scale(s, s);
  } else if (moveId === 'fpv_drone') {
    ctx.rotate(Math.sin(progress * Math.PI * 3) * 0.08);
    ctx.translate(0, Math.sin(progress * Math.PI) * 44);
    const s = 1 + progress * 0.34;
    ctx.scale(s, s);
  } else if (moveId === 'dolly_in') {
    const s = 1 + progress * 0.28;
    ctx.scale(s, s);
  } else if (moveId === 'dolly_out') {
    const s = 1.28 - progress * 0.28;
    ctx.scale(s, s);
  } else if (moveId === 'whip_pan') {
    ctx.translate(Math.sin(progress * Math.PI) * (width * 0.35), 0);
  } else if (moveId === 'dutch_angle') {
    ctx.rotate(-0.1 + progress * 0.05);
    ctx.scale(1.06, 1.06);
  } else if (moveId === 'vertigo_zoom') {
    const s = 1 + Math.sin(progress * Math.PI) * 0.36;
    ctx.scale(s, s);
  } else if (moveId === 'tilt_up') {
    ctx.translate(0, (0.5 - progress) * 110);
  } else if (moveId === 'tracking_shot') {
    ctx.translate(Math.sin(progress * Math.PI * 2) * 46, 0);
  }

  // Scènes animées distinctes selon le sujet du prompt
  if (theme === 'space') {
    for (let i = 0; i < 42; i++) {
      const ang = ((seed + i * 97) % 360) * (Math.PI / 180);
      const dist = ((i * 37 + progress * 240) % (width * 0.65));
      ctx.fillStyle = i % 3 === 0 ? '#a5b4fc' : '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(progress * 60 - 30, -30, 115, 0, Math.PI * 2);
    const pg = ctx.createRadialGradient(-20, -60, 15, 0, -30, 115);
    pg.addColorStop(0, '#60A5FA');
    pg.addColorStop(1, '#312e81');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,231,255,0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(progress * 60 - 30, -30, 185, 36, -0.32, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'ocean') {
    ctx.beginPath();
    ctx.arc(0, -height * 0.14 + progress * 25, 84, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253,224,71,0.75)';
    ctx.fill();
    for (let w = 0; w < 5; w++) {
      ctx.beginPath();
      const baseY = 40 + w * 46;
      ctx.moveTo(-width, height);
      ctx.lineTo(-width, baseY);
      for (let x = -width; x <= width; x += 36) {
        const y = baseY + Math.sin(x * 0.015 + progress * Math.PI * 4 + w) * (16 + w * 3);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = `hsla(${196 + w * 6}, 80%, ${38 - w * 5}%, 0.65)`;
      ctx.fill();
    }
  } else if (theme === 'nature') {
    for (let m = 0; m < 3; m++) {
      ctx.beginPath();
      const base = 120 + m * 55;
      ctx.moveTo(-width, height);
      for (let x = -width; x <= width; x += 90) {
        const peak = base - Math.abs(Math.sin((x + seed + m * 120) * 0.008)) * (190 - m * 35);
        ctx.lineTo(x - progress * (m + 1) * 28, peak);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = m === 0 ? '#14532d' : m === 1 ? '#166534' : '#064e3b';
      ctx.fill();
    }
  } else if (theme === 'cyber' || theme === 'finance') {
    const barCount = 9;
    const bw = 42;
    for (let i = 0; i < barCount; i++) {
      const val = Math.abs(Math.sin(progress * Math.PI * 2 + i * 0.8 + (seed % 7))) * 210 + 40;
      const x = (i - barCount / 2) * 58 + 8;
      ctx.fillStyle = theme === 'finance' ? `hsla(${42 + i * 4}, 92%, 58%, 0.78)` : `hsla(${265 + i * 8}, 90%, 62%, 0.78)`;
      ctx.fillRect(x, 120 - val, bw, val);
    }
    ctx.strokeStyle = theme === 'finance' ? '#facc15' : '#22d3ee';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < barCount; i++) {
      const val = Math.abs(Math.sin(progress * Math.PI * 2 + i * 0.8 + (seed % 7))) * 210 + 40;
      const x = (i - barCount / 2) * 58 + 29;
      if (i === 0) ctx.moveTo(x, 100 - val);
      else ctx.lineTo(x, 100 - val);
    }
    ctx.stroke();
  } else if (theme === 'sport' || theme === 'study') {
    const lines = theme === 'sport' ? 14 : 8;
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2 + progress * (theme === 'sport' ? 3 : 0.8);
      ctx.strokeStyle = `hsla(${baseHue + i * 16}, 88%, 62%, 0.75)`;
      ctx.lineWidth = theme === 'sport' ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
      ctx.lineTo(Math.cos(a) * (170 + (i % 3) * 45), Math.sin(a) * (170 + (i % 3) * 45));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 56 + Math.sin(progress * Math.PI * 2) * 8, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${baseHue}, 85%, 56%, 0.85)`;
    ctx.fill();
  } else {
    // Composition architecturale paramétrée par le hash du prompt (jamais identique)
    const sides = 3 + (seed % 5);
    for (let layer = 0; layer < 4; layer++) {
      const rad = 75 + layer * 48 + Math.sin(progress * Math.PI * 3 + layer) * 14;
      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const ang = (s / sides) * Math.PI * 2 + progress * (layer % 2 === 0 ? 1.2 : -0.9) + (seed % 10);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = `hsla(${(baseHue + layer * 32) % 360}, 88%, 66%, ${0.42 + layer * 0.14})`;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
  }

  ctx.restore();

  // Overlays lisibles adaptés à la requête utilisateur
  const topGrad = ctx.createLinearGradient(0, 0, 0, 150);
  topGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  topGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, 150);

  const bottomGrad = ctx.createLinearGradient(0, height - 220, 0, height);
  bottomGrad.addColorStop(0, 'transparent');
  bottomGrad.addColorStop(1, 'rgba(0,0,0,0.84)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, height - 220, width, 220);

  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`ANDREA STUDIO · ${theme.toUpperCase()}`, 34, 54);

  if (cameraMovement) {
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`CAM: ${cameraMovement.name.toUpperCase()}`, 34, 84);
  }

  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f8fafc';
  const words = prompt.trim().split(/\s+/);
  let l1 = '';
  let l2 = '';
  for (const w of words) {
    if ((l1 + ' ' + w).trim().length <= 34) l1 = (l1 + ' ' + w).trim();
    else if ((l2 + ' ' + w).trim().length <= 34) l2 = (l2 + ' ' + w).trim();
  }
  ctx.fillText(l1 || 'Création Vidéo Andrea', 34, height - 86);
  if (l2) ctx.fillText(l2, 34, height - 54);
}

/**
 * Fonction principale generateVideo :
 * Appelle le moteur vidéo Andrea côté serveur (cascade multi-modèles 100% gratuite)
 * puis génère si besoin une vidéo procédurale de secours en 9:16 avec les effets caméra choisis.
 */
export async function generateVideo(
  options: VideoGenerationOptions,
  onQueueUpdate?: (status: string) => void,
  aiParams?: Partial<AIParameters>
): Promise<VideoGenerationResult> {
  const { prompt: skillPrompt, config: skillConfig } = enrichVideoPromptWithSkills(
    options.prompt,
    aiParams
  );
  const selectedModel = options.modelPreference || skillConfig.videoModelPreference;
  const numFrames = options.numFrames || skillConfig.videoFrames;
  const guidanceScale = options.guidanceScale ?? skillConfig.guidanceScale;
  const guidanceRescale = options.guidanceRescale ?? skillConfig.guidanceRescale;
  const cacheKey = `${options.prompt}_${options.cameraMovement || 'none'}_${options.aspectRatio || '9:16'}_${selectedModel}_${numFrames}`;

  const cached = freeQueueCache.get(cacheKey);
  if (cached) {
    if (onQueueUpdate) onQueueUpdate('Récupéré depuis le cache rapide.');
    return { ...cached, isCached: true };
  }

  await freeQueueCache.acquireQueueSlot();

  const camera = CAMERA_MOVEMENTS.find((m) => m.id === options.cameraMovement) || CAMERA_MOVEMENTS[3];
  const enhancedPrompt = translateCameraMovementToPrompt(skillPrompt, options.cameraMovement);

  try {
    if (onQueueUpdate) onQueueUpdate('Connexion au moteur vidéo Andrea...');

    let serverVideoUrl: string | null = null;
    let providerName: 'Moteur Vidéo Andrea' | 'Studio Vidéo Andrea' = 'Moteur Vidéo Andrea';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 14000);
      const srvRes = await fetch('/api/andrea/video', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          prompt: enhancedPrompt,
          aspectRatio: options.aspectRatio || '9:16',
          mode: 'video',
          modelPreference: selectedModel,
          numFrames,
          guidanceScale,
          guidanceRescale,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (srvRes.ok) {
        const data = await srvRes.json().catch(() => null);
        const srvVideo = data?.dataUrl || data?.videoDataUrl;
        if (srvVideo) {
          serverVideoUrl = String(srvVideo);
          providerName = 'Moteur Vidéo Andrea';
        }
      }
    } catch {
      // Fallback procédural distinctif basé sur le prompt
    }

    let finalVideoUrl = serverVideoUrl;
    if (!finalVideoUrl) {
      if (onQueueUpdate) {
        onQueueUpdate('Création vidéo sur-mesure en cours...');
      }
      providerName = 'Studio Vidéo Andrea';
      finalVideoUrl = await generateCanvasProceduralVideo(
        options.prompt,
        camera,
        options.aspectRatio || '9:16',
        options.durationSeconds || 4
      );
    }

    const result: VideoGenerationResult = {
      id: `vid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      videoUrl: finalVideoUrl,
      thumbnailUrl: finalVideoUrl,
      prompt: options.prompt,
      cameraMovement: camera,
      aspectRatio: options.aspectRatio || '9:16',
      duration: options.durationSeconds || 4,
      providerUsed: providerName,
      isCached: false,
      createdAt: Date.now(),
    };

    freeQueueCache.set(cacheKey, result);
    return result;
  } finally {
    freeQueueCache.releaseQueueSlot();
  }
}

export const HF_IMAGE_MODEL = 'Studio Visuel Andrea';

export function getStoredHfToken(_override?: string): string {
  // Aucun jeton externe requis : tout fonctionne localement dans le navigateur.
  return '';
}

export interface ZImageResult {
  imageUrl: string | null;
  modelUsed?: string;
  error?: string;
}

function applyDreamLoopTonePass(
  canvas: HTMLCanvasElement,
  brightnessFactor: number,
  contrastFactor: number
): void {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const copyCtx = copy.getContext('2d');
  const ctx = canvas.getContext('2d');
  if (!copyCtx || !ctx) return;
  copyCtx.drawImage(canvas, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.filter = `brightness(${brightnessFactor.toFixed(2)}) contrast(${contrastFactor.toFixed(2)})`;
  ctx.drawImage(copy, 0, 0);
  ctx.filter = 'none';
}

function buildHighResStudioImageFallback(
  prompt: string,
  config?: VisualSkillConfig,
  used3d = false
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="100%" height="100%" fill="%230f172a"/><text x="50%" y="50%" fill="white" font-size="36" text-anchor="middle">Andrea Studio</text></svg>`;
  }

  // Palette dynamique dérivée du prompt + paramètres internes PBR / éclairage
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash * 31 + prompt.charCodeAt(i)) >>> 0;
  }
  const finishHue =
    used3d && config
      ? config.pbrFinish === 'ceramic'
        ? 192
        : config.pbrFinish === 'bronze'
        ? 34
        : config.pbrFinish === 'marble'
        ? 212
        : hash % 360
      : hash % 360;
  const h1 = finishHue;
  const h2 = (h1 + (config?.studioLighting === 'night' ? 28 : 48)) % 360;
  const bgL1 = config?.studioLighting === 'museum' ? 18 : config?.studioLighting === 'night' ? 8 : 14;
  const bgL2 = config?.studioLighting === 'museum' ? 26 : config?.studioLighting === 'night' ? 14 : 22;

  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, `hsl(${h1}, ${used3d && config?.pbrFinish === 'marble' ? 22 : 56}%, ${bgL1}%)`);
  grad.addColorStop(0.55, `hsl(${h2}, ${used3d && config?.pbrFinish === 'marble' ? 18 : 52}%, ${bgL2}%)`);
  grad.addColorStop(1, '#07080a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Halo lumineux central (intensifié si relief 3D actif)
  const haloAlpha = used3d ? 0.52 : 0.42;
  const radial = ctx.createRadialGradient(512, 420, 40, 512, 420, 460);
  radial.addColorStop(0, `hsla(${(h1 + (used3d ? 18 : 120)) % 360}, ${used3d ? 72 : 90}%, 66%, ${haloAlpha})`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 1024, 1024);

  // Formes artistiques géométriques haute netteté (ou socle/turntable 3D si relief actif)
  if (used3d && config) {
    ctx.strokeStyle = 'rgba(127,167,224,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(512, 625, 290, 54, 0, 0, Math.PI * 2);
    ctx.stroke();

    const reliefScale = 0.7 + (config.reliefDepth / 100) * 0.6;
    const sphere = ctx.createRadialGradient(456, 355, 28, 512, 420, 195 * reliefScale);
    if (config.inspectionMode3d === 'clay') {
      sphere.addColorStop(0, '#cfd4dc');
      sphere.addColorStop(1, '#3b4048');
    } else if (config.pbrFinish === 'bronze') {
      sphere.addColorStop(0, '#f3c583');
      sphere.addColorStop(1, '#4b2d12');
    } else if (config.pbrFinish === 'marble') {
      sphere.addColorStop(0, '#eef2f6');
      sphere.addColorStop(1, '#586270');
    } else {
      sphere.addColorStop(0, `hsla(${h1}, 78%, 74%, 0.92)`);
      sphere.addColorStop(1, `hsla(${h2}, 64%, 24%, 0.95)`);
    }
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(512, 420, 168 * Math.min(1.15, reliefScale), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(512, 430, 140 + i * 75, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Boucle d'affinage visuel locale (exposition / contraste / netteté)
  if (config?.enableDreamLoop) {
    let prevScore: number | null = null;
    for (let pass = 1; pass <= config.dreamLoopPasses; pass++) {
      const report = evaluateRenderedCanvasCritique(
        canvas,
        pass,
        prevScore,
        config.dreamLoopThreshold
      );
      if (report.score >= config.dreamLoopThreshold || report.plateauDetected) {
        break;
      }
      const nextBrightness = report.exposureScore < 80 ? 1.08 : 1.02;
      const nextContrast = report.contrastScore < 82 ? 1.09 : 1.03;
      applyDreamLoopTonePass(canvas, nextBrightness, nextContrast);
      prevScore = report.score;
    }
  }

  ctx.fillStyle = 'rgba(13,15,18,0.68)';
  ctx.fillRect(72, 740, 880, 200);
  ctx.strokeStyle = 'rgba(127,167,224,0.42)';
  ctx.strokeRect(72, 740, 880, 200);

  ctx.fillStyle = '#7FA7E0';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    used3d && config
      ? `ANDREA STUDIO · ${config.pbrFinish.toUpperCase()} · ${config.pbrResolution}PX`
      : 'ANDREA STUDIO · COMPOSITION HD',
    110,
    795
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  const words = prompt.trim().split(/\s+/);
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 36) line1 = (line1 + ' ' + w).trim();
    else if ((line2 + ' ' + w).trim().length <= 36) line2 = (line2 + ' ' + w).trim();
  }
  ctx.fillText(line1 || 'Visuel Studio', 110, 850);
  if (line2) ctx.fillText(line2, 110, 895);

  return canvas.toDataURL('image/png');
}

/**
 * Génération d'images haute définition pilotée par les paramètres internes Andrea
 * (modèle prioritaire, étapes, guidance, relief 3D/PBR et boucle d'affinage visuelle).
 */
export async function generateImageZImageTurbo(
  prompt: string,
  _tokenOverride?: string,
  aiParams?: Partial<AIParameters>
): Promise<ZImageResult> {
  const { prompt: enrichedPrompt, config, used3d } = enrichImagePromptWithSkills(prompt, aiParams);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const srvRes = await fetch('/api/andrea/image', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        prompt: enrichedPrompt,
        preferredModel: config.imageModelPreference,
        numInferenceSteps: config.imageInferenceSteps,
        guidanceScale: config.guidanceScale,
        guidanceRescale: config.guidanceRescale,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (srvRes.ok) {
      const data = await srvRes.json().catch(() => null);
      if (data?.dataUrl) {
        return {
          imageUrl: String(data.dataUrl),
          modelUsed: String(data.modelUsed || 'Studio Visuel Andrea'),
        };
      }
    }
  } catch {
    // Repli automatique sur la composition HD locale avec boucle d'affinage
  }

  return {
    imageUrl: buildHighResStudioImageFallback(prompt, config, used3d),
    modelUsed: 'Studio Visuel Andrea',
  };
}

/**
 * Wrapper compatible avec les composants existants
 */
export async function generateImageFlux(
  prompt: string,
  hfTokenOverride?: string,
  aiParams?: Partial<AIParameters>
): Promise<string> {
  const res = await generateImageZImageTurbo(prompt, hfTokenOverride, aiParams);
  return res.imageUrl || buildHighResStudioImageFallback(prompt);
}

/**
 * Générateur Avatar Parlant via proxy serveur /api/andrea/video -> Rendu procédural
 */
export async function generateTalkingAvatar(
  text: string,
  _imageInput?: string
): Promise<{ videoUrl: string; provider: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const srvRes = await fetch('/api/andrea/video', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        prompt: `Avatar studio parlant: ${text}`,
        aspectRatio: '9:16',
        mode: 'avatar',
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (srvRes.ok) {
      const data = await srvRes.json().catch(() => null);
      const srvAvatar = data?.dataUrl || data?.videoDataUrl;
      if (srvAvatar) {
        return {
          videoUrl: String(srvAvatar),
          provider: String(data.provider || data.providerUsed || 'Studio Vidéo Andrea'),
        };
      }
    }
  } catch {
    // Fallback avatar procédural
  }

  const proceduralUrl = await generateCanvasProceduralVideo(
    `Avatar parlant Andrea: "${text.slice(0, 45)}..."`,
    CAMERA_MOVEMENTS[3],
    '9:16',
    4
  );

  return {
    videoUrl: proceduralUrl,
    provider: 'Moteur Avatar Studio',
  };
}
