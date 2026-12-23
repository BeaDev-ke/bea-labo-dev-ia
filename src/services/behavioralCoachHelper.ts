export interface BehavioralMethod {
  id: string;
  nom: string;
  categorie: string;
  resume: string;
  explication: string;
  application: string;
}

export interface BehavioralSituationProfile {
  key: string;
  label: string;
  regex: RegExp;
  methodes: string[];
  conseilCle: string;
  dureeDefaut: number;
  declencheur: string;
  action: string;
  recompense: string;
  nudge: string;
}

export const BEHAVIORAL_METHODS: Record<string, BehavioralMethod> = {
  parkinson: {
    id: 'parkinson',
    nom: 'Loi de Parkinson',
    categorie: 'Gestion du temps',
    resume: 'Une tâche s’étale pour remplir tout le temps qu’on lui accorde.',
    explication:
      'Sans échéance courte, le cerveau repousse l’effort. Fixer une fenêtre précise force la concentration et supprime l’inertie.',
    application: 'Utiliser un minuteur strict de 10 à 25 minutes puis s’arrêter.',
  },
  implementation_intention: {
    id: 'implementation_intention',
    nom: 'Implémentation d’intention (Si… alors…)',
    categorie: 'Déclencheur automatique',
    resume: 'Décider à l’avance : « Si X arrive, alors je fais Y ».',
    explication:
      'La motivation varie chaque jour, mais un plan précis automatise la décision et augmente nettement le passage à l’action.',
    application: 'Remplir votre phrase Si… alors… avec un lieu et une heure précis.',
  },
  regle_2_minutes: {
    id: 'regle_2_minutes',
    nom: 'Règle des 2 minutes',
    categorie: 'Démarrage sans friction',
    resume: 'Réduire la première action à une version faisable en moins de 2 minutes.',
    explication:
      'Le plus coûteux est le démarrage. Une étape minuscule fait tomber la résistance émotionnelle et crée l’élan.',
    application: 'Cocher uniquement la micro-action de départ mise en avant.',
  },
  empilement_habitudes: {
    id: 'empilement_habitudes',
    nom: 'Empilement d’habitudes',
    categorie: 'Ancrage quotidien',
    resume: 'Greffer la nouvelle action juste après un rituel déjà automatique.',
    explication:
      'Y attacher votre nouveau geste évite d’avoir à y penser ou à compter sur votre volonté.',
    application: 'Associer le créneau à une habitude stable de votre journée.',
  },
  effet_zeigarnik: {
    id: 'effet_zeigarnik',
    nom: 'Effet Zeigarnik',
    categorie: 'Élan cognitif',
    resume: 'Le cerveau retient mieux et cherche à terminer une tâche déjà entamée.',
    explication:
      'Une fois commencée même brièvement, l’action ouvre une boucle mentale qui pousse naturellement à continuer.',
    application: 'Ouvrir le support et écrire une seule phrase ou faire une répétition.',
  },
  reduction_friction: {
    id: 'reduction_friction',
    nom: 'Réduction (et ajout) de friction',
    categorie: 'Environnement',
    resume: 'Rendre la bonne action évidente et la distraction un peu plus pénible.',
    explication:
      'Préparer vos affaires d’avance ou éloigner votre téléphone guide le comportement presque sans effort.',
    application: 'Ajouter un obstacle à la distraction et retirer un obstacle à l’action.',
  },
  aversion_perte: {
    id: 'aversion_perte',
    nom: 'Aversion à la perte (ne pas briser la chaîne)',
    categorie: 'Constance',
    resume: 'Nous tenons plus à préserver une série acquise qu’à gagner un point abstrait.',
    explication:
      'Visualiser des jours cochés d’affilée rend la régularité tangible, même via un geste court les jours chargés.',
    application: 'Remplir chaque jour votre grille hebdomadaire.',
  },
  progres_acquis: {
    id: 'progres_acquis',
    nom: 'Effet de progrès acquis',
    categorie: 'Motivation durable',
    resume: 'Une jauge déjà entamée donne plus envie d’aller au bout qu’une page vide.',
    explication:
      'Clarifier votre objectif et cocher la préparation montre que le travail est lancé.',
    application: 'Découper votre but en cases simples à cocher immédiatement.',
  },
  recuperation_active: {
    id: 'recuperation_active',
    nom: 'Récupération active & rappel espacé',
    categorie: 'Apprentissage',
    resume: 'Se tester sans support ancre mieux la mémoire qu’une relecture passive.',
    explication:
      'Retrouver une idée de mémoire force le cerveau à consolider réellement le savoir.',
    application: 'Fermer le cours et noter 3 idées clés de mémoire.',
  },
  principe_premack: {
    id: 'principe_premack',
    nom: 'Principe de Premack',
    categorie: 'Récompense',
    resume: 'Placer une activité plaisante juste après un effort court.',
    explication:
      'Associer un plaisir immédiatement après l’action réduit fortement la résistance au démarrage.',
    application: 'Définir une récompense simple dans votre plan.',
  },
  effet_spotlight: {
    id: 'effet_spotlight',
    nom: 'Effet Spotlight',
    categorie: 'Confiance',
    resume: 'Nous surestimons fortement l’attention des autres sur nos erreurs.',
    explication:
      'La peur d’être jugé paralyse avant de commencer. Avancer imparfaitement vaut mieux que rester figé.',
    application: 'Faire un premier essai volontairement simple aujourd’hui.',
  },
  effet_ikea: {
    id: 'effet_ikea',
    nom: 'Effet IKEA (appropriation)',
    categorie: 'Personnalisation',
    resume: 'On s’engage bien plus dans un programme que l’on a soi-même façonné.',
    explication:
      'Personnaliser vos créneaux, étapes et modules transforme une contrainte externe en outil personnel.',
    application: 'Modifier librement les champs et modules de votre espace.',
  },
  nudge_environnement: {
    id: 'nudge_environnement',
    nom: 'Nudge environnemental',
    categorie: 'Repère visuel',
    resume: 'Utiliser un signal discret dans l’espace pour déclencher la bonne action.',
    explication:
      'Un repère physique visible évite d’avoir à compter sur votre mémoire.',
    application: 'Poser un repère simple ce soir pour demain.',
  },
  auto_compassion_reprise: {
    id: 'auto_compassion_reprise',
    nom: 'Règle du « jamais deux fois de suite »',
    categorie: 'Résilience',
    resume: 'Rater une fois est normal ; on évite simplement d’en rater deux d’affilée.',
    explication:
      'Une reprise allégée de 2 minutes protège votre constance sans culpabilité.',
    application: 'Activer la version allégée les jours de fatigue.',
  },
  biais_ancrage: {
    id: 'biais_ancrage',
    nom: 'Biais d’ancrage',
    categorie: 'Décision',
    resume: 'La première référence vue influence toutes vos estimations suivantes.',
    explication:
      'Remplacer un objectif immense par un ancrage minimal réaliste libère l’action.',
    application: 'Fixer d’abord un seuil de réussite très accessible.',
  },
  actualisation_hyperbolique: {
    id: 'actualisation_hyperbolique',
    nom: 'Biais du présent',
    categorie: 'Motivation immédiate',
    resume: 'Le cerveau préfère une petite victoire immédiate à un grand bénéfice futur.',
    explication:
      'Rendre l’effort gratifiant tout de suite réaligne vos décisions sur vos objectifs.',
    application: 'Célébrer la case cochée dès aujourd’hui.',
  },
  effet_pygmalion: {
    id: 'effet_pygmalion',
    nom: 'Effet Pygmalion',
    categorie: 'Identité & confiance',
    resume: 'Des attentes positives et réalistes améliorent concrètement l’exécution.',
    explication:
      'Se projeter en progression plutôt qu’en blocage transforme votre manière d’agir.',
    application: 'Formuler une intention qui valorise votre constance.',
  },
  loi_hick: {
    id: 'loi_hick',
    nom: 'Loi de Hick',
    categorie: 'Clarté mentale',
    resume: 'Plus il y a de choix possibles, plus la décision épuise.',
    explication:
      'Réduire la vue à une seule action prioritaire accélère immédiatement le démarrage.',
    application: 'Masquer le secondaire pendant votre bloc de concentration.',
  },
  paradoxe_choix: {
    id: 'paradoxe_choix',
    nom: 'Paradoxe du choix',
    categorie: 'Décision',
    resume: 'Trop d’options augmentent l’hésitation et la fatigue.',
    explication:
      'Limiter vos options à 2 ou 3 pistes concrètes évite la dispersion.',
    application: 'Choisir une seule direction pour ce créneau.',
  },
  dunning_kruger: {
    id: 'dunning_kruger',
    nom: 'Effet Dunning-Kruger',
    categorie: 'Apprentissage',
    resume: 'Douter au début d’un apprentissage est un signe de lucidité progressive.',
    explication:
      'Ce creux de confiance est normal quand on découvre la finesse d’un sujet.',
    application: 'Comparer votre niveau actuel à celui d’il y a deux semaines.',
  },
  norme_sociale: {
    id: 'norme_sociale',
    nom: 'Preuve sociale',
    categorie: 'Engagement',
    resume: 'Un cadre partagé et clair soutient naturellement la régularité.',
    explication:
      'S’entourer d’un repère ou d’un témoin rend l’engagement plus concret.',
    application: 'Partager votre cap à une personne de confiance.',
  },
  pied_dans_la_porte: {
    id: 'pied_dans_la_porte',
    nom: 'Engagement & cohérence',
    categorie: 'Passage à l’action',
    resume: 'Un très petit oui prépare naturellement des actions plus solides.',
    explication:
      'Tenir une micro-promesse active le besoin naturel de cohérence.',
    application: 'Valider votre micro-engagement avant d’envisager plus.',
  },
  biais_statu_quo: {
    id: 'biais_statu_quo',
    nom: 'Biais de statu quo',
    categorie: 'Changement',
    resume: 'Le cerveau préfère maintenir l’existant, même inconfortable.',
    explication:
      'Rendre la nouvelle voie prête d’avance réduit l’effort de bascule.',
    application: 'Préparer une configuration par défaut qui vous sert.',
  },
  pomodoro_ultradien: {
    id: 'pomodoro_ultradien',
    nom: 'Cycles focalisés (Pomodoro & ultradien)',
    categorie: 'Concentration',
    resume: 'Alterner bloc intense et vraie pause préserve l’énergie mentale.',
    explication:
      'L’attention travaille par vagues : borner l’effort protège la qualité et le calme.',
    application: 'Travailler 20–25 min puis couper réellement 5 min.',
  },
  contraste_mental_woop: {
    id: 'contraste_mental_woop',
    nom: 'Contraste mental (WOOP)',
    categorie: 'Anticipation',
    resume: 'Associer son souhait à l’obstacle intérieur précis puis à sa riposte.',
    explication:
      'Anticiper le frein probable permet de le contourner sans perdre son calme.',
    application: 'Noter : Souhait → Obstacle → Plan Si… alors….',
  },
  chunking_cognitif: {
    id: 'chunking_cognitif',
    nom: 'Découpage cognitif (chunking)',
    categorie: 'Charge mentale',
    resume: 'Découper une tâche complexe en sous-blocs digestes.',
    explication:
      'La mémoire de travail ne gère que quelques éléments à la fois : tronçonner libère l’élan.',
    application: 'Transformer le projet en 3 à 5 briques courtes.',
  },
  regle_5_secondes: {
    id: 'regle_5_secondes',
    nom: 'Règle des 5 secondes',
    categorie: 'Rupture d’inertie',
    resume: 'Compter 5-4-3-2-1 puis bouger avant que le doute n’interrompe le geste.',
    explication:
      'Le cerveau freine dès qu’on lui laisse le temps d’argumenter. Une bascule courte coupe la rumination.',
    application: 'Lancer un compte à rebours bref dès que le signal arrive.',
  },
  contrat_ulysse: {
    id: 'contrat_ulysse',
    nom: 'Contrat d’Ulysse (pré-engagement)',
    categorie: 'Engagement',
    resume: 'Verrouiller une règle simple quand on est lucide pour résister à la fatigue.',
    explication:
      'Choisir d’avance ses limites évite d’avoir à négocier avec soi-même au moment difficile.',
    application: 'Définir une barrière concrète avant le créneau sensible.',
  },
  loi_hofstadter: {
    id: 'loi_hofstadter',
    nom: 'Loi de Hofstadter',
    categorie: 'Planification réaliste',
    resume: 'Une tâche prend presque toujours plus de temps que prévu.',
    explication:
      'Prévoir une marge respirante évite le découragement face aux imprévus et protège la constance.',
    application: 'Ajouter un tampon de 20 % à la durée estimée.',
  },
  dechargement_cognitif: {
    id: 'dechargement_cognitif',
    nom: 'Déchargement cognitif (brain dump)',
    categorie: 'Clarté mentale',
    resume: 'Sortir toutes les pensées en vrac hors de sa tête sur un support neutre.',
    explication:
      'Tenter de tout retenir sature l’attention et alimente l’anxiété diffuse.',
    application: 'Noter en 2 minutes tout ce qui tourne en boucle, puis choisir une priorité.',
  },
  gains_marginaux: {
    id: 'gains_marginaux',
    nom: 'Agrégation des gains marginaux',
    categorie: 'Progression durable',
    resume: 'Améliorer chaque geste de presque rien mais de manière constante.',
    explication:
      'Les grands progrès naissent de micro-ajustements tenus sur la durée plutôt que d’un sprint épuisant.',
    application: 'Viser un seul léger progrès mesurable sur votre séance.',
  },
  repetition_espacee: {
    id: 'repetition_espacee',
    nom: 'Répétition espacée (courbe d’oubli)',
    categorie: 'Apprentissage',
    resume: 'Revoir une notion juste avant de l’oublier multiplie la rétention.',
    explication:
      'Espacer les rappels consolide durablement la mémoire avec beaucoup moins d’heures d’effort.',
    application: 'Planifier un rappel bref à J+1, J+3 puis J+7.',
  },
  recadrage_negativite: {
    id: 'recadrage_negativite',
    nom: 'Biais de négativité & recadrage',
    categorie: 'Régulation émotionnelle',
    resume: 'Le cerveau grossit naturellement les échecs et minimise les réussites.',
    explication:
      'Corriger cette loupe déformante rend la reprise plus calme et maintient la confiance.',
    application: 'Noter un fait accompli concret avant d’identifier ce qui reste à ajuster.',
  },
  effet_dotation: {
    id: 'effet_dotation',
    nom: 'Effet de dotation (départ déjà lancé)',
    categorie: 'Motivation durable',
    resume: 'On protège davantage un effort dans lequel on a déjà investi un premier repère.',
    explication:
      'Matérialiser un début visible transforme un projet lointain en dynamique déjà engagée.',
    application: 'Valider la préparation dès la première minute.',
  },
  fenetre_energie: {
    id: 'fenetre_energie',
    nom: 'Alignement sur la fenêtre d’énergie',
    categorie: 'Rythme biologique',
    resume: 'Placer les efforts exigeants au moment où votre lucidité est naturellement haute.',
    explication:
      'Travailler contre sa fatigue double la friction ; suivre son pic d’énergie fluidifie l’exécution.',
    application: 'Identifier son meilleur créneau de la journée pour la tâche clé.',
  },
  prochain_geste_physique: {
    id: 'prochain_geste_physique',
    nom: 'Règle du prochain geste physique',
    categorie: 'Passage à l’action',
    resume: 'Remplacer un projet abstrait par l’unique mouvement concret réalisable là maintenant.',
    explication:
      'Le cerveau exécute facilement une action visible (« ouvrir le document ») mais bloque face à un titre flou (« avancer le projet »).',
    application: 'Écrire la toute première action observable et mesurable.',
  },
};

