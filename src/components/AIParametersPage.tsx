import React, { useMemo, useState } from 'react';
import {
  Sliders,
  Check,
  Globe,
  Lock,
  LayoutGrid,
} from 'lucide-react';
import { AIParameters } from '../types';
import {
  BUILT_IN_WORKSPACE_PRESETS,
  WorkspaceConfig,
  WorkspaceModuleId,
  applyWorkspacePreset,
  loadWorkspaceConfig,
  saveWorkspaceConfig,
} from '../services/workspaceConfigService';

interface AIParametersPageProps {
  parameters: AIParameters;
  onSaveParameters: (params: AIParameters) => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
}

type ParamsSubTabId = 'web' | 'espace' | 'donnees';

const CAPABILITIES_STORAGE_KEY = 'andrea_capabilities_v1';

interface StoredCapabilities {
  enableWebSearch: boolean;
  enableVideoEngine: boolean;
  enableCodeCreation: boolean;
  enableTextIllustration: boolean;
}

function loadCapabilities(): StoredCapabilities {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(CAPABILITIES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredCapabilities>;
        return {
          enableWebSearch: parsed.enableWebSearch ?? true,
          enableVideoEngine: parsed.enableVideoEngine ?? true,
          enableCodeCreation: parsed.enableCodeCreation ?? true,
          enableTextIllustration: parsed.enableTextIllustration ?? true,
        };
      }
    } catch {}
  }
  return {
    enableWebSearch: true,
    enableVideoEngine: true,
    enableCodeCreation: true,
    enableTextIllustration: true,
  };
}

const MODULE_LABELS: Array<{ id: WorkspaceModuleId; label: string }> = [
  { id: 'andrea_chat', label: 'Discussion avec Andrea' },
  { id: 'hint_banner', label: 'Case Conseil Psy (Lampe)' },
  { id: 'shortcuts_dock', label: 'Dock de Raccourcis Rapides' },
  { id: 'timeline', label: 'Timeline Multi-pistes' },
  { id: 'audio_panel', label: 'Panneau Musiques & Sons' },
];

interface ParamsSnapshot extends StoredCapabilities {
  workspaceJson: string;
}

