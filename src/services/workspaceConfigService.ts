import { AspectRatio } from '../types';

export type WorkspaceModuleId =
  | 'andrea_chat'
  | 'canvas_preview'
  | 'timeline'
  | 'audio_panel'
  | 'hint_banner'
  | 'shortcuts_dock';

export type ShortcutActionId =
  | 'remove_bg'
  | 'subtitles'
  | 'z_image'
  | 'white_flash'
  | 'hd_quality'
  | 'music_clip'
  | 'retention_mode'
  | 'export_video';

export type ChatDockPosition = 'left' | 'right' | 'floating';
export type WorkspaceDensity = 'comfortable' | 'compact';

export interface WorkspaceConfig {
  activePresetId: string;
  visibleModules: Record<WorkspaceModuleId, boolean>;
  leftPanelWidth: number;
  rightPanelWidth: number;
  timelineHeight: number;
  chatPosition: ChatDockPosition;
  density: WorkspaceDensity;
  accentIntensityPct: number;
  pinnedShortcuts: ShortcutActionId[];
}

export interface WorkspacePreset {
  id: string;
  name: string;
  description: string;
  isBuiltIn: boolean;
  config: Omit<WorkspaceConfig, 'activePresetId'>;
}

export const WORKSPACE_CONFIG_STORAGE_KEY = 'andrea_workspace_config_v1';
export const WORKSPACE_PRESETS_STORAGE_KEY = 'andrea_workspace_presets_v1';

export const SHORTCUT_DEFINITIONS: Array<{
  id: ShortcutActionId;
  label: string;
  shortLabel: string;
  andreaInstruction: string;
  description: string;
}> = [
  {
    id: 'remove_bg',
    label: 'Détourer / Supprimer le fond',
    shortLabel: 'Détourage',
    andreaInstruction: 'Supprime l’arrière-plan de l’image ou du plan actif en PNG propre',
    description: 'Isole automatiquement le sujet sans fond',
  },
  {
    id: 'subtitles',
    label: 'Sous-titres synchronisés',
    shortLabel: 'Sous-titres',
    andreaInstruction: 'Ajoute des sous-titres synchronisés percutants sur toute la vidéo',
    description: 'Génère les sous-titres calés sur le rythme',
  },
  {
    id: 'z_image',
    label: 'Créer un décor visuel IA',
    shortLabel: 'Décor Visuel IA',
    andreaInstruction: 'Génère un décor visuel haute définition pour le plan actif',
    description: 'Crée un arrière-plan ou visuel sur-mesure',
  },
  {
    id: 'white_flash',
    label: 'Transition Flash Blanc',
    shortLabel: 'Flash blanc',
    andreaInstruction: 'Applique une transition flash blanc percutante entre les scènes',
    description: 'Dynamise la coupe entre deux clips',
  },
  {
    id: 'hd_quality',
    label: 'Améliorer Qualité HD',
    shortLabel: 'Qualité HD',
    andreaInstruction: 'Améliore la netteté et la qualité HD du visuel actif',
    description: 'Renforce les détails et le micro-contraste',
  },
  {
    id: 'music_clip',
    label: 'Musique 10s → 32s',
    shortLabel: 'Musique 10-32s',
    andreaInstruction: 'Ajoute une musique rythmée sur la piste audio de 10s à 32s',
    description: 'Pose une piste sonore calée sur le segment clé',
  },
  {
    id: 'retention_mode',
    label: 'Montage Haute Rétention',
    shortLabel: 'Rétention',
    andreaInstruction: 'Optimise le rythme, les coupes et l’accroche pour maximiser la rétention dès les 3 premières secondes',
    description: 'Découpe rapide + accroche comportementale',
  },
  {
    id: 'export_video',
    label: 'Exporter la vidéo',
    shortLabel: 'Exporter',
    andreaInstruction: '__EXPORT_VIDEO__',
    description: 'Compile et télécharge le montage final',
  },
];

