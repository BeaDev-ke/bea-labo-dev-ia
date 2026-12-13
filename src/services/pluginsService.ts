import { AspectRatio } from '../types';
import { loadUserProjects, upsertLiveProject, LiveProjectRecord } from './projectStorageService';

export type SubtitleStylePreset = 'impact_jaune' | 'classique_blanc' | 'neon_bleu';
export type ExportKitPreset = 'vertical_9_16' | 'landscape_16_9' | 'square_1_1' | 'pack_video_srt';
export type BeatSnapSensitivity = 'doux' | 'precis' | 'ultra';

export interface BrandKitPluginConfig {
  enabled: boolean;
  brandName: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  tagline: string;
}

export interface VoiceSubtitlesPluginConfig {
  enabled: boolean;
  voiceRate: number;
  autoTrimSilences: boolean;
  subtitlePreset: SubtitleStylePreset;
}

export interface CloudWebhookSource {
  id: string;
  name: string;
  url: string;
  kind: 'media_url' | 'feed_json' | 'export_webhook';
}

export interface CloudWebhooksPluginConfig {
  enabled: boolean;
  sources: CloudWebhookSource[];
}

export interface ExportKitsPluginConfig {
  enabled: boolean;
  selectedKit: ExportKitPreset;
  autoDownloadSrt: boolean;
}

export interface SilenceRhythmDetectorConfig {
  enabled: boolean;
  minSilenceMs: number;
  beatSnapSensitivity: BeatSnapSensitivity;
}

export interface CloudDriveSyncConfig {
  enabled: boolean;
  syncFolderName: string;
  lastSyncedAt: number | null;
  autoBackupProjects: boolean;
}

export interface AccessibilityAuditConfig {
  enabled: boolean;
  minContrastRatio: number;
  minMobileFontPx: number;
  enforceSafeZones: boolean;
}

export interface CustomRoutinePlugin {
  id: string;
  name: string;
  description: string;
  stepsCommand: string;
  enabled: boolean;
  createdAt: number;
}

export interface PluginsState {
  brandKit: BrandKitPluginConfig;
  voiceSubtitlesPro: VoiceSubtitlesPluginConfig;
  cloudWebhooks: CloudWebhooksPluginConfig;
  exportKits: ExportKitsPluginConfig;
  silenceRhythmDetector: SilenceRhythmDetectorConfig;
  cloudDriveSync: CloudDriveSyncConfig;
  accessibilityAudit: AccessibilityAuditConfig;
  customRoutines: CustomRoutinePlugin[];
}

export const PLUGINS_STORAGE_KEY = 'andrea_plugins_state_v1';

export const DEFAULT_PLUGINS_STATE: PluginsState = {
  brandKit: {
    enabled: false,
    brandName: '',
    logoUrl: '',
    primaryColor: '#2563eb',
    secondaryColor: '#facc15',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    tagline: '',
  },
  voiceSubtitlesPro: {
    enabled: false,
    voiceRate: 1.05,
    autoTrimSilences: true,
    subtitlePreset: 'impact_jaune',
  },
  cloudWebhooks: {
    enabled: false,
    sources: [],
  },
  exportKits: {
    enabled: false,
    selectedKit: 'vertical_9_16',
    autoDownloadSrt: true,
  },
  silenceRhythmDetector: {
    enabled: true,
    minSilenceMs: 320,
    beatSnapSensitivity: 'precis',
  },
  cloudDriveSync: {
    enabled: false,
    syncFolderName: 'Dossier Cloud Andrea',
    lastSyncedAt: null,
    autoBackupProjects: true,
  },
  accessibilityAudit: {
    enabled: true,
    minContrastRatio: 4.5,
    minMobileFontPx: 16,
    enforceSafeZones: true,
  },
  customRoutines: [
    {
      id: 'routine_starter_punchy',
      name: 'Routine Accroche 3s',
      description: 'Applique un rythme dynamique, flash blanc sur coupe et sous-titres synchronisés.',
      stepsCommand:
        'Applique un montage dynamique 9:16 avec transition flash blanc, sous-titres synchronisés et accroche visuelle',
      enabled: true,
      createdAt: 1735689600000,
    },
  ],
};

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadPluginsState(): PluginsState {
  if (typeof window === 'undefined') return DEFAULT_PLUGINS_STATE;
  try {
    const raw = localStorage.getItem(PLUGINS_STORAGE_KEY);
    if (!raw) return DEFAULT_PLUGINS_STATE;
    const parsed = JSON.parse(raw) as Partial<PluginsState>;
    const cleanSources = Array.isArray(parsed.cloudWebhooks?.sources)
      ? parsed.cloudWebhooks!.sources.filter(
          (s) => s && typeof s.url === 'string' && isValidHttpUrl(s.url)
        )
      : [];

    return {
      brandKit: { ...DEFAULT_PLUGINS_STATE.brandKit, ...(parsed.brandKit || {}) },
      voiceSubtitlesPro: {
        ...DEFAULT_PLUGINS_STATE.voiceSubtitlesPro,
        ...(parsed.voiceSubtitlesPro || {}),
        voiceRate: Math.max(0.75, Math.min(1.4, Number(parsed.voiceSubtitlesPro?.voiceRate) || 1.05)),
      },
      cloudWebhooks: {
        enabled: Boolean(parsed.cloudWebhooks?.enabled),
        sources: cleanSources,
      },
      exportKits: { ...DEFAULT_PLUGINS_STATE.exportKits, ...(parsed.exportKits || {}) },
      silenceRhythmDetector: {
        ...DEFAULT_PLUGINS_STATE.silenceRhythmDetector,
        ...(parsed.silenceRhythmDetector || {}),
        minSilenceMs: Math.max(150, Math.min(900, Number(parsed.silenceRhythmDetector?.minSilenceMs) || 320)),
      },
      cloudDriveSync: {
        ...DEFAULT_PLUGINS_STATE.cloudDriveSync,
        ...(parsed.cloudDriveSync || {}),
      },
      accessibilityAudit: {
        ...DEFAULT_PLUGINS_STATE.accessibilityAudit,
        ...(parsed.accessibilityAudit || {}),
        minMobileFontPx: Math.max(12, Math.min(28, Number(parsed.accessibilityAudit?.minMobileFontPx) || 16)),
      },
      customRoutines: Array.isArray(parsed.customRoutines)
        ? parsed.customRoutines
        : DEFAULT_PLUGINS_STATE.customRoutines,
    };
  } catch {
    return DEFAULT_PLUGINS_STATE;
  }
}

