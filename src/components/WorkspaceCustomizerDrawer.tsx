import React, { useState } from 'react';
import {
  Check,
  LayoutGrid,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUILT_IN_WORKSPACE_PRESETS,
  ChatDockPosition,
  DEFAULT_WORKSPACE_CONFIG,
  SHORTCUT_DEFINITIONS,
  ShortcutActionId,
  WorkspaceConfig,
  WorkspaceModuleId,
  WorkspacePreset,
  applyWorkspacePreset,
  deleteCustomWorkspacePreset,
  loadCustomWorkspacePresets,
  saveCustomWorkspacePreset,
} from '../services/workspaceConfigService';

interface WorkspaceCustomizerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: WorkspaceConfig;
  onChangeConfig: (next: WorkspaceConfig) => void;
  onResetAllLayout: () => void;
}

const MODULE_LABELS: Array<{ id: WorkspaceModuleId; label: string; desc: string }> = [
  { id: 'andrea_chat', label: 'Discussion avec Andrea', desc: 'Colonne ou fenêtre d’instructions directes' },
  { id: 'hint_banner', label: 'Case Conseil Psy (Lampe)', desc: 'Méthodes psy et conseils attention du jour' },
  { id: 'shortcuts_dock', label: 'Dock de Raccourcis Rapides', desc: 'Actions en 1 clic dans le studio' },
  { id: 'timeline', label: 'Timeline Multi-pistes', desc: 'Scènes vidéo et pistes audio superposables' },
  { id: 'audio_panel', label: 'Panneau Musiques & Sons', desc: 'Bibliothèque musicale, bruitages et mixeur' },
];

