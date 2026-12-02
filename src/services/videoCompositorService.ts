import {
  AspectRatio,
  ChromaKeyConfig,
  ClipTransformConfig,
  ClipTransitionType,
  LumetriConfig,
  VideoScene,
} from '../types';

export const DEFAULT_LUMETRI: LumetriConfig = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  saturation: 100,
  vignette: 0,
};

export const DEFAULT_TRANSFORM: ClipTransformConfig = {
  x: 0,
  y: 0,
  scale: 100,
  rotation: 0,
  opacity: 100,
  anchorX: 50,
  anchorY: 50,
};

export const DEFAULT_CHROMA_KEY: ChromaKeyConfig = {
  enabled: false,
  keyColor: '#00b140',
  tolerance: 32,
  edgeFeather: 4,
};

export interface CompositorTextLayer {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily?: string;
  isBold?: boolean;
  highlightColor?: string;
  startTime: number;
  duration: number;
}

export interface CompositorVisualItem {
  src: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
}

export const LUMETRI_PRESETS: Array<{ id: string; label: string; lumetri: Partial<LumetriConfig> }> = [
  { id: 'neutre', label: 'Neutre Rec.709', lumetri: { ...DEFAULT_LUMETRI } },
  {
    id: 'cinema_teal_orange',
    label: 'Cinéma Teal & Orange',
    lumetri: { contrast: 22, saturation: 120, temperature: 14, shadows: -12, vignette: 35, vibrance: 18 },
  },
  {
    id: 'vintage_pellicule',
    label: 'Pellicule Rétro 35mm',
    lumetri: { contrast: -8, exposure: 6, temperature: 24, blacks: 18, saturation: 82, vignette: 42 },
  },
  {
    id: 'noir_blanc_dramatique',
    label: 'Noir & Blanc Contraste',
    lumetri: { saturation: 0, contrast: 38, whites: 15, blacks: -18, vignette: 30 },
  },
  {
    id: 'neon_mmv',
    label: 'Clip Dynamique / MMV',
    lumetri: { contrast: 30, vibrance: 42, saturation: 138, highlights: 14, tint: 16, vignette: 20 },
  },
  {
    id: 'studio_propre',
    label: 'Studio Lumineux',
    lumetri: { exposure: 12, highlights: 10, shadows: 18, saturation: 108, contrast: 8, vignette: 0 },
  },
];

export function buildLumetriCssFilter(lumetri?: Partial<LumetriConfig>, filterPresetId?: string): string {
  const l = { ...DEFAULT_LUMETRI, ...(lumetri || {}) };
  const brightness = Math.max(0.2, 1 + l.exposure / 110 + (l.highlights + l.shadows) / 600);
  const contrast = Math.max(0.3, 1 + l.contrast / 100 + (l.whites - l.blacks) / 400);
  const saturate = Math.max(0, (l.saturation / 100) * (1 + l.vibrance / 220));
  const sepia = l.temperature > 0 ? Math.min(0.65, l.temperature / 160) : 0;
  const hueRotate = l.tint * 0.45 + (l.temperature < 0 ? l.temperature * 0.35 : 0);

  let presetFilter = '';
  if (filterPresetId === 'retro') presetFilter = 'sepia(0.35) contrast(1.08)';
  else if (filterPresetId === 'bw') presetFilter = 'grayscale(1) contrast(1.22)';
  else if (filterPresetId === 'film') presetFilter = 'contrast(1.14) saturate(1.18)';
  else if (filterPresetId === 'cyber') presetFilter = 'hue-rotate(15deg) saturate(1.32) contrast(1.16)';

  return `${presetFilter} brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)}) ${
    sepia > 0.01 ? `sepia(${sepia.toFixed(2)}) ` : ''
  }hue-rotate(${Math.round(hueRotate)}deg)`.trim();
}

export function getDimensionsForRatio(ratio: AspectRatio): { width: number; height: number } {
  switch (ratio) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '4:5':
      return { width: 864, height: 1080 };
    case '9:16':
    default:
      return { width: 720, height: 1280 };
  }
}

/**
 * Calcule les styles CSS en temps réel pour animer simultanément Clip A (sortant) et Clip B (entrant)
 */
