import { AppLanguage } from '../types';

export interface MontageHintItem {
  id: string;
  title: string;
  tip: string;
  andreaCommand: string;
  focusArea: string;
}

export const MONTAGE_ATTENTION_HINTS: MontageHintItem[] = [
  {
    id: 'hook_3s',
    focusArea: 'Rétention 0–3s',
    title: 'Captez l’attention dès la 1ère seconde',
    tip: 'Coupez toute introduction lente : affichez une promesse visuelle forte en jaune impact et lancez un zoom rapide (114%) dans les 2 premières secondes pour éviter le décrochage.',
    andreaCommand: 'Active le rythme rapide avec coupes 2s, texte jaune impact et flash blanc sur la scène',
  },
  {
    id: 'dual_transition',
    focusArea: 'Transitions fluides',
    title: 'Reliez deux clips avec une transition dynamique',
    tip: 'Une coupe sèche peut casser le rythme si le sujet ne change pas d’angle. Ajoutez un Whip Pan ou un Flash Blanc (0.4s) entre vos deux plans pour recréer un pic d’attention.',
    andreaCommand: 'Ajoute une transition flash blanc rapide entre mes deux vidéos et lance la lecture',
  },
  {
    id: 'subtitles_pop',
    focusArea: 'Lisibilité sans le son',
    title: 'Synchronisez des sous-titres courts et rythmés',
    tip: 'Plus de 65% des spectateurs regardent les premières secondes sans audio. Des sous-titres contrastés de 2 à 4 mots par bloc maintiennent la lecture active jusqu’à la fin.',
    andreaCommand: 'Génère des sous-titres synchronisés percutants pour toute la timeline',
  },
  {
    id: 'subject_cutout',
    focusArea: 'Contraste & Détourage',
    title: 'Détachez le sujet principal de l’arrière-plan',
    tip: 'L’œil humain fixe immédiatement un visage ou un objet isolé. Supprimez l’arrière-plan sur votre visuel clé ou boostez la netteté HD + contraste Lumetri pour faire ressortir le sujet.',
    andreaCommand: 'Améliore la netteté HD et renforce le contraste cinéma de la scène active',
  },
  {
    id: 'audio_sfx_sync',
    focusArea: 'Impact sonore',
    title: 'Ancrez chaque changement visuel avec un bruitage',
    tip: 'Un Whoosh ou un Pop discret placé pile sur une apparition de texte multiplie la sensation de professionnalisme et relance l’écoute auditive toutes les 4 secondes.',
    andreaCommand: 'Ajoute une musique rythmée sur la piste audio et cale les coupes sur le tempo',
  },
  {
    id: 'color_contrast',
    focusArea: 'Étalonnage Lumetri',
    title: 'Évitez les teintes ternes sur l’arrière-plan',
    tip: 'Ajustez la jauge de couleur vers un contraste net entre le fond et votre typographie (blanc pur ou jaune vif sur fond bleu nuit saturé) pour une lecture instantanée sur mobile.',
    andreaCommand: 'Applique un étalonnage vibrant à fort contraste sur la scène sélectionnée',
  },
];

export interface StudentCognitiveMethod {
  id: string;
  biasName: string;
  category: string;
  mechanism: string;
  practiceTip: string;
  andreaPrompt: string;
}

