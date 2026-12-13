import React, { useMemo, useState } from 'react';
import {
  Volume2,
  Check,
  Play,
  UserCheck,
  Languages,
  Wrench,
  Palette,
} from 'lucide-react';
import { AIParameters, AppLanguage } from '../types';
import {
  PluginsState,
  getActivePluginsContextCount,
  loadPluginsState,
  savePluginsState,
} from '../services/pluginsService';
import { OutilsPluginsPanel } from './OutilsPluginsPanel';

interface PersonnalisationHubPageProps {
  parameters: AIParameters;
  onSaveParameters: (params: AIParameters) => void;
  pluginsState?: PluginsState;
  onUpdatePluginsState?: (next: PluginsState) => void;
  userEmail?: string;
}

type PersoSubTabId = 'voix' | 'langue' | 'style' | 'outils';

const VOICE_STORAGE_KEY = 'andrea_voice_settings_v1';

interface StoredVoiceSettings {
  voiceGender: 'female' | 'male';
  pitch: number;
  speed: number;
}

function loadVoiceSettings(): StoredVoiceSettings {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(VOICE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredVoiceSettings>;
        return {
          voiceGender: parsed.voiceGender === 'male' ? 'male' : 'female',
          pitch: typeof parsed.pitch === 'number' ? parsed.pitch : 1.1,
          speed: typeof parsed.speed === 'number' ? parsed.speed : 1.0,
        };
      }
    } catch {}
  }
  return { voiceGender: 'female', pitch: 1.1, speed: 1.0 };
}

const LANGUAGE_OPTIONS: Array<{
  id: AppLanguage;
  label: string;
  native: string;
  speechCode: string;
  sample: string;
}> = [
  { id: 'fr', label: 'Français', native: 'Français (FR)', speechCode: 'fr-FR', sample: 'Bonjour, je suis Andrea. Mon moteur vocal est prêt.' },
  { id: 'en', label: 'English', native: 'English (US/UK)', speechCode: 'en-US', sample: 'Hello, I am Andrea. Your assistant is ready.' },
  { id: 'es', label: 'Español', native: 'Español (ES)', speechCode: 'es-ES', sample: 'Hola, soy Andrea. Mi motor está listo.' },
  { id: 'de', label: 'Deutsch', native: 'Deutsch (DE)', speechCode: 'de-DE', sample: 'Hallo, ich bin Andrea. Ich bin bereit, Ihnen zu helfen.' },
  { id: 'pt', label: 'Português', native: 'Português (PT/BR)', speechCode: 'pt-PT', sample: 'Olá, sou Andrea. Estou pronta para ajudar.' },
  { id: 'it', label: 'Italiano', native: 'Italiano (IT)', speechCode: 'it-IT', sample: 'Ciao, sono Andrea. Il mio motore vocale è pronto.' },
];

interface PersoSnapshot {
  voiceGender: 'female' | 'male';
  selectedLang: AppLanguage;
  pitch: number;
  speed: number;
  posture: string;
  pluginsJson: string;
}

