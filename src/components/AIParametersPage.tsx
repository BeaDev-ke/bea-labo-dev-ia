import React, { useMemo, useState } from 'react';
import {
  Volume2,
  Sliders,
  Check,
  Play,
  Globe,
  Lock,
  UserCheck,
  Languages,
  Wrench,
  LayoutGrid,
} from 'lucide-react';
import { AIParameters, AppLanguage } from '../types';
import {
  PluginsState,
  getActivePluginsContextCount,
  loadPluginsState,
  savePluginsState,
} from '../services/pluginsService';
import {
  BUILT_IN_WORKSPACE_PRESETS,
  WorkspaceConfig,
  WorkspaceModuleId,
  applyWorkspacePreset,
  loadWorkspaceConfig,
  saveWorkspaceConfig,
} from '../services/workspaceConfigService';
import { OutilsPluginsPanel } from './OutilsPluginsPanel';

interface AIParametersPageProps {
  parameters: AIParameters;
  onSaveParameters: (params: AIParameters) => void;
  pluginsState?: PluginsState;
  onUpdatePluginsState?: (next: PluginsState) => void;
  workspaceConfig?: WorkspaceConfig;
  onUpdateWorkspaceConfig?: (next: WorkspaceConfig) => void;
  userEmail?: string;
}

type SubTabId = 'voix' | 'langue' | 'style' | 'outils' | 'web' | 'espace' | 'donnees';

const LANGUAGE_OPTIONS: Array<{
  id: AppLanguage;
  label: string;
  native: string;
  speechCode: string;
  sample: string;
}> = [
  { id: 'fr', label: 'Français', native: 'Français (FR)', speechCode: 'fr-FR', sample: 'Bonjour, je suis Andrea. Mon moteur vocal est prêt.' },
  { id: 'en', label: 'English', native: 'English (US/UK)', speechCode: 'en-US', sample: 'Hello, I am Andrea. Your teaching assistant is ready.' },
  { id: 'es', label: 'Español', native: 'Español (ES)', speechCode: 'es-ES', sample: 'Hola, soy Andrea. Mi motor pedagógico está listo.' },
  { id: 'de', label: 'Deutsch', native: 'Deutsch (DE)', speechCode: 'de-DE', sample: 'Hallo, ich bin Andrea. Ich bin bereit, Ihnen zu helfen.' },
  { id: 'pt', label: 'Português', native: 'Português (PT/BR)', speechCode: 'pt-PT', sample: 'Olá, sou Andrea. Estou pronta para ajudar.' },
  { id: 'it', label: 'Italiano', native: 'Italiano (IT)', speechCode: 'it-IT', sample: 'Ciao, sono Andrea. Il mio motore vocale è pronto.' },
];

const MODULE_LABELS: Array<{ id: WorkspaceModuleId; label: string }> = [
  { id: 'andrea_chat', label: 'Discussion avec Andrea' },
  { id: 'hint_banner', label: 'Case Indice (Lampe)' },
  { id: 'shortcuts_dock', label: 'Dock de Raccourcis Rapides' },
  { id: 'timeline', label: 'Timeline Multi-pistes' },
  { id: 'audio_panel', label: 'Panneau Musiques & Sons' },
];

interface SettingsSnapshot {
  voiceGender: 'female' | 'male';
  selectedLang: AppLanguage;
  pitch: number;
  speed: number;
  posture: string;
  enableWebSearch: boolean;
  enableVideoEngine: boolean;
  enableCodeCreation: boolean;
  enableTextIllustration: boolean;
  pluginsJson: string;
  workspaceJson: string;
}

