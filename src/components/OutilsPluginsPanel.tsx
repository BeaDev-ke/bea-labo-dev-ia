import React, { useRef, useState } from 'react';
import {
  Activity,
  Check,
  Cloud,
  Download,
  Eye,
  Film,
  Globe,
  Link2,
  Mic,
  Palette,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BeatSnapSensitivity,
  CloudWebhookSource,
  ExportKitPreset,
  PluginsState,
  SubtitleStylePreset,
  isValidHttpUrl,
  restoreCloudProjectBundleJson,
  savePluginsState,
  syncProjectsToCloudFolderOrDownload,
} from '../services/pluginsService';
import { ToolConnectorIllustration } from './ToolConnectorIllustration';

interface OutilsPluginsPanelProps {
  pluginsState: PluginsState;
  onChangePlugins: (next: PluginsState) => void;
  userEmail?: string;
  deferSave?: boolean;
  onRunRoutine?: (stepsCommand: string, routineName: string) => void;
  onImportMediaFromUrl?: (url: string, title: string) => void;
  onAfterDone?: () => void;
}

const BRAND_FONTS = [
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'Bricolage Grotesque', value: "'Bricolage Grotesque', sans-serif" },
  { label: 'Manrope', value: "'Manrope', sans-serif" },
  { label: 'Impact Cinéma', value: 'Impact, Charcoal, sans-serif' },
  { label: 'Playfair Display', value: "'Playfair Display', Georgia, serif" },
];