export const PersonnalisationHubPage: React.FC<PersonnalisationHubPageProps> = ({
  parameters,
  onSaveParameters,
  pluginsState: propPluginsState,
  onUpdatePluginsState,
  userEmail = '',
}) => {
  const pluginsState = propPluginsState || loadPluginsState();
  const [activeSubTab, setActiveSubTab] = useState<PersoSubTabId>('voix');

  const [baseline, setBaseline] = useState<PersoSnapshot>(() => {
    const storedVoice = loadVoiceSettings();
    return {
      voiceGender: storedVoice.voiceGender,
      selectedLang: parameters.language || 'fr',
      pitch: storedVoice.pitch,
      speed: storedVoice.speed,
      posture: parameters.posture || 'Pédagogique & Détaillé',
      pluginsJson: JSON.stringify(pluginsState),
    };
  });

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
  const [draftPlugins, setDraftPlugins] = useState<PluginsState>(pluginsState);

  const hasChanges = useMemo(() => {
    return (
      voiceGender !== baseline.voiceGender ||
      selectedLang !== baseline.selectedLang ||
      pitch !== baseline.pitch ||
      speed !== baseline.speed ||
      posture !== baseline.posture ||
      JSON.stringify(draftPlugins) !== baseline.pluginsJson
    );
  }, [voiceGender, selectedLang, pitch, speed, posture, draftPlugins, baseline]);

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
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        VOICE_STORAGE_KEY,
        JSON.stringify({ voiceGender, pitch, speed })
      );
    }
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

    setBaseline({
      voiceGender,
      selectedLang,
      pitch,
      speed,
      posture,
      pluginsJson: JSON.stringify(draftPlugins),
    });

    setSavedSuccess(true);
    notify('Personnalisation appliquée.');
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const activeOutilsCount = getActivePluginsContextCount(draftPlugins);

  return (
    <div className="h-full flex items-center justify-center overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column — hauteur fixe constante */}
        <div className="lg:col-span-5 lg:h-[560px] flex flex-col justify-between gap-2.5 overflow-hidden">
          <div className="space-y-2 overflow-y-auto bea-scroll pr-0.5">
            <div className="p-3 bg-[#11173b] border border-[#232f6b] rounded-2xl flex items-center gap-2.5">
              <Palette className="w-5 h-5 text-sky-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-black text-white truncate">Personnalisation</h2>
                <p className="text-[11px] text-slate-400 truncate">
                  Voix d&apos;Andrea, langue, personnalité &amp; outils
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {[
                {
                  id: 'voix' as const,
                  label: "Voix d'Andrea",
                  sub: 'Féminine / Masculine & débit',
                  icon: Volume2,
                  color: 'text-sky-400',
                },
                {
                  id: 'langue' as const,
                  label: 'Langue',
                  sub: `Active : ${LANGUAGE_OPTIONS.find((l) => l.id === selectedLang)?.label || 'Français'}`,
                  icon: Languages,
                  color: 'text-cyan-400',
                },
                {
                  id: 'style' as const,
                  label: 'Personnalité & Style',
                  sub: 'Posture pédagogique & dialogue',
                  icon: UserCheck,
                  color: 'text-indigo-400',
                },
                {
                  id: 'outils' as const,
                  label: 'Outils',
                  sub: `${activeOutilsCount} actif(s) · 7 outils & routines`,
                  icon: Wrench,
                  color: 'text-sky-300',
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

          {activeSubTab === 'voix' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-base font-black text-white">Choix de la Voix &amp; Synthèse Vocale</h3>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-400 font-mono">Actif</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Sélectionnez et testez la voix utilisée par Andrea.
                </p>
              </div>

              <div className="flex items-center gap-6 text-xs border-t border-[#202959] pt-3">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-white">
                  <input
                    type="radio"
                    name="voiceGender"
                    checked={voiceGender === 'female'}
                    onChange={() => setVoiceGender('female')}
                    className="accent-[#3a58e8]"
                  />
                  <span>Voix Féminine</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-bold text-white">
                  <input
                    type="radio"
                    name="voiceGender"
                    checked={voiceGender === 'male'}
                    onChange={() => setVoiceGender('male')}
                    className="accent-[#3a58e8]"
                  />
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
                  <input
                    type="range"
                    min="0.7"
                    max="1.5"
                    step="0.05"
                    value={pitch}
                    onChange={(e) => setPitch(parseFloat(e.target.value))}
                    className="w-full accent-[#3a58e8]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-200 tabular-nums">
                    <span>Vitesse</span>
                    <span className="font-mono text-indigo-400">{speed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.40"
                    step="0.05"
                    value={speed}
                    onChange={(e) => setSpeed(parseFloat(e.target.value))}
                    className="w-full accent-[#3a58e8]"
                  />
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'langue' && (
            <div className="flex-1 h-full min-h-0 overflow-y-auto bea-scroll p-5 rounded-3xl bg-[#0f1433] border border-[#202959] flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <Languages className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-base font-black text-white">Langue de l&apos;interface &amp; d&apos;Andrea</h3>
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
                  <h3 className="text-base font-black text-white">Personnalité &amp; Style d&apos;Andrea</h3>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Par défaut, Andrea adopte une approche pédagogique structurée qui explique chaque notion en détail et s&apos;adapte à vos demandes en pleine conversation.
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
                deferSave
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
