import { AIParameters } from '../types';

export type ImageModelId = 'auto' | 'z_image_turbo' | 'flux_schnell' | 'flux_dev' | 'sd35_turbo' | 'sdxl';
export type VideoModelId = 'auto' | 'wan2.1' | 'cogvideox' | 'ltx_video' | 'mochi_1' | 'animatediff';
export type PbrFinishId = 'photo' | 'ceramic' | 'bronze' | 'marble';
export type StudioLightingId = 'studio' | 'museum' | 'night';
export type InspectionMode3D = 'pbr' | 'clay' | 'wireframe';

export interface VisualSkillConfig {
  imageModelPreference: ImageModelId;
  videoModelPreference: VideoModelId;
  imageInferenceSteps: number;
  guidanceScale: number;
  guidanceRescale: number;
  videoFrames: number;
  // Synthèse 3D & PBR (architecture découplée forme + matériaux inspirée de Hunyuan3D-2.1)
  enable3dRelief: boolean;
  pbrFinish: PbrFinishId;
  maxNumView: number;
  pbrResolution: 512 | 1024;
  reliefDepth: number; // 10..100
  studioLighting: StudioLightingId;
  inspectionMode3d: InspectionMode3D;
  // Boucle de critique visuelle (inspirée de dream-loop : rêver -> construire -> critiquer -> affiner)
  enableDreamLoop: boolean;
  dreamLoopPasses: number; // 1..5
  dreamLoopThreshold: number; // 70..95
}

export const DEFAULT_VISUAL_SKILL_CONFIG: VisualSkillConfig = {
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
};

export interface ImageModelCatalogEntry {
  id: ImageModelId;
  label: string;
  desc: string;
  defaultSteps: number;
  defaultGuidance: number;
}

export interface VideoModelCatalogEntry {
  id: VideoModelId;
  label: string;
  desc: string;
  defaultFrames: number;
  defaultGuidance: number;
}

export const IMAGE_MODEL_CATALOG: ImageModelCatalogEntry[] = [
  { id: 'auto', label: 'Automatique (recommandé)', desc: 'Choisit le meilleur modèle disponible en cascade.', defaultSteps: 9, defaultGuidance: 0.0 },
  { id: 'z_image_turbo', label: 'Z-Image-Turbo', desc: 'Rapide, net et équilibré pour visuels HD.', defaultSteps: 9, defaultGuidance: 0.0 },
  { id: 'flux_schnell', label: 'FLUX.1-schnell', desc: 'Rendu rapide haute cohérence.', defaultSteps: 4, defaultGuidance: 0.0 },
  { id: 'flux_dev', label: 'FLUX.1-dev', desc: 'Plus détaillé pour compositions complexes.', defaultSteps: 20, defaultGuidance: 3.5 },
  { id: 'sd35_turbo', label: 'SD 3.5 Large Turbo', desc: 'Bonne typographie et cadrage éditorial.', defaultSteps: 8, defaultGuidance: 0.0 },
  { id: 'sdxl', label: 'SDXL Base 1.0', desc: 'Rendu classique stable et nuancé.', defaultSteps: 24, defaultGuidance: 6.5 },
];

export const VIDEO_MODEL_CATALOG: VideoModelCatalogEntry[] = [
  { id: 'auto', label: 'Automatique (recommandé)', desc: 'Sélectionne le modèle vidéo le plus adapté en cascade.', defaultFrames: 49, defaultGuidance: 6.0 },
  { id: 'wan2.1', label: 'Wan 2.1 (14B / 1.3B)', desc: 'Mouvement fluide et belle lumière naturelle.', defaultFrames: 49, defaultGuidance: 6.0 },
  { id: 'cogvideox', label: 'CogVideoX (5B / 2B)', desc: 'Cohérence temporelle solide sur plans moyens.', defaultFrames: 49, defaultGuidance: 6.0 },
  { id: 'ltx_video', label: 'LTX-Video', desc: 'Génération vidéo rapide au rythme dynamique.', defaultFrames: 49, defaultGuidance: 4.5 },
  { id: 'mochi_1', label: 'Mochi-1', desc: 'Mouvements organiques expressifs.', defaultFrames: 49, defaultGuidance: 5.0 },
  { id: 'animatediff', label: 'AnimateDiff Motion', desc: 'Zoom et trajectoires caméra stylisées.', defaultFrames: 24, defaultGuidance: 6.5 },
];

export interface PbrMaterialSpec {
  roughness: number;
  metalness: number;
  clearcoat: number;
  promptHint: string;
}

export const PBR_FINISH_SPECS: Record<PbrFinishId, PbrMaterialSpec> = {
  photo: {
    roughness: 0.56,
    metalness: 0.08,
    clearcoat: 0.15,
    promptHint: 'physically-based albedo, balanced natural roughness and subtle micro-relief',
  },
  ceramic: {
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.85,
    promptHint: 'glazed ceramic PBR material, crisp specular clearcoat highlights, smooth sculpted contours',
  },
  bronze: {
    roughness: 0.34,
    metalness: 0.9,
    clearcoat: 0.2,
    promptHint: 'brushed bronze metallic PBR surface, authentic anisotropic sheen and fine patina depth',
  },
  marble: {
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.05,
    promptHint: 'matte carved marble stone PBR surface, soft diffused light scattering, chiseled volume',
  },
};

