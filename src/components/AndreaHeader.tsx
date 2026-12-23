import React, { useState } from 'react';
import {
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Pencil,
  Check,
  RotateCcw,
  GripVertical,
  Sliders,
  Download,
  CheckCircle2,
} from 'lucide-react';
import type { HeaderItemId } from '../App';
import { isLocalEngineReady, isWebGpuSupported, loadLocalAiEngine } from '../services/localAiEngine';
import {
  BUILT_IN_WORKSPACE_PRESETS,
  ChatDockPosition,
  WorkspaceConfig,
  WorkspaceModuleId,
  WorkspacePreset,
  applyWorkspacePreset,
  loadCustomWorkspacePresets,
  saveCustomWorkspacePreset,
} from '../services/workspaceConfigService';

interface AndreaHeaderProps {
  onLogout: () => void;
  isLoggedIn: boolean;
  userEmail: string;
  onNavigateHome?: () => void;
  isEditMode?: boolean;
  onToggleEditMode?: () => void;
  onResetLayout?: () => void;
  itemOrder?: HeaderItemId[];
  onReorderItems?: (next: HeaderItemId[]) => void;
  onOpenCustomizer?: () => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
}

const DEFAULT_ORDER: HeaderItemId[] = ['security', 'logout'];

export const AndreaHeader: React.FC<AndreaHeaderProps> = ({
  onLogout,
  isLoggedIn,
  userEmail,
  onNavigateHome,
  isEditMode = false,
  onToggleEditMode,
  onResetLayout,
  itemOrder = DEFAULT_ORDER,
  onReorderItems,
  onOpenCustomizer,
  workspaceConfig,
  onUpdateWorkspaceConfig,
}) => {
  const [draggedId, setDraggedId] = useState<HeaderItemId | null>(null);
  const [localReady, setLocalReady] = useState(() => isLocalEngineReady());
  const [localBusy, setLocalBusy] = useState(false);
  const [localLabel, setLocalLabel] = useState('');
  const [customPresets, setCustomPresets] = useState<WorkspacePreset[]>(() =>
    loadCustomWorkspacePresets()
  );
  const [presetNameInput, setPresetNameInput] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleDownloadLocal = async () => {
    if (localBusy || localReady) return;
    setLocalBusy(true);
    setLocalLabel('Préparation…');
    const engine = await loadLocalAiEngine((p) => {
      setLocalLabel(p.pct >= 100 ? 'Prêt' : `${p.pct}%`);
    });
    setLocalBusy(false);
    if (engine) {
      setLocalReady(true);
      setLocalLabel('');
    } else {
      setLocalLabel('Mode léger');
      setTimeout(() => setLocalLabel(''), 2500);
    }
  };

  const reorderBySwap = (fromId: HeaderItemId, toId: HeaderItemId) => {
    if (!onReorderItems || fromId === toId) return;
    const base = itemOrder.length ? [...itemOrder] : [...DEFAULT_ORDER];
    const fromIdx = base.indexOf(fromId);
    const toIdx = base.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    base.splice(fromIdx, 1);
    base.splice(toIdx, 0, fromId);
    onReorderItems(base);
  };

  const renderDraggableItem = (id: HeaderItemId) => {
    const wrapClass = isEditMode
      ? 'cursor-grab active:cursor-grabbing ring-1 ring-dashed ring-[var(--andrea-accent)] rounded-xl px-1 py-0.5 bg-[var(--andrea-surface-soft)] flex items-center gap-1 shrink-0'
      : 'flex items-center shrink-0';

    const dragProps = isEditMode
      ? {
          draggable: true,
          onDragStart: () => setDraggedId(id),
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: () => {
            if (draggedId) reorderBySwap(draggedId, id);
            setDraggedId(null);
          },
          onPointerDown: () => setDraggedId(id),
          onPointerEnter: () => {
            if (draggedId && draggedId !== id) {
              reorderBySwap(draggedId, id);
            }
          },
          onPointerUp: () => setDraggedId(null),
        }
      : {};

    let node: React.ReactNode = null;
    if (id === 'security') {
      node = (
        <div className="hidden xl:flex items-center gap-1.5 text-[var(--andrea-text-sec)] font-semibold shrink-0 px-2 py-1 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
          <span>Sécurisé</span>
        </div>
      );
    } else if (id === 'logout') {
      node = (
        <button
          type="button"
          onClick={() => {
            if (!isEditMode) onLogout();
          }}
          className="flex items-center gap-1.5 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] transition-colors cursor-pointer font-medium px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-[var(--andrea-surface-soft)] whitespace-nowrap shrink-0"
          title={isLoggedIn ? `Connecté (${userEmail}) - Déconnexion` : 'Se connecter'}
          aria-label={isLoggedIn ? 'Déconnexion' : 'Connexion'}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{isLoggedIn ? 'Déconnexion' : 'Connexion'}</span>
        </button>
      );
    }

    if (!node) return null;

    return (
      <div key={id} className={wrapClass} {...dragProps}>
        {isEditMode && <GripVertical className="w-3 h-3 text-[var(--andrea-accent)] shrink-0" />}
        {node}
      </div>
    );
  };

  return (
    <header className="bg-[var(--andrea-surface)] border-b border-[var(--andrea-border)] select-none z-30 shrink-0">
      <div className="min-h-14 py-1.5 px-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Crayon, Mon espace & Logo Andrea */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          {onToggleEditMode && (
            <button
              type="button"
              onClick={onToggleEditMode}
              title={
                isEditMode
                  ? 'Valider la nouvelle disposition des boutons'
                  : 'Modifier et personnaliser votre espace de travail'
              }
              aria-label="Modifier la disposition"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isEditMode
                  ? 'andrea-cta shadow-md'
                  : 'bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border-[var(--andrea-border)] text-[var(--andrea-text)]'
              }`}
            >
              {isEditMode ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Terminer</span>
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                  <span className="hidden sm:inline">Disposition</span>
                </>
              )}
            </button>
          )}

          {onNavigateHome && (
            <button
              onClick={onNavigateHome}
              className="text-xs font-semibold text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-[var(--andrea-surface-soft)] transition-colors cursor-pointer flex items-center gap-1.5 border border-[var(--andrea-border)] whitespace-nowrap shrink-0"
              title="Revenir sur la page vitrine d'accueil (/)"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
              <span className="hidden lg:inline">Accueil Vitrine</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <img
              src="/logo_andrea.svg"
              alt="Andrea"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
            />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[var(--andrea-text)] truncate">
              Andrea
            </span>
          </div>
        </div>

        {/* Right streamlined toolbar */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 text-xs">
          {isWebGpuSupported() && (
            <button
              type="button"
              onClick={() => void handleDownloadLocal()}
              disabled={localBusy}
              title={
                localReady
                  ? 'Moteur Andrea installé sur votre appareil'
                  : 'Télécharger le moteur local Andrea pour un usage autonome'
              }
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {localReady ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                  <span className="hidden md:inline">Moteur local prêt</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                  <span className="hidden md:inline">{localLabel || 'Installer en local'}</span>
                </>
              )}
            </button>
          )}
          {itemOrder.map((id) => renderDraggableItem(id))}
        </div>
      </div>

      {isEditMode && (
        <div
          role="toolbar"
          aria-label="Barre de menu Mon espace"
          className="px-3 sm:px-6 py-2 border-t border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px]"
        >
          {/* Titre du ruban Mon espace */}
          <div className="flex items-center gap-1.5 pr-2.5 border-r border-[var(--andrea-border)] font-extrabold text-[var(--andrea-text)] whitespace-nowrap shrink-0">
            <Sliders className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
            <span>Mon espace</span>
          </div>

          {workspaceConfig && onUpdateWorkspaceConfig && (
            <>
              {/* Dispositions rapides */}
              <div className="flex items-center gap-1.5 pr-2.5 border-r border-[var(--andrea-border)] flex-wrap">
                <span className="text-[var(--andrea-text-sec)] font-semibold whitespace-nowrap">Modèle :</span>
                {[...customPresets, ...BUILT_IN_WORKSPACE_PRESETS].slice(0, 4).map((preset) => {
                  const isActive = workspaceConfig.activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateWorkspaceConfig(applyWorkspacePreset(preset))}
                      className={`px-2 py-1 rounded-md border font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                          : 'bg-[var(--andrea-surface)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>

              {/* Blocs visibles */}
              <div className="flex items-center gap-2 pr-2.5 border-r border-[var(--andrea-border)] flex-wrap">
                {(
                  [
                    { id: 'andrea_chat', label: 'Discussion' },
                    { id: 'hint_banner', label: 'Conseil' },
                    { id: 'shortcuts_dock', label: 'Raccourcis' },
                    { id: 'timeline', label: 'Piste vidéo' },
                    { id: 'audio_panel', label: 'Audio' },
                  ] as Array<{ id: WorkspaceModuleId; label: string }>
                ).map((mod) => (
                  <label
                    key={mod.id}
                    className="inline-flex items-center gap-1 text-[var(--andrea-text)] font-medium cursor-pointer whitespace-nowrap"
                  >
                    <input
                      type="checkbox"
                      checked={workspaceConfig.visibleModules[mod.id]}
                      onChange={() =>
                        onUpdateWorkspaceConfig({
                          ...workspaceConfig,
                          activePresetId: 'custom',
                          visibleModules: {
                            ...workspaceConfig.visibleModules,
                            [mod.id]: !workspaceConfig.visibleModules[mod.id],
                          },
                        })
                      }
                      className="w-3.5 h-3.5 accent-[var(--andrea-accent)] cursor-pointer"
                    />
                    <span>{mod.label}</span>
                  </label>
                ))}
              </div>

              {/* Position de la fenêtre */}
              <div className="flex items-center gap-1 pr-2.5 border-r border-[var(--andrea-border)]">
                <span className="text-[var(--andrea-text-sec)] font-semibold whitespace-nowrap mr-0.5">Fenêtre :</span>
                {(
                  [
                    { id: 'left', label: 'Gauche' },
                    { id: 'right', label: 'Droite' },
                    { id: 'floating', label: 'Flottante' },
                  ] as Array<{ id: ChatDockPosition; label: string }>
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() =>
                      onUpdateWorkspaceConfig({
                        ...workspaceConfig,
                        activePresetId: 'custom',
                        chatPosition: pos.id,
                      })
                    }
                    className={`px-2 py-1 rounded-md border font-semibold cursor-pointer whitespace-nowrap ${
                      workspaceConfig.chatPosition === pos.id
                        ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                        : 'bg-[var(--andrea-surface)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>

              {/* Intensité */}
              <label className="flex items-center gap-1.5 pr-2.5 border-r border-[var(--andrea-border)] whitespace-nowrap">
                <span className="text-[var(--andrea-text-sec)] font-semibold">Accent :</span>
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={workspaceConfig.accentIntensityPct}
                  onChange={(e) =>
                    onUpdateWorkspaceConfig({
                      ...workspaceConfig,
                      accentIntensityPct: Number(e.target.value),
                    })
                  }
                  className="w-16 accent-[var(--andrea-accent)] cursor-pointer"
                />
                <span className="font-mono text-[var(--andrea-accent)] tabular-nums w-8">
                  {workspaceConfig.accentIntensityPct}%
                </span>
              </label>

              {/* Sauvegarder une disposition personnalisée */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = presetNameInput.trim();
                  if (!clean) return;
                  const nextPresets = saveCustomWorkspacePreset(clean, workspaceConfig);
                  setCustomPresets(nextPresets);
                  setPresetNameInput('');
                  if (nextPresets[0]) {
                    onUpdateWorkspaceConfig({ ...workspaceConfig, activePresetId: nextPresets[0].id });
                  }
                  setSavedNotice(true);
                  window.setTimeout(() => setSavedNotice(false), 1800);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  placeholder="Nom de la configuration…"
                  className="andrea-input rounded-md px-2 py-1 text-[11px] w-36"
                />
                <button
                  type="submit"
                  disabled={!presetNameInput.trim()}
                  className="px-2.5 py-1 rounded-md andrea-cta font-bold cursor-pointer whitespace-nowrap disabled:opacity-45"
                >
                  {savedNotice ? 'Sauvegardé' : 'Sauvegarder'}
                </button>
              </form>
            </>
          )}

          {/* Actions de fin de barre */}
          <div className="ml-auto flex items-center gap-1.5">
            {onOpenCustomizer && (
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="px-2.5 py-1 rounded-md bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3 h-3 shrink-0 text-[var(--andrea-accent)]" />
                <span>Options avancées</span>
              </button>
            )}
            {onResetLayout && (
              <button
                type="button"
                onClick={onResetLayout}
                className="px-2.5 py-1 rounded-md bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