export const STUDENT_COGNITIVE_METHODS: StudentCognitiveMethod[] = [
  {
    id: 'retrieval_practice',
    biasName: 'Effet de Test (Récupération Active)',
    category: 'Mémoire durable',
    mechanism:
      'Relire un cours donne l’illusion de le maîtriser (biais de fluence), mais seule l’extraction active sans support force l’hippocampe à consolider les connexions.',
    practiceTip:
      'Fermez votre cours après 20 min de lecture et restituez les schémas ou définitions clés sur une feuille blanche avant de vérifier vos erreurs.',
    andreaPrompt:
      'Explique-moi comment appliquer concrètement la récupération active sur mon prochain chapitre de cours et crée-moi un mini quiz.',
  },
  {
    id: 'spaced_repetition',
    biasName: 'Courbe de l’Oubli & Répétition Espacée',
    category: 'Planification',
    mechanism:
      'Sans rappel ciblé, près de 70% d’une notion nouvelle s’efface en 24h. Réactiver juste avant l’oubli (J+1, J+3, J+7, J+21) réduit le temps total de travail.',
    practiceTip:
      'Planifiez 3 micro-rappels de 15 minutes dans la semaine plutôt qu’un bloc massif de 4 heures la veille de l’examen.',
    andreaPrompt:
      'Montre-moi comment découper mes révisions selon les intervalles J+1, J+3, J+7 pour retenir sans bachotage.',
  },
  {
    id: 'illusions_competence',
    biasName: 'Biais d’Illusion de Compétence',
    category: 'Biais cognitif',
    mechanism:
      'Le surlignage excessif et la relecture passive créent une familiarité visuelle que le cerveau confond à tort avec une capacité à restituer le jour J.',
    practiceTip:
      'Remplacez chaque session de relecture par un exercice d’explication à voix haute en termes simples (technique de Feynman).',
    andreaPrompt:
      'Aide-moi à tester si je maîtrise vraiment une notion avec la méthode Feynman sans illusion de compétence.',
  },
  {
    id: 'interleaving',
    biasName: 'Entrelacement des Matières (Interleaving)',
    category: 'Transfert cognitif',
    mechanism:
      'Alterner deux ou trois matières dans une même demi-journée oblige le cortex préfrontal à identifier quelle stratégie mobiliser, améliorant la réussite aux examens mixtes.',
    practiceTip:
      'Enchaînez 45 minutes d’une matière théorique avec 45 minutes d’exercices appliqués d’une autre discipline.',
    andreaPrompt:
      'Comment organiser mon entrelacement entre mes différentes matières sans me disperser ?',
  },
  {
    id: 'gollwitzer_parkinson',
    biasName: 'Implémentation d’Intentions & Loi de Parkinson',
    category: 'Passage à l’action',
    mechanism:
      'Le flou (« je réviserai ce soir ») génère de la procrastination. Fixer un déclencheur précis + un bloc chronométré court (25–35 min) coupe la négociation mentale.',
    practiceTip:
      'Formulez : « Dès que je pose mon sac à 17h30, j’ouvre tel chapitre pendant exactement 30 minutes chrono. »',
    andreaPrompt:
      'Aide-moi à formuler mes déclencheurs d’implémentation d’intentions pour démarrer mes révisions sans friction.',
  },
  {
    id: 'dmn_consolidation',
    biasName: 'Réseau du Mode par Défaut (Pauses sans écran)',
    category: 'Neurosciences',
    mechanism:
      'Faire défiler son téléphone en pause sature l’attention dirigée. Une pause de 5 à 7 minutes sans écran active le Réseau du Mode par Défaut qui classe la mémoire.',
    practiceTip:
      'Après chaque bloc de 35 minutes de focus intense, marchez 6 minutes ou regardez par la fenêtre sans smartphone.',
    andreaPrompt:
      'Explique-moi le rôle des pauses sans écran sur la consolidation synaptique pendant une journée de révision.',
  },
];

export interface StudyCourseInput {
  id: string;
  name: string;
  priority: 'Haute' | 'Normale' | 'Révision';
  examDate: string;
}

export interface StudyPlanRow {
  id: string;
  day: string;
  timeSlot: string;
  course: string;
  durationMin: number;
  method: string;
  done: boolean;
}

export interface DailyPsychTip {
  id: string;
  trendTag: string;
  title: string;
  insight: string;
  actionPrompt: string;
  source?: 'web' | 'catalog';
  updatedAt?: string;
}