export const STUDIO_LIGHTING_HINTS: Record<StudioLightingId, string> = {
  studio: 'three-point studio softbox lighting, warm key light, cool subtle rim light, dark obsidian plinth',
  museum: 'curated museum gallery spotlight, soft directional shadows, neutral archival backdrop',
  night: 'sculptural low-key nocturnal lighting, subtle steel-blue rim highlight, high depth separation',
};

export function extractVisualSkillConfig(aiParams?: Partial<AIParameters> | null): VisualSkillConfig {
  const clamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  return {
    imageModelPreference: aiParams?.imageModelPreference || DEFAULT_VISUAL_SKILL_CONFIG.imageModelPreference,
    videoModelPreference: aiParams?.videoModelPreference || DEFAULT_VISUAL_SKILL_CONFIG.videoModelPreference,
    imageInferenceSteps: Math.round(clamp(aiParams?.imageInferenceSteps, 4, 30, DEFAULT_VISUAL_SKILL_CONFIG.imageInferenceSteps)),
    guidanceScale: Number(clamp(aiParams?.guidanceScale, 0, 12, DEFAULT_VISUAL_SKILL_CONFIG.guidanceScale).toFixed(1)),
    guidanceRescale: Number(clamp(aiParams?.guidanceRescale, 0, 1, DEFAULT_VISUAL_SKILL_CONFIG.guidanceRescale).toFixed(2)),
    videoFrames: Math.round(clamp(aiParams?.videoFrames, 16, 81, DEFAULT_VISUAL_SKILL_CONFIG.videoFrames)),
    enable3dRelief: aiParams?.enable3dRelief === true,
    pbrFinish: aiParams?.pbrFinish || DEFAULT_VISUAL_SKILL_CONFIG.pbrFinish,
    maxNumView: Math.round(clamp(aiParams?.maxNumView, 1, 6, DEFAULT_VISUAL_SKILL_CONFIG.maxNumView)),
    pbrResolution: aiParams?.pbrResolution === 1024 ? 1024 : 512,
    reliefDepth: Math.round(clamp(aiParams?.reliefDepth, 10, 100, DEFAULT_VISUAL_SKILL_CONFIG.reliefDepth)),
    studioLighting: aiParams?.studioLighting || DEFAULT_VISUAL_SKILL_CONFIG.studioLighting,
    inspectionMode3d: aiParams?.inspectionMode3d || DEFAULT_VISUAL_SKILL_CONFIG.inspectionMode3d,
    enableDreamLoop: aiParams?.enableDreamLoop !== false,
    dreamLoopPasses: Math.round(clamp(aiParams?.dreamLoopPasses, 1, 5, DEFAULT_VISUAL_SKILL_CONFIG.dreamLoopPasses)),
    dreamLoopThreshold: Math.round(clamp(aiParams?.dreamLoopThreshold, 70, 95, DEFAULT_VISUAL_SKILL_CONFIG.dreamLoopThreshold)),
  };
}

/**
 * Compétence interne inspirée de Hunyuan3D-2.1 :
 * découple la structure géométrique (volume/vues cohérentes) de la synthèse PBR (albedo/normal/roughness).
 */
export function buildHunyuan3DPromptModifiers(config: VisualSkillConfig): string {
  const mat = PBR_FINISH_SPECS[config.pbrFinish] || PBR_FINISH_SPECS.ceramic;
  const light = STUDIO_LIGHTING_HINTS[config.studioLighting] || STUDIO_LIGHTING_HINTS.studio;
  const modeHint =
    config.inspectionMode3d === 'wireframe'
      ? 'clean quad topology wireframe preview overlay'
      : config.inspectionMode3d === 'clay'
      ? 'untextured neutral clay sculpt shader, crisp ambient occlusion'
      : mat.promptHint;

  return [
    `watertight sculpted 3D volume, ${config.maxNumView}-view spatial consistency`,
    `relief depth ${config.reliefDepth}%`,
    modeHint,
    `PBR texture detail ${config.pbrResolution}px`,
    light,
    'grounded centered composition on circular studio turntable',
  ].join(', ');
}

export function shouldApply3DSkill(prompt: string, config: VisualSkillConfig): boolean {
  if (config.enable3dRelief) return true;
  return /\b(3d|sculpture|figurine|relief|objet|maquette|statue|plateau tournant|turntable|pbr|céramique|bronze|marbre)\b/i.test(
    prompt || ''
  );
}

/**
 * Enrichit le prompt image avec les compétences internes 3D/PBR et la cible visuelle (dream-loop).
 */