export function computeDualClipTransitionCss(
  transition: ClipTransitionType,
  p: number // 0 = début transition (Clip A plein), 1 = fin transition (Clip B plein)
): {
  outgoingStyle: React.CSSProperties;
  incomingStyle: React.CSSProperties;
  flashOpacity: number;
} {
  const clamped = Math.max(0, Math.min(1, p));
  const ease = clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;

  switch (transition) {
    case 'fade':
      return {
        outgoingStyle: { opacity: 1 - ease },
        incomingStyle: { opacity: ease },
        flashOpacity: 0,
      };
    case 'white_flash':
      return {
        outgoingStyle: { opacity: clamped < 0.5 ? 1 : 0 },
        incomingStyle: { opacity: clamped >= 0.5 ? 1 : 0 },
        flashOpacity: Math.sin(clamped * Math.PI),
      };
    case 'slide':
      return {
        outgoingStyle: { transform: `translate3d(${-ease * 22}%, 0, 0)`, opacity: 1 - ease * 0.4 },
        incomingStyle: { transform: `translate3d(${(1 - ease) * 100}%, 0, 0)`, opacity: 1 },
        flashOpacity: 0,
      };
    case 'push':
      return {
        outgoingStyle: { transform: `translate3d(${-ease * 100}%, 0, 0)`, opacity: 1 },
        incomingStyle: { transform: `translate3d(${(1 - ease) * 100}%, 0, 0)`, opacity: 1 },
        flashOpacity: 0,
      };
    case 'zoom_in':
      return {
        outgoingStyle: { transform: `scale(${1 + ease * 0.55})`, opacity: 1 - ease },
        incomingStyle: { transform: `scale(${0.78 + ease * 0.22})`, opacity: ease },
        flashOpacity: 0,
      };
    case 'zoom_out':
      return {
        outgoingStyle: { transform: `scale(${1 - ease * 0.35})`, opacity: 1 - ease },
        incomingStyle: { transform: `scale(${1.38 - ease * 0.38})`, opacity: ease },
        flashOpacity: 0,
      };
    case 'masking':
      return {
        outgoingStyle: { opacity: 1 },
        incomingStyle: {
          clipPath: `inset(0 ${(1 - ease) * 100}% 0 0)`,
          opacity: 1,
        },
        flashOpacity: 0,
      };
    case 'whip_pan':
      return {
        outgoingStyle: {
          transform: `translate3d(${-ease * 110}%, 0, 0) skewX(${-ease * 14}deg)`,
          filter: `blur(${Math.sin(clamped * Math.PI) * 10}px)`,
          opacity: 1 - ease * 0.2,
        },
        incomingStyle: {
          transform: `translate3d(${(1 - ease) * 110}%, 0, 0) skewX(${(1 - ease) * 14}deg)`,
          filter: `blur(${Math.sin(clamped * Math.PI) * 10}px)`,
          opacity: 1,
        },
        flashOpacity: 0,
      };
    case 'cut':
    default:
      return {
        outgoingStyle: { opacity: clamped < 0.5 ? 1 : 0 },
        incomingStyle: { opacity: clamped >= 0.5 ? 1 : 0 },
        flashOpacity: 0,
      };
  }
}

function loadMediaImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadMediaVideo(src: string): Promise<HTMLVideoElement | null> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    const timeout = setTimeout(() => resolve(v), 3500);
    v.onloadeddata = () => {
      clearTimeout(timeout);
      resolve(v);
    };
    v.onerror = () => {
      clearTimeout(timeout);
      resolve(null);
    };
    v.src = src;
  });
}

function drawCoverSource(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  transform?: ClipTransformConfig,
  filterCss?: string
) {
  if (!srcW || !srcH) return;
  const scaleCover = Math.max(dstW / srcW, dstH / srcH);
  const drawW = srcW * scaleCover;
  const drawH = srcH * scaleCover;
  const t = transform || DEFAULT_TRANSFORM;

  ctx.save();
  if (filterCss && filterCss !== 'none') {
    ctx.filter = filterCss;
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, (t.opacity ?? 100) / 100));
  ctx.translate(dstW / 2 + (t.x / 100) * dstW, dstH / 2 + (t.y / 100) * dstH);
  ctx.rotate(((t.rotation || 0) * Math.PI) / 180);
  const s = (t.scale || 100) / 100;
  ctx.scale(s, s);
  ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function applyChromaKeyBuffer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  chroma: ChromaKeyConfig
) {
  if (!chroma.enabled) return;
  const hex = chroma.keyColor.replace('#', '');
  const kr = parseInt(hex.slice(0, 2) || '00', 16);
  const kg = parseInt(hex.slice(2, 4) || 'b1', 16);
  const kb = parseInt(hex.slice(4, 6) || '40', 16);
  const maxDist = chroma.tolerance * 2.8;

  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - kr;
      const dg = data[i + 1] - kg;
      const db = data[i + 2] - kb;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < maxDist) {
        data[i + 3] = dist < maxDist * 0.7 ? 0 : Math.round(((dist - maxDist * 0.7) / (maxDist * 0.3)) * 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore CORS-tainted canvas frames cleanly
  }
}