const ROLE_PSYCH_TIPS: Record<string, DailyPsychTip[]> = {
  createur: [
    {
      id: 'crea_curiosity_gap',
      trendTag: 'Psychologie de l’attention',
      title: 'L’effet Zeigarnik appliqué à vos intros',
      insight:
        'Le cerveau retient mieux une boucle ouverte qu’une information close. Posez une tension visuelle ou une question concrète dès la 1ère seconde et ne livrez la résolution qu’à la fin.',
      actionPrompt: 'Aide-moi à écrire 3 boucles d’ouverture percutantes (effet Zeigarnik) pour ma prochaine création.',
    },
    {
      id: 'crea_cognitive_ease',
      trendTag: 'Neuro-esthétique',
      title: 'Fluidité cognitive et contraste visuel',
      insight:
        'Plus un spectateur déchiffre vite votre visuel (moins de 400 ms), plus il juge votre message crédible. Simplifiez vos titres à 5 mots maximum sur fond fortement contrasté.',
      actionPrompt: 'Analysons comment simplifier mes titres et miniatures pour maximiser la fluidité cognitive.',
    },
    {
      id: 'crea_lighting_attention',
      trendTag: 'Lumière & attention',
      title: 'Une meilleure luminosité attire mieux le regard sur vos vidéos',
      insight:
        'L’œil humain se fixe d’abord sur la zone la plus claire et nette de l’image. Éclairer franchement votre sujet et assombrir légèrement le fond améliore la rétention dès la première seconde.',
      actionPrompt: 'Améliore la luminosité et le contraste sur ma vidéo pour que le regard reste fixé sur le sujet.',
    },
    {
      id: 'crea_audio_contrast',
      trendTag: 'Rythme sonore',
      title: 'Un léger changement sonore réveille l’attention toutes les 4 secondes',
      insight:
        'Un fond sonore continu endort l’écoute. Placer un bref effet ou une micro-pause avant la phrase clé relance naturellement l’attention jusqu’à la fin.',
      actionPrompt: 'Aide-moi à placer une musique de fond et des accents sonores discrets sur mes moments forts.',
    },
    {
      id: 'crea_authenticity_bias',
      trendTag: 'Psychologie sociale',
      title: 'L’effet Pratfall : la vulnérabilité crédibilise l’expertise',
      insight:
        'Montrer une erreur réelle ou un coulisse imparfait renforce davantage l’adhésion du public qu’un discours lisse et parfait.',
      actionPrompt: 'Comment intégrer une anecdote authentique qui renforce ma crédibilité sans nuire à mon image ?',
    },
  ],
  developpeur: [
    {
      id: 'dev_context_switch',
      trendTag: 'Ergonomie cognitive',
      title: 'Le coût caché du changement de contexte',
      insight:
        'Selon les études sur l’attention résiduelle, chaque interruption durant une session de code coûte 15 à 23 minutes de profondeur logique. Groupez vos revues et messages sur deux créneaux fixes.',
      actionPrompt: 'Aide-moi à structurer des blocs de travail profond sans interruption pour mes sprints de code.',
    },
    {
      id: 'dev_rubber_duck',
      trendTag: 'Métacognition',
      title: 'Verbalisation structurée & réduction de charge mentale',
      insight:
        'Formuler un bug par écrit étape par étape libère la mémoire de travail (limitée à ~4 éléments actifs) et révèle souvent la faille logique avant même de lancer le débogueur.',
      actionPrompt: 'Faisons une revue logique pas-à-pas d’une architecture ou d’un bug qui me bloque.',
    },
    {
      id: 'dev_small_wins',
      trendTag: 'Neurobiologie de la motivation',
      title: 'Micro-livraisons et régulation dopaminergique',
      insight:
        'Découper une fonctionnalité en étapes testables de 30 minutes maintient une boucle de récompense stable et évite l’épuisement sur les gros chantiers.',
      actionPrompt: 'Découpe mon prochain projet technique en micro-jalons vérifiables de 30 minutes.',
    },
  ],
  entreprise: [
    {
      id: 'ent_decision_fatigue',
      trendTag: 'Psychologie décisionnelle',
      title: 'Éviter la fatigue décisionnelle en début de journée',
      insight:
        'La qualité des arbitrages diminue à mesure que les micro-décisions s’accumulent. Traitez vos choix stratégiques avant midi et automatisez ou déléguez les validations récurrentes.',
      actionPrompt: 'Aide-moi à trier mes décisions de la semaine entre arbitrages clés et délégations rapides.',
    },
    {
      id: 'ent_psychological_safety',
      trendTag: 'Dynamique d’équipe',
      title: 'Sécurité psychologique et vitesse d’exécution',
      insight:
        'Les équipes où signaler un blocage tôt est valorisé corrigent leurs trajectoires 2x plus vite que celles focalisées sur l’apparence de contrôle.',
      actionPrompt: 'Propose-moi un format de point hebdomadaire court qui favorise la clarté et la prise d’initiative.',
    },
  ],
  independant: [
    {
      id: 'ind_loss_aversion',
      trendTag: 'Économie comportementale',
      title: 'Valoriser la réduction du risque perçu chez le client',
      insight:
        'En psychologie de la décision (Kahneman & Tversky), éviter une perte pèse environ 2x plus qu’un gain abstrait. Clarifiez ce que votre offre sécurise concrètement pour le client.',
      actionPrompt: 'Aide-moi à reformuler mon offre en mettant en avant la sérénité et la réduction du risque client.',
    },
    {
      id: 'ind_anchoring',
      trendTag: 'Cadrage & Tarification',
      title: 'L’effet d’ancrage et la clarté des options',
      insight:
        'Présenter 3 paliers lisibles sans coûts cachés réduit l’anxiété d’engagement et augmente le taux de décision positive sans pression commerciale.',
      actionPrompt: 'Structurons une grille d’offres en 3 niveaux claire et convaincante pour mon activité.',
    },
  ],
  default: [
    {
      id: 'gen_gollwitzer',
      trendTag: 'Sciences comportementales',
      title: 'Transformer une intention en réflexe automatique',
      insight:
        'Les travaux de Peter Gollwitzer montrent que lier une action à un repère horaire ou contextuel précis (« Quand X arrive, je fais Y pendant 20 min ») double le passage à l’action réel.',
      actionPrompt: 'Aide-moi à ancrer mon objectif prioritaire du jour avec une implémentation d’intention claire.',
    },
    {
      id: 'gen_attentional_rest',
      trendTag: 'Neurosciences actuelles',
      title: 'Préserver votre bande passante mentale',
      insight:
        'Limiter le nombre d’objectifs quotidiens à 1 priorité majeure + 2 actions secondaires évite l’effet de surcharge et augmente nettement le sentiment d’accomplissement le soir.',
      actionPrompt: 'Aide-moi à clarifier ma priorité n°1 aujourd’hui et à alléger le reste.',
    },
    {
      id: 'gen_self_efficacy',
      trendTag: 'Psychologie de la motivation',
      title: 'Construire l’élan par la micro-victoire mesurable',
      insight:
        'Selon Albert Bandura, le sentiment d’efficacité personnelle ne vient pas des grands discours mais d’une première tâche bouclée en moins de 15 minutes.',
      actionPrompt: 'Définissons ensemble une première micro-victoire de 15 minutes à accomplir tout de suite.',
    },
  ],
};