// Profils de situations strictement INTERNES (jamais affichés comme boutons)
const INTERNAL_SITUATIONS: BehavioralSituationProfile[] = [
  {
    key: 'sport',
    label: 'Sport & énergie',
    regex: /\b(sport|muscu|courir|course|fitness|séance|seance|poids|salle|marche|entraînement|entrainement)\b/i,
    methodes: ['implementation_intention', 'parkinson', 'regle_2_minutes'],
    conseilCle:
      'Le frein n’est pas un manque de volonté : une séance complète paraît trop lourde au départ. Fixer un déclencheur précis (Si… alors…), un créneau court (Loi de Parkinson) et 2 minutes d’échauffement rend le départ évident.',
    dureeDefaut: 15,
    declencheur: 'je rentre chez moi en fin de journée',
    action: 'j’enfile ma tenue et je fais 2 minutes d’échauffement',
    recompense: 'une douche chaude et 10 minutes de pause tranquille',
    nudge: 'Préparer les vêtements et les baskets visibles dès la veille.',
  },
  {
    key: 'revisions',
    label: 'Études & révisions',
    regex: /\b(révis|revis|examen|cours|partiel|bac|concours|étud|etud|apprendre|mémoire|memoire|devoir)\b/i,
    methodes: ['regle_2_minutes', 'recuperation_active', 'effet_zeigarnik'],
    conseilCle:
      'Devant un gros programme, le cerveau fuit l’effort flou. Ouvrir une seule fiche pendant 2 minutes (Effet Zeigarnik) puis se tester sans support (Récupération active) rend la session beaucoup plus efficace.',
    dureeDefaut: 20,
    declencheur: 'je m’installe à mon bureau après ma pause',
    action: 'j’ouvre une seule fiche et j’écris 3 idées de mémoire',
    recompense: '5 minutes loin des écrans pour aérer l’esprit',
    nudge: 'Laisser le cahier ouvert à la bonne page et le téléphone dans une autre pièce.',
  },
  {
    key: 'telephone',
    label: 'Focus & écrans',
    regex: /\b(téléphone|telephone|écran|ecran|scroll|réseaux|reseaux|tiktok|instagram|youtube|distraction|notif)\b/i,
    methodes: ['reduction_friction', 'nudge_environnement', 'principe_premack'],
    conseilCle:
      'Les applications suppriment toute friction pour capter votre attention. Ajouter un léger obstacle physique et placer le divertissement après une micro-action casse le réflexe automatique.',
    dureeDefaut: 15,
    declencheur: 'j’ai envie d’ouvrir les réseaux par ennui',
    action: 'je pose le téléphone hors de portée et je respire 2 minutes',
    recompense: 'un créneau libre assumé une fois ma tâche cochée',
    nudge: 'Passer l’écran en noir & blanc et charger le téléphone loin du bureau.',
  },
  {
    key: 'deep_work',
    label: 'Concentration profonde',
    regex: /\b(concentr|focus|deep work|travail profond|productiv|dispers|m'y mettre|procrastin)\b/i,
    methodes: ['pomodoro_ultradien', 'loi_hick', 'reduction_friction'],
    conseilCle:
      'La dispersion vient d’un trop grand nombre de choix et d’interruptions. Réduire l’écran à une seule priorité et lancer un bloc borné restaure rapidement la concentration.',
    dureeDefaut: 25,
    declencheur: 'je ferme les onglets inutiles et lance mon minuteur',
    action: 'j’avance sur une seule tâche sans changer d’écran',
    recompense: '5 minutes de vraie coupure loin de l’écran',
    nudge: 'Ne garder qu’une fenêtre visible et activer le mode silencieux.',
  },
  {
    key: 'projets',
    label: 'Projets personnels',
    regex: /\b(projet|finir|terminer|lancer|business|idée|idee|avancer)\b/i,
    methodes: ['parkinson', 'chunking_cognitif', 'progres_acquis'],
    conseilCle:
      'Sans délai court ni découpage, un projet s’étire à l’infini. Le tronçonner en cases cochables que vous façonnez vous-même crée un progrès concret dès aujourd’hui.',
    dureeDefaut: 25,
    declencheur: 'je lance mon créneau projet',
    action: 'je fais avancer une seule sous-tâche jusqu’à la sonnerie',
    recompense: 'cocher la case et noter le prochain mini-pas',
    nudge: 'N’afficher qu’une seule priorité visible sous vos yeux.',
  },
  {
    key: 'organisation',
    label: 'Organisation',
    regex: /\b(débordé|deborde|journée|journee|planning|organis|routine|semaine|agenda|temps|charge mentale)\b/i,
    methodes: ['loi_hick', 'parkinson', 'implementation_intention'],
    conseilCle:
      'Une liste trop longue paralyse la décision. Isoler une priorité unique, la borner dans le temps et l’accrocher à une routine existante ramène immédiatement du calme.',
    dureeDefaut: 20,
    declencheur: 'je prends mon premier café ou j’ouvre mon carnet',
    action: 'j’écris ma priorité n°1 et son heure de fin exacte',
    recompense: 'une vraie pause sans penser à la suite',
    nudge: 'Préparer le seul bloc prioritaire du lendemain la veille au soir.',
  },
  {
    key: 'habitude',
    label: 'Nouvelle habitude',
    regex: /\b(habitude|constance|régulier|regulier|tenir|arrêter|arreter|cigarette|sucre|discipline|abandon)\b/i,
    methodes: ['empilement_habitudes', 'aversion_perte', 'auto_compassion_reprise'],
    conseilCle:
      'La constance bat toujours l’intensité. Accrocher votre habitude à un geste déjà ancré et protéger votre série rend le comportement durable sans culpabilité.',
    dureeDefaut: 10,
    declencheur: 'je termine mon rituel habituel du matin ou du soir',
    action: 'je réalise la version courte de mon habitude',
    recompense: 'cocher ma case du jour pour garder la chaîne intacte',
    nudge: 'Laisser un repère visuel simple là où vous passez forcément.',
  },
  {
    key: 'confiance',
    label: 'Confiance & action',
    regex: /\b(peur|oser|jugement|mal faire|perfection|confiance|timid|honte|imposteur|bloqué|bloque)\b/i,
    methodes: ['effet_spotlight', 'effet_pygmalion', 'regle_2_minutes'],
    conseilCle:
      'La peur du jugement pousse à attendre le moment parfait. Comprendre l’effet Spotlight et faire un brouillon minuscule de 2 minutes désactive la paralysie.',
    dureeDefaut: 10,
    declencheur: 'je sens l’hésitation ou le perfectionnisme monter',
    action: 'je produis un essai volontairement simple pendant 2 minutes',
    recompense: 'valider le fait d’avoir osé plutôt que la perfection',
    nudge: 'Garder une note visible : « Fait vaut mieux que parfait. »',
  },
  {
    key: 'sommeil',
    label: 'Sommeil & soir',
    regex: /\b(dormir|coucher|sommeil|réveil|reveil|nuit|fatigu|tard|insomnie)\b/i,
    methodes: ['implementation_intention', 'reduction_friction', 'empilement_habitudes'],
    conseilCle:
      'Le coucher se décide 45 minutes avant. Un signal clair et un téléphone rangé hors du lit évitent la lutte nocturne contre la fatigue.',
    dureeDefaut: 15,
    declencheur: 'mon alarme douce de fin de soirée sonne',
    action: 'je branche le téléphone hors du lit et je tamise la lumière',
    recompense: '15 minutes calmes (lecture, respiration ou musique douce)',
    nudge: 'Programmer un rappel fixe chaque soir à la même heure.',
  },
  {
    key: 'alimentation',
    label: 'Alimentation & hydratation',
    regex: /\b(manger|alimentation|repas|hydrat|eau|boire|grignot|nutrition|cuisine)\b/i,
    methodes: ['nudge_environnement', 'reduction_friction', 'empilement_habitudes'],
    conseilCle:
      'La visibilité et la fatigue dictent la plupart des choix alimentaires. Faciliter les options simples et visibles soulage la volonté.',
    dureeDefaut: 10,
    declencheur: 'je prépare mon espace de travail ou ma cuisine',
    action: 'je remplis une gourde d’eau et prépare une collation simple',
    recompense: 'un repas savouré calmement loin des écrans',
    nudge: 'Laisser l’eau et les options saines directement à portée de regard.',
  },
  {
    key: 'finances',
    label: 'Finances & budget',
    regex: /\b(argent|budget|épargn|epargn|financ|dépens|depens|économis|economis|facture)\b/i,
    methodes: ['actualisation_hyperbolique', 'biais_statu_quo', 'pied_dans_la_porte'],
    conseilCle:
      'L’épargne souffre du biais du présent. Automatiser un petit montant régulier rend le progrès indolore et concret.',
    dureeDefaut: 15,
    declencheur: 'je fais mon point hebdomadaire',
    action: 'je vérifie mes 3 postes principaux et valide un micro-objectif',
    recompense: 'la sérénité de voir sa marge progresser',
    nudge: 'Planifier un créneau fixe de 15 minutes par semaine.',
  },
  {
    key: 'lecture',
    label: 'Lecture',
    regex: /\b(lire|lecture|livre|pages|bouquin)\b/i,
    methodes: ['regle_2_minutes', 'nudge_environnement', 'empilement_habitudes'],
    conseilCle:
      'Viser un chapitre entier décourage les soirs de fatigue. Deux pages rattachées à un rituel fixe suffisent à bâtir la constance.',
    dureeDefaut: 10,
    declencheur: 'je m’installe pour ma pause du soir',
    action: 'je lis seulement 2 pages avant tout écran',
    recompense: 'cocher ma case et savourer ce moment calme',
    nudge: 'Poser le livre ouvert directement à côté du lit ou du fauteuil.',
  },
  {
    key: 'langues',
    label: 'Langues',
    regex: /\b(langue|anglais|espagnol|allemand|italien|portugais|vocabulaire)\b/i,
    methodes: ['recuperation_active', 'dunning_kruger', 'aversion_perte'],
    conseilCle:
      'Dix minutes actives chaque jour battent deux heures occasionnelles. Oser parler imparfaitement accélère réellement l’aisance.',
    dureeDefaut: 10,
    declencheur: 'je démarre ma pause quotidienne',
    action: 'je formule 3 phrases à voix haute sans notes',
    recompense: 'un contenu plaisir dans la langue cible',
    nudge: 'Garder un support court prêt sur l’écran d’accueil.',
  },
  {
    key: 'ecriture',
    label: 'Écriture & création',
    regex: /\b(écrire|ecrire|rédig|redig|article|script|newsletter|page blanche)\b/i,
    methodes: ['effet_zeigarnik', 'biais_ancrage', 'parkinson'],
    conseilCle:
      'Attendre la phrase parfaite bloque l’élan. Cinq lignes brutes sans correction pendant un court minuteur libèrent l’écriture.',
    dureeDefaut: 15,
    declencheur: 'j’ouvre mon document',
    action: 'j’écris 5 lignes brutes sans revenir en arrière',
    recompense: 'valoriser les idées posées avant d’éditer',
    nudge: 'Laisser le titre et 3 mots-clés prêts la veille.',
  },
  {
    key: 'relations',
    label: 'Communication & relations',
    regex: /\b(relation|communiqu|conflit|dire non|famille|collègue|collegue|appel difficile)\b/i,
    methodes: ['contraste_mental_woop', 'effet_spotlight', 'pied_dans_la_porte'],
    conseilCle:
      'Reporter un échange amplifie la tension. Clarifier en deux phrases factuelles et bienveillantes rend la discussion beaucoup plus simple.',
    dureeDefaut: 10,
    declencheur: 'j’identifie une conversation que j’évite',
    action: 'j’écris en 2 phrases mon intention calme et claire',
    recompense: 'le soulagement immédiat d’avoir clarifié le point',
    nudge: 'Noter l’objectif commun de l’échange en une ligne.',
  },
  {
    key: 'stress',
    label: 'Stress & émotions',
    regex: /\b(stress|anxieux|anxiété|anxiete|angoiss|submerg|tension|pression|calme)\b/i,
    methodes: ['contraste_mental_woop', 'loi_hick', 'auto_compassion_reprise'],
    conseilCle:
      'Le stress monte quand tout paraît urgent en même temps. Décharger sur papier et isoler une seule action apaise rapidement.',
    dureeDefaut: 10,
    declencheur: 'je ressens la surcharge monter',
    action: 'je respire lentement 3 fois et choisis une seule priorité',
    recompense: 'un instant calme assumé après l’essentiel',
    nudge: 'Garder un carnet libre pour déposer les pensées parasites.',
  },
  {
    key: 'menage',
    label: 'Ordre & environnement',
    regex: /\b(ménage|menage|ranger|ordre|vaisselle|linge|désordre|maison|trier)\b/i,
    methodes: ['parkinson', 'regle_2_minutes', 'biais_ancrage'],
    conseilCle:
      'Tout ranger d’un coup décourage. Dix minutes strictes sur une seule zone donnent un résultat visible immédiat.',
    dureeDefaut: 10,
    declencheur: 'je termine mon repas ou rentre chez moi',
    action: 'je remets en place 5 objets d’une seule surface',
    recompense: 'profiter d’un espace dégagé et apaisant',
    nudge: 'Ne traiter qu’une seule petite zone à la fois.',
  },
  {
    key: 'carriere',
    label: 'Carrière & entretiens',
    regex: /\b(entretien|cv|emploi|candidature|carrière|carriere|reconversion|salaire|promotion|job)\b/i,
    methodes: ['paradoxe_choix', 'contraste_mental_woop', 'pied_dans_la_porte'],
    conseilCle:
      'Une transition pro éparpille vite l’énergie. Cibler deux priorités claires et un geste court par jour assure une progression continue.',
    dureeDefaut: 20,
    declencheur: 'je démarre mon créneau évolution pro',
    action: 'j’améliore un seul bloc de mon CV ou prépare une réponse',
    recompense: 'cocher la case et fermer les annonces pour la journée',
    nudge: 'Limiter ses pistes actives à 3 opportunités ciblées.',
  },
];

export const DEFAULT_BEHAVIORAL_SITUATION: BehavioralSituationProfile = {
  key: 'custom',
  label: 'Sur mesure',
  regex: /.*/,
  methodes: ['implementation_intention', 'parkinson', 'regle_2_minutes'],
  conseilCle:
    'En combinant un déclencheur précis (Si… alors…), un minuteur borné (Loi de Parkinson) et une première étape de 2 minutes, votre cerveau passe plus facilement à l’action.',
  dureeDefaut: 15,
  declencheur: 'je démarre mon créneau disponible',
  action: 'je lance la toute première micro-action de 2 minutes',
  recompense: 'une courte pause assumée après la session',
  nudge: 'Laisser l’outil nécessaire visible sous vos yeux.',
};

export function detectBehavioralSituation(text: string): BehavioralSituationProfile {
  const clean = text.trim();
  return INTERNAL_SITUATIONS.find((s) => s.regex.test(clean)) || DEFAULT_BEHAVIORAL_SITUATION;
}

/**
 * Détecte si le message dans Discussion exprime un blocage, un objectif d'action,
 * une habitude ou une demande d'espace de concentration / accompagnement.
 */
export function detectBehavioralCoachingIntent(
  text: string,
  behavioralMode: 'auto' | 'always' | 'off' = 'auto'
): boolean {
  const lower = text.toLowerCase().trim();
  if (!lower) return false;
  if (behavioralMode === 'off') return false;

  // Requêtes explicites d'espace de concentration / accompagnement comportemental
  const explicitCoachingAsk =
    /(espace (de concentration|d'accompagnement|d’accompagnement|focus|dédié|dedie)|aide[- ]moi à (passer à l'action|me concentrer|m'organiser|m’organiser|tenir)|je n'arrive pas|je n’arrive pas|j'ai du mal|j’ai du mal|j'arrive pas|je repousse|je procrastin|bloqué|bloque|suivre mes habitudes|programme (d'action|comportemental|sport|révision)|biais cognitif|loi de parkinson|implémentation d'intention|méthode comportementale|methode comportementale)/.test(
      lower
    );
  if (explicitCoachingAsk) {
    return true;
  }

  // En mode 'auto' (réflexion intelligente), ne jamais forcer une méthode psy sur une création média/code/technique
  if (behavioralMode === 'auto') {
    const isCreativeOrTechnicalRequest =
      /\b(crée|cree|créer|creer|génère|genere|générer|generer|fais|faire|produis|produire|réalise|realise|monte|monter|anime|animer|dessine|dessiner|écris|ecris|code|coder|programme|programmer|exporte|traduire|traduis)\b[^.!?\n]{0,40}\b(vidéo|video|vidéos|videos|reel|short|montage|clip|image|photo|visuel|logo|affiche|avatar|miniature|animation|transition|sous-titre|sous-titres|musique|son|audio|site|page|app|application|script|code|fonction|composant|tableau|mail|email|texte|article|post)\b/.test(
        lower
      ) ||
      /\b(vidéo|video|reel|short|montage|image|visuel|miniature|transition|logo|affiche|avatar)\b/.test(lower);

    if (isCreativeOrTechnicalRequest) {
      return false;
    }
  }

  // Correspondance avec une situation comportementale interne + marqueur clair de difficulté/blocage
  const matched = INTERNAL_SITUATIONS.some((s) => s.regex.test(lower));
  const hasBlockSignal =
    behavioralMode === 'always'
      ? /(veux|voudrais|aimerais|besoin|comment|arrive|mal à|peux pas|arrive pas|arrêter|commencer|reprendre|tenir|améliorer|ameliorer|mieux|sans)/.test(
          lower
        )
      : /(mal à|peux pas|arrive pas|arrêter|reprendre|tenir|procrastin|repousse|flemme|motivation|concentr|discipline|habitude|stress|anxie|peur|blocage|bloque|organis)/.test(
          lower
        );
  return matched && hasBlockSignal;
}

export function buildBehavioralOfferReply(text: string, displayName?: string): {
  replyText: string;
  situation: BehavioralSituationProfile;
  methods: BehavioralMethod[];
} {
  const situation = detectBehavioralSituation(text);
  const primaryId = situation.methodes[0];
  const primaryMethod = METHODES_SAFE(primaryId) || BEHAVIORAL_METHODS.implementation_intention;
  const cleanName =
    displayName && displayName !== 'Utilisateur' && displayName !== 'Member' ? displayName : '';

  const seed = text.trim().length % 4;
  const shortExplanation = primaryMethod.explication.charAt(0).toLowerCase() + primaryMethod.explication.slice(1);
  const firstStep = `Commence simplement par : ${situation.action} (environ ${situation.dureeDefaut} min).`;

  const variations = [
    `${cleanName ? `${cleanName}, ` : ''}je te propose ça car grâce à **${primaryMethod.nom}**, ${shortExplanation} ${firstStep}\n\nSi tu veux, je peux ouvrir un espace de concentration à côté pour suivre ça tranquillement.`,
    `Ici, le plus utile est de s’appuyer sur **${primaryMethod.nom}** : ${shortExplanation} ${firstStep}\n\nJe peux aussi t’ouvrir un espace dédié juste à droite si tu préfères cocher les étapes à mesure.`,
    `Je te propose de démarrer avec **${primaryMethod.nom}**. ${primaryMethod.explication} ${firstStep}\n\nSouhaites-tu qu’on ouvre un espace de concentration pour le mettre en place ?`,
    `${cleanName ? `${cleanName}, ` : ''}ce qui débloque souvent ce genre de situation, c’est **${primaryMethod.nom}**, parce que ${shortExplanation} ${firstStep}\n\nDis-moi si tu veux un espace de concentration ouvert à côté.`,
  ];

  return {
    replyText: variations[seed],
    situation,
    methods: [primaryMethod],
  };
}

function METHODES_SAFE(id: string): BehavioralMethod | undefined {
  return BEHAVIORAL_METHODS[id];
}