export const DEFAULT_WORKSPACE_CONFIG: WorkspaceConfig = {
  activePresetId: 'balanced',
  visibleModules: {
    andrea_chat: true,
    canvas_preview: true,
    timeline: true,
    audio_panel: true,
    hint_banner: true,
    shortcuts_dock: true,
  },
  leftPanelWidth: 335,
  rightPanelWidth: 310,
  timelineHeight: 235,
  chatPosition: 'left',
  density: 'comfortable',
  accentIntensityPct: 85,
  pinnedShortcuts: ['remove_bg', 'subtitles', 'white_flash', 'hd_quality', 'retention_mode', 'export_video'],
};

export const BUILT_IN_WORKSPACE_PRESETS: WorkspacePreset[] = [
  {
    id: 'balanced',
    name: 'Studio Équilibré',
    description: 'Andrea à gauche, aperçu + timeline au centre, musiques & sons à droite.',
    isBuiltIn: true,
    config: {
      visibleModules: { ...DEFAULT_WORKSPACE_CONFIG.visibleModules },
      leftPanelWidth: 335,
      rightPanelWidth: 310,
      timelineHeight: 235,
      chatPosition: 'left',
      density: 'comfortable',
      accentIntensityPct: 85,
      pinnedShortcuts: ['remove_bg', 'subtitles', 'white_flash', 'hd_quality', 'retention_mode', 'export_video'],
    },
  },
  {
    id: 'fast_montage',
    name: 'Mon espace Montage rapide',
    description: 'Timeline étendue, raccourcis complets, aperçu large sans panneau audio fixe.',
    isBuiltIn: true,
    config: {
      visibleModules: {
        andrea_chat: true,
        canvas_preview: true,
        timeline: true,
        audio_panel: false,
        hint_banner: false,
        shortcuts_dock: true,
      },
      leftPanelWidth: 300,
      rightPanelWidth: 280,
      timelineHeight: 270,
      chatPosition: 'left',
      density: 'compact',
      accentIntensityPct: 92,
      pinnedShortcuts: ['white_flash', 'subtitles', 'retention_mode', 'remove_bg', 'z_image', 'export_video'],
    },
  },
  {
    id: 'audio_rhythm',
    name: 'Mon espace Audio & Rythme',
    description: 'Panneau musiques & mixeur large avec grande timeline multi-pistes audio.',
    isBuiltIn: true,
    config: {
      visibleModules: {
        andrea_chat: true,
        canvas_preview: true,
        timeline: true,
        audio_panel: true,
        hint_banner: false,
        shortcuts_dock: true,
      },
      leftPanelWidth: 295,
      rightPanelWidth: 355,
      timelineHeight: 295,
      chatPosition: 'left',
      density: 'comfortable',
      accentIntensityPct: 85,
      pinnedShortcuts: ['music_clip', 'white_flash', 'subtitles', 'retention_mode', 'export_video'],
    },
  },
  {
    id: 'clean_focus',
    name: 'Mode Épuré',
    description: 'Focus maximal sur l’aperçu visuel, chat compact flottant et zéro distraction.',
    isBuiltIn: true,
    config: {
      visibleModules: {
        andrea_chat: true,
        canvas_preview: true,
        timeline: true,
        audio_panel: false,
        hint_banner: false,
        shortcuts_dock: false,
      },
      leftPanelWidth: 310,
      rightPanelWidth: 290,
      timelineHeight: 195,
      chatPosition: 'floating',
      density: 'compact',
      accentIntensityPct: 75,
      pinnedShortcuts: ['remove_bg', 'hd_quality', 'export_video'],
    },
  },
];