/**
 * Exporte un vrai montage multi-vidéos composité frame par frame en WebM (incluant transitions entre Video 1 & Video 2, Lumetri, textes & stickers)
 */
export async function exportCompositedMontageVideo(options: {
  scenes: VideoScene[];
  aspectRatio: AspectRatio;
  fallbackBgCss?: string;
  filterId?: string;
  texts?: CompositorTextLayer[];
  elements?: CompositorVisualItem[];
  onProgress?: (pct: number, status: string) => void;
}): Promise<string> {
  const { scenes, aspectRatio, filterId, texts = [], elements = [], onProgress } = options;
  const { width, height } = getDimensionsForRatio(aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = height;
  const scratchCtx = scratch.getContext('2d');

  onProgress?.(8, 'Chargement des pistes vidéo & média...');

  type LoadedSource = {
    scene: VideoScene;
    video: HTMLVideoElement | null;
    image: HTMLImageElement | null;
  };

  const loadedSources: LoadedSource[] = await Promise.all(
    scenes.map(async (scene) => {
      const url = scene.mediaUrl || scene.thumbnailUrl;
      if (!url) return { scene, video: null, image: null };
      const isVid =
        scene.mediaType === 'video' ||
        url.startsWith('blob:') ||
        /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
      if (isVid) {
        const video = await loadMediaVideo(url);
        if (video) return { scene, video, image: null };
      }
      const image = await loadMediaImage(url);
      return { scene, video: null, image };
    })
  );

  const loadedOverlays = await Promise.all(
    elements.map(async (el) => ({ el, img: await loadMediaImage(el.src) }))
  );

  let stream: MediaStream | null = null;
  try {
    stream = canvas.captureStream(30);
  } catch {
    return canvas.toDataURL('image/png');
  }

  const totalDuration = Math.max(
    1.5,
    scenes.reduce((acc, s) => acc + (s.duration || 2.5), 0)
  );
  const fps = 24;
  const totalFrames = Math.min(240, Math.max(36, Math.round(totalDuration * fps)));

  const drawSceneFrame = (srcItem: LoadedSource, localTime: number, targetCtx: CanvasRenderingContext2D) => {
    const filterCss = buildLumetriCssFilter(srcItem.scene.lumetri, filterId);
    if (srcItem.video && srcItem.video.readyState >= 2) {
      try {
        const dur = srcItem.video.duration || 4;
        const t = srcItem.scene.isFrozen
          ? Math.min(dur, localTime * 0.1)
          : (localTime * (srcItem.scene.speed || 1)) % Math.max(0.2, dur);
        srcItem.video.currentTime = srcItem.scene.isReversed ? Math.max(0, dur - t) : t;
      } catch {}
      drawCoverSource(
        targetCtx,
        srcItem.video,
        srcItem.video.videoWidth || width,
        srcItem.video.videoHeight || height,
        width,
        height,
        srcItem.scene.transform,
        filterCss
      );
    } else if (srcItem.image) {
      drawCoverSource(
        targetCtx,
        srcItem.image,
        srcItem.image.naturalWidth || width,
        srcItem.image.naturalHeight || height,
        width,
        height,
        srcItem.scene.transform,
        filterCss
      );
    } else {
      const grad = targetCtx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#131d47');
      grad.addColorStop(1, '#080c1f');
      targetCtx.fillStyle = grad;
      targetCtx.fillRect(0, 0, width, height);
      targetCtx.fillStyle = '#e2e8f0';
      targetCtx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
      targetCtx.textAlign = 'center';
      targetCtx.fillText(srcItem.scene.description || `Clip ${srcItem.scene.sceneNumber}`, width / 2, height / 2);
    }

    if (srcItem.scene.chromaKey?.enabled) {
      applyChromaKeyBuffer(targetCtx, width, height, srcItem.scene.chromaKey);
    }
  };

  return new Promise((resolve) => {
    const chunks: Blob[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream!, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
      });
    } catch {
      recorder = new MediaRecorder(stream!);
    }

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      onProgress?.(100, 'Export vidéo prêt');
      const blob = new Blob(chunks, { type: 'video/webm' });
      resolve(URL.createObjectURL(blob));
    };

    recorder.start();
    let frame = 0;

    const tick = () => {
      const currentTime = (frame / totalFrames) * totalDuration;
      let acc = 0;
      let activeIdx = 0;
      for (let i = 0; i < loadedSources.length; i++) {
        const d = loadedSources[i].scene.duration || 2.5;
        if (currentTime <= acc + d || i === loadedSources.length - 1) {
          activeIdx = i;
          break;
        }
        acc += d;
      }

      const activeSource = loadedSources[activeIdx];
      const nextSource = loadedSources[activeIdx + 1];
      const sceneDur = activeSource.scene.duration || 2.5;
      const localTime = Math.max(0, currentTime - acc);
      const transDur = Math.min(sceneDur * 0.45, activeSource.scene.transitionDuration || 0.7);
      const transType: ClipTransitionType = activeSource.scene.transitionToNext || 'fade';

      ctx.fillStyle = '#090d1f';
      ctx.fillRect(0, 0, width, height);

      const inTransition = Boolean(nextSource && localTime >= sceneDur - transDur && transType !== 'cut');

      if (inTransition && nextSource && scratchCtx) {
        const p = Math.max(0, Math.min(1, (localTime - (sceneDur - transDur)) / Math.max(0.05, transDur)));
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

        // Draw Outgoing Clip A on main canvas
        drawSceneFrame(activeSource, localTime, ctx);

        // Draw Incoming Clip B on scratch canvas
        scratchCtx.clearRect(0, 0, width, height);
        drawSceneFrame(nextSource, Math.max(0, p * 0.4), scratchCtx);

        ctx.save();
        if (transType === 'fade') {
          ctx.globalAlpha = ease;
          ctx.drawImage(scratch, 0, 0);
        } else if (transType === 'slide' || transType === 'push' || transType === 'whip_pan') {
          if (transType === 'push' || transType === 'whip_pan') {
            ctx.drawImage(canvas, -ease * width, 0);
          }
          ctx.drawImage(scratch, (1 - ease) * width, 0);
        } else if (transType === 'zoom_in') {
          const s = 0.75 + ease * 0.25;
          ctx.globalAlpha = ease;
          ctx.translate(width / 2, height / 2);
          ctx.scale(s, s);
          ctx.drawImage(scratch, -width / 2, -height / 2);
        } else if (transType === 'zoom_out') {
          const s = 1.35 - ease * 0.35;
          ctx.globalAlpha = ease;
          ctx.translate(width / 2, height / 2);
          ctx.scale(s, s);
          ctx.drawImage(scratch, -width / 2, -height / 2);
        } else if (transType === 'masking') {
          ctx.beginPath();
          ctx.rect(0, 0, ease * width, height);
          ctx.clip();
          ctx.drawImage(scratch, 0, 0);
        } else if (transType === 'white_flash') {
          if (p >= 0.5) ctx.drawImage(scratch, 0, 0);
          ctx.fillStyle = `rgba(255,255,255,${Math.sin(p * Math.PI).toFixed(2)})`;
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
      } else {
        drawSceneFrame(activeSource, localTime, ctx);
      }

      // Vignette Lumetri
      const vig = activeSource.scene.lumetri?.vignette || 0;
      if (vig > 0) {
        const rad = ctx.createRadialGradient(width / 2, height / 2, width * 0.25, width / 2, height / 2, width * 0.75);
        rad.addColorStop(0, 'rgba(0,0,0,0)');
        rad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, vig / 100)})`);
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, width, height);
      }

      // Overlays d'éléments / images
      for (const { el, img } of loadedOverlays) {
        if (!img) continue;
        const sizePx = Math.round((el.size / 100) * Math.min(width, height) * 0.55);
        ctx.save();
        ctx.translate((el.x / 100) * width, (el.y / 100) * height);
        ctx.rotate((el.rotation * Math.PI) / 180);
        ctx.drawImage(img, -sizePx / 2, -sizePx / 2, sizePx, sizePx);
        ctx.restore();
      }

      // Overlays de textes
      for (const txt of texts) {
        if (currentTime < txt.startTime || currentTime > txt.startTime + txt.duration) continue;
        const px = (txt.x / 100) * width;
        const py = (txt.y / 100) * height;
        const fz = Math.round(txt.fontSize * (width / 380));
        ctx.save();
        ctx.font = `${txt.isBold ? '800' : '700'} ${fz}px ${txt.fontFamily || '"Plus Jakarta Sans", sans-serif'}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (txt.highlightColor && txt.highlightColor !== 'transparent') {
          const m = ctx.measureText(txt.text);
          ctx.fillStyle = txt.highlightColor;
          ctx.fillRect(px - m.width / 2 - 14, py - fz * 0.65, m.width + 28, fz * 1.3);
        }
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.72)';
        ctx.strokeText(txt.text, px, py);
        ctx.fillStyle = txt.color || '#ffffff';
        ctx.fillText(txt.text, px, py);
        ctx.restore();
      }

      frame++;
      if (frame % 6 === 0) {
        onProgress?.(Math.min(95, Math.round(12 + (frame / totalFrames) * 82)), 'Rendu des transitions & calques...');
      }

      if (frame >= totalFrames) {
        try {
          recorder.stop();
        } catch {
          resolve('');
        }
      } else {
        setTimeout(tick, Math.round(1000 / fps));
      }
    };

    tick();
  });
}