export function enrichImagePromptWithSkills(
  basePrompt: string,
  aiParams?: Partial<AIParameters> | null
): { prompt: string; config: VisualSkillConfig; used3d: boolean } {
  const config = extractVisualSkillConfig(aiParams);
  const used3d = shouldApply3DSkill(basePrompt, config);
  const modifiers: string[] = [];

  if (used3d) {
    modifiers.push(buildHunyuan3DPromptModifiers(config));
  }
  if (config.enableDreamLoop) {
    modifiers.push('balanced exposure, high focal clarity, crisp edge separation, zero visual clutter');
  }

  const prompt = modifiers.length > 0 ? `${basePrompt.trim()}, ${modifiers.join(', ')}` : basePrompt.trim();
  return { prompt, config, used3d };
}

/**
 * Enrichit le prompt vidéo avec les paramètres modèle + 3D/PBR + cible visuelle (dream-loop).
 */
export function enrichVideoPromptWithSkills(
  basePrompt: string,
  aiParams?: Partial<AIParameters> | null
): { prompt: string; config: VisualSkillConfig; used3d: boolean } {
  const config = extractVisualSkillConfig(aiParams);
  const used3d = shouldApply3DSkill(basePrompt, config);
  const modifiers: string[] = [];

  if (used3d) {
    const mat = PBR_FINISH_SPECS[config.pbrFinish] || PBR_FINISH_SPECS.ceramic;
    const light = STUDIO_LIGHTING_HINTS[config.studioLighting] || STUDIO_LIGHTING_HINTS.studio;
    modifiers.push(`smooth 3D turntable parallax, ${mat.promptHint}, ${light}`);
  }
  if (config.enableDreamLoop) {
    modifiers.push('temporal lighting consistency, clean subject separation, stable camera framing');
  }

  const prompt = modifiers.length > 0 ? `${basePrompt.trim()}, ${modifiers.join(', ')}` : basePrompt.trim();
  return { prompt, config, used3d };
}

export interface DreamLoopCritiqueReport {
  pass: number;
  score: number;
  exposureScore: number;
  contrastScore: number;
  sharpnessScore: number;
  plateauDetected: boolean;
  note: string;
}

/**
 * Compétence interne inspirée de achimala/dream-loop :
 * mesure un canevas rendu (luminance, contraste, netteté des bords) et décide si la boucle doit affiner ou s'arrêter.
 */
export function evaluateRenderedCanvasCritique(
  canvas: HTMLCanvasElement,
  pass: number,
  previousScore: number | null,
  threshold: number
): DreamLoopCritiqueReport {
  const probe = document.createElement('canvas');
  probe.width = 64;
  probe.height = 64;
  const ctx = probe.getContext('2d');
  if (!ctx) {
    return {
      pass,
      score: threshold,
      exposureScore: threshold,
      contrastScore: threshold,
      sharpnessScore: threshold,
      plateauDetected: true,
      note: 'Critique visuelle terminée.',
    };
  }
  ctx.drawImage(canvas, 0, 0, 64, 64);
  const px = ctx.getImageData(0, 0, 64, 64).data;
  const total = 64 * 64;
  const lum = new Float32Array(total);
  let sum = 0;

  for (let i = 0; i < total; i++) {
    const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
    lum[i] = l;
    sum += l;
  }

  const mean = sum / total;
  let variance = 0;
  let edgeSum = 0;
  for (let y = 1; y < 63; y++) {
    for (let x = 1; x < 63; x++) {
      const idx = y * 64 + x;
      variance += (lum[idx] - mean) ** 2;
      edgeSum += Math.abs(lum[idx + 1] - lum[idx - 1]) + Math.abs(lum[idx + 64] - lum[idx - 64]);
    }
  }
  const std = Math.sqrt(variance / total);
  const edgeMean = edgeSum / ((62 * 62) || 1);

  const exposureScore = Math.max(55, Math.min(99, Math.round(100 - Math.abs(mean - 0.42) * 120)));
  const contrastScore = Math.max(55, Math.min(99, Math.round(100 - Math.abs(std - 0.24) * 140)));
  const sharpnessScore = Math.max(55, Math.min(99, Math.round(62 + Math.min(0.28, edgeMean) * 130)));
  const score = Math.round(exposureScore * 0.35 + contrastScore * 0.35 + sharpnessScore * 0.3);
  const plateauDetected = previousScore !== null && score - previousScore < 2;

  let note = 'Équilibre visuel satisfaisant.';
  if (mean < 0.26) note = 'Exposition relevée pour ouvrir les ombres.';
  else if (mean > 0.62) note = 'Hautes lumières adoucies pour préserver les détails.';
  else if (std < 0.16) note = 'Contraste renforcé pour détacher le sujet.';
  else if (plateauDetected) note = 'Convergence atteinte, arrêt automatique de la boucle.';

  return { pass, score, exposureScore, contrastScore, sharpnessScore, plateauDetected, note };
}