export function clampWorkspaceConfig(cfg: Partial<WorkspaceConfig>): WorkspaceConfig {
  const mergedVisible: Record<WorkspaceModuleId, boolean> = {
    ...DEFAULT_WORKSPACE_CONFIG.visibleModules,
    ...(cfg.visibleModules || {}),
    canvas_preview: true, // L'aperçu central reste toujours accessible
  };

  const validShortcuts = Array.isArray(cfg.pinnedShortcuts)
    ? cfg.pinnedShortcuts.filter((id): id is ShortcutActionId =>
        SHORTCUT_DEFINITIONS.some((def) => def.id === id)
      )
    : DEFAULT_WORKSPACE_CONFIG.pinnedShortcuts;

  const chatPos: ChatDockPosition =
    cfg.chatPosition === 'right' || cfg.chatPosition === 'floating' ? cfg.chatPosition : 'left';
  const density: WorkspaceDensity = cfg.density === 'compact' ? 'compact' : 'comfortable';

  return {
    activePresetId: typeof cfg.activePresetId === 'string' && cfg.activePresetId ? cfg.activePresetId : 'balanced',
    visibleModules: mergedVisible,
    leftPanelWidth: Math.max(250, Math.min(440, Number(cfg.leftPanelWidth) || 335)),
    rightPanelWidth: Math.max(250, Math.min(390, Number(cfg.rightPanelWidth) || 310)),
    timelineHeight: Math.max(175, Math.min(340, Number(cfg.timelineHeight) || 235)),
    chatPosition: chatPos,
    density,
    accentIntensityPct: Math.max(50, Math.min(100, Number(cfg.accentIntensityPct) || 85)),
    pinnedShortcuts: validShortcuts.length > 0 ? validShortcuts : ['export_video'],
  };
}

export function loadWorkspaceConfig(): WorkspaceConfig {
  if (typeof window === 'undefined') return DEFAULT_WORKSPACE_CONFIG;
  try {
    const raw = localStorage.getItem(WORKSPACE_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_CONFIG;
    return clampWorkspaceConfig(JSON.parse(raw) as Partial<WorkspaceConfig>);
  } catch {
    return DEFAULT_WORKSPACE_CONFIG;
  }
}

export function saveWorkspaceConfig(config: WorkspaceConfig): WorkspaceConfig {
  const safe = clampWorkspaceConfig(config);
  if (typeof window !== 'undefined') {
    localStorage.setItem(WORKSPACE_CONFIG_STORAGE_KEY, JSON.stringify(safe));
  }
  return safe;
}

export function loadCustomWorkspacePresets(): WorkspacePreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(WORKSPACE_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WorkspacePreset[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      id: String(p.id || `preset_${Date.now()}`),
      name: String(p.name || 'Mon espace'),
      description: String(p.description || 'Configuration personnalisée'),
      isBuiltIn: false,
      config: clampWorkspaceConfig({ ...p.config, activePresetId: p.id }),
    }));
  } catch {
    return [];
  }
}