export function getTodayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDailyPsychologyTip(
  userProfile = 'createur',
  dateKey = getTodayIsoDate(),
  language: AppLanguage = 'fr'
): DailyPsychTip {
  const rolePool = ROLE_PSYCH_TIPS[userProfile] || [];
  const pool = [...rolePool, ...ROLE_PSYCH_TIPS.default];

  let seed = 0;
  const rawSeed = `${dateKey}:${userProfile}`;
  for (let i = 0; i < rawSeed.length; i++) {
    seed = (seed * 31 + rawSeed.charCodeAt(i)) >>> 0;
  }
  const picked = pool[seed % pool.length];

  if (language === 'en') {
    const enMap: Record<string, Partial<DailyPsychTip>> = {
      crea_curiosity_gap: {
        trendTag: 'Attention Psychology',
        title: 'The Zeigarnik Effect for Stronger Openings',
        insight:
          'The human brain remembers unresolved loops far better than closed statements. Open a clear visual or narrative tension in the first second before revealing the payoff.',
        actionPrompt: 'Help me craft 3 curiosity-gap openings for my next project.',
      },
      crea_cognitive_ease: {
        trendTag: 'Neuro-Aesthetics',
        title: 'Cognitive Fluency & Visual Contrast',
        insight:
          'The faster someone decodes your frame (<400 ms), the more trustworthy it feels. Keep overlays under 5 bold words with high background contrast.',
        actionPrompt: 'Review how to simplify my visual hooks for instant readability.',
      },
      dev_context_switch: {
        trendTag: 'Cognitive Ergonomics',
        title: 'Cut Attention Residue Between Deep Sessions',
        insight:
          'Every context switch leaves attention residue that slows down debugging. Batch messages into fixed windows and protect 60-minute deep build blocks.',
        actionPrompt: 'Help me organize distraction-free deep coding blocks today.',
      },
      gen_gollwitzer: {
        trendTag: 'Behavioral Science',
        title: 'Turn Intentions into Automatic Triggers',
        insight:
          'Gollwitzer’s implementation intentions show that pairing a concrete cue with a 20-minute action doubles real follow-through.',
        actionPrompt: 'Help me define a clear If-Then trigger for today’s top priority.',
      },
    };
    const tr = enMap[picked.id];
    if (tr) {
      return { ...picked, ...tr } as DailyPsychTip;
    }
  }

  return picked;
}

export function getNextCatalogPsychTip(
  userProfile = 'createur',
  currentId?: string
): DailyPsychTip {
  const rolePool = ROLE_PSYCH_TIPS[userProfile] || [];
  const pool = [...rolePool, ...ROLE_PSYCH_TIPS.default];
  const idx = pool.findIndex((t) => t.id === currentId);
  return pool[(idx + 1) % pool.length];
}