export function buildGradientFromHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 'linear-gradient(155deg, #2563eb 0%, #0f172a 100%)';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const dr = Math.max(4, Math.round(r * 0.42));
  const dg = Math.max(4, Math.round(g * 0.42));
  const db = Math.max(8, Math.round(b * 0.46));
  return `linear-gradient(155deg, rgb(${r}, ${g}, ${b}) 0%, rgb(${dr}, ${dg}, ${db}) 100%)`;
}

/**
 * Extrait de véritables miniatures de scènes depuis une vidéo importée pour affichage en galerie dans la timeline
 */
export async function extractVideoSceneGallery(
  videoUrl: string,
  frameCount = 5
): Promise<{ frames: string[]; duration: number }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    const fallback = () => resolve({ frames: [], duration: 5 });
    const safetyTimer = setTimeout(fallback, 5500);

    video.onerror = () => {
      clearTimeout(safetyTimer);
      fallback();
    };

    video.onloadeddata = async () => {
      try {
        const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          clearTimeout(safetyTimer);
          resolve({ frames: [], duration: dur });
          return;
        }

        const frames: string[] = [];
        for (let i = 0; i < frameCount; i++) {
          const target = Math.min(dur - 0.08, Math.max(0.05, ((i + 0.5) / frameCount) * dur));
          await new Promise<void>((resSeek) => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              resSeek();
            };
            video.addEventListener('seeked', onSeeked);
            try {
              video.currentTime = target;
            } catch {
              resSeek();
            }
            setTimeout(resSeek, 550);
          });
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          frames.push(canvas.toDataURL('image/jpeg', 0.72));
        }

        clearTimeout(safetyTimer);
        resolve({ frames, duration: Number(dur.toFixed(1)) });
      } catch {
        clearTimeout(safetyTimer);
        fallback();
      }
    };

    video.src = videoUrl;
  });
}