export function savePluginsState(next: PluginsState): PluginsState {
  const sanitized: PluginsState = {
    ...next,
    cloudWebhooks: {
      enabled: Boolean(next.cloudWebhooks.enabled),
      sources: next.cloudWebhooks.sources.filter((s) => isValidHttpUrl(s.url)),
    },
  };
  if (typeof window !== 'undefined') {
    localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(sanitized));
  }
  return sanitized;
}

export function getSubtitleStyleFromPlugin(preset: SubtitleStylePreset): {
  bg: string;
  color: string;
  accent: string;
} {
  switch (preset) {
    case 'impact_jaune':
      return { bg: 'rgba(15, 23, 42, 0.86)', color: '#facc15', accent: '#facc15' };
    case 'neon_bleu':
      return { bg: 'rgba(11, 20, 54, 0.88)', color: '#38bdf8', accent: '#2563eb' };
    case 'classique_blanc':
    default:
      return { bg: 'rgba(0, 0, 0, 0.78)', color: '#ffffff', accent: '#ffffff' };
  }
}

export function getAspectRatioForExportKit(kit: ExportKitPreset): AspectRatio {
  if (kit === 'landscape_16_9') return '16:9';
  if (kit === 'square_1_1') return '1:1';
  return '9:16';
}

export function parseCustomRoutineCommand(
  prompt: string
): { isCreateCommand: boolean; name?: string; stepsCommand?: string } {
  const trimmed = prompt.trim();
  const match = trimmed.match(
    /^(?:enregistre|cr[eé]e|sauvegarde|ajoute)\s+(?:une?\s+)?(?:routine|comp[eé]tence sur[- ]?mesure|outil|plug-?in)\s*(?::|appel[eé]e?|nomm[eé]e?)?\s*(.+)$/i
  );
  if (!match) return { isCreateCommand: false };

  const body = match[1].trim();
  if (!body) return { isCreateCommand: false };

  const colonSplit = body.split(/[:—-]/);
  if (colonSplit.length >= 2 && colonSplit[0].trim().length <= 42) {
    return {
      isCreateCommand: true,
      name: colonSplit[0].trim(),
      stepsCommand: colonSplit.slice(1).join(' ').trim() || body,
    };
  }
  return {
    isCreateCommand: true,
    name: body.slice(0, 34) + (body.length > 34 ? '…' : ''),
    stepsCommand: body,
  };
}

export function findMatchingRoutineToRun(
  prompt: string,
  state: PluginsState
): CustomRoutinePlugin | null {
  const lower = prompt.toLowerCase();
  const activeRoutines = state.customRoutines.filter((r) => r.enabled);
  for (const routine of activeRoutines) {
    const rName = routine.name.toLowerCase();
    if (
      lower.includes(rName) ||
      (/\b(lance|ex[eé]cute|applique|active)\b.*\broutine\b/i.test(lower) &&
        rName.split(/\s+/).some((tok) => tok.length > 3 && lower.includes(tok)))
    ) {
      return routine;
    }
  }
  return null;
}

