import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  ArrowRight,
  RefreshCw,
  Sliders,
  Plus,
  Trash2,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  Maximize2,
  Minimize2,
  X,
  Flame,
  Target,
  StickyNote,
  Copy,
  Wand2,
  Trophy,
} from 'lucide-react';
import {
  BEHAVIORAL_METHODS,
  BehavioralSituationProfile,
  detectBehavioralSituation,
} from '../services/behavioralCoachHelper';
import { detectAiWritingSigns, humanizeText } from '../services/textHumanizer';

interface CustomStep {
  id: string;
  label: string;
  duree: string;
  prioritaire?: boolean;
}

interface ModulePrefs {
  methodes: boolean;
  intention: boolean;
  minuteur: boolean;
  semaine: boolean;
  planning: boolean;
  journal: boolean;
}

interface PersonalizationAnswers {
  moment: string;
  duree: string;
  frein: string;
  frequence: string;
  ton: string;
  modules: ModulePrefs;
}

interface ProjectMilestone {
  id: string;
  label: string;
  done: boolean;
}

interface SavedProgram {
  but: string;
  scenarioKey: string;
  conseilCle: string;
  methodesIds: string[];
  modeAllege: boolean;
  accentThemeId?: string;
  reponses: PersonalizationAnswers;
  steps: CustomStep[];
  actionsValidees: string[];
  milestones?: ProjectMilestone[];
  joursCoches: string[];
  serieJours: number;
  meilleureSerie?: number;
  derniereValidation: string | null;
  engageAujourdhui: boolean;
  champs: {
    si: string;
    alors: string;
    recompense: string;
    journal: string;
    obstaclePlan?: string;
  };
}

interface FocusPalette {
  id: string;
  name: string;
  primary: string;
  soft: string;
  border: string;
  gradient: string;
}

const FOCUS_PALETTES: FocusPalette[] = [
  {
    id: 'cobalt',
    name: 'Cobalt',
    primary: '#60A5FA',
    soft: 'rgba(96, 165, 250, 0.16)',
    border: 'rgba(96, 165, 250, 0.48)',
    gradient: 'linear-gradient(135deg, rgba(59, 130, 246, 0.24), rgba(13, 15, 18, 0.96) 65%)',
  },
  {
    id: 'emeraude',
    name: 'Émeraude',
    primary: '#34D399',
    soft: 'rgba(52, 211, 153, 0.16)',
    border: 'rgba(52, 211, 153, 0.48)',
    gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(13, 15, 18, 0.96) 65%)',
  },
  {
    id: 'ambre',
    name: 'Ambre',
    primary: '#FBBF24',
    soft: 'rgba(251, 191, 36, 0.16)',
    border: 'rgba(251, 191, 36, 0.48)',
    gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(13, 15, 18, 0.96) 65%)',
  },
  {
    id: 'corail',
    name: 'Corail',
    primary: '#FB7185',
    soft: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.48)',
    gradient: 'linear-gradient(135deg, rgba(244, 63, 94, 0.24), rgba(13, 15, 18, 0.96) 65%)',
  },
  {
    id: 'violet',
    name: 'Violet',
    primary: '#A78BFA',
    soft: 'rgba(167, 139, 250, 0.16)',
    border: 'rgba(167, 139, 250, 0.48)',
    gradient: 'linear-gradient(135deg, rgba(139, 92, 246, 0.24), rgba(13, 15, 18, 0.96) 65%)',
  },
  {
    id: 'turquoise',
    name: 'Turquoise',
    primary: '#22D3EE',
    soft: 'rgba(34, 211, 238, 0.16)',
    border: 'rgba(34, 211, 238, 0.48)',
    gradient: 'linear-gradient(135deg, rgba(6, 182, 212, 0.24), rgba(13, 15, 18, 0.96) 65%)',
  },
];

function pickDefaultPaletteId(seed: string): string {
  const clean = (seed || 'andrea').trim().toLowerCase();
  let sum = 0;
  for (let i = 0; i < clean.length; i += 1) {
    sum += clean.charCodeAt(i);
  }
  return FOCUS_PALETTES[sum % FOCUS_PALETTES.length].id;
}

const TIMER_QUICK_MINUTES = [2, 5, 10, 15, 25, 45];

const STORAGE_KEY = 'andrea_accompagnement_v3';
const JOURS_SEMAINE = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MOMENTS = ['Le matin au réveil', 'Pause de midi', 'Fin d’après-midi', 'Le soir au calme'];
const DUREES = ['5 min', '10 min', '15 min', '25 min'];
const FREINS = [
  'Manque d’élan pour démarrer',
  'Distractions (téléphone, bruits)',
  'Peur de mal faire / perfectionnisme',
  'Manque de régularité / oubli',
];
const FREQUENCES = ['3 jours', '4 jours', '5 jours', 'Tous les jours'];
const TONS = ['Bienveillant', 'Direct & concret', 'Challengeant'];

const DEFAULT_MODULES: ModulePrefs = {
  methodes: true,
  intention: true,
  minuteur: true,
  semaine: true,
  planning: true,
  journal: true,
};

const MODULE_OPTIONS: Array<{ key: keyof ModulePrefs; label: string }> = [
  { key: 'methodes', label: 'Méthodes & biais expliqués' },
  { key: 'intention', label: 'Plan Si… alors… à remplir' },
  { key: 'minuteur', label: 'Minuteur Loi de Parkinson' },
  { key: 'semaine', label: 'Grille de suivi 7 jours' },
  { key: 'planning', label: 'Rythme sur 3 jours' },
  { key: 'journal', label: 'Notes & bilan rapide' },
];

export interface AccompagnementPageProps {
  displayName: string;
  initialSituation?: string;
  situationVersion?: number;
  embedded?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onClose?: () => void;
}