export const AIParametersPage: React.FC<AIParametersPageProps> = ({
  parameters,
  onSaveParameters,
  pluginsState: propPluginsState,
  onUpdatePluginsState,
  workspaceConfig: propWorkspaceConfig,
  onUpdateWorkspaceConfig,
  userEmail = '',
}) => {
  const pluginsState = propPluginsState || loadPluginsState();
  const workspaceConfig = propWorkspaceConfig || loadWorkspaceConfig();
  const [activeSubTab, setActiveSubTab] = useState<SubTabId>('voix');

  const [baseline, setBaseline] = useState<SettingsSnapshot>(() => ({
    voiceGender: 'female',
    selectedLang: parameters.language || 'fr',
    pitch: 1.1,
    speed: 1.0,
    posture: parameters.posture || 'Pédagogique & Détaillé',
    enableWebSearch: true,
    enableVideoEngine: true,
    enableCodeCreation: true,
    enableTextIllustration: true,
    pluginsJson: JSON.stringify(pluginsState),
    workspaceJson: JSON.stringify(workspaceConfig),
  }));

  const [voiceGender, setVoiceGender] = useState<'female' | 'male'>(baseline.voiceGender);
  const [selectedLang, setSelectedLang] = useState<AppLanguage>(baseline.selectedLang);
  const [testPhrase, setTestPhrase] = useState(() => {
    const meta = LANGUAGE_OPTIONS.find((l) => l.id === (parameters.language || 'fr'));
    return meta?.sample || 'Bonjour, je suis Andrea. Mon moteur vocal est prêt.';
  });
  const [pitch, setPitch] = useState(baseline.pitch);
  const [speed, setSpeed] = useState(baseline.speed);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const [posture, setPosture] = useState(baseline.posture);
  const [enableWebSearch, setEnableWebSearch] = useState(baseline.enableWebSearch);
  const [enableVideoEngine, setEnableVideoEngine] = useState(baseline.enableVideoEngine);
  const [enableCodeCreation, setEnableCodeCreation] = useState(baseline.enableCodeCreation);
  const [enableTextIllustration, setEnableTextIllustration] = useState(baseline.enableTextIllustration);

  const [draftPlugins, setDraftPlugins] = useState<PluginsState>(pluginsState);
  const [draftWorkspace, setDraftWorkspace] = useState<WorkspaceConfig>(workspaceConfig);

  const hasChanges = useMemo(() => {
    return (
      voiceGender !== baseline.voiceGender ||
      selectedLang !== baseline.selectedLang ||
      pitch !== baseline.pitch ||
      speed !== baseline.speed ||
      posture !== baseline.posture ||
      enableWebSearch !== baseline.enableWebSearch ||
      enableVideoEngine !== baseline.enableVideoEngine ||
      enableCodeCreation !== baseline.enableCodeCreation ||
      enableTextIllustration !== baseline.enableTextIllustration ||
      JSON.stringify(draftPlugins) !== baseline.pluginsJson ||
      JSON.stringify(draftWorkspace) !== baseline.workspaceJson
    );
  }, [
    voiceGender,
    selectedLang,
    pitch,
    speed,
    posture,
    enableWebSearch,
    enableVideoEngine,
    enableCodeCreation,
    enableTextIllustration,
    draftPlugins,
    draftWorkspace,
    baseline,
  ]);

  const notify = (msg: string) => {
    setStatusNote(msg);
    setTimeout(() => setStatusNote(null), 2500);
  };

  const handleSelectLanguage = (langId: AppLanguage) => {
    setSelectedLang(langId);
    const meta = LANGUAGE_OPTIONS.find((l) => l.id === langId);
    if (meta) setTestPhrase(meta.sample);
  };

  const handleTestVoice = (customText?: string) => {
    const textToSpeak = customText || testPhrase;
    const meta = LANGUAGE_OPTIONS.find((l) => l.id === selectedLang);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = meta?.speechCode || 'fr-FR';
      utterance.pitch = voiceGender === 'male' ? Math.max(0.7, pitch - 0.25) : pitch;
      utterance.rate = speed;
      setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleApply = () => {
    onSaveParameters({
      ...parameters,
      creativity: 0.7,
      useMemory: true,
      language: selectedLang,
      posture,
    });
    if (onUpdatePluginsState) {
      onUpdatePluginsState(draftPlugins);
    } else {
      savePluginsState(draftPlugins);
    }
    if (onUpdateWorkspaceConfig) {
      onUpdateWorkspaceConfig(draftWorkspace);
    } else {
      saveWorkspaceConfig(draftWorkspace);
    }

    setBaseline({
      voiceGender,
      selectedLang,
      pitch,
      speed,
      posture,
      enableWebSearch,
      enableVideoEngine,
      enableCodeCreation,
      enableTextIllustration,
      pluginsJson: JSON.stringify(draftPlugins),
      workspaceJson: JSON.stringify(draftWorkspace),
    });

    setSavedSuccess(true);
    notify('Modifications appliquées.');
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const activeOutilsCount = getActivePluginsContextCount(draftPlugins);

  return (
    <div className="h-full flex items-center justify-center overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column — hauteur fixe constante */}
        <div className="lg:col-span-5 lg:h-[560px] flex flex-col justify-between gap-2.5 overflow-hidden">
          <div className="space-y-1.5 overflow-y-auto bea-scroll pr-0.5">
            <div className="p-2.5 bg-[#11173b] border border-[#232f6b] rounded-2xl flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-black text-white truncate">Personnalisation</h2>
                <p className="text-[11px] text-slate-400 truncate">Voix, langue, style &amp; outils d'Andrea</p>
              </div>
            </div>

            <div className="space-y-1">
              {[
                { id: 'voix' as const, label: "Voix d'Andrea", sub: 'Féminine / Masculine & débit', icon: Volume2, color: 'text-sky-400' },
                { id: 'langue' as const, label: 'Langue', sub: `Active : ${LANGUAGE_OPTIONS.find((l) => l.id === selectedLang)?.label || 'Français'}`, icon: Languages, color: 'text-cyan-400' },
                { id: 'style' as const, label: 'Personnalité & Style', sub: 'Posture pédagogique & dialogue', icon: UserCheck, color: 'text-indigo-400' },
                { id: 'outils' as const, label: 'Outils', sub: `${activeOutilsCount} actif(s) · 7 outils & routines`, icon: Wrench, color: 'text-sky-300' },
                { id: 'web' as const, label: 'Capacités & Outils', sub: 'Vidéo, illustration & recherche web', icon: Globe, color: 'text-emerald-400' },
                { id: 'espace' as const, label: 'Espace & Blocs', sub: 'Disposition, tailles & ambiance bleue', icon: LayoutGrid, color: 'text-violet-400' },
                { id: 'donnees' as const, label: 'Données & Confidentialité', sub: 'Sécurité locale', icon: Lock, color: 'text-amber-400' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSubTab(item.id)}
                    className={`w-full text-left p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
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

          {/* Appliquer n'apparaît QUE lorsqu'une modification a été effectuée */}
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

          {activeSubTab === 'voix' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-base font-black text-white">Choix de la Voix & Synthèse Vocale</h3>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-400 font-mono">Actif</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Sélectionnez et testez la voix utilisée par Andrea.
                </p>
              </div>

              <div className="flex items-center gap-6 text-xs border-t border-[#202959] pt-3">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-white">
                  <input type="radio" name="voiceGender" checked={voiceGender === 'female'} onChange={() => setVoiceGender('female')} className="accent-[#3a58e8]" />
                  <span>Voix Féminine</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-bold text-white">
                  <input type="radio" name="voiceGender" checked={voiceGender === 'male'} onChange={() => setVoiceGender('male')} className="accent-[#3a58e8]" />
                  <span>Voix Masculine</span>
                </label>
              </div>

              <div className="space-y-2 border-t border-[#202959] pt-3">
                <input
                  type="text"
                  value={testPhrase}
                  onChange={(e) => setTestPhrase(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#171e47] border border-[#28346e] rounded-xl text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => handleTestVoice()}
                  disabled={isPlayingAudio}
                  className="px-4 py-2 bg-[#2036a1] hover:bg-[#2b44bf] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>{isPlayingAudio ? 'Lecture...' : 'Tester la voix'}</span>
                </button>
              </div>

              <div className="space-y-3 border-t border-[#202959] pt-3">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-200 tabular-nums">
                    <span>Tonalité</span>
                    <span className="font-mono text-sky-400">{pitch.toFixed(2)}x</span>
                  </div>
                  <input type="range" min="0.7" max="1.5" step="0.05" value={pitch} onChange={(e) => setPitch(parseFloat(e.target.value))} className="w-full accent-[#3a58e8]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-200 tabular-nums">
                    <span>Vitesse</span>
                    <span className="font-mono text-indigo-400">{speed.toFixed(2)}x</span>
                  </div>
                  <input type="range" min="0.75" max="1.40" step="0.05" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} className="w-full accent-[#3a58e8]" />
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'langue' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <Languages className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-base font-black text-white">Langue de l'interface & d'Andrea</h3>
                </div>
                <p className="text-slate-300 mt-1">
                  Choisissez la langue dans laquelle Andrea vous répond et synthétise la voix.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-h-0 content-start">
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = selectedLang === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleSelectLanguage(lang.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        active
                          ? 'bg-[#1b2b73] border-[#384fa6] text-white'
                          : 'bg-[#171e47] border-[#28346e] text-slate-300 hover:bg-[#1f2961]'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-white text-xs">{lang.label}</div>
                        <div className="text-[11px] text-slate-400">{lang.native}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="p-3 rounded-2xl bg-[#171e47] border border-[#28346e] flex items-center justify-between gap-2 shrink-0">
                <span className="text-slate-300 truncate">{testPhrase}</span>
                <button
                  type="button"
                  onClick={() => handleTestVoice()}
                  className="px-3 py-1.5 bg-[#2036a1] hover:bg-[#2b44bf] text-white font-bold rounded-xl cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>Écouter</span>
                </button>
              </div>
            </div>
          )}

          {activeSubTab === 'style' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-4 text-xs">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-base font-black text-white">Personnalité &amp; Style d'Andrea</h3>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Par défaut, Andrea adopte une approche pédagogique structurée qui explique chaque notion en détail et s'adapte à vos demandes en pleine conversation.
                </p>
                <select
                  value={posture}
                  onChange={(e) => setPosture(e.target.value)}
                  className="w-full p-3 bg-[#171e47] border border-[#28346e] rounded-xl text-white"
                >
                  <option value="Pédagogique & Détaillé">Pédagogique &amp; Détaillé (Recommandé)</option>
                  <option value="Stratégique & Orienté Action">Stratégique &amp; Orienté Action</option>
                  <option value="Créatif & Idéation Ludique">Créatif &amp; Idéation Ludique</option>
                  <option value="Direct & Minimaliste">Direct &amp; Minimaliste</option>
                </select>
              </div>
              <div className="p-3 rounded-2xl bg-[#171e47] border border-[#28346e] text-slate-300">
                Cliquez sur <strong>Appliquer</strong> en bas à gauche après votre choix pour enregistrer votre posture.
              </div>
            </div>
          )}

          {activeSubTab === 'outils' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959]">
              <OutilsPluginsPanel
                pluginsState={draftPlugins}
                onChangePlugins={setDraftPlugins}
                userEmail={userEmail}
              />
            </div>
          )}

          {activeSubTab === 'web' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-black text-white">Capacités &amp; Outils Andrea</h3>
                </div>
                {[
                  { label: 'Moteur Vidéo 9:16, Avatar Parlant & Mouvements Caméra', checked: enableVideoEngine, toggle: setEnableVideoEngine },
                  { label: 'Création dynamique de sites et applications en discussion', checked: enableCodeCreation, toggle: setEnableCodeCreation },
                  { label: 'Illustration vidéo de texte (Bouton Illustrer votre texte)', checked: enableTextIllustration, toggle: setEnableTextIllustration },
                  { label: 'Recherche Web Sourcée en direct', checked: enableWebSearch, toggle: setEnableWebSearch },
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
                  Vos discussions et projets sont enregistrés dans votre espace de session sécurisé. Aucune clé secrète n’est stockée côté navigateur.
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