/**
 * Supprime l'arrière-plan d'une image via Hugging Face RMBG-1.4 (/api/andrea/remove-bg)
 * avec détourage intelligent haute précision côté Canvas en repli instantané (alpha doux).
 */
export async function removeImageBackgroundAI(imageSrc: string): Promise<{ dataUrl: string; method: string }> {
  // 1. Tenter le modèle IA RMBG-1.4 via proxy serveur interne si HF_TOKEN est configuré
  try {
    const srcResp = await fetch(imageSrc);
    if (srcResp.ok) {
      const blob = await srcResp.blob();
      if (blob.size > 0 && blob.size < 6 * 1024 * 1024) {
        const apiResp = await fetch('/api/andrea/remove-bg', {
          method: 'POST',
          headers: { 'Content-Type': blob.type || 'image/png' },
          body: blob,
        });
        if (apiResp.ok) {
          const ct = apiResp.headers.get('content-type') || '';
          if (ct.startsWith('image/')) {
            const outBlob = await apiResp.blob();
            if (outBlob.size > 800) {
              const reader = new FileReader();
              const dataUrl = await new Promise<string>((res) => {
                reader.onloadend = () => res(String(reader.result || ''));
                reader.readAsDataURL(outBlob);
              });
              if (dataUrl) return { dataUrl, method: 'RMBG-1.4 IA' };
            }
          }
        }
      }
    }
  } catch {
    // Basculer sur le détourage Canvas local
  }

  // 2. Détourage intelligent local par échantillonnage du périmètre et plume alpha douce
  const img = await loadMediaImage(imageSrc);
  if (!img) return { dataUrl: imageSrc, method: 'Original' };

  const w = Math.min(1080, img.naturalWidth || 720);
  const h = Math.round((w / (img.naturalWidth || 720)) * (img.naturalHeight || 720));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: imageSrc, method: 'Original' };

  ctx.drawImage(img, 0, 0, w, h);
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Échantillonner les 4 coins + bords pour déterminer la couleur dominante d'arrière-plan
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    const stepX = Math.max(1, Math.floor(w / 16));
    const stepY = Math.max(1, Math.floor(h / 16));
    for (let x = 0; x < w; x += stepX) {
      for (const y of [2, h - 3]) {
        const idx = (y * w + x) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count++;
      }
    }
    for (let y = 0; y < h; y += stepY) {
      for (const x of [2, w - 3]) {
        const idx = (y * w + x) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count++;
      }
    }
    const bgR = rSum / Math.max(1, count);
    const bgG = gSum / Math.max(1, count);
    const bgB = bSum / Math.max(1, count);

    const lowThresh = 44;
    const highThresh = 98;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const dr = data[idx] - bgR;
        const dg = data[idx + 1] - bgG;
        const db = data[idx + 2] - bgB;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        // Légère protection du sujet central
        const nx = (x - w / 2) / (w / 2);
        const ny = (y - h / 2) / (h / 2);
        const centerDist = Math.sqrt(nx * nx + ny * ny);
        const adaptiveHigh = highThresh * (centerDist < 0.45 ? 0.72 : 1.05);

        if (dist < lowThresh) {
          data[idx + 3] = 0;
        } else if (dist < adaptiveHigh) {
          const factor = (dist - lowThresh) / Math.max(1, adaptiveHigh - lowThresh);
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return { dataUrl: canvas.toDataURL('image/png'), method: 'Détourage Alpha Studio' };
  } catch {
    return { dataUrl: imageSrc, method: 'Détourage Studio' };
  }
}