export const WorkspaceCustomizerDrawer: React.FC<WorkspaceCustomizerDrawerProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  onResetAllLayout,
}) => {
  const [customPresets, setCustomPresets] = useState<WorkspacePreset[]>(() =>
    loadCustomWorkspacePresets()
  );
  const [newPresetName, setNewPresetName] = useState('');

  if (!isOpen) return null;

  const allPresets = [...customPresets, ...BUILT_IN_WORKSPACE_PRESETS];

  const handleToggleModule = (moduleId: WorkspaceModuleId) => {
    if (moduleId === 'canvas_preview') return;
    onChangeConfig({
      ...config,
      activePresetId: 'custom',
      visibleModules: {
        ...config.visibleModules,
        [moduleId]: !config.visibleModules[moduleId],
      },
    });
  };

  const handleToggleShortcut = (id: ShortcutActionId) => {
    const exists = config.pinnedShortcuts.includes(id);
    const nextShortcuts = exists
      ? config.pinnedShortcuts.filter((s) => s !== id)
      : [...config.pinnedShortcuts, id];
    onChangeConfig({
      ...config,
      activePresetId: 'custom',
      pinnedShortcuts: nextShortcuts.length > 0 ? nextShortcuts : ['export_video'],
    });
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) return;
    const updated = saveCustomWorkspacePreset(newPresetName, config);
    setCustomPresets(updated);
    setNewPresetName('');
    if (updated[0]) {
      onChangeConfig({ ...config, activePresetId: updated[0].id });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <button
        type="button"
        aria-label="Fermer la personnalisation"
        className="flex-1 cursor-default"
        onClick={onClose}
      />

      <aside className="w-full max-w-md h-full bg-[var(--andrea-surface)] border-l border-[var(--andrea-border)] flex flex-col shadow-2xl overflow-hidden text-[var(--andrea-text)]">
        <header className="shrink-0 px-4 py-3.5 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sliders className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[var(--andrea-text)] truncate">
                Personnaliser mon espace
              </h2>
              <p className="text-[11px] text-[var(--andrea-text-sec)] truncate">
                Disposition, tailles, ambiance et raccourcis enregistrés automatiquement
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-4 space-y-5 text-xs">
          {/* 1. Modèles d'espace (Presets) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                <LayoutGrid className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                <span>Modèles d’espace</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  onResetAllLayout();
                  onChangeConfig(DEFAULT_WORKSPACE_CONFIG);
                }}
                className="text-[11px] font-semibold text-[var(--andrea-accent)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Tout réinitialiser</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {allPresets.map((preset) => {
                const isActive = config.activePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className={`rounded-xl border p-2.5 flex items-start justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)]'
                        : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] hover:border-[var(--andrea-border-strong)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onChangeConfig(applyWorkspacePreset(preset))}
                      className="flex-1 text-left cursor-pointer min-w-0"
                    >
                      <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                        {isActive && <Check className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />}
                        <span className="truncate">{preset.name}</span>
                      </div>
                      <p className="text-[11px] text-[var(--andrea-text-sec)] mt-0.5 leading-snug">
                        {preset.description}
                      </p>
                    </button>

                    {!preset.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => setCustomPresets(deleteCustomWorkspacePreset(preset.id))}
                        aria-label={`Supprimer ${preset.name}`}
                        className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSavePreset} className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="Nommer ma configuration actuelle..."
                className="andrea-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={!newPresetName.trim()}
                className="andrea-cta px-3 py-1.5 rounded-lg disabled:opacity-45 font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Sauvegarder</span>
              </button>
            </form>
          </section>

          {/* 2. Blocs affichés & Position du chat */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--andrea-border)]">
            <h3 className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Blocs &amp; Emplacement</span>
            </h3>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
                Position de la fenêtre Discussion Andrea (Montage)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'left', label: 'À gauche' },
                    { id: 'right', label: 'À droite' },
                    { id: 'floating', label: 'Flottante' },
                  ] as Array<{ id: ChatDockPosition; label: string }>
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        activePresetId: 'custom',
                        chatPosition: pos.id,
                        visibleModules: { ...config.visibleModules, andrea_chat: true },
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg font-bold border cursor-pointer whitespace-nowrap ${
                      config.chatPosition === pos.id
                        ? 'andrea-cta'
                        : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              {MODULE_LABELS.map((mod) => {
                const enabled = config.visibleModules[mod.id];
                return (
                  <label
                    key={mod.id}
                    className="flex items-center justify-between gap-3 p-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--andrea-text)]">{mod.label}</div>
                      <div className="text-[10px] text-[var(--andrea-text-sec)] truncate">{mod.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => handleToggleModule(mod.id)}
                      className="w-4 h-4 accent-[var(--andrea-accent)] cursor-pointer shrink-0"
                    />
                  </label>
                );
              })}
            </div>
          </section>

          {/* 3. Proportions, Densité & Intensité */}
          <section className="space-y-3 pt-3 border-t border-[var(--andrea-border)]">
            <h3 className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Dimensions &amp; Ambiance</span>
            </h3>

            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                <span>Largeur discussion Andrea</span>
                <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{config.leftPanelWidth} px</span>
              </span>
              <input
                type="range"
                min={260}
                max={440}
                step={5}
                value={config.leftPanelWidth}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    activePresetId: 'custom',
                    leftPanelWidth: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--andrea-accent)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                <span>Largeur panneau Musiques &amp; Sons</span>
                <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{config.rightPanelWidth} px</span>
              </span>
              <input
                type="range"
                min={250}
                max={385}
                step={5}
                value={config.rightPanelWidth}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    activePresetId: 'custom',
                    rightPanelWidth: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--andrea-accent)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                <span>Hauteur de la Timeline</span>
                <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{config.timelineHeight} px</span>
              </span>
              <input
                type="range"
                min={175}
                max={340}
                step={5}
                value={config.timelineHeight}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    activePresetId: 'custom',
                    timelineHeight: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--andrea-accent)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] text-[var(--andrea-text-sec)]">
                <span>Intensité de l&apos;accentuation</span>
                <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{config.accentIntensityPct}%</span>
              </span>
              <input
                type="range"
                min={50}
                max={100}
                step={5}
                value={config.accentIntensityPct}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    accentIntensityPct: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--andrea-accent)] cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {(
                [
                  { id: 'comfortable', label: 'Densité Confort' },
                  { id: 'compact', label: 'Densité Compacte' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, density: d.id })}
                  className={`py-1.5 rounded-lg font-bold border cursor-pointer whitespace-nowrap ${
                    config.density === d.id
                      ? 'andrea-cta'
                      : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </section>

          {/* 4. Dock de Raccourcis Rapides */}
          <section className="space-y-2 pt-3 border-t border-[var(--andrea-border)]">
            <h3 className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Raccourcis épinglés ({config.pinnedShortcuts.length})</span>
            </h3>
            <p className="text-[11px] text-[var(--andrea-text-sec)]">
              Choisissez les boutons d’action immédiate affichés dans votre barre d’outils Montage.
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {SHORTCUT_DEFINITIONS.map((sc) => {
                const checked = config.pinnedShortcuts.includes(sc.id);
                return (
                  <label
                    key={sc.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--andrea-text)]">{sc.label}</div>
                      <div className="text-[10px] text-[var(--andrea-text-sec)] truncate">{sc.description}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleShortcut(sc.id)}
                      className="w-4 h-4 accent-[var(--andrea-accent)] cursor-pointer shrink-0"
                    />
                  </label>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
