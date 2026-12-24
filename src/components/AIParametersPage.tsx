import React, { useMemo, useState } from 'react';
import {
  Sliders,
  Check,
  Globe,
  Lock,
  LayoutGrid,
  Compass,
  Box,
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
import { CHAT_MONTAGE_TEMPLATES } from '../services/chatMontageDirector';
import {
  IMAGE_MODEL_CATALOG,
  ImageModelId,
  InspectionMode3D,
  PbrFinishId,
  StudioLightingId,
  VIDEO_MODEL_CATALOG,
  VideoModelId,
  VisualSkillConfig,
  extractVisualSkillConfig,
} from '../services/andreaVisualSkills';

interface AIParametersPageProps {
  parameters: AIParameters;
  onSaveParameters: (params: AIParameters) => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
}

type ParamsSubTabId = 'reflexion' | 'media' | 'web' | 'espace' | 'donnees';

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
  smartReflection: boolean;
  behavioralMode: 'auto' | 'always' | 'off';
  defaultVideoStyleId: string;
  visualSkillsJson: string;
}

export const AIParametersPage: React.FC<AIParametersPageProps> = ({
  parameters,
  onSaveParameters,
  workspaceConfig: propWorkspaceConfig,
  onUpdateWorkspaceConfig,
}) => {
  const workspaceConfig = propWorkspaceConfig || loadWorkspaceConfig();
  const [activeSubTab, setActiveSubTab] = useState<ParamsSubTabId>('reflexion');
  const initialVisualSkills = useMemo(() => extractVisualSkillConfig(parameters), [parameters]);

  const [baseline, setBaseline] = useState<ParamsSnapshot>(() => ({
    ...loadCapabilities(),
    workspaceJson: JSON.stringify(workspaceConfig),
    smartReflection: parameters.smartReflection !== false,
    behavioralMode: parameters.behavioralMode || 'auto',
    defaultVideoStyleId: parameters.defaultVideoStyleId || CHAT_MONTAGE_TEMPLATES[0]?.id || '',
    visualSkillsJson: JSON.stringify(extractVisualSkillConfig(parameters)),
  }));

  const [smartReflection, setSmartReflection] = useState<boolean>(baseline.smartReflection);
  const [behavioralMode, setBehavioralMode] = useState<'auto' | 'always' | 'off'>(baseline.behavioralMode);
  const [defaultVideoStyleId, setDefaultVideoStyleId] = useState<string>(baseline.defaultVideoStyleId);
  const [visualSkills, setVisualSkills] = useState<VisualSkillConfig>(initialVisualSkills);
  const [enableWebSearch, setEnableWebSearch] = useState(baseline.enableWebSearch);
  const [enableVideoEngine, setEnableVideoEngine] = useState(baseline.enableVideoEngine);
  const [enableCodeCreation, setEnableCodeCreation] = useState(baseline.enableCodeCreation);
  const [enableTextIllustration, setEnableTextIllustration] = useState(baseline.enableTextIllustration);
  const [draftWorkspace, setDraftWorkspace] = useState<WorkspaceConfig>(workspaceConfig);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const visualSkillsJson = useMemo(() => JSON.stringify(visualSkills), [visualSkills]);

  const hasChanges = useMemo(() => {
    return (
      smartReflection !== baseline.smartReflection ||
      behavioralMode !== baseline.behavioralMode ||
      defaultVideoStyleId !== baseline.defaultVideoStyleId ||
      visualSkillsJson !== baseline.visualSkillsJson ||
      enableWebSearch !== baseline.enableWebSearch ||
      enableVideoEngine !== baseline.enableVideoEngine ||
      enableCodeCreation !== baseline.enableCodeCreation ||
      enableTextIllustration !== baseline.enableTextIllustration ||
      JSON.stringify(draftWorkspace) !== baseline.workspaceJson
    );
  }, [
    smartReflection,
    behavioralMode,
    defaultVideoStyleId,
    visualSkillsJson,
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
      smartReflection,
      behavioralMode,
      defaultVideoStyleId,
      ...visualSkills,
    });
    if (onUpdateWorkspaceConfig) {
      onUpdateWorkspaceConfig(draftWorkspace);
    } else {
      saveWorkspaceConfig(draftWorkspace);
    }

    setBaseline({
      smartReflection,
      behavioralMode,
      defaultVideoStyleId,
      visualSkillsJson,
      enableWebSearch,
      enableVideoEngine,
      enableCodeCreation,
      enableTextIllustration,
      workspaceJson: JSON.stringify(draftWorkspace),
    });

    setSavedSuccess(true);
    notify('Paramètres enregistrés.');
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="h-full flex items-center justify-center overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column — hauteur fixe constante */}
        <div className="lg:col-span-5 lg:h-[560px] flex flex-col justify-between gap-2.5 overflow-hidden">
          <div className="space-y-2 overflow-y-auto bea-scroll pr-0.5">
            <div className="p-3 bg-[var(--andrea-surface)] border border-[var(--andrea-border)] rounded-2xl flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-[var(--andrea-accent)] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-black text-[var(--andrea-text)] truncate">Paramètres</h2>
                <p className="text-[11px] text-[var(--andrea-text-sec)] truncate">
                  Capacités système, espace de travail &amp; confidentialité
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {[
                {
                  id: 'reflexion' as const,
                  label: 'Réflexion & Comportement',
                  sub: 'Analyse d’intention avant de répondre',
                  icon: Compass,
                },
                {
                  id: 'media' as const,
                  label: 'Image, Vidéo & 3D',
                  sub: 'Modèles IA, relief PBR & boucle d’affinage',
                  icon: Box,
                },
                {
                  id: 'web' as const,
                  label: "Capacités d'Andrea",
                  sub: 'Vidéo, illustration & recherche web',
                  icon: Globe,
                },
                {
                  id: 'espace' as const,
                  label: 'Espace & Blocs',
                  sub: 'Disposition, tailles & ambiance',
                  icon: LayoutGrid,
                },
                {
                  id: 'donnees' as const,
                  label: 'Données & Confidentialité',
                  sub: 'Sécurité locale',
                  icon: Lock,
                },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeSubTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSubTab(item.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                      isActive
                        ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] text-[var(--andrea-text)] shadow-sm'
                        : 'bg-[var(--andrea-surface)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:bg-[var(--andrea-surface-soft)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-[var(--andrea-accent)]" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--andrea-text)] truncate">{item.label}</div>
                      <div className="text-[11px] text-[var(--andrea-text-sec)] truncate">{item.sub}</div>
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
                className="andrea-cta w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Check className="w-4 h-4" />
                <span>{savedSuccess ? 'Paramètres enregistrés' : 'Sauvegarder'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column — taille strictement identique pour tous les onglets */}
        <div className="lg:col-span-7 lg:h-[560px] min-h-[420px] flex flex-col overflow-hidden">
          {statusNote && (
            <div className="mb-2 px-3 py-2 rounded-xl bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] text-xs font-semibold shrink-0">
              {statusNote}
            </div>
          )}

          {activeSubTab === 'reflexion' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[var(--andrea-accent)]" />
                <h3 className="text-base font-black text-[var(--andrea-text)]">Réflexion intelligente &amp; Comportement</h3>
              </div>

              <label className="flex items-start justify-between gap-3 p-3.5 bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] rounded-2xl cursor-pointer">
                <div className="space-y-1">
                  <div className="font-bold text-[var(--andrea-text)]">Réfléchir à l’intention avant de répondre</div>
                  <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
                    Andrea vérifie d’abord si votre message demande une création (vidéo, visuel, montage, code), une information directe ou un accompagnement comportemental.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={smartReflection}
                  onChange={(e) => setSmartReflection(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[var(--andrea-accent)] shrink-0"
                />
              </label>

              <div className="space-y-2">
                <div className="font-bold text-[var(--andrea-text)]">Utilisation des méthodes comportementales</div>
                <div className="space-y-2">
                  {[
                    {
                      id: 'auto' as const,
                      title: 'Intelligente (recommandé)',
                      desc: 'Crée directement vos vidéos, visuels ou réponses pratiques sans parler de psychologie. Utilise une méthode comportementale uniquement face à un vrai blocage ou une habitude.',
                    },
                    {
                      id: 'always' as const,
                      title: 'Accompagnement renforcé',
                      desc: 'Privilégie un éclairage comportemental ou cognitif lorsque la demande touche à vos projets ou objectifs.',
                    },
                    {
                      id: 'off' as const,
                      title: 'Directe uniquement',
                      desc: 'Répond sans jamais proposer de méthode psychologique ni de biais cognitif.',
                    },
                  ].map((opt) => {
                    const active = behavioralMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBehavioralMode(opt.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                            : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                        }`}
                      >
                        <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                          {active && <Check className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />}
                          <span>{opt.title}</span>
                        </div>
                        <p className="text-[11px] text-[var(--andrea-text-sec)] mt-1 leading-relaxed">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1.5 pt-1">
                <span className="font-bold text-[var(--andrea-text)]">Style d’animation vidéo par défaut</span>
                <select
                  value={defaultVideoStyleId}
                  onChange={(e) => setDefaultVideoStyleId(e.target.value)}
                  className="andrea-input w-full rounded-xl px-3 py-2 text-xs cursor-pointer"
                >
                  {CHAT_MONTAGE_TEMPLATES.slice(0, 18).map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[var(--andrea-text-sec)]">
                  Après chaque vidéo générée, Andrea propose aussi des modèles illustrés sous le message pour changer de style en un clic.
                </p>
              </label>
            </div>
          )}

          {activeSubTab === 'media' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] space-y-5 text-xs">
              <div className="flex items-center gap-2">
                <Box className="w-5 h-5 text-[var(--andrea-accent)]" />
                <div>
                  <h3 className="text-base font-black text-[var(--andrea-text)]">Image, Vidéo &amp; 3D</h3>
                  <p className="text-[11px] text-[var(--andrea-text-sec)]">
                    Paramètres internes appliqués aux modèles image &amp; vidéo d’Andrea.
                  </p>
                </div>
              </div>

              {/* Section 1 : Modèles IA image & vidéo */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)]">
                <div className="font-bold text-[var(--andrea-text)]">Modèles IA image &amp; vidéo</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">Modèle image prioritaire</span>
                    <select
                      value={visualSkills.imageModelPreference}
                      onChange={(e) => {
                        const nextId = e.target.value as ImageModelId;
                        const entry = IMAGE_MODEL_CATALOG.find((m) => m.id === nextId);
                        setVisualSkills((prev) => ({
                          ...prev,
                          imageModelPreference: nextId,
                          imageInferenceSteps: entry ? entry.defaultSteps : prev.imageInferenceSteps,
                        }));
                      }}
                      className="andrea-input w-full rounded-xl px-3 py-2 text-xs cursor-pointer"
                    >
                      {IMAGE_MODEL_CATALOG.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">Modèle vidéo prioritaire</span>
                    <select
                      value={visualSkills.videoModelPreference}
                      onChange={(e) => {
                        const nextId = e.target.value as VideoModelId;
                        const entry = VIDEO_MODEL_CATALOG.find((m) => m.id === nextId);
                        setVisualSkills((prev) => ({
                          ...prev,
                          videoModelPreference: nextId,
                          videoFrames: entry ? entry.defaultFrames : prev.videoFrames,
                        }));
                      }}
                      className="andrea-input w-full rounded-xl px-3 py-2 text-xs cursor-pointer"
                    >
                      {VIDEO_MODEL_CATALOG.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Étapes d’inférence image</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.imageInferenceSteps}</span>
                    </span>
                    <input
                      type="range"
                      min={4}
                      max={30}
                      step={1}
                      value={visualSkills.imageInferenceSteps}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, imageInferenceSteps: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Images par vidéo (frames)</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.videoFrames}</span>
                    </span>
                    <input
                      type="range"
                      min={16}
                      max={81}
                      step={1}
                      value={visualSkills.videoFrames}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, videoFrames: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Fidélité au texte (guidance)</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.guidanceScale.toFixed(1)}</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      step={0.5}
                      value={visualSkills.guidanceScale}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, guidanceScale: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Équilibre lumière (rescale)</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.guidanceRescale.toFixed(2)}</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={visualSkills.guidanceRescale}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, guidanceRescale: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Section 2 : Paramètres 3D & PBR (forme + matériaux découplés) */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)]">
                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="font-bold text-[var(--andrea-text)]">Relief 3D &amp; matériaux PBR automatiques</div>
                    <p className="text-[11px] text-[var(--andrea-text-sec)] mt-0.5 leading-relaxed">
                      Sépare la cohérence du volume (multi-vues) de la matière (albédo, normales, rugosité) pour vos rendus et scènes 3D.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={visualSkills.enable3dRelief}
                    onChange={(e) =>
                      setVisualSkills((prev) => ({ ...prev, enable3dRelief: e.target.checked }))
                    }
                    className="w-4 h-4 mt-0.5 accent-[var(--andrea-accent)] shrink-0"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">Finition PBR</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'photo', label: 'Fidèle' },
                          { id: 'ceramic', label: 'Céramique' },
                          { id: 'bronze', label: 'Bronze' },
                          { id: 'marble', label: 'Marbre' },
                        ] as Array<{ id: PbrFinishId; label: string }>
                      ).map((item) => {
                        const active = visualSkills.pbrFinish === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setVisualSkills((prev) => ({ ...prev, pbrFinish: item.id }))}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                              active
                                ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] text-[var(--andrea-accent)]'
                                : 'bg-[var(--andrea-bg)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">Mode d’inspection 3D</span>
                      <select
                        value={visualSkills.inspectionMode3d}
                        onChange={(e) =>
                          setVisualSkills((prev) => ({
                            ...prev,
                            inspectionMode3d: e.target.value as InspectionMode3D,
                          }))
                        }
                        className="andrea-input w-full rounded-xl px-3 py-1.5 text-xs cursor-pointer"
                      >
                        <option value="pbr">Rendu PBR complet</option>
                        <option value="clay">Argile neutre (forme pure)</option>
                        <option value="wireframe">Maillage (fil de fer)</option>
                      </select>
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">Éclairage</span>
                        <select
                          value={visualSkills.studioLighting}
                          onChange={(e) =>
                            setVisualSkills((prev) => ({
                              ...prev,
                              studioLighting: e.target.value as StudioLightingId,
                            }))
                          }
                          className="andrea-input w-full rounded-xl px-2 py-1.5 text-xs cursor-pointer"
                        >
                          <option value="studio">Studio</option>
                          <option value="museum">Musée</option>
                          <option value="night">Nocturne</option>
                        </select>
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">Texture PBR</span>
                        <select
                          value={visualSkills.pbrResolution}
                          onChange={(e) =>
                            setVisualSkills((prev) => ({
                              ...prev,
                              pbrResolution: Number(e.target.value) === 1024 ? 1024 : 512,
                            }))
                          }
                          className="andrea-input w-full rounded-xl px-2 py-1.5 text-xs cursor-pointer"
                        >
                          <option value={512}>512 px</option>
                          <option value={1024}>1024 px</option>
                        </select>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Vues de cohérence (max)</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.maxNumView} vues</span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      step={1}
                      value={visualSkills.maxNumView}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, maxNumView: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Profondeur du relief</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.reliefDepth}%</span>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={visualSkills.reliefDepth}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, reliefDepth: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Section 3 : Boucle d’affinage visuel (critique & convergence) */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)]">
                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="font-bold text-[var(--andrea-text)]">Boucle d’affinage visuel autonome</div>
                    <p className="text-[11px] text-[var(--andrea-text-sec)] mt-0.5 leading-relaxed">
                      Évalue exposition, contraste et netteté après génération, puis affine automatiquement jusqu’au seuil ou détection de plateau.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={visualSkills.enableDreamLoop}
                    onChange={(e) =>
                      setVisualSkills((prev) => ({ ...prev, enableDreamLoop: e.target.checked }))
                    }
                    className="w-4 h-4 mt-0.5 accent-[var(--andrea-accent)] shrink-0"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Passes d’affinage max</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.dreamLoopPasses}</span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={visualSkills.dreamLoopPasses}
                      disabled={!visualSkills.enableDreamLoop}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, dreamLoopPasses: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer disabled:opacity-40"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                      <span>Seuil de qualité visé</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{visualSkills.dreamLoopThreshold}%</span>
                    </span>
                    <input
                      type="range"
                      min={70}
                      max={95}
                      step={1}
                      value={visualSkills.dreamLoopThreshold}
                      disabled={!visualSkills.enableDreamLoop}
                      onChange={(e) =>
                        setVisualSkills((prev) => ({ ...prev, dreamLoopThreshold: Number(e.target.value) }))
                      }
                      className="w-full accent-[var(--andrea-accent)] cursor-pointer disabled:opacity-40"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'web' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-[var(--andrea-accent)]" />
                  <h3 className="text-base font-black text-[var(--andrea-text)]">Capacités d&apos;Andrea</h3>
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
                  <label key={idx} className="flex items-center justify-between p-3 bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] rounded-xl cursor-pointer">
                    <span className="font-bold text-[var(--andrea-text)] pr-3">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.toggle(e.target.checked)}
                      className="w-4 h-4 accent-[var(--andrea-accent)] shrink-0"
                    />
                  </label>
                ))}
              </div>
              <div className="p-3 rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)]">
                Toutes les compétences actives sont orchestrées automatiquement par Andrea selon vos messages.
              </div>
            </div>
          )}

          {activeSubTab === 'espace' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-[var(--andrea-accent)]" />
                <h3 className="text-base font-black text-[var(--andrea-text)]">Espace de travail &amp; Apparence</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUILT_IN_WORKSPACE_PRESETS.map((preset) => {
                  const isActive = draftWorkspace.activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const applied = applyWorkspacePreset(preset);
                        setDraftWorkspace(applied);
                        if (onUpdateWorkspaceConfig) {
                          onUpdateWorkspaceConfig(applied);
                        }
                        notify(`Disposition « ${preset.name} » appliquée.`);
                      }}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                          : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                        {isActive && <Check className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />}
                        <span>{preset.name}</span>
                      </div>
                      <p className="text-[11px] text-[var(--andrea-text-sec)] mt-0.5 line-clamp-2">{preset.description}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                {MODULE_LABELS.map((mod) => (
                  <label
                    key={mod.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] cursor-pointer"
                  >
                    <span className="font-semibold text-[var(--andrea-text)]">{mod.label}</span>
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
                      className="w-4 h-4 accent-[var(--andrea-accent)]"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                  <span>Intensité de l&apos;accentuation</span>
                  <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{draftWorkspace.accentIntensityPct}%</span>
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
                  className="w-full accent-[var(--andrea-accent)] cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeSubTab === 'donnees' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] flex flex-col justify-between gap-4 text-xs">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[var(--andrea-accent)]" />
                  <h3 className="text-base font-black text-[var(--andrea-text)]">Données &amp; Sécurité Locale</h3>
                </div>
                <p className="text-[var(--andrea-text-sec)] leading-relaxed">
                  Vos discussions et projets sont enregistrés dans votre espace de session sécurisé. Aucune clé secrète n&apos;est stockée côté navigateur.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      if (typeof window !== 'undefined' && 'caches' in window) {
                        const keys = await window.caches.keys();
                        await Promise.all(keys.map((k) => window.caches.delete(k)));
                      }
                      if (typeof window !== 'undefined') {
                        localStorage.removeItem('andrea_accompagnement_v1');
                      }
                      notify('Cache local et ressources temporaires effacés.');
                    } catch {
                      notify('Impossible d’effacer le cache pour le moment.');
                    }
                  }}
                  className="px-4 py-2 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] border border-[var(--andrea-border-strong)] rounded-xl font-bold cursor-pointer"
                >
                  Effacer le cache local
                </button>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)]">
                Conformité session : jeton en mémoire + cookie HttpOnly signé côté serveur.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