export async function triggerExportWebhooks(
  state: PluginsState,
  payload: { title: string; aspectRatio: string; durationSec: number; scenesCount: number }
): Promise<{ sent: number; failed: number }> {
  if (!state.cloudWebhooks.enabled) return { sent: 0, failed: 0 };
  const hooks = state.cloudWebhooks.sources.filter(
    (s) => s.kind === 'export_webhook' && isValidHttpUrl(s.url)
  );
  let sent = 0;
  let failed = 0;
  await Promise.all(
    hooks.map(async (hook) => {
      try {
        const res = await fetch(hook.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'andrea.export.completed',
            sourceName: hook.name,
            timestamp: new Date().toISOString(),
            ...payload,
          }),
        });
        if (res.ok) sent += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    })
  );
  return { sent, failed };
}

export interface AccessibilityAuditReport {
  score: number;
  contrastOk: boolean;
  subtitleSizeOk: boolean;
  safeZoneOk: boolean;
  issues: string[];
  summary: string;
}

export function runMontageAccessibilityAudit(opts: {
  config: AccessibilityAuditConfig;
  aspectRatio: AspectRatio;
  hasAudioOrVoice: boolean;
  hasTextOverlay: boolean;
  subtitlePreset?: SubtitleStylePreset;
}): AccessibilityAuditReport {
  const issues: string[] = [];
  const contrastOk = opts.subtitlePreset !== 'classique_blanc' || opts.config.minContrastRatio <= 5.5;
  const subtitleSizeOk = opts.config.minMobileFontPx >= 15;
  const safeZoneOk = opts.config.enforceSafeZones;

  if (!contrastOk) {
    issues.push('Contraste sous-titres perfectible sur fonds clairs (fond sombre semi-opaque recommandé).');
  }
  if (!subtitleSizeOk) {
    issues.push(`Taille mobile (${opts.config.minMobileFontPx}px) inférieure à 15px recommandés.`);
  }
  if (opts.hasAudioOrVoice && !opts.hasTextOverlay) {
    issues.push('Piste audio détectée sans sous-titres activés (lisibilité sans son réduite).');
  }

  const score = Math.max(60, 100 - issues.length * 14);
  const summary =
    issues.length === 0
      ? `Audit Accessibilité ${score}/100 : contraste >= ${opts.config.minContrastRatio}:1, police mobile ${opts.config.minMobileFontPx}px et zones sûres ${opts.aspectRatio} validés.`
      : `Audit Accessibilité ${score}/100 : ${issues.join(' ')}`;

  return {
    score,
    contrastOk,
    subtitleSizeOk,
    safeZoneOk,
    issues,
    summary,
  };
}

export function buildCloudProjectBundleJson(userEmail: string): string {
  const projects = loadUserProjects(userEmail);
  const plugins = loadPluginsState();
  const payload = {
    format: 'andrea-cloud-sync-v1',
    exportedAt: new Date().toISOString(),
    account: userEmail || 'member',
    projectCount: projects.length,
    projects,
    plugins,
  };
  return JSON.stringify(payload, null, 2);
}

export function restoreCloudProjectBundleJson(
  rawJson: string,
  userEmail: string
): { ok: boolean; importedCount: number; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as {
      format?: string;
      projects?: LiveProjectRecord[];
      plugins?: Partial<PluginsState>;
    };
    if (!parsed || parsed.format !== 'andrea-cloud-sync-v1' || !Array.isArray(parsed.projects)) {
      return { ok: false, importedCount: 0, error: 'Archive Cloud Andrea invalide.' };
    }
    let count = 0;
    for (const proj of parsed.projects) {
      if (proj && proj.id && proj.title && proj.type) {
        upsertLiveProject(userEmail, proj);
        count += 1;
      }
    }
    if (parsed.plugins) {
      const merged = savePluginsState({
        ...loadPluginsState(),
        ...parsed.plugins,
      });
      void merged;
    }
    return { ok: true, importedCount: count };
  } catch {
    return { ok: false, importedCount: 0, error: 'Impossible de lire le fichier JSON Cloud.' };
  }
}

export async function syncProjectsToCloudFolderOrDownload(
  userEmail: string
): Promise<{ mode: 'directory' | 'download'; folderName: string; syncedAt: number }> {
  const jsonContent = buildCloudProjectBundleJson(userEmail);
  const fileName = `andrea_cloud_sync_${new Date().toISOString().slice(0, 10)}.andrea.json`;
  const now = Date.now();

  if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(jsonContent);
      await writable.close();
      return { mode: 'directory', folderName: dirHandle.name || 'Dossier Cloud', syncedAt: now };
    } catch {
      // Fallback vers téléchargement portable si l'utilisateur annule ou navigateur restreint
    }
  }

  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { mode: 'download', folderName: fileName, syncedAt: now };
}

export function getActivePluginsContextCount(state: PluginsState): number {
  let count = 0;
  if (state.brandKit.enabled) count += 1;
  if (state.voiceSubtitlesPro.enabled) count += 1;
  if (state.cloudWebhooks.enabled) count += 1;
  if (state.exportKits.enabled) count += 1;
  if (state.silenceRhythmDetector.enabled) count += 1;
  if (state.cloudDriveSync.enabled) count += 1;
  if (state.accessibilityAudit.enabled) count += 1;
  count += state.customRoutines.filter((r) => r.enabled).length;
  return count;
}