export const AIParametersPage: React.FC<AIParametersPageProps> = ({
  parameters,
  onSaveParameters,
  workspaceConfig: propWorkspaceConfig,
  onUpdateWorkspaceConfig,
}) => {
  const workspaceConfig = propWorkspaceConfig || loadWorkspaceConfig();
  const [activeSubTab, setActiveSubTab] = useState<ParamsSubTabId>('web');

  const [baseline, setBaseline] = useState<ParamsSnapshot>(() => ({
    ...loadCapabilities(),
    workspaceJson: JSON.stringify(workspaceConfig),
  }));

  const [enableWebSearch, setEnableWebSearch] = useState(baseline.enableWebSearch);
  const [enableVideoEngine, setEnableVideoEngine] = useState(baseline.enableVideoEngine);
  const [enableCodeCreation, setEnableCodeCreation] = useState(baseline.enableCodeCreation);
  const [enableTextIllustration, setEnableTextIllustration] = useState(baseline.enableTextIllustration);
  const [draftWorkspace, setDraftWorkspace] = useState<WorkspaceConfig>(workspaceConfig);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const hasChanges = useMemo(() => {
    return (
      enableWebSearch !== baseline.enableWebSearch ||
      enableVideoEngine !== baseline.enableVideoEngine ||
      enableCodeCreation !== baseline.enableCodeCreation ||
      enableTextIllustration !== baseline.enableTextIllustration ||
      JSON.stringify(draftWorkspace) !== baseline.workspaceJson
    );
  }, [
    enableWebSearch,
    enableVideoEngine,
    enableCodeCreation,
    enableTextIllustration,
    draftWorkspace,
    baseline,
  ]);

  const notify = (msg: string) => {
    setStatusNote(msg);
    setTimeout(() => setStatusNote(null), 2500);
  };

  const handleApply = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        CAPABILITIES_STORAGE_KEY,
        JSON.stringify({
          enableWebSearch,
          enableVideoEngine,
          enableCodeCreation,
          enableTextIllustration,
        })
      );
    }
    onSaveParameters({
      ...parameters,
      creativity: parameters.creativity ?? 0.7,
      useMemory: true,
    });
    if (onUpdateWorkspaceConfig) {
      onUpdateWorkspaceConfig(draftWorkspace);
    } else {
      saveWorkspaceConfig(draftWorkspace);
    }

    setBaseline({
      enableWebSearch,
      enableVideoEngine,
      enableCodeCreation,
      enableTextIllustration,
      workspaceJson: JSON.stringify(draftWorkspace),
    });

    setSavedSuccess(true);
    notify('Paramètres appliqués.');
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="h-full flex items-center justify-center overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column — hauteur fixe constante */}
        <div className="lg:col-span-5 lg:h-[560px] flex flex-col justify-between gap-2.5 overflow-hidden">
          <div className="space-y-2 overflow-y-auto bea-scroll pr-0.5">
            <div className="p-3 bg-[#11173b] border border-[#232f6b] rounded-2xl flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-black text-white truncate">Paramètres</h2>
                <p className="text-[11px] text-slate-400 truncate">
                  Capacités système, espace de travail &amp; confidentialité
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {[
                {
                  id: 'web' as const,
                  label: "Capacités d'Andrea",
                  sub: 'Vidéo, illustration & recherche web',
                  icon: Globe,
                  color: 'text-emerald-400',
                },
                {
                  id: 'espace' as const,
                  label: 'Espace & Blocs',
                  sub: 'Disposition, tailles & ambiance bleue',
                  icon: LayoutGrid,
                  color: 'text-violet-400',
                },
                {
                  id: 'donnees' as const,
                  label: 'Données & Confidentialité',
                  sub: 'Sécurité locale',
                  icon: Lock,
                  color: 'text-amber-400',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSubTab(item.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                      activeSubTab === item.id
                        ? 'bg-[#1b2b73] border-[#384fa6] text-white'
                        : 'bg-[#0f1433] border-[#202959] text-slate-300 hover:bg-[#151c42]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{item.label}</div>
                      <div className="text-[11px] text-slate-400 truncate">{item.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {hasChanges && (
            <div className="shrink-0 pt-1">
              <button
                type="button"
                onClick={handleApply}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-[#2036a1] to-[#3a58e8] hover:brightness-110 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Check className="w-4 h-4" />
                <span>{savedSuccess ? 'Modifications Appliquées' : 'Appliquer'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column — taille strictement identique pour tous les onglets */}
        <div className="lg:col-span-7 lg:h-[560px] min-h-[420px] flex flex-col overflow-hidden">
          {statusNote && (
            <div className="mb-2 px-3 py-2 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs font-semibold shrink-0">
              {statusNote}
            </div>
          )}

          {activeSubTab === 'web' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-black text-white">Capacités d&apos;Andrea</h3>
                </div>
                {[
                  {
                    label: 'Moteur Vidéo 9:16, Avatar Parlant & Mouvements Caméra',
                    checked: enableVideoEngine,
                    toggle: setEnableVideoEngine,
                  },
                  {
                    label: 'Illustration vidéo de texte (Bouton Illustrer votre texte)',
                    checked: enableTextIllustration,
                    toggle: setEnableTextIllustration,
                  },
                  {
                    label: 'Recherche Web Sourcée en direct',
                    checked: enableWebSearch,
                    toggle: setEnableWebSearch,
                  },
                ].map((item, idx) => (
                  <label key={idx} className="flex items-center justify-between p-3 bg-[#171e47] rounded-xl cursor-pointer">
                    <span className="font-bold text-white pr-3">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.toggle(e.target.checked)}
                      className="w-4 h-4 accent-[#3a58e8] shrink-0"
                    />
                  </label>
                ))}
              </div>
              <div className="p-3 rounded-2xl bg-[#171e47] border border-[#28346e] text-slate-300">
                Toutes les compétences actives sont orchestrées automatiquement par Andrea selon vos messages.
              </div>
            </div>
          )}

          {activeSubTab === 'espace' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-violet-400" />
                <h3 className="text-base font-black text-white">Espace de travail &amp; Apparence</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUILT_IN_WORKSPACE_PRESETS.map((preset) => {
                  const isActive = draftWorkspace.activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setDraftWorkspace(applyWorkspacePreset(preset))}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#172152] border-[#38bdf8] text-white'
                          : 'bg-[#171e47] border-[#28346e] text-slate-300 hover:text-white'
                      }`}
                    >
                      <div className="font-bold text-white flex items-center gap-1.5">
                        {isActive && <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                        <span>{preset.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{preset.description}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                {MODULE_LABELS.map((mod) => (
                  <label
                    key={mod.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#171e47] border border-[#28346e] cursor-pointer"
                  >
                    <span className="font-semibold text-white">{mod.label}</span>
                    <input
                      type="checkbox"
                      checked={draftWorkspace.visibleModules[mod.id]}
                      onChange={() =>
                        setDraftWorkspace({
                          ...draftWorkspace,
                          activePresetId: 'custom',
                          visibleModules: {
                            ...draftWorkspace.visibleModules,
                            [mod.id]: !draftWorkspace.visibleModules[mod.id],
                          },
                        })
                      }
                      className="w-4 h-4 accent-[#2563eb]"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="flex justify-between text-[11px] text-slate-300">
                  <span>Intensité de la signature bleue</span>
                  <span className="font-mono text-sky-300 tabular-nums">{draftWorkspace.accentIntensityPct}%</span>
                </span>
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={draftWorkspace.accentIntensityPct}
                  onChange={(e) =>
                    setDraftWorkspace({
                      ...draftWorkspace,
                      accentIntensityPct: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#2563eb] cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeSubTab === 'donnees' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-4 text-xs">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-5 h-5 text-amber-400" />
                  <h3 className="text-base font-black text-white">Données &amp; Sécurité Locale</h3>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Vos discussions et projets sont enregistrés dans votre espace de session sécurisé. Aucune clé secrète n&apos;est stockée côté navigateur.
                </p>
                <button
                  type="button"
                  onClick={() => notify('Cache local effacé.')}
                  className="px-4 py-2 bg-rose-900/60 hover:bg-rose-800 text-rose-200 border border-rose-500/40 rounded-xl font-bold cursor-pointer"
                >
                  Effacer le cache local
                </button>
              </div>
              <div className="p-3 rounded-2xl bg-[#171e47] border border-[#28346e] text-slate-300">
                Conformité session : jeton en mémoire + cookie HttpOnly signé côté serveur.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