export const OutilsPluginsPanel: React.FC<OutilsPluginsPanelProps> = ({
  pluginsState,
  onChangePlugins,
  userEmail = '',
  deferSave = false,
  onRunRoutine,
  onImportMediaFromUrl,
  onAfterDone,
}) => {
  const [subTab, setSubTab] = useState<'connectors' | 'routines'>('connectors');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceKind, setSourceKind] = useState<CloudWebhookSource['kind']>('media_url');
  const [sourceError, setSourceError] = useState<string | null>(null);

  const [cloudStatusMsg, setCloudStatusMsg] = useState<string | null>(null);
  const [routineName, setRoutineName] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');
  const [routineSteps, setRoutineSteps] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const cloudRestoreInputRef = useRef<HTMLInputElement>(null);

  const commit = (next: PluginsState) => {
    if (deferSave) {
      onChangePlugins(next);
      return;
    }
    const saved = savePluginsState(next);
    onChangePlugins(saved);
  };

  const handleUploadBrandLogo = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        commit({
          ...pluginsState,
          brandKit: { ...pluginsState.brandKit, enabled: true, logoUrl: reader.result },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCloudSource = (e: React.FormEvent) => {
    e.preventDefault();
    setSourceError(null);
    const cleanUrl = sourceUrl.trim();
    if (!isValidHttpUrl(cleanUrl)) {
      setSourceError('Saisissez une URL valide commençant par https:// ou http://.');
      return;
    }
    const newSource: CloudWebhookSource = {
      id: `src_${Date.now()}`,
      name: sourceName.trim() || new URL(cleanUrl).hostname,
      url: cleanUrl,
      kind: sourceKind,
    };
    commit({
      ...pluginsState,
      cloudWebhooks: {
        enabled: true,
        sources: [newSource, ...pluginsState.cloudWebhooks.sources],
      },
    });
    setSourceName('');
    setSourceUrl('');
  };

  const handleCreateRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineName.trim() || !routineSteps.trim()) return;
    const created = {
      id: `routine_${Date.now()}`,
      name: routineName.trim(),
      description: routineDesc.trim() || routineSteps.trim().slice(0, 90),
      stepsCommand: routineSteps.trim(),
      enabled: true,
      createdAt: Date.now(),
    };
    commit({
      ...pluginsState,
      customRoutines: [created, ...pluginsState.customRoutines],
    });
    setRoutineName('');
    setRoutineDesc('');
    setRoutineSteps('');
  };

  const handleRunCloudSync = async () => {
    const res = await syncProjectsToCloudFolderOrDownload(userEmail);
    commit({
      ...pluginsState,
      cloudDriveSync: {
        ...pluginsState.cloudDriveSync,
        enabled: true,
        syncFolderName: res.folderName,
        lastSyncedAt: res.syncedAt,
      },
    });
    setCloudStatusMsg(
      res.mode === 'directory'
        ? `Synchronisé dans le dossier « ${res.folderName} ».`
        : `Archive Cloud exportée (${res.folderName}).`
    );
  };

  const handleRestoreCloudFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = restoreCloudProjectBundleJson(reader.result, userEmail);
        if (res.ok) {
          setCloudStatusMsg(`${res.importedCount} projet(s) restauré(s) depuis votre sauvegarde Cloud.`);
        } else {
          setCloudStatusMsg(res.error || 'Archive incompatible.');
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--andrea-border)]">
        <div>
          <h3 className="text-sm font-extrabold text-[var(--andrea-text)]">
            Outils &amp; Connecteurs Andrea
          </h3>
          <p className="text-[11px] text-[var(--andrea-text-sec)]">
            Activez les 7 outils intelligents appliqués automatiquement dans vos montages et discussions.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] rounded-xl p-1">
          <button
            type="button"
            onClick={() => setSubTab('connectors')}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              subTab === 'connectors'
                ? 'andrea-cta'
                : 'text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
            }`}
          >
            Outils intégrés (7)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('routines')}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              subTab === 'routines'
                ? 'andrea-cta'
                : 'text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
            }`}
          >
            Routines sur-mesure ({pluginsState.customRoutines.length})
          </button>
        </div>
      </div>

      {subTab === 'connectors' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {/* Outil 1 : Détecteur de silences & rythme */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 shadow-sm">
            <ToolConnectorIllustration kind="silenceRhythmDetector" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Détecteur de silences &amp; rythme</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Coupe les blancs morts et cale les changements de plan sur la pulsation musicale
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    silenceRhythmDetector: {
                      ...pluginsState.silenceRhythmDetector,
                      enabled: !pluginsState.silenceRhythmDetector.enabled,
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.silenceRhythmDetector.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.silenceRhythmDetector.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                  <span>Seuil de silence coupé</span>
                  <span className="font-mono text-[var(--andrea-accent)] tabular-nums">
                    {pluginsState.silenceRhythmDetector.minSilenceMs} ms
                  </span>
                </span>
                <input
                  type="range"
                  min={150}
                  max={850}
                  step={30}
                  value={pluginsState.silenceRhythmDetector.minSilenceMs}
                  onChange={(e) =>
                    commit({
                      ...pluginsState,
                      silenceRhythmDetector: {
                        ...pluginsState.silenceRhythmDetector,
                        minSilenceMs: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'doux', label: 'Calage Doux' },
                    { id: 'precis', label: 'Beat Précis' },
                    { id: 'ultra', label: 'Ultra Nerveux' },
                  ] as Array<{ id: BeatSnapSensitivity; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      commit({
                        ...pluginsState,
                        silenceRhythmDetector: {
                          ...pluginsState.silenceRhythmDetector,
                          beatSnapSensitivity: mode.id,
                        },
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg font-bold border cursor-pointer whitespace-nowrap ${
                      pluginsState.silenceRhythmDetector.beatSnapSensitivity === mode.id
                        ? 'andrea-cta border-[var(--andrea-cta-bg)]'
                        : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Outil 2 : Synchronisation Cloud & Drive */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 shadow-sm">
            <ToolConnectorIllustration kind="cloudDriveSync" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Synchronisation Cloud &amp; Drive</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Sauvegardez et restaurez vos projets vers un dossier Drive / Cloud synchronisé
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    cloudDriveSync: {
                      ...pluginsState.cloudDriveSync,
                      enabled: !pluginsState.cloudDriveSync.enabled,
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.cloudDriveSync.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.cloudDriveSync.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[11px]">
                <span className="text-[var(--andrea-text-sec)] truncate">
                  Destination : <strong className="text-[var(--andrea-text)]">{pluginsState.cloudDriveSync.syncFolderName}</strong>
                </span>
                {pluginsState.cloudDriveSync.lastSyncedAt && (
                  <span className="text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)] font-mono tabular-nums shrink-0">
                    {new Date(pluginsState.cloudDriveSync.lastSyncedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleRunCloudSync()}
                  className="px-3 py-1.5 rounded-lg andrea-cta font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Synchroniser vers Cloud / Drive</span>
                </button>
                <input
                  ref={cloudRestoreInputRef}
                  type="file"
                  accept=".json,.andrea.json"
                  className="hidden"
                  onChange={(e) => {
                    handleRestoreCloudFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => cloudRestoreInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                  <span>Importer sauvegarde</span>
                </button>
              </div>
              {cloudStatusMsg && (
                <div className="text-[11px] text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)] font-medium">{cloudStatusMsg}</div>
              )}
            </div>
          </div>

          {/* Outil 3 : Audit Accessibilité & Lisibilité */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 shadow-sm">
            <ToolConnectorIllustration kind="accessibilityAudit" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Audit Accessibilité &amp; Lisibilité</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Contrôle le contraste des textes, la taille mobile et les zones sûres avant export
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    accessibilityAudit: {
                      ...pluginsState.accessibilityAudit,
                      enabled: !pluginsState.accessibilityAudit.enabled,
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.accessibilityAudit.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.accessibilityAudit.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                  <span>Taille minimale sous-titres mobiles</span>
                  <span className="font-mono text-[var(--andrea-accent)] tabular-nums">
                    {pluginsState.accessibilityAudit.minMobileFontPx} px
                  </span>
                </span>
                <input
                  type="range"
                  min={13}
                  max={24}
                  step={1}
                  value={pluginsState.accessibilityAudit.minMobileFontPx}
                  onChange={(e) =>
                    commit({
                      ...pluginsState,
                      accessibilityAudit: {
                        ...pluginsState.accessibilityAudit,
                        minMobileFontPx: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] cursor-pointer">
                <span className="text-[var(--andrea-text)]">Vérifier les marges de sécurité 9:16 avant rendu</span>
                <input
                  type="checkbox"
                  checked={pluginsState.accessibilityAudit.enforceSafeZones}
                  onChange={(e) =>
                    commit({
                      ...pluginsState,
                      accessibilityAudit: {
                        ...pluginsState.accessibilityAudit,
                        enforceSafeZones: e.target.checked,
                      },
                    })
                  }
                  className="w-4 h-4 accent-[var(--andrea-accent)] cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Outil 4 : Charte & Identité de marque */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 shadow-sm">
            <ToolConnectorIllustration kind="brandKit" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Charte &amp; Identité de marque</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Couleurs, logo et police appliqués aux montages et visuels
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    brandKit: { ...pluginsState.brandKit, enabled: !pluginsState.brandKit.enabled },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.brandKit.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.brandKit.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={pluginsState.brandKit.brandName}
                onChange={(e) =>
                  commit({
                    ...pluginsState,
                    brandKit: { ...pluginsState.brandKit, brandName: e.target.value },
                  })
                }
                placeholder="Nom de votre marque / signature (optionnel)"
                className="w-full rounded-lg andrea-input px-2.5 py-1.5"
              />

              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-between gap-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] px-2.5 py-1.5">
                  <span className="text-[var(--andrea-text-sec)]">Primaire</span>
                  <input
                    type="color"
                    value={pluginsState.brandKit.primaryColor}
                    onChange={(e) =>
                      commit({
                        ...pluginsState,
                        brandKit: { ...pluginsState.brandKit, primaryColor: e.target.value },
                      })
                    }
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] px-2.5 py-1.5">
                  <span className="text-[var(--andrea-text-sec)]">Secondaire</span>
                  <input
                    type="color"
                    value={pluginsState.brandKit.secondaryColor}
                    onChange={(e) =>
                      commit({
                        ...pluginsState,
                        brandKit: { ...pluginsState.brandKit, secondaryColor: e.target.value },
                      })
                    }
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={pluginsState.brandKit.fontFamily}
                  onChange={(e) =>
                    commit({
                      ...pluginsState,
                      brandKit: { ...pluginsState.brandKit, fontFamily: e.target.value },
                    })
                  }
                  className="flex-1 min-w-[140px] rounded-lg andrea-input px-2.5 py-1.5"
                >
                  {BRAND_FONTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadBrandLogo(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{pluginsState.brandKit.logoUrl ? 'Logo OK' : 'Logo'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Outil 5 : Voix & Sous-titres Pro */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 shadow-sm">
            <ToolConnectorIllustration kind="voiceSubtitlesPro" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Voix &amp; Sous-titres Pro</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Style visuel des sous-titres et cadence vocale automatique
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    voiceSubtitlesPro: {
                      ...pluginsState.voiceSubtitlesPro,
                      enabled: !pluginsState.voiceSubtitlesPro.enabled,
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.voiceSubtitlesPro.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.voiceSubtitlesPro.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'impact_jaune', label: 'Impact Jaune' },
                    { id: 'classique_blanc', label: 'Classique' },
                    { id: 'neon_bleu', label: 'Néon Bleu' },
                  ] as Array<{ id: SubtitleStylePreset; label: string }>
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      commit({
                        ...pluginsState,
                        voiceSubtitlesPro: {
                          ...pluginsState.voiceSubtitlesPro,
                          subtitlePreset: st.id,
                        },
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg font-bold border cursor-pointer whitespace-nowrap ${
                      pluginsState.voiceSubtitlesPro.subtitlePreset === st.id
                        ? 'andrea-cta border-[var(--andrea-cta-bg)]'
                        : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                  <span>Vitesse de diction</span>
                  <span className="font-mono text-[var(--andrea-accent)] tabular-nums">
                    {pluginsState.voiceSubtitlesPro.voiceRate.toFixed(2)}x
                  </span>
                </span>
                <input
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  value={pluginsState.voiceSubtitlesPro.voiceRate}
                  onChange={(e) =>
                    commit({
                      ...pluginsState,
                      voiceSubtitlesPro: {
                        ...pluginsState.voiceSubtitlesPro,
                        voiceRate: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Outil 6 : Kits d'Export Multi-formats */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 shadow-sm">
            <ToolConnectorIllustration kind="exportKits" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Kits d’Export Multi-formats</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Pré-règle le ratio et le téléchargement automatique des sous-titres (.srt)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    exportKits: {
                      ...pluginsState.exportKits,
                      enabled: !pluginsState.exportKits.enabled,
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.exportKits.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.exportKits.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'vertical_9_16', label: '9:16 Vertical' },
                  { id: 'landscape_16_9', label: '16:9 Paysage' },
                  { id: 'square_1_1', label: '1:1 Carré' },
                  { id: 'pack_video_srt', label: 'Pack Vidéo + SRT' },
                ] as Array<{ id: ExportKitPreset; label: string }>
              ).map((kit) => (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() =>
                    commit({
                      ...pluginsState,
                      exportKits: {
                        ...pluginsState.exportKits,
                        enabled: true,
                        selectedKit: kit.id,
                        autoDownloadSrt:
                          kit.id === 'pack_video_srt' ? true : pluginsState.exportKits.autoDownloadSrt,
                      },
                    })
                  }
                  className={`py-2 px-2.5 rounded-lg font-bold border text-left flex items-center justify-between cursor-pointer ${
                    pluginsState.exportKits.selectedKit === kit.id
                      ? 'andrea-cta border-[var(--andrea-cta-bg)]'
                      : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                  }`}
                >
                  <span>{kit.label}</span>
                  {pluginsState.exportKits.selectedKit === kit.id && (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Outil 7 : Flux Web & Webhooks HTTPS */}
          <div className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-3 lg:col-span-2 shadow-sm">
            <ToolConnectorIllustration kind="cloudWebhooks" pluginsState={pluginsState} />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <div>
                  <div className="font-extrabold text-[var(--andrea-text)]">Flux Web &amp; Webhooks HTTPS</div>
                  <div className="text-[11px] text-[var(--andrea-text-sec)]">
                    Import rapide depuis un lien média HTTPS ou notification webhook à l’export
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  commit({
                    ...pluginsState,
                    cloudWebhooks: {
                      ...pluginsState.cloudWebhooks,
                      enabled: !pluginsState.cloudWebhooks.enabled,
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap shrink-0 border ${
                  pluginsState.cloudWebhooks.enabled
                    ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-border-strong)] text-[#F5F1EB]'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-hover)]'
                }`}
              >
                {pluginsState.cloudWebhooks.enabled ? 'Activé' : 'Activer'}
              </button>
            </div>

            <form onSubmit={handleAddCloudSource} className="grid grid-cols-1 md:grid-cols-12 gap-2">
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="Nom (ex : Banque Visuels)"
                className="md:col-span-3 rounded-lg andrea-input px-2.5 py-1.5"
              />
              <select
                value={sourceKind}
                onChange={(e) => setSourceKind(e.target.value as CloudWebhookSource['kind'])}
                className="md:col-span-3 rounded-lg andrea-input px-2 py-1.5"
              >
                <option value="media_url">Lien Média (Image/Vidéo)</option>
                <option value="export_webhook">Webhook Export (POST)</option>
                <option value="feed_json">Flux JSON / Données</option>
              </select>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://exemple.com/media.png ou webhook..."
                className="md:col-span-4 rounded-lg andrea-input px-2.5 py-1.5"
              />
              <button
                type="submit"
                className="md:col-span-2 px-3 py-1.5 rounded-lg andrea-cta font-bold cursor-pointer whitespace-nowrap"
              >
                Connecter
              </button>
            </form>
            {sourceError && <div className="text-[11px] text-[var(--andrea-text)] dark:text-[var(--andrea-text)] font-medium">{sourceError}</div>}

            {pluginsState.cloudWebhooks.sources.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto bea-scroll">
                {pluginsState.cloudWebhooks.sources.map((src) => (
                  <div
                    key={src.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--andrea-text)] truncate flex items-center gap-1.5">
                        <Link2 className="w-3 h-3 text-[var(--andrea-accent)] shrink-0" />
                        <span className="truncate">{src.name}</span>
                      </div>
                      <div className="text-[10px] text-[var(--andrea-text-sec)] truncate">{src.url}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {src.kind === 'media_url' && onImportMediaFromUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            onImportMediaFromUrl(src.url, src.name);
                            onAfterDone?.();
                          }}
                          className="px-2 py-1 rounded bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Importer
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          commit({
                            ...pluginsState,
                            cloudWebhooks: {
                              ...pluginsState.cloudWebhooks,
                              sources: pluginsState.cloudWebhooks.sources.filter((s) => s.id !== src.id),
                            },
                          })
                        }
                        className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateRoutine}
            className="rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-4 space-y-2.5 shadow-sm"
          >
            <ToolConnectorIllustration kind="customRoutines" pluginsState={pluginsState} />
            <div className="font-extrabold text-[var(--andrea-text)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--andrea-accent)]" />
              <span>Créer une compétence sur-mesure (Routine Andrea)</span>
            </div>
            <p className="text-[11px] text-[var(--andrea-text-sec)]">
              Vous pouvez aussi dire directement dans le chat : « Enregistre une routine Nom : tes étapes... ».
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={routineName}
                onChange={(e) => setRoutineName(e.target.value)}
                placeholder="Nom (ex : Routine Intro Rapide)"
                className="rounded-lg andrea-input px-3 py-1.5"
              />
              <input
                type="text"
                value={routineDesc}
                onChange={(e) => setRoutineDesc(e.target.value)}
                placeholder="Résumé court (optionnel)"
                className="rounded-lg andrea-input px-3 py-1.5"
              />
            </div>

            <textarea
              required
              rows={2}
              value={routineSteps}
              onChange={(e) => setRoutineSteps(e.target.value)}
              placeholder="Instruction exécutée par Andrea (ex : Applique une transition flash blanc, ajoute des sous-titres et cale une musique de 10s à 32s)"
              className="w-full rounded-lg andrea-input px-3 py-2"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg andrea-cta font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enregistrer la routine</span>
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {pluginsState.customRoutines.map((routine) => (
              <div
                key={routine.id}
                className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-[var(--andrea-text)] flex items-center gap-2">
                    <span>{routine.name}</span>
                    <span className="text-[10px] font-semibold text-[var(--andrea-accent)]">
                      {routine.enabled ? 'Active' : 'En pause'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--andrea-text-sec)]">{routine.description}</p>
                  <p className="text-[10px] text-[var(--andrea-text-sec)] font-mono truncate">
                    {routine.stepsCommand}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onRunRoutine && (
                    <button
                      type="button"
                      onClick={() => {
                        onRunRoutine(routine.stepsCommand, routine.name);
                        onAfterDone?.();
                      }}
                      className="px-3 py-1.5 rounded-lg andrea-cta font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Lancer</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      commit({
                        ...pluginsState,
                        customRoutines: pluginsState.customRoutines.map((r) =>
                          r.id === routine.id ? { ...r, enabled: !r.enabled } : r
                        ),
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {routine.enabled ? 'Mettre en pause' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      commit({
                        ...pluginsState,
                        customRoutines: pluginsState.customRoutines.filter((r) => r.id !== routine.id),
                      })
                    }
                    aria-label={`Supprimer ${routine.name}`}
                    className="p-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-soft)] dark:hover:bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