export function loadCachedFreshTip(userProfile: string, dateKey = getTodayIsoDate()): DailyPsychTip | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`andrea_fresh_tip_v1_${userProfile || 'default'}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.dateKey === dateKey && parsed?.tip?.title && parsed?.tip?.insight) {
      return parsed.tip as DailyPsychTip;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchFreshPsychTip(
  userProfile = 'createur',
  language: AppLanguage = 'fr',
  avoidTitles: string[] = []
): Promise<DailyPsychTip | null> {
  try {
    const res = await fetch('/api/andrea/fresh-tips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: userProfile, language, avoidTitles }),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.tip?.title || !data?.tip?.insight) return null;

    const tip: DailyPsychTip = {
      ...data.tip,
      source: data.source || 'web',
      updatedAt: data.updatedAt || new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        `andrea_fresh_tip_v1_${userProfile || 'default'}`,
        JSON.stringify({ dateKey: getTodayIsoDate(), tip })
      );
    } catch {
      // Ignore storage quota errors
    }
    return tip;
  } catch {
    return null;
  }
}

const DEFAULT_STUDENT_COURSES: StudyCourseInput[] = [
  { id: 'c_1', name: 'Matière principale #1', priority: 'Haute', examDate: '' },
  { id: 'c_2', name: 'Matière #2 (Exercices)', priority: 'Normale', examDate: '' },
  { id: 'c_3', name: 'Fiches & Rappels espacés', priority: 'Révision', examDate: '' },
];

export function loadStudentCourses(userKey: string): StudyCourseInput[] {
  if (typeof window === 'undefined') return DEFAULT_STUDENT_COURSES;
  try {
    const raw = localStorage.getItem(`andrea_student_courses_${userKey || 'etudiant'}`);
    if (!raw) return DEFAULT_STUDENT_COURSES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_STUDENT_COURSES;
  } catch {
    return DEFAULT_STUDENT_COURSES;
  }
}

export function saveStudentCourses(userKey: string, courses: StudyCourseInput[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`andrea_student_courses_${userKey || 'etudiant'}`, JSON.stringify(courses));
  } catch {}
}

export function loadStudentStudyPlan(userKey: string): StudyPlanRow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`andrea_student_plan_${userKey || 'etudiant'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudentStudyPlan(userKey: string, rows: StudyPlanRow[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`andrea_student_plan_${userKey || 'etudiant'}`, JSON.stringify(rows));
  } catch {}
}

export function generateStudentStudyPlan(
  courses: StudyCourseInput[],
  hoursPerDay = 3,
  preferredSlot: 'Matin' | 'Après-midi' | 'Soir' | 'Mixte' = 'Mixte'
): StudyPlanRow[] {
  const activeCourses = courses.filter((c) => c.name.trim().length > 0);
  const pool = activeCourses.length > 0 ? activeCourses : DEFAULT_STUDENT_COURSES;
  const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const slotMap: Record<typeof preferredSlot, string[]> = {
    Matin: ['08:30 – 09:15', '09:25 – 10:10', '10:25 – 11:10', '11:20 – 12:00'],
    'Après-midi': ['14:00 – 14:45', '14:55 – 15:40', '16:00 – 16:45', '17:00 – 17:45'],
    Soir: ['18:00 – 18:45', '18:55 – 19:40', '20:15 – 21:00', '21:10 – 21:50'],
    Mixte: ['09:00 – 09:45', '14:30 – 15:15', '16:30 – 17:15', '19:00 – 19:40'],
  };
  const slots = slotMap[preferredSlot] || slotMap.Mixte;
  const blocksPerDay = Math.max(1, Math.min(4, Math.round((hoursPerDay * 60) / 45)));

  // Pondérer les cours haute priorité pour qu'ils reviennent en répétition espacée
  const weighted: StudyCourseInput[] = [];
  pool.forEach((c) => {
    weighted.push(c);
    if (c.priority === 'Haute') weighted.push(c);
  });

  const methods = [
    'Récupération active (feuille blanche + 6 min pause sans écran)',
    'Entrelacement exercices + correction immédiate',
    'Rappel espacé J+1 / J+3 sur fiches',
    'Technique Feynman (expliquer à voix haute)',
  ];

  const rows: StudyPlanRow[] = [];
  let cursor = 0;
  days.forEach((day, dIdx) => {
    for (let b = 0; b < blocksPerDay; b++) {
      const course = weighted[(cursor + dIdx + b) % weighted.length];
      rows.push({
        id: `plan_${Date.now()}_${dIdx}_${b}`,
        day,
        timeSlot: slots[b % slots.length],
        course: course.name.trim(),
        durationMin: 45,
        method: methods[(cursor + b) % methods.length],
        done: false,
      });
      cursor++;
    }
  });

  return rows;
}