export function saveCustomWorkspacePreset(name: string, config: WorkspaceConfig): WorkspacePreset[] {
  const cleanName = name.trim().slice(0, 48) || 'Mon espace perso';
  const existing = loadCustomWorkspacePresets();
  const id = `custom_${Date.now()}`;
  const { activePresetId: _ignored, ...rest } = clampWorkspaceConfig(config);
  const newPreset: WorkspacePreset = {
    id,
    name: cleanName,
    description: `Chat ${rest.chatPosition === 'right' ? 'à droite' : rest.chatPosition === 'floating' ? 'flottant' : 'à gauche'} · Timeline ${rest.timelineHeight}px`,
    isBuiltIn: false,
    config: rest,
  };
  const next = [newPreset, ...existing].slice(0, 12);
  if (typeof window !== 'undefined') {
    localStorage.setItem(WORKSPACE_PRESETS_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function deleteCustomWorkspacePreset(id: string): WorkspacePreset[] {
  const next = loadCustomWorkspacePresets().filter((p) => p.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(WORKSPACE_PRESETS_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function applyWorkspacePreset(preset: WorkspacePreset): WorkspaceConfig {
  return saveWorkspaceConfig({
    ...preset.config,
    activePresetId: preset.id,
  });
}

export function applyWorkspaceCssVariables(config: WorkspaceConfig): void {
  if (typeof document === 'undefined') return;
  const intensity = Math.max(50, Math.min(100, config.accentIntensityPct)) / 100;
  document.documentElement.style.setProperty('--andrea-accent-intensity', intensity.toFixed(2));
  document.documentElement.dataset.workspaceDensity = config.density;
}

/**
 * Mode Caméléon : Andrea adapte directement l'interface et les modules de l'espace de travail
 * à partir d'une demande en langage naturel.
 */
export function interpretChameleonWorkspaceCommand(
  prompt: string,
  current: WorkspaceConfig
): { matched: boolean; nextConfig: WorkspaceConfig; summary: string; suggestedAspectRatio?: AspectRatio } {
  const lower = prompt.toLowerCase().trim();

  const workspaceCue =
    /(espace|interface|disposition|fen[eê]tre|mode [eé]pur[eé]|mode montage|mode audio|cam[eé]l[eé]on|chat [aà] droite|chat [aà] gauche|chat flottant|timeline plus grande|grande timeline|masque|affiche|cache|enl[eè]ve le panneau|adapte mon|r[eé]initialise l'espace|interface compacte|plus d'espace|plein écran studio)/.test(
      lower
    );

  if (!workspaceCue) {
    return { matched: false, nextConfig: current, summary: '' };
  }

  let next: WorkspaceConfig = {
    ...current,
    visibleModules: { ...current.visibleModules },
    pinnedShortcuts: [...current.pinnedShortcuts],
  };
  const actions: string[] = [];
  let suggestedAspectRatio: AspectRatio | undefined;

  if (lower.includes('réinitialise') || lower.includes('reinitialise') || lower.includes('par défaut') || lower.includes('par defaut') || lower.includes('équilibré') || lower.includes('equilibre')) {
    next = { ...DEFAULT_WORKSPACE_CONFIG, visibleModules: { ...DEFAULT_WORKSPACE_CONFIG.visibleModules } };
    actions.push('espace réinitialisé en Studio Équilibré');
  } else if (lower.includes('épuré') || lower.includes('epure') || lower.includes('minimal') || lower.includes('sans distraction')) {
    const preset = BUILT_IN_WORKSPACE_PRESETS.find((p) => p.id === 'clean_focus')!;
    next = { ...preset.config, activePresetId: preset.id, visibleModules: { ...preset.config.visibleModules } };
    actions.push('Mode Épuré activé (chat flottant + panneau audio masqué)');
  } else if (lower.includes('audio') && (lower.includes('mode') || lower.includes('espace') || lower.includes('rythme'))) {
    const preset = BUILT_IN_WORKSPACE_PRESETS.find((p) => p.id === 'audio_rhythm')!;
    next = { ...preset.config, activePresetId: preset.id, visibleModules: { ...preset.config.visibleModules } };
    actions.push('Espace Audio & Rythme activé avec timeline multi-pistes agrandie');
  } else if (lower.includes('montage rapide') || (lower.includes('adapte') && lower.includes('vertical'))) {
    const preset = BUILT_IN_WORKSPACE_PRESETS.find((p) => p.id === 'fast_montage')!;
    next = { ...preset.config, activePresetId: preset.id, visibleModules: { ...preset.config.visibleModules } };
    if (lower.includes('vertical') || lower.includes('9:16')) {
      suggestedAspectRatio = '9:16';
    }
    actions.push('Espace Montage Rapide activé');
  }

  if (lower.includes('chat à droite') || lower.includes('chat a droite') || lower.includes('discussion à droite')) {
    next.chatPosition = 'right';
    next.visibleModules.andrea_chat = true;
    actions.push('Discussion Andrea déplacée à droite');
  } else if (lower.includes('chat à gauche') || lower.includes('chat a gauche') || lower.includes('discussion à gauche')) {
    next.chatPosition = 'left';
    next.visibleModules.andrea_chat = true;
    actions.push('Discussion Andrea déplacée à gauche');
  } else if (lower.includes('chat flottant') || lower.includes('discussion flottante')) {
    next.chatPosition = 'floating';
    next.visibleModules.andrea_chat = true;
    actions.push('Discussion Andrea passée en fenêtre flottante');
  }

  if (lower.includes('timeline plus grande') || lower.includes('grande timeline') || lower.includes('agrandis la timeline')) {
    next.visibleModules.timeline = true;
    next.timelineHeight = Math.min(330, Math.max(current.timelineHeight + 55, 290));
    actions.push(`timeline agrandie à ${next.timelineHeight}px`);
  } else if (lower.includes('masque la timeline') || lower.includes('cache la timeline')) {
    next.visibleModules.timeline = false;
    actions.push('timeline masquée');
  } else if (lower.includes('affiche la timeline') || lower.includes('remets la timeline')) {
    next.visibleModules.timeline = true;
    actions.push('timeline affichée');
  }

  if (lower.includes('masque le chat') || lower.includes('cache le chat') || lower.includes('masque la discussion')) {
    next.visibleModules.andrea_chat = false;
    actions.push('panneau chat masqué');
  } else if (lower.includes('affiche le chat') || lower.includes('remets le chat')) {
    next.visibleModules.andrea_chat = true;
    actions.push('panneau chat affiché');
  }

  if (lower.includes('masque les musiques') || lower.includes('cache la musique') || lower.includes('masque le panneau audio') || lower.includes('masque l’audio')) {
    next.visibleModules.audio_panel = false;
    actions.push('panneau Musiques & Sons masqué');
  } else if (lower.includes('affiche les musiques') || lower.includes('affiche l’audio') || lower.includes('piste voix') || lower.includes('pistes audio')) {
    next.visibleModules.audio_panel = true;
    next.visibleModules.timeline = true;
    actions.push('panneau Musiques & Sons + pistes audio affichés');
  }

  if (
    lower.includes('masque le conseil') ||
    lower.includes('cache le conseil') ||
    lower.includes('masque l’indice') ||
    lower.includes("masque l'indice") ||
    lower.includes('cache l’indice')
  ) {
    next.visibleModules.hint_banner = false;
    actions.push('case Conseil Psy masquée');
  } else if (
    lower.includes('affiche le conseil') ||
    lower.includes('affiche l’indice') ||
    lower.includes("affiche l'indice")
  ) {
    next.visibleModules.hint_banner = true;
    actions.push('case Conseil Psy affichée');
  }

  if (lower.includes('compact')) {
    next.density = 'compact';
    actions.push('densité compacte activée');
  } else if (lower.includes('confort')) {
    next.density = 'comfortable';
    actions.push('densité confort activée');
  }

  if (lower.includes('accent') && (lower.includes('doux') || lower.includes('discret'))) {
    next.accentIntensityPct = 60;
    actions.push('intensité d’accentuation adoucie (60%)');
  } else if (lower.includes('accent') && (lower.includes('vif') || lower.includes('intense') || lower.includes('fort'))) {
    next.accentIntensityPct = 100;
    actions.push('intensité d’accentuation renforcée (100%)');
  }

  if (actions.length === 0) {
    // Adaptation générique Caméléon si "adapte mon espace" sans mot-clé très spécifique
    next.visibleModules.shortcuts_dock = true;
    if (lower.includes('uniquement') && (lower.includes('lecteur') || lower.includes('aperçu'))) {
      next.visibleModules.audio_panel = false;
      next.visibleModules.hint_banner = false;
      next.timelineHeight = 260;
      actions.push('aperçu principal et timeline mis au premier plan');
    } else {
      next.timelineHeight = 250;
      actions.push('espace personnalisé adapté à votre flux de création');
    }
  }

  const saved = saveWorkspaceConfig({ ...next, activePresetId: actions.length > 0 ? next.activePresetId : 'custom' });
  return {
    matched: true,
    nextConfig: saved,
    summary: `Mode Caméléon appliqué : ${actions.join(', ')}. Vous pouvez aussi tout ajuster manuellement depuis le bouton crayon en haut à gauche.`,
    suggestedAspectRatio,
  };
}