/**
 * Améliore la netteté, la résolution (upscale HD) et le contraste HDR d'une image.
 */
export async function enhanceImageQualityHD(imageSrc: string): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadMediaImage(imageSrc);
  if (!img) return { dataUrl: imageSrc, width: 1080, height: 1080 };

  const srcW = img.naturalWidth || 720;
  const srcH = img.naturalHeight || 720;
  const scale = srcW < 1000 ? 1.75 : 1.35;
  const w = Math.min(2160, Math.round(srcW * scale));
  const h = Math.min(2160, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: imageSrc, width: w, height: h };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'contrast(1.12) saturate(1.14) brightness(1.03)';
  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = 'none';

  // Noyau de netteté 3x3 (Unsharp Mask) pour révéler les détails fins
  try {
    const srcData = ctx.getImageData(0, 0, w, h);
    const dstData = ctx.createImageData(w, h);
    const src = srcData.data;
    const dst = dstData.data;
    const strength = 0.38;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
          dst[idx] = src[idx];
          dst[idx + 1] = src[idx + 1];
          dst[idx + 2] = src[idx + 2];
          dst[idx + 3] = src[idx + 3];
          continue;
        }
        const up = ((y - 1) * w + x) * 4;
        const down = ((y + 1) * w + x) * 4;
        const left = (y * w + (x - 1)) * 4;
        const right = (y * w + (x + 1)) * 4;
        for (let c = 0; c < 3; c++) {
          const avg = (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * 0.25;
          const sharpened = src[idx + c] + (src[idx + c] - avg) * (strength * 2.2);
          dst[idx + c] = Math.max(0, Math.min(255, Math.round(sharpened)));
        }
        dst[idx + 3] = src[idx + 3];
      }
    }
    ctx.putImageData(dstData, 0, 0);
  } catch {
    // Garde l'image redessinée avec le filtre micro-contraste
  }

  return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
}