export const AccompagnementPage: React.FC<AccompagnementPageProps> = ({
  displayName,
  initialSituation,
  situationVersion = 0,
  embedded = false,
  isFullscreen = false,
  onToggleFullscreen,
  onClose,
}) => {
  const [saved, setSaved] = useState<SavedProgram | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('andrea_accompagnement_v2');
      return raw ? (JSON.parse(raw) as SavedProgram) : null;
    } catch {
      return null;
    }
  });

  const [phase, setPhase] = useState<'choisir' | 'personnaliser' | 'espace'>(() => {
    if (initialSituation && initialSituation.trim()) return 'personnaliser';
    return saved ? 'espace' : 'choisir';
  });
  const [goalInput, setGoalInput] = useState('');
  const [draftSituation, setDraftSituation] = useState(() => initialSituation?.trim() || '');
  const [draftScenario, setDraftScenario] = useState<BehavioralSituationProfile>(() =>
    detectBehavioralSituation(initialSituation || '')
  );
  const [answers, setAnswers] = useState<PersonalizationAnswers>(() => ({
    moment: MOMENTS[2],
    duree: `${detectBehavioralSituation(initialSituation || '').dureeDefaut} min`,
    frein: FREINS[0],
    frequence: FREQUENCES[1],
    ton: TONS[0],
    modules: { ...DEFAULT_MODULES },
  }));

  const [showCustomizePanel, setShowCustomizePanel] = useState(false);
  const [newStepText, setNewStepText] = useState('');
  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [activeFocusTab, setActiveFocusTab] = useState<'focus' | 'plan' | 'notes' | 'methodes'>('focus');
  const [humanizerDraft, setHumanizerDraft] = useState('');
  const [humanizerResult, setHumanizerResult] = useState('');
  const [humanizerNotes, setHumanizerNotes] = useState('');
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerInitial, setTimerInitial] = useState(15 * 60);
  const [timerSeconds, setTimerSeconds] = useState(15 * 60);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Si Discussion demande d'ouvrir une nouvelle situation dans l'espace latéral
  useEffect(() => {
    if (!initialSituation || !initialSituation.trim()) return;
    const clean = initialSituation.trim();
    const detected = detectBehavioralSituation(clean);
    setDraftSituation(clean);
    setDraftScenario(detected);
    setAnswers((prev) => ({
      ...prev,
      duree: `${detected.dureeDefaut} min`,
      modules: prev.modules || { ...DEFAULT_MODULES },
    }));
    setPhase('personnaliser');
  }, [initialSituation, situationVersion]);

  useEffect(() => {
    if (saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      const min = parseInt(saved.reponses.duree, 10) || 15;
      const targetSec = Math.max(60, (saved.modeAllege ? Math.min(5, min) : min) * 60);
      if (!timerRunning && timerInitial !== targetSec) {
        setTimerInitial(targetSec);
        setTimerSeconds(targetSec);
      }
    }
  }, [saved, timerRunning, timerInitial]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setFeedbackMsg('Session terminée. Accordez-vous la récompense prévue dans votre plan.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const showTempFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(''), 3200);
  };

  const openPersonalization = (situationText: string) => {
    const clean = situationText.trim();
    if (!clean) return;
    const sc = detectBehavioralSituation(clean);
    setDraftSituation(clean);
    setDraftScenario(sc);
    setAnswers((prev) => ({
      ...prev,
      duree: `${sc.dureeDefaut} min`,
      modules: prev.modules || { ...DEFAULT_MODULES },
    }));
    setPhase('personnaliser');
    setGoalInput('');
  };

  const finalizeProgram = () => {
    const min = parseInt(answers.duree, 10) || draftScenario.dureeDefaut;
    const methodIds = [...draftScenario.methodes];
    if (answers.frein.toLowerCase().includes('distraction') && !methodIds.includes('reduction_friction')) {
      methodIds[2] = 'reduction_friction';
    } else if (answers.frein.toLowerCase().includes('peur') && !methodIds.includes('effet_spotlight')) {
      methodIds[2] = 'effet_spotlight';
    } else if (answers.frein.toLowerCase().includes('régularité') && !methodIds.includes('empilement_habitudes')) {
      methodIds[2] = 'empilement_habitudes';
    }

    const steps: CustomStep[] = [
      {
        id: 's1',
        label: `Micro-départ (2 min) : ${draftScenario.action}`,
        duree: '2 min',
        prioritaire: true,
      },
      {
        id: 's2',
        label: `Bloc borné (Loi de Parkinson) : avancer pendant ${min} min sans interruption`,
        duree: `${min} min`,
      },
      {
        id: 's3',
        label: `Repère d’environnement : ${draftScenario.nudge}`,
        duree: '2 min',
      },
      {
        id: 's4',
        label: 'Valider la case du jour et profiter de la récompense choisie',
        duree: '5 min',
      },
    ];

    const sec = Math.max(60, min * 60);
    setTimerInitial(sec);
    setTimerSeconds(sec);
    setTimerRunning(false);

    const nextProgram: SavedProgram = {
      but: draftSituation,
      scenarioKey: draftScenario.key,
      conseilCle: draftScenario.conseilCle,
      methodesIds: Array.from(new Set(methodIds)),
      modeAllege: false,
      accentThemeId: saved?.accentThemeId || pickDefaultPaletteId(`${displayName}_${draftSituation}`),
      reponses: { ...answers, modules: { ...answers.modules } },
      steps,
      actionsValidees: [],
      milestones: [
        { id: 'ms_1', label: 'Clarifier la première étape concrète', done: false },
        { id: 'ms_2', label: 'Tenir une première série de 3 jours', done: false },
        { id: 'ms_3', label: 'Faire le point et ajuster le rythme', done: false },
      ],
      joursCoches: saved?.joursCoches || [],
      serieJours: saved?.serieJours || 0,
      meilleureSerie: saved?.meilleureSerie || saved?.serieJours || 0,
      derniereValidation: saved?.derniereValidation || null,
      engageAujourdhui: false,
      champs: {
        si: `j’arrive à mon créneau « ${answers.moment.toLowerCase()} »`,
        alors: draftScenario.action,
        recompense: draftScenario.recompense,
        journal: '',
        obstaclePlan: `Si ${answers.frein.toLowerCase()}, je réduis la session à 2 minutes sans tout abandonner.`,
      },
    };
    setSaved(nextProgram);
    setActiveFocusTab('focus');
    setPhase('espace');
    setShowCustomizePanel(false);
    showTempFeedback('Votre espace est prêt. Toutes les cases sont modifiables.');
  };

  const recordDailyStreak = (program: SavedProgram): { serieJours: number; meilleureSerie: number; derniereValidation: string; updated: boolean } => {
    const today = new Date().toISOString().slice(0, 10);
    if (program.derniereValidation === today) {
      return {
        serieJours: program.serieJours,
        meilleureSerie: Math.max(program.meilleureSerie || 0, program.serieJours),
        derniereValidation: today,
        updated: false,
      };
    }
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const nextStreak = program.derniereValidation === yesterday ? program.serieJours + 1 : 1;
    return {
      serieJours: nextStreak,
      meilleureSerie: Math.max(program.meilleureSerie || 0, nextStreak),
      derniereValidation: today,
      updated: true,
    };
  };

  const toggleStep = (stepId: string) => {
    if (!saved) return;
    const already = saved.actionsValidees.includes(stepId);
    const nextActions = already
      ? saved.actionsValidees.filter((x) => x !== stepId)
      : [...saved.actionsValidees, stepId];

    let nextStreak = saved.serieJours;
    let nextBest = Math.max(saved.meilleureSerie || 0, saved.serieJours);
    let nextDate = saved.derniereValidation;
    if (!already) {
      const streakRes = recordDailyStreak(saved);
      nextStreak = streakRes.serieJours;
      nextBest = streakRes.meilleureSerie;
      nextDate = streakRes.derniereValidation;
      if (streakRes.updated) {
        showTempFeedback(`Bravo : ${nextStreak} ${nextStreak > 1 ? 'jours consécutifs' : 'jour validé'}.`);
      }
    }
    setSaved({
      ...saved,
      actionsValidees: nextActions,
      serieJours: nextStreak,
      meilleureSerie: nextBest,
      derniereValidation: nextDate,
    });
  };

  const toggleJour = (jour: string) => {
    if (!saved) return;
    const exists = saved.joursCoches.includes(jour);
    const nextJours = exists
      ? saved.joursCoches.filter((j) => j !== jour)
      : [...saved.joursCoches, jour];
    setSaved({ ...saved, joursCoches: nextJours });
  };

  const addCustomStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saved || !newStepText.trim()) return;
    const step: CustomStep = {
      id: `custom_${Date.now()}`,
      label: newStepText.trim(),
      duree: 'Action perso',
    };
    setSaved({ ...saved, steps: [...saved.steps, step] });
    setNewStepText('');
  };

  const deleteStep = (stepId: string) => {
    if (!saved) return;
    setSaved({
      ...saved,
      steps: saved.steps.filter((s) => s.id !== stepId),
      actionsValidees: saved.actionsValidees.filter((id) => id !== stepId),
    });
  };

  const toggleModule = (key: keyof ModulePrefs) => {
    if (!saved) return;
    setSaved({
      ...saved,
      reponses: {
        ...saved.reponses,
        modules: {
          ...saved.reponses.modules,
          [key]: !saved.reponses.modules[key],
        },
      },
    });
  };

  const toggleModeAllege = () => {
    if (!saved) return;
    const nextAllege = !saved.modeAllege;
    setTimerRunning(false);
    setSaved({ ...saved, modeAllege: nextAllege });
    showTempFeedback(
      nextAllege
        ? 'Version allégée activée : concentrez-vous sur la première case de 2 minutes.'
        : 'Rythme complet rétabli.'
    );
  };

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const progressPct = useMemo(() => {
    if (!saved || !saved.steps.length) return 0;
    const done = saved.steps.filter((s) => saved.actionsValidees.includes(s.id)).length;
    return Math.round((done / saved.steps.length) * 100);
  }, [saved]);

  const weeklyTarget = saved
    ? saved.reponses.frequence.toLowerCase().includes('tous')
      ? 7
      : parseInt(saved.reponses.frequence, 10) || 4
    : 4;

  const cleanName = displayName && displayName !== 'Utilisateur' && displayName !== 'Member' ? displayName : '';

  const canvasHeader = embedded ? (
    <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)]">
      <div className="min-w-0 flex items-center gap-2 text-xs">
        <span className="font-bold text-[var(--andrea-text)] truncate">Espace Accompagnement</span>
        <span className="text-[var(--andrea-text-sec)]" aria-hidden="true">·</span>
        <span className="text-[var(--andrea-accent)] font-medium truncate">
          {phase === 'choisir'
            ? 'Nouvel objectif'
            : phase === 'personnaliser'
            ? 'Personnalisation'
            : 'Actif'}
        </span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Réduire le panneau' : 'Agrandir le panneau'}
            title={isFullscreen ? 'Réduire' : 'Agrandir'}
            className="p-1.5 rounded-lg text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface)] cursor-pointer transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’espace accompagnement"
            title="Fermer"
            className="p-1.5 rounded-lg text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface)] cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  ) : null;

  const wrapperClass = embedded
    ? 'h-full min-h-0 flex flex-col bg-[var(--andrea-surface)] border border-[var(--andrea-border)] rounded-2xl overflow-hidden shadow-lg'
    : 'h-full overflow-y-auto bea-scroll p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto';

  const scrollBodyClass = embedded
    ? 'flex-1 min-h-0 overflow-y-auto bea-scroll p-4 sm:p-5 space-y-5'
    : 'space-y-5';

  // VUE 1 : SAISIE LIBRE (aucun bouton de mise en situation)
  if (phase === 'choisir') {
    return (
      <div className={wrapperClass}>
        {canvasHeader}
        <div className={scrollBodyClass}>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[var(--andrea-accent)]">
              Espace dédié au passage à l’action
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--andrea-text)] tracking-tight">
              {cleanName
                ? `${cleanName}, sur quoi voulez-vous avancer ?`
                : 'Sur quoi voulez-vous avancer ?'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--andrea-text-sec)] leading-relaxed">
              Écrivez librement ce qui vous freine ou l’objectif que vous souhaitez atteindre. Andrea identifie les biais cognitifs et méthodes prouvées adaptés, puis construit un espace modifiable avec cases à cocher.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              openPersonalization(goalInput);
            }}
            className="bea-card flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
          >
            <input
              type="text"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="Décrivez librement votre situation ou objectif..."
              className="andrea-input flex-1 rounded-xl px-4 py-3 text-sm"
            />
            <button
              type="submit"
              disabled={!goalInput.trim()}
              className="andrea-cta px-5 py-3 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-45"
            >
              <span>Analyser &amp; personnaliser</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {saved && (
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => setPhase('espace')}
                className="text-xs font-semibold text-[var(--andrea-accent)] hover:underline cursor-pointer"
              >
                Revenir à mon programme en cours (« {saved.but.slice(0, 42)}{saved.but.length > 42 ? '…' : ''} »)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // VUE 2 : MÉTHODES EXPLIQUÉES + PERSONNALISATION DE L'ESPACE
  if (phase === 'personnaliser') {
    const selectedMethodes = draftScenario.methodes
      .map((id) => BEHAVIORAL_METHODS[id])
      .filter(Boolean);

    return (
      <div className={wrapperClass}>
        {canvasHeader}
        <div className={scrollBodyClass}>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPhase('choisir')}
              className="text-xs font-semibold text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Modifier ma demande</span>
            </button>
            {saved && (
              <button
                type="button"
                onClick={() => setPhase('espace')}
                className="text-xs font-semibold text-[var(--andrea-accent)] hover:underline cursor-pointer"
              >
                Voir mon programme actuel
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[var(--andrea-accent)]">
              Analyse comportementale d’Andrea
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--andrea-text)] tracking-tight">
              « {draftSituation} »
            </h2>
            <p className="text-xs sm:text-sm text-[var(--andrea-text-sec)] leading-relaxed">
              {draftScenario.conseilCle}
            </p>
          </div>

          <div className={`grid grid-cols-1 ${embedded && !isFullscreen ? '' : 'md:grid-cols-3'} gap-3`}>
            {selectedMethodes.map((m) => (
              <div key={m.id} className="bea-card space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--andrea-accent)]">
                  {m.categorie}
                </div>
                <h3 className="text-sm font-bold text-[var(--andrea-text)]">{m.nom}</h3>
                <p className="text-xs text-[var(--andrea-text)] leading-relaxed font-medium">
                  {m.resume}
                </p>
                <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
                  {m.explication}
                </p>
              </div>
            ))}
          </div>

          <div className="bea-card space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--andrea-text)]">
                Personnalisez votre espace Accompagnement
              </h3>
              <p className="text-xs text-[var(--andrea-text-sec)] mt-0.5">
                Vos choix calibrent votre plan Si… alors…, votre minuteur et les cases à cocher.
              </p>
            </div>

            <div className={`grid grid-cols-1 ${embedded && !isFullscreen ? '' : 'md:grid-cols-2'} gap-4 text-xs`}>
              <div className="space-y-2">
                <div className="font-semibold text-[var(--andrea-text)]">1. Moment le plus réaliste</div>
                <div className="grid grid-cols-2 gap-2">
                  {MOMENTS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAnswers({ ...answers, moment: m })}
                      className={`p-2 rounded-xl border text-left font-medium cursor-pointer transition-colors ${
                        answers.moment === m
                          ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                          : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[var(--andrea-text)]">2. Durée courte au quotidien</div>
                <div className="grid grid-cols-4 gap-2">
                  {DUREES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setAnswers({ ...answers, duree: d })}
                      className={`p-2 rounded-xl border text-center font-medium cursor-pointer transition-colors tabular-nums ${
                        answers.duree === d
                          ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                          : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[var(--andrea-text)]">3. Votre frein principal</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FREINS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setAnswers({ ...answers, frein: f })}
                      className={`p-2 rounded-xl border text-left font-medium cursor-pointer transition-colors ${
                        answers.frein === f
                          ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                          : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[var(--andrea-text)]">4. Objectif par semaine &amp; ton</div>
                <div className="grid grid-cols-4 gap-2">
                  {FREQUENCES.map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setAnswers({ ...answers, frequence: freq })}
                      className={`p-2 rounded-xl border text-center font-medium cursor-pointer transition-colors ${
                        answers.frequence === freq
                          ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                          : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {TONS.map((ton) => (
                    <button
                      key={ton}
                      type="button"
                      onClick={() => setAnswers({ ...answers, ton })}
                      className={`p-2 rounded-xl border text-center font-medium cursor-pointer transition-colors ${
                        answers.ton === ton
                          ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                          : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                      }`}
                    >
                      {ton}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--andrea-border)]">
              <div className="text-xs font-semibold text-[var(--andrea-text)]">
                5. Modules à afficher dans votre espace
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {MODULE_OPTIONS.map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] cursor-pointer"
                  >
                    <span className="text-[var(--andrea-text)] font-medium">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={answers.modules[opt.key]}
                      onChange={() =>
                        setAnswers({
                          ...answers,
                          modules: {
                            ...answers.modules,
                            [opt.key]: !answers.modules[opt.key],
                          },
                        })
                      }
                      className="w-4 h-4 accent-[var(--andrea-accent)] cursor-pointer shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={finalizeProgram}
                className="andrea-cta px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
              >
                <span>Générer mon programme interactif</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // VUE 3 : ESPACE FOCUS COLORÉ & COMPLET
  if (!saved) return null;

  const activePalette =
    FOCUS_PALETTES.find((p) => p.id === (saved.accentThemeId || pickDefaultPaletteId(displayName))) ||
    FOCUS_PALETTES[0];
  const visibleSteps = saved.modeAllege ? saved.steps.slice(0, 2) : saved.steps;
  const activeMethodes = saved.methodesIds.map((id) => BEHAVIORAL_METHODS[id]).filter(Boolean);
  const mods = saved.reponses.modules || DEFAULT_MODULES;
  const completedCount = visibleSteps.filter((s) => saved.actionsValidees.includes(s.id)).length;
  const milestones = saved.milestones || [];
  const milestonesDone = milestones.filter((ms) => ms.done).length;
  const bestStreak = Math.max(saved.meilleureSerie || 0, saved.serieJours);
  const timerPct = timerInitial
    ? Math.round(((timerInitial - timerSeconds) / timerInitial) * 100)
    : 0;
  const compactGrid = embedded && !isFullscreen;

  const handleValidateEngagement = () => {
    const streakRes = recordDailyStreak(saved);
    setSaved({
      ...saved,
      engageAujourdhui: true,
      serieJours: streakRes.serieJours,
      meilleureSerie: streakRes.meilleureSerie,
      derniereValidation: streakRes.derniereValidation,
    });
    if (streakRes.updated) {
      showTempFeedback(`Série mise à jour : ${streakRes.serieJours} ${streakRes.serieJours > 1 ? 'jours consécutifs' : 'jour'}.`);
    }
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneText.trim()) return;
    const next: ProjectMilestone = {
      id: `ms_${Date.now()}`,
      label: newMilestoneText.trim(),
      done: false,
    };
    setSaved({ ...saved, milestones: [...milestones, next] });
    setNewMilestoneText('');
  };

  const handleToggleMilestone = (id: string) => {
    setSaved({
      ...saved,
      milestones: milestones.map((ms) => (ms.id === id ? { ...ms, done: !ms.done } : ms)),
    });
  };

  const handleDeleteMilestone = (id: string) => {
    setSaved({
      ...saved,
      milestones: milestones.filter((ms) => ms.id !== id),
    });
  };

  const handleRunHumanizer = () => {
    const clean = humanizerDraft.trim();
    if (!clean) return;
    const signs = detectAiWritingSigns(clean);
    setHumanizerResult(humanizeText(clean, 'fr'));
    setHumanizerNotes(
      signs.length > 0
        ? `Points corrigés : ${signs.map((s) => s.match).slice(0, 4).join(', ')}`
        : 'Texte déjà naturel, rythme légèrement assoupli.'
    );
  };

  return (
    <div
      className={wrapperClass}
      style={
        {
          '--acc-color': activePalette.primary,
          '--acc-soft': activePalette.soft,
          '--acc-border': activePalette.border,
        } as React.CSSProperties
      }
    >
      {canvasHeader}
      <div className={scrollBodyClass}>
        {/* En-tête projet coloré + sélecteur de couleur utilisateur */}
        <div
          className="rounded-3xl p-4 sm:p-5 border space-y-4"
          style={{
            background: activePalette.gradient,
            borderColor: activePalette.border,
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-medium text-[var(--andrea-text-sec)] flex flex-wrap items-center gap-1.5">
                <span className="font-bold" style={{ color: activePalette.primary }}>
                  {saved.modeAllege ? 'Version allégée' : 'Espace de focus projet'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{saved.reponses.moment}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{saved.reponses.duree}</span>
                <span aria-hidden="true">·</span>
                <span>{saved.reponses.frequence} / sem.</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--andrea-text)] tracking-tight break-words">
                {saved.but}
              </h2>
            </div>

            {/* Pastilles de couleur personnelles */}
            <div className="flex items-center gap-1.5 shrink-0" aria-label="Couleur de votre espace">
              {FOCUS_PALETTES.map((pal) => {
                const selected = pal.id === activePalette.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    title={`Thème ${pal.name}`}
                    aria-label={`Couleur ${pal.name}`}
                    onClick={() => setSaved({ ...saved, accentThemeId: pal.id })}
                    className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                      selected ? 'scale-125 ring-2 ring-white/90' : 'opacity-70 hover:opacity-100 hover:scale-110'
                    }`}
                    style={{ backgroundColor: pal.primary }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'focus' as const, label: 'Focus & Étapes', icon: Flame },
                { id: 'plan' as const, label: 'Plan & Jalons', icon: Target },
                { id: 'notes' as const, label: 'Notes & Humaniseur', icon: StickyNote },
                { id: 'methodes' as const, label: 'Méthodes', icon: BookOpen },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeFocusTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFocusTab(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all border whitespace-nowrap ${
                      active ? 'text-[#07080A]' : 'bg-black/30 text-[var(--andrea-text)] border-white/10 hover:border-white/25'
                    }`}
                    style={
                      active
                        ? { backgroundColor: activePalette.primary, borderColor: activePalette.primary }
                        : undefined
                    }
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCustomizePanel((v) => !v)}
                className="px-2.5 py-1.5 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 text-xs font-semibold text-[var(--andrea-text)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Sliders className="w-3.5 h-3.5" style={{ color: activePalette.primary }} />
                <span>Modules</span>
              </button>
              <button
                type="button"
                onClick={toggleModeAllege}
                className="px-2.5 py-1.5 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 text-xs font-semibold text-[var(--andrea-text)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" style={{ color: activePalette.primary }} />
                <span>{saved.modeAllege ? 'Rythme normal' : 'Alléger (2 min)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('choisir')}
                className="px-2.5 py-1.5 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 text-xs font-semibold text-[var(--andrea-text)] cursor-pointer whitespace-nowrap"
              >
                Nouveau projet
              </button>
            </div>
          </div>
        </div>

        {/* Panneau modules */}
        {showCustomizePanel && (
          <div className="bea-card space-y-3" style={{ borderColor: activePalette.border }}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--andrea-text)]">Modules affichés</h3>
              <button
                type="button"
                onClick={() => setShowCustomizePanel(false)}
                className="text-xs font-semibold hover:underline cursor-pointer"
                style={{ color: activePalette.primary }}
              >
                Fermer
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {MODULE_OPTIONS.map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] cursor-pointer"
                >
                  <span className="text-[var(--andrea-text)] font-medium">{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={mods[opt.key]}
                    onChange={() => toggleModule(opt.key)}
                    className="w-4 h-4 cursor-pointer shrink-0"
                    style={{ accentColor: activePalette.primary }}
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {feedbackMsg && (
          <div
            className="p-3 rounded-xl border text-xs font-semibold text-[var(--andrea-text)]"
            style={{ backgroundColor: activePalette.soft, borderColor: activePalette.border }}
          >
            {feedbackMsg}
          </div>
        )}

        {/* Série de jours consécutifs (exclusivement dans Accompagnement) */}
        <div
          className={`grid grid-cols-1 ${compactGrid ? 'sm:grid-cols-2' : 'md:grid-cols-3'} gap-3`}
        >
          <div
            className="rounded-2xl p-4 border space-y-2.5"
            style={{ backgroundColor: activePalette.soft, borderColor: activePalette.border }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                <Flame className="w-4 h-4 shrink-0" style={{ color: activePalette.primary }} />
                <span>Série consécutive</span>
              </span>
              <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)] flex items-center gap-1">
                <Trophy className="w-3 h-3" style={{ color: activePalette.primary }} />
                <span>Record : {bestStreak} j</span>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black tabular-nums" style={{ color: activePalette.primary }}>
                {saved.serieJours}
              </span>
              <span className="text-xs font-semibold text-[var(--andrea-text)]">
                {saved.serieJours > 1 ? 'jours de suite' : 'jour validé'}
              </span>
            </div>
            <div className="flex gap-1">
              {Array.from({ length: 7 }).map((_, i) => (
                <span
                  key={i}
                  className="h-2 flex-1 rounded-full transition-colors"
                  style={{
                    backgroundColor:
                      i < Math.min(7, saved.serieJours)
                        ? activePalette.primary
                        : 'rgba(255,255,255,0.1)',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="bea-card space-y-2">
            <div className="text-xs font-semibold text-[var(--andrea-text-sec)]">Progression du jour</div>
            <div className="text-3xl font-black text-[var(--andrea-text)] tabular-nums">
              {progressPct}%
            </div>
            <div className="h-2 rounded-full bg-[var(--andrea-surface-soft)] overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${progressPct}%`, backgroundColor: activePalette.primary }}
              />
            </div>
            <div className="text-[11px] text-[var(--andrea-text-sec)] tabular-nums">
              {completedCount} / {visibleSteps.length} étapes · {milestonesDone}/{milestones.length} jalons
            </div>
          </div>

          <div className={`bea-card space-y-2.5 ${compactGrid ? 'sm:col-span-2' : ''}`}>
            <div className="text-xs font-semibold text-[var(--andrea-text-sec)]">Engagement quotidien</div>
            <p className="text-xs text-[var(--andrea-text)] leading-relaxed">
              {saved.modeAllege
                ? 'Une seule action de 2 minutes suffit pour garder votre rythme intact.'
                : 'Validez votre passage du jour pour faire avancer votre série.'}
            </p>
            <button
              type="button"
              disabled={saved.engageAujourdhui}
              onClick={handleValidateEngagement}
              className="w-full py-2 px-3 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-75 text-[#07080A] transition-opacity"
              style={{ backgroundColor: activePalette.primary }}
            >
              {saved.engageAujourdhui ? 'Journée validée' : 'Valider ma journée'}
            </button>
          </div>
        </div>

        {/* ONGLET 1 : FOCUS & ÉTAPES */}
        {activeFocusTab === 'focus' && (
          <div className="space-y-3">
            <div className={`grid grid-cols-1 ${compactGrid || !mods.minuteur ? '' : 'lg:grid-cols-12'} gap-3`}>
              {mods.minuteur && (
                <div
                  className={`bea-card flex flex-col justify-between gap-3 ${compactGrid ? '' : 'lg:col-span-5 lg:order-2'}`}
                  style={{ borderColor: timerRunning ? activePalette.border : undefined }}
                >
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-[var(--andrea-text)]">Minuteur focus</div>
                    <p className="text-[11px] text-[var(--andrea-text-sec)]">
                      Choisissez une durée courte pour démarrer sans hésiter.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {TIMER_QUICK_MINUTES.map((m) => {
                      const activeMin = timerInitial === m * 60;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setTimerRunning(false);
                            setTimerInitial(m * 60);
                            setTimerSeconds(m * 60);
                            setSaved({ ...saved, reponses: { ...saved.reponses, duree: `${m} min` } });
                          }}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer tabular-nums"
                          style={
                            activeMin
                              ? {
                                  backgroundColor: activePalette.soft,
                                  borderColor: activePalette.border,
                                  color: activePalette.primary,
                                }
                              : {
                                  backgroundColor: 'var(--andrea-surface-soft)',
                                  borderColor: 'var(--andrea-border)',
                                  color: 'var(--andrea-text-sec)',
                                }
                          }
                        >
                          {m} min
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="text-4xl font-black font-mono tabular-nums text-center py-1"
                    style={{ color: timerRunning ? activePalette.primary : 'var(--andrea-text)' }}
                  >
                    {formatTime(timerSeconds)}
                  </div>
                  <div className="h-2 rounded-full bg-[var(--andrea-surface-soft)] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${timerPct}%`, backgroundColor: activePalette.primary }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((v) => !v)}
                      className="flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer text-[#07080A]"
                      style={{ backgroundColor: activePalette.primary }}
                    >
                      {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{timerRunning ? 'Pause' : 'Démarrer'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(timerInitial);
                      }}
                      aria-label="Réinitialiser le minuteur"
                      className="bea-btn-secondary px-3 py-2 text-xs flex items-center justify-center cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className={`bea-card space-y-3 ${compactGrid || !mods.minuteur ? '' : 'lg:col-span-7 lg:order-1'}`}>
                <div className="text-sm font-bold text-[var(--andrea-text)]">Étapes du jour</div>
                <div className="space-y-2">
                  {visibleSteps.map((step) => {
                    const checked = saved.actionsValidees.includes(step.id);
                    return (
                      <div
                        key={step.id}
                        className="flex items-center gap-2 p-2.5 rounded-xl border transition-colors"
                        style={
                          checked
                            ? { backgroundColor: activePalette.soft, borderColor: activePalette.border }
                            : step.prioritaire
                            ? { backgroundColor: 'var(--andrea-surface-soft)', borderColor: activePalette.border }
                            : { backgroundColor: 'var(--andrea-surface-soft)', borderColor: 'var(--andrea-border)' }
                        }
                      >
                        <button
                          type="button"
                          onClick={() => toggleStep(step.id)}
                          className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                        >
                          <span
                            className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0"
                            style={
                              checked
                                ? { backgroundColor: activePalette.primary, borderColor: activePalette.primary }
                                : { borderColor: 'var(--andrea-border-strong)', backgroundColor: 'var(--andrea-surface)' }
                            }
                          >
                            {checked && <Check className="w-3.5 h-3.5 text-[#07080A]" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-xs font-semibold text-[var(--andrea-text)] ${
                                checked ? 'line-through opacity-70' : ''
                              }`}
                            >
                              {step.label}
                            </span>
                            <span className="text-[11px] text-[var(--andrea-text-sec)]">
                              {step.prioritaire ? `Première étape · ${step.duree}` : step.duree}
                            </span>
                          </span>
                        </button>
                        {saved.steps.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteStep(step.id)}
                            aria-label="Supprimer cette étape"
                            className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={addCustomStep} className="flex gap-2 pt-2 border-t border-[var(--andrea-border)]">
                  <input
                    type="text"
                    value={newStepText}
                    onChange={(e) => setNewStepText(e.target.value)}
                    placeholder="Ajouter une action à faire aujourd’hui…"
                    className="andrea-input flex-1 rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={!newStepText.trim()}
                    className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45 shrink-0 text-[#07080A]"
                    style={{ backgroundColor: activePalette.primary }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ajouter</span>
                  </button>
                </form>
              </div>
            </div>

            {mods.semaine && (
              <div className="bea-card space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-[var(--andrea-text)]">Jours validés cette semaine</div>
                  <span className="text-xs text-[var(--andrea-text-sec)] tabular-nums">
                    {saved.joursCoches.length} / {weeklyTarget} jours cochés
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {JOURS_SEMAINE.map((jour) => {
                    const active = saved.joursCoches.includes(jour);
                    return (
                      <button
                        key={jour}
                        type="button"
                        onClick={() => toggleJour(jour)}
                        className="py-2.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                        style={
                          active
                            ? { backgroundColor: activePalette.soft, borderColor: activePalette.border, color: 'var(--andrea-text)' }
                            : { backgroundColor: 'var(--andrea-surface-soft)', borderColor: 'var(--andrea-border)', color: 'var(--andrea-text-sec)' }
                        }
                      >
                        <span className="text-[11px] font-semibold">{jour}</span>
                        <span
                          className="w-4 h-4 rounded border flex items-center justify-center"
                          style={
                            active
                              ? { backgroundColor: activePalette.primary, borderColor: activePalette.primary }
                              : { borderColor: 'var(--andrea-border-strong)', backgroundColor: 'var(--andrea-surface)' }
                          }
                        >
                          {active && <Check className="w-3 h-3 text-[#07080A]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ONGLET 2 : PLAN & JALONS */}
        {activeFocusTab === 'plan' && (
          <div className="space-y-3">
            {mods.intention && (
              <div className="bea-card space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[var(--andrea-text)]">Plan Si… alors…</h3>
                  <p className="text-[11px] text-[var(--andrea-text-sec)] mt-0.5">
                    Préparez votre déclencheur à l’avance pour ne plus hésiter le moment venu.
                  </p>
                </div>
                <div className={`grid grid-cols-1 ${compactGrid ? '' : 'md:grid-cols-3'} gap-2.5 text-xs`}>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[var(--andrea-text)]">Si (moment)</span>
                    <input
                      type="text"
                      value={saved.champs.si}
                      onChange={(e) => setSaved({ ...saved, champs: { ...saved.champs, si: e.target.value } })}
                      className="andrea-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[var(--andrea-text)]">Alors je fais</span>
                    <input
                      type="text"
                      value={saved.champs.alors}
                      onChange={(e) => setSaved({ ...saved, champs: { ...saved.champs, alors: e.target.value } })}
                      className="andrea-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[var(--andrea-text)]">Récompense après</span>
                    <input
                      type="text"
                      value={saved.champs.recompense}
                      onChange={(e) => setSaved({ ...saved, champs: { ...saved.champs, recompense: e.target.value } })}
                      className="andrea-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </label>
                </div>
                <label className="space-y-1 block text-xs pt-1">
                  <span className="font-semibold text-[var(--andrea-text)]">Plan B en cas d’imprévu ou fatigue</span>
                  <input
                    type="text"
                    value={saved.champs.obstaclePlan || ''}
                    onChange={(e) => setSaved({ ...saved, champs: { ...saved.champs, obstaclePlan: e.target.value } })}
                    placeholder="Si je n’ai plus d’énergie, je fais juste 2 minutes…"
                    className="andrea-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </label>
              </div>
            )}

            <div className="bea-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--andrea-text)]">Jalons du projet</h3>
                <span className="text-xs font-semibold tabular-nums" style={{ color: activePalette.primary }}>
                  {milestonesDone} / {milestones.length} atteints
                </span>
              </div>
              <div className="space-y-2">
                {milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex items-center gap-2 p-2.5 rounded-xl border"
                    style={
                      ms.done
                        ? { backgroundColor: activePalette.soft, borderColor: activePalette.border }
                        : { backgroundColor: 'var(--andrea-surface-soft)', borderColor: 'var(--andrea-border)' }
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(ms.id)}
                      className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                    >
                      <span
                        className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0"
                        style={
                          ms.done
                            ? { backgroundColor: activePalette.primary, borderColor: activePalette.primary }
                            : { borderColor: 'var(--andrea-border-strong)', backgroundColor: 'var(--andrea-surface)' }
                        }
                      >
                        {ms.done && <Check className="w-3.5 h-3.5 text-[#07080A]" />}
                      </span>
                      <span className={`text-xs font-medium text-[var(--andrea-text)] ${ms.done ? 'line-through opacity-70' : ''}`}>
                        {ms.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMilestone(ms.id)}
                      aria-label="Supprimer ce jalon"
                      className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddMilestone} className="flex gap-2 pt-2 border-t border-[var(--andrea-border)]">
                <input
                  type="text"
                  value={newMilestoneText}
                  onChange={(e) => setNewMilestoneText(e.target.value)}
                  placeholder="Ajouter un jalon important du projet…"
                  className="andrea-input flex-1 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={!newMilestoneText.trim()}
                  className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-45 shrink-0 text-[#07080A]"
                  style={{ backgroundColor: activePalette.primary }}
                >
                  Ajouter
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ONGLET 3 : NOTES & HUMANISEUR INTÉGRÉ */}
        {activeFocusTab === 'notes' && (
          <div className={`grid grid-cols-1 ${compactGrid ? '' : 'lg:grid-cols-2'} gap-3`}>
            <div className="bea-card space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--andrea-text)]">Carnet du projet</span>
                <button
                  type="button"
                  onClick={() => {
                    if (saved.champs.journal) {
                      void navigator.clipboard?.writeText(saved.champs.journal);
                      showTempFeedback('Notes copiées.');
                    }
                  }}
                  className="text-[11px] font-semibold text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copier</span>
                </button>
              </div>
              <textarea
                rows={9}
                value={saved.champs.journal}
                onChange={(e) => setSaved({ ...saved, champs: { ...saved.champs, journal: e.target.value } })}
                placeholder="Notez vos idées, blocages, liens utiles ou votre bilan de la séance…"
                className="andrea-input w-full rounded-xl p-3 text-xs resize-y leading-relaxed"
              />
            </div>

            <div className="bea-card space-y-2.5">
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4" style={{ color: activePalette.primary }} />
                  <span>Humaniseur de texte</span>
                </div>
                <p className="text-[11px] text-[var(--andrea-text-sec)]">
                  Repère et retire les tics d’écriture IA (tirets cadratins, tournures figées, mots creux).
                </p>
              </div>
              <textarea
                rows={4}
                value={humanizerDraft}
                onChange={(e) => setHumanizerDraft(e.target.value)}
                placeholder="Collez un brouillon à rendre plus naturel…"
                className="andrea-input w-full rounded-xl p-3 text-xs resize-y"
              />
              <button
                type="button"
                disabled={!humanizerDraft.trim()}
                onClick={handleRunHumanizer}
                className="w-full py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-45 text-[#07080A]"
                style={{ backgroundColor: activePalette.primary }}
              >
                Humaniser ce texte
              </button>
              {humanizerResult && (
                <div className="space-y-1.5 pt-1">
                  <div className="p-3 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] text-xs text-[var(--andrea-text)] whitespace-pre-wrap leading-relaxed">
                    {humanizerResult}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--andrea-text-sec)]">
                    <span className="truncate">{humanizerNotes}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(humanizerResult);
                        showTempFeedback('Texte humanisé copié.');
                      }}
                      className="font-semibold hover:underline cursor-pointer shrink-0"
                      style={{ color: activePalette.primary }}
                    >
                      Copier
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ONGLET 4 : MÉTHODES & RYTHME */}
        {activeFocusTab === 'methodes' && (
          <div className="space-y-3">
            {mods.methodes && (
              <div className="bea-card space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--andrea-text)]">
                  <BookOpen className="w-4 h-4" style={{ color: activePalette.primary }} />
                  <span>Méthodes choisies pour ce projet</span>
                </div>
                <div className={`grid grid-cols-1 ${compactGrid ? '' : 'md:grid-cols-3'} gap-2.5`}>
                  {activeMethodes.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl border space-y-1"
                      style={{ backgroundColor: 'var(--andrea-surface-soft)', borderColor: activePalette.border }}
                    >
                      <div className="text-xs font-bold" style={{ color: activePalette.primary }}>{m.nom}</div>
                      <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">{m.explication}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mods.planning && (
              <div className="bea-card space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--andrea-text)]">
                  <CalendarDays className="w-4 h-4" style={{ color: activePalette.primary }} />
                  <span>Rythme conseillé sur 3 jours</span>
                </div>
                <div className={`grid grid-cols-1 ${compactGrid ? '' : 'sm:grid-cols-3'} gap-2`}>
                  {[
                    {
                      jour: 'Aujourd’hui',
                      moment: saved.reponses.moment,
                      action: `Départ en 2 min puis session de ${saved.reponses.duree}.`,
                    },
                    {
                      jour: 'Demain',
                      moment: saved.reponses.moment,
                      action: 'Garder le même déclencheur Si… alors….',
                    },
                    {
                      jour: 'Dans 2 jours',
                      moment: 'Bilan',
                      action: 'Ajuster la durée selon votre avancée réelle.',
                    },
                  ].map((slot) => (
                    <div
                      key={slot.jour}
                      className="p-3 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] space-y-1"
                    >
                      <div className="text-[11px] font-semibold" style={{ color: activePalette.primary }}>
                        {slot.jour} · {slot.moment}
                      </div>
                      <div className="text-xs text-[var(--andrea-text)] leading-snug">{slot.action}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
