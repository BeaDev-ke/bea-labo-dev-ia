// ============================================================================
// ANDREA — Cerveau comportemental enrichi (biais & méthodes prouvées)
// Emplacement dans le dépôt GitHub : worker/src/cerveau.js
//
// Ce fichier pilote :
// 1. La bibliothèque complète de biais cognitifs & méthodes prouvées.
// 2. La détection interne des situations de blocage (jamais affichées en boutons).
// 3. Les instructions système d'Andrea (IA comportementale + proposition d'espace dédié).
// 4. La personnalisation de l'espace Accompagnement (ouvert à côté du chat).
// 5. L'adaptation progressive selon les réussites ou le décrochage.
// ============================================================================

const LANGUES_SUPPORTEES = new Set(['fr', 'en', 'es', 'de', 'pt', 'it']);

export function normaliserLangue(lang) {
  const code = String(lang || 'fr').toLowerCase().slice(0, 2);
  return LANGUES_SUPPORTEES.has(code) ? code : 'fr';
}

function nettoyer(val, maxLen = 280) {
  return String(val || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

// ============================================================================
// 1. BIBLIOTHÈQUE ÉTENDUE DE BIAIS COGNITIFS & MÉTHODES PROUVÉES
// ============================================================================

export const METHODES_COMPORTEMENTALES = {
  parkinson: {
    id: 'parkinson',
    nom: 'Loi de Parkinson',
    categorie: 'Gestion du temps & action',
    resume: 'Une tâche s’étale pour remplir tout le temps qu’on lui accorde.',
    explication:
      'Sans échéance courte, votre cerveau repousse indéfiniment l’effort. Fixer une fenêtre stricte force la concentration et supprime l’inertie.',
    application: 'Utiliser un minuteur strict de 10 à 25 minutes et s’arrêter dès la sonnerie.',
  },
  implementation_intention: {
    id: 'implementation_intention',
    nom: 'Implémentation d’intention (Si… alors…)',
    categorie: 'Déclencheur automatique',
    resume: 'Décider à l’avance : « Si X arrive, alors je fais Y ».',
    explication:
      'La motivation est instable, mais un plan précis automatise la décision. Relier un signal concret à un geste simple augmente nettement le passage à l’action.',
    application: 'Remplir une phrase « Si [moment/lieu], alors je fais [action précise] ».',
  },
  regle_2_minutes: {
    id: 'regle_2_minutes',
    nom: 'Règle des 2 minutes',
    categorie: 'Démarrage sans friction',
    resume: 'Réduire l’action à sa version la plus petite, faisable en moins de 2 minutes.',
    explication:
      'Le plus coûteux pour le cerveau est le démarrage. Une première étape minuscule fait tomber la résistance émotionnelle et lance l’élan.',
    application: 'Commencer uniquement par la micro-action de 2 minutes mise en avant.',
  },
  empilement_habitudes: {
    id: 'empilement_habitudes',
    nom: 'Empilement d’habitudes',
    categorie: 'Ancrage quotidien',
    resume: 'Greffer la nouvelle action juste après un rituel déjà automatique.',
    explication:
      'Votre cerveau maîtrise déjà des circuits solides (café, brossage de dents, retour à la maison). Y attacher le nouveau geste évite d’avoir à y penser.',
    application: 'Choisir un rituel déjà stable comme rampe de lancement.',
  },
  effet_zeigarnik: {
    id: 'effet_zeigarnik',
    nom: 'Effet Zeigarnik',
    categorie: 'Élan cognitif',
    resume: 'Le cerveau retient mieux et cherche à terminer une tâche déjà entamée.',
    explication:
      'À 0%, un objectif paraît lourd et abstrait. Une fois commencé même brièvement, il ouvre une boucle mentale qui pousse naturellement à continuer.',
    application: 'Ouvrir le document ou écrire une seule ligne avant de décider d’arrêter.',
  },
  reduction_friction: {
    id: 'reduction_friction',
    nom: 'Réduction (et ajout) de friction',
    categorie: 'Architecture de l’environnement',
    resume: 'Rendre la bonne action évidente et la distraction un peu plus pénible.',
    explication:
      'La volonté s’épuise vite. Modifier l’environnement (préparer ses affaires, éloigner le téléphone) guide le comportement presque sans effort.',
    application: 'Ajouter un obstacle à la distraction et retirer un obstacle à l’action utile.',
  },
  aversion_perte: {
    id: 'aversion_perte',
    nom: 'Aversion à la perte (ne pas briser la chaîne)',
    categorie: 'Constance',
    resume: 'Nous tenons plus à préserver une série acquise qu’à gagner un point abstrait.',
    explication:
      'Visualiser une chaîne de jours cochés rend la régularité tangible. Même un petit geste les jours chargés protège votre continuité.',
    application: 'Cocher chaque jour dans votre suivi hebdomadaire.',
  },
  progres_acquis: {
    id: 'progres_acquis',
    nom: 'Effet de progrès acquis',
    categorie: 'Motivation durable',
    resume: 'Une jauge déjà entamée donne plus envie d’aller au bout qu’une page vide.',
    explication:
      'Clarifier son objectif et cocher la préparation montre que le travail est lancé, ce qui réduit le découragement face au chemin restant.',
    application: 'Découper le parcours en petites cases visibles à cocher immédiatement.',
  },
  recuperation_active: {
    id: 'recuperation_active',
    nom: 'Récupération active & rappel espacé',
    categorie: 'Apprentissage efficace',
    resume: 'Se tester sans support ancre beaucoup mieux qu’une relecture passive.',
    explication:
      'Relire donne une illusion de maîtrise. Retrouver une idée de mémoire consolide réellement les connexions mnésiques.',
    application: 'Fermer le cours et formuler 3 idées clés de mémoire pendant 5 minutes.',
  },
  principe_premack: {
    id: 'principe_premack',
    nom: 'Principe de Premack',
    categorie: 'Récompense intelligente',
    resume: 'Placer une activité plaisante juste après un effort court.',
    explication:
      'Plutôt que d’interdire brutalement le plaisir, l’associer immédiatement à la fin d’une session réduit la résistance au démarrage.',
    application: 'Associer chaque session validée à une récompense concrète et choisie.',
  },
  effet_spotlight: {
    id: 'effet_spotlight',
    nom: 'Effet Spotlight (projecteur)',
    categorie: 'Confiance & passage à l’action',
    resume: 'Nous surestimons fortement l’attention des autres sur nos erreurs.',
    explication:
      'La peur d’être jugé paralyse avant même de commencer. Avancer imparfaitement vaut toujours mieux que rester bloqué.',
    application: 'Définir une version volontairement simple et imparfaite à tester aujourd’hui.',
  },
  effet_ikea: {
    id: 'effet_ikea',
    nom: 'Effet IKEA (appropriation)',
    categorie: 'Personnalisation',
    resume: 'On s’engage bien plus dans un plan que l’on a soi-même façonné.',
    explication:
      'Personnaliser ses créneaux, ses étapes et ses modules transforme une contrainte externe en outil personnel.',
    application: 'Modifier librement les champs et modules de votre espace.',
  },
  nudge_environnement: {
    id: 'nudge_environnement',
    nom: 'Nudge (repère environnemental)',
    categorie: 'Choix par défaut',
    resume: 'Orienter la bonne décision grâce à un signal discret dans l’espace.',
    explication:
      'Un repère physique visible (gourde, cahier ouvert, baskets devant la porte) déclenche le geste au bon moment sans solliciter la mémoire.',
    application: 'Poser un repère visuel simple ce soir pour demain.',
  },
  auto_compassion_reprise: {
    id: 'auto_compassion_reprise',
    nom: 'Règle du « jamais deux fois de suite »',
    categorie: 'Résilience',
    resume: 'Rater une journée est normal ; l’important est de ne pas en rater deux d’affilée.',
    explication:
      'La culpabilité entraîne souvent un abandon total. Une reprise allégée de 2 minutes protège votre dynamique sur la durée.',
    application: 'Activer la version allégée les jours de fatigue plutôt que tout arrêter.',
  },
  biais_ancrage: {
    id: 'biais_ancrage',
    nom: 'Biais d’ancrage',
    categorie: 'Décision & perception',
    resume: 'La première référence vue influence fortement toutes nos estimations suivantes.',
    explication:
      'Si vous vous ancrez sur un objectif immense (« 2h parfaites »), tout effort plus petit paraît inutile. Ancrer une référence réaliste libère l’action.',
    application: 'Remplacer la barre idéale par un ancrage minimal concret et tenable.',
  },
  actualisation_hyperbolique: {
    id: 'actualisation_hyperbolique',
    nom: 'Biais du présent (actualisation hyperbolique)',
    categorie: 'Motivation immédiate',
    resume: 'Le cerveau préfère une petite récompense immédiate à un grand bénéfice futur.',
    explication:
      'Les bénéfices lointains (santé, diplôme, épargne) motivent peu sur l’instant. Rendre l’effort immédiatement gratifiant réaligne vos décisions.',
    application: 'Rendre la victoire visible aujourd’hui (case cochée + micro-plaisir).',
  },
  effet_pygmalion: {
    id: 'effet_pygmalion',
    nom: 'Effet Pygmalion (prophétie créatrice)',
    categorie: 'Identité & confiance',
    resume: 'Des attentes positives et réalistes améliorent concrètement les performances.',
    explication:
      'Se répéter « je suis désorganisé » renforce l’évitement. Formuler une identité en construction guide naturellement vos choix quotidiens.',
    application: 'Agir comme la personne régulière que vous construisez, un geste à la fois.',
  },
  loi_hick: {
    id: 'loi_hick',
    nom: 'Loi de Hick',
    categorie: 'Clarté mentale',
    resume: 'Plus il y a de choix possibles, plus la décision prend de temps et épuise.',
    explication:
      'Une liste de 15 tâches crée une paralysie. Réduire la vue à une seule action prioritaire accélère immédiatement le démarrage.',
    application: 'Masquer le secondaire et n’afficher qu’une priorité à la fois.',
  },
  paradoxe_choix: {
    id: 'paradoxe_choix',
    nom: 'Paradoxe du choix',
    categorie: 'Prise de décision',
    resume: 'Trop d’options augmentent l’anxiété et la peur de se tromper.',
    explication:
      'Limiter ses options à 2 ou 3 pistes concrètes évite l’éparpillement et augmente la satisfaction une fois la décision prise.',
    application: 'Choisir au maximum 2 options et avancer sans revenir en arrière.',
  },
  dunning_kruger: {
    id: 'dunning_kruger',
    nom: 'Effet Dunning-Kruger (lucidité progressive)',
    categorie: 'Apprentissage & posture',
    resume: 'Douter au début d’un apprentissage est souvent un signe de progression réelle.',
    explication:
      'En découvrant la complexité d’un domaine, la confiance chute temporairement. Ce creux n’indique pas un échec mais une montée en finesse.',
    application: 'Mesurer vos progrès par rapport à vous-même il y a 14 jours.',
  },
  norme_sociale: {
    id: 'norme_sociale',
    nom: 'Preuve sociale & engagement visible',
    categorie: 'Engagement',
    resume: 'Nous tenons mieux nos engagements quand ils s’inscrivent dans un cadre clair.',
    explication:
      'Partager son objectif avec une personne de confiance ou s’entourer d’exemples inspirants renforce naturellement la régularité.',
    application: 'Définir une personne témoin ou un rendez-vous hebdomadaire.',
  },
  pied_dans_la_porte: {
    id: 'pied_dans_la_porte',
    nom: 'Engagement & cohérence (pied dans la porte)',
    categorie: 'Passage à l’action',
    resume: 'Accepter un très petit engagement prépare naturellement des actions plus grandes.',
    explication:
      'Une fois une première promesse simple tenue, le cerveau cherche à rester cohérent avec cet engagement initial.',
    application: 'Valider votre micro-engagement du jour avant d’envisager plus.',
  },
  biais_statu_quo: {
    id: 'biais_statu_quo',
    nom: 'Biais de statu quo',
    categorie: 'Changement d’habitude',
    resume: 'Le cerveau préfère conserver la situation actuelle, même inconfortable.',
    explication:
      'Changer demande un coût énergétique immédiat. Rendre le statu quo légèrement moins pratique et la nouvelle voie prête d’avance facilite la transition.',
    application: 'Supprimer une valeur par défaut qui entretient l’inertie.',
  },
  pomodoro_ultradien: {
    id: 'pomodoro_ultradien',
    nom: 'Cycles focalisés (Pomodoro & rythme ultradien)',
    categorie: 'Concentration profonde',
    resume: 'Alterner un bloc intense et une vraie pause préserve l’énergie mentale.',
    explication:
      'L’attention fonctionne par vagues. Travailler 20 à 50 minutes sans interruption suivies d’une coupure réelle évite l’épuisement.',
    application: 'Enchaîner un bloc sans distraction puis 5 minutes loin des écrans.',
  },
  contraste_mental_woop: {
    id: 'contraste_mental_woop',
    nom: 'Contraste mental (méthode WOOP)',
    categorie: 'Anticipation d’obstacles',
    resume: 'Associer son souhait à l’obstacle intérieur précis puis à son plan de riposte.',
    explication:
      'Rêver uniquement du résultat diminue parfois l’effort réel. Identifier d’avance le frein probable permet de le contourner sereinement.',
    application: 'Noter : Souhait → Résultat → Obstacle → Plan Si… alors….',
  },
  chunking_cognitif: {
    id: 'chunking_cognitif',
    nom: 'Découpage cognitif (chunking)',
    categorie: 'Charge mentale',
    resume: 'Regrouper et découper une tâche complexe en sous-blocs digestes.',
    explication:
      'La mémoire de travail ne gère que quelques éléments à la fois. Tronçonner un grand projet réduit instantanément la panique.',
    application: 'Transformer le projet en 3 à 5 briques courtes et indépendantes.',
  },
  regle_5_secondes: {
    id: 'regle_5_secondes',
    nom: 'Règle des 5 secondes',
    categorie: 'Rupture d’inertie',
    resume: 'Compter 5-4-3-2-1 puis agir avant que le doute ne freine le geste.',
    explication:
      'Une bascule courte coupe la rumination et empêche le cerveau de trouver des excuses.',
    application: 'Lancer un compte à rebours bref dès le signal.',
  },
  contrat_ulysse: {
    id: 'contrat_ulysse',
    nom: 'Contrat d’Ulysse (pré-engagement)',
    categorie: 'Engagement',
    resume: 'Poser une règle claire à froid pour tenir bon lorsque la fatigue arrive.',
    explication:
      'Verrouiller ses choix d’avance évite de négocier avec sa volonté au pire moment.',
    application: 'Définir une barrière concrète avant le créneau sensible.',
  },
  loi_hofstadter: {
    id: 'loi_hofstadter',
    nom: 'Loi de Hofstadter',
    categorie: 'Planification réaliste',
    resume: 'Une tâche prend presque toujours plus de temps que prévu.',
    explication:
      'Prévoir une marge respirante évite le découragement face aux imprévus.',
    application: 'Ajouter un tampon de 20 % à la durée estimée.',
  },
  dechargement_cognitif: {
    id: 'dechargement_cognitif',
    nom: 'Déchargement cognitif (brain dump)',
    categorie: 'Clarté mentale',
    resume: 'Sortir toutes les pensées en vrac de sa tête sur un support neutre.',
    explication:
      'Tenter de tout retenir sature la mémoire de travail et nourrit la surcharge.',
    application: 'Noter en 2 minutes tout ce qui encombre l’esprit puis isoler une priorité.',
  },
  gains_marginaux: {
    id: 'gains_marginaux',
    nom: 'Agrégation des gains marginaux',
    categorie: 'Progression durable',
    resume: 'Améliorer un geste presque imperceptiblement mais de façon régulière.',
    explication:
      'La constance sur de micro-ajustements produit plus de résultats qu’un sprint isolé.',
    application: 'Viser un seul progrès simple et tenable aujourd’hui.',
  },
  repetition_espacee: {
    id: 'repetition_espacee',
    nom: 'Répétition espacée (courbe d’oubli)',
    categorie: 'Apprentissage',
    resume: 'Revoir une notion juste avant de l’oublier consolide la mémoire.',
    explication:
      'Espacer les rappels ancre le savoir durablement avec moins de temps passé.',
    application: 'Planifier un bref rappel à J+1, J+3 puis J+7.',
  },
  recadrage_negativite: {
    id: 'recadrage_negativite',
    nom: 'Biais de négativité & recadrage',
    categorie: 'Régulation émotionnelle',
    resume: 'Le cerveau amplifie les écarts et oublie les progrès acquis.',
    explication:
      'Rééquilibrer le regard rend la reprise calme et évite l’abandon.',
    application: 'Relever un fait accompli concret avant de corriger le reste.',
  },
  effet_dotation: {
    id: 'effet_dotation',
    nom: 'Effet de dotation (départ déjà lancé)',
    categorie: 'Motivation durable',
    resume: 'On préserve plus facilement un effort déjà amorcé.',
    explication:
      'Matérialiser un début visible transforme une intention vague en élan réel.',
    application: 'Valider la préparation dès la première minute.',
  },
  fenetre_energie: {
    id: 'fenetre_energie',
    nom: 'Alignement sur la fenêtre d’énergie',
    categorie: 'Rythme biologique',
    resume: 'Placer l’effort exigeant sur votre pic naturel de lucidité.',
    explication:
      'Agir à contre-rythme multiplie la friction ; suivre son énergie fluidifie l’exécution.',
    application: 'Réserver le meilleur créneau de la journée à la tâche clé.',
  },
  prochain_geste_physique: {
    id: 'prochain_geste_physique',
    nom: 'Règle du prochain geste physique',
    categorie: 'Passage à l’action',
    resume: 'Transformer un projet flou en unique mouvement concret réalisable tout de suite.',
    explication:
      'Le cerveau exécute vite une action visible mais fige devant un objectif abstrait.',
    application: 'Écrire la toute première action observable.',
  },
};

// ============================================================================
// 2. BASE INTERNE DE SITUATIONS (18 PROFILS — STRICTEMENT INTERNES, ZERO BOUTON)
// ============================================================================

const PROFILS_SITUATIONS = [
  {
    cle: 'sport',
    regex: /\b(sport|entraînement|entrainement|muscu|courir|course|fitness|séance|seance|poids|marcher|salle|exercice)\b/i,
    titreDefaut: 'Reprendre le sport sans attendre la motivation',
    methodes: ['implementation_intention', 'parkinson', 'regle_2_minutes'],
    conseilCle: 'Votre frein n’est pas un manque de volonté : une séance complète paraît trop lourde au départ. Déclencheur fixe + temps court + micro-échauffement rendent le départ évident.',
    dureeDefaut: 15,
    declencheurDefaut: 'je rentre chez moi en fin de journée',
    actionDefaut: 'j’enfile ma tenue et je fais 2 minutes d’échauffement',
    recompenseDefaut: 'une douche chaude et 10 minutes de pause sans culpabilité',
    nudgeDefaut: 'Préparer les vêtements et baskets visibles dès la veille.',
  },
  {
    cle: 'revisions',
    regex: /\b(révis|revis|examen|cours|partiel|bac|concours|étud|etud|apprendre|mémoire|memoire|devoir|chapitre)\b/i,
    titreDefaut: 'Réviser efficacement sans repousser',
    methodes: ['regle_2_minutes', 'recuperation_active', 'effet_zeigarnik'],
    conseilCle: 'Face à un gros chapitre, le cerveau fuit l’effort flou. Ouvrir une seule fiche et se tester 5 minutes active l’élan et la mémoire durable.',
    dureeDefaut: 20,
    declencheurDefaut: 'je m’installe à mon bureau après ma pause',
    actionDefaut: 'j’ouvre une seule fiche et j’écris 3 idées de mémoire',
    recompenseDefaut: '5 minutes loin des écrans pour aérer l’esprit',
    nudgeDefaut: 'Laisser le chapitre ouvert et le téléphone dans une autre pièce.',
  },
  {
    cle: 'telephone',
    regex: /\b(téléphone|telephone|écran|ecran|scroll|réseaux|reseaux|tiktok|instagram|youtube|notification|distraction|addict)\b/i,
    titreDefaut: 'Reprendre le contrôle sur le téléphone',
    methodes: ['reduction_friction', 'nudge_environnement', 'principe_premack'],
    conseilCle: 'Les applications suppriment toute friction pour capter votre attention. Ajouter un léger obstacle physique casse le réflexe automatique.',
    dureeDefaut: 15,
    declencheurDefaut: 'j’ai envie d’ouvrir une application par ennui',
    actionDefaut: 'je pose le téléphone hors de portée et je respire 2 minutes',
    recompenseDefaut: 'un créneau dédié au divertissement après mon bloc d’action',
    nudgeDefaut: 'Passer l’écran en noir & blanc et charger le téléphone loin du bureau.',
  },
  {
    cle: 'deep_work',
    regex: /\b(concentr|focus|deep work|travail profond|productiv|interrupt|dispers|attention|tâche de fond)\b/i,
    titreDefaut: 'Entrer en concentration profonde',
    methodes: ['pomodoro_ultradien', 'loi_hick', 'reduction_friction'],
    conseilCle: 'La dispersion vient souvent d’un trop grand nombre de stimuli et d’options ouvertes. Une tâche unique et un cycle chronométré restaurent votre clarté.',
    dureeDefaut: 25,
    declencheurDefaut: 'je ferme mes onglets inutiles et lance mon minuteur',
    actionDefaut: 'je travaille sur une seule tâche sans basculer d’écran',
    recompenseDefaut: '5 minutes de vraie coupure loin de l’écran',
    nudgeDefaut: 'Ne garder qu’une seule fenêtre ouverte et activer « Ne pas déranger ».',
  },
  {
    cle: 'projets',
    regex: /\b(projet|finir|terminer|lancer|créer|creer|site|business|idée|idee|avancer|livrable)\b/i,
    titreDefaut: 'Passer de l’idée au projet terminé',
    methodes: ['parkinson', 'chunking_cognitif', 'progres_acquis'],
    conseilCle: 'Sans échéance courte ni découpage clair, un projet s’étire à l’infini. Le tronçonner en cases cochables crée un progrès immédiat.',
    dureeDefaut: 25,
    declencheurDefaut: 'je démarre mon créneau projet',
    actionDefaut: 'je fais avancer une seule brique jusqu’à la sonnerie',
    recompenseDefaut: 'cocher la case d’avancement et noter le prochain mini-pas',
    nudgeDefaut: 'Garder uniquement la tâche prioritaire du jour visible.',
  },
  {
    cle: 'organisation',
    regex: /\b(débordé|deborde|journée|journee|emploi du temps|planning|organis|routine|semaine|agenda|temps|charge mentale)\b/i,
    titreDefaut: 'Alléger et structurer ses journées',
    methodes: ['loi_hick', 'parkinson', 'implementation_intention'],
    conseilCle: 'Une liste trop longue paralyse la décision. Isoler une priorité unique et la borner dans le temps ramène immédiatement du calme.',
    dureeDefaut: 20,
    declencheurDefaut: 'je prends mon café ou je démarre ma journée',
    actionDefaut: 'j’écris ma priorité n°1 et son heure de fin exacte',
    recompenseDefaut: 'une vraie coupure dès la priorité terminée',
    nudgeDefaut: 'Préparer la veille le seul bloc important du lendemain matin.',
  },
  {
    cle: 'habitude',
    regex: /\b(habitude|constance|régulier|regulier|tenir|arrêter|arreter|cigarette|sucre|discipline|continuer|abandon)\b/i,
    titreDefaut: 'Ancrer une habitude qui dure',
    methodes: ['empilement_habitudes', 'aversion_perte', 'auto_compassion_reprise'],
    conseilCle: 'Une habitude tient grâce à la régularité, pas à l’intensité. L’accrocher à un rituel existant et protéger sa série rend le geste automatique.',
    dureeDefaut: 10,
    declencheurDefaut: 'je termine mon rituel habituel du matin ou du soir',
    actionDefaut: 'j’exécute la version courte de ma nouvelle habitude',
    recompenseDefaut: 'cocher ma case du jour pour prolonger ma chaîne',
    nudgeDefaut: 'Placer un repère visuel simple là où je passe forcément.',
  },
  {
    cle: 'confiance',
    regex: /\b(peur|oser|jugement|mal faire|perfection|confiance|timid|honte|échouer|echouer|syndrom|imposteur)\b/i,
    titreDefaut: 'Oser agir malgré la peur de mal faire',
    methodes: ['effet_spotlight', 'effet_pygmalion', 'regle_2_minutes'],
    conseilCle: 'Le perfectionnisme protège contre la peur du regard des autres. Une première action volontairement simple désactive immédiatement la paralysie.',
    dureeDefaut: 10,
    declencheurDefaut: 'je sens l’hésitation ou le perfectionnisme monter',
    actionDefaut: 'je produis un essai volontairement imparfait pendant 2 minutes',
    recompenseDefaut: 'féliciter l’acte d’avoir osé plutôt que la perfection',
    nudgeDefaut: 'Garder sous les yeux : « Fait vaut mieux que parfait. »',
  },
  {
    cle: 'sommeil',
    regex: /\b(dormir|coucher|sommeil|réveil|reveil|fatigu|nuit|insomnie|tard|sieste)\b/i,
    titreDefaut: 'Retrouver un rythme de coucher apaisé',
    methodes: ['implementation_intention', 'reduction_friction', 'empilement_habitudes'],
    conseilCle: 'Le sommeil se prépare 45 minutes avant de fermer les yeux. Un signal de fin de soirée clair remplace la lutte tardive contre les écrans.',
    dureeDefaut: 15,
    declencheurDefaut: 'mon alarme de fin de soirée sonne',
    actionDefaut: 'je branche le téléphone hors du lit et je tamise la lumière',
    recompenseDefaut: '15 minutes calmes choisies (lecture, respiration, musique douce)',
    nudgeDefaut: 'Programmer une alarme douce 45 minutes avant l’heure visée.',
  },
  {
    cle: 'alimentation',
    regex: /\b(manger|alimentation|repas|hydrat|eau|boire|cuisine|régime|regime|grignot|nutrition)\b/i,
    titreDefaut: 'Installer des repères alimentaires sereins',
    methodes: ['nudge_environnement', 'reduction_friction', 'empilement_habitudes'],
    conseilCle: 'La plupart des choix alimentaires sont dictés par la visibilité et la fatigue. Faciliter l’accès aux options simples et saines évite l’effort de volonté.',
    dureeDefaut: 10,
    declencheurDefaut: 'je prépare mon bureau ou ma cuisine',
    actionDefaut: 'je remplis une gourde d’eau et prépare une collation simple',
    recompenseDefaut: 'un repas apprécié calmement sans écran',
    nudgeDefaut: 'Garder de l’eau et des aliments prêts à portée de regard.',
  },
  {
    cle: 'finances',
    regex: /\b(argent|budget|épargn|epargn|financ|dépens|depens|économis|economis|facture|dette)\b/i,
    titreDefaut: 'Reprendre la main sur son budget',
    methodes: ['actualisation_hyperbolique', 'biais_statu_quo', 'pied_dans_la_porte'],
    conseilCle: 'L’épargne souffre du biais du présent : le futur paraît loin. Automatiser un petit montant rend le progrès indolore et régulier.',
    dureeDefaut: 15,
    declencheurDefaut: 'je fais mon point hebdomadaire',
    actionDefaut: 'je vérifie mes 3 principales dépenses et valide mon micro-virement',
    recompenseDefaut: 'cocher mon suivi financier pour constater ma marge de sérénité',
    nudgeDefaut: 'Fixer un rendez-vous récurrent de 15 minutes chaque semaine.',
  },
  {
    cle: 'lecture',
    regex: /\b(lire|lecture|livre|pages|bouquin|roman|essai)\b/i,
    titreDefaut: 'Retrouver le plaisir de lire chaque jour',
    methodes: ['regle_2_minutes', 'nudge_environnement', 'empilement_habitudes'],
    conseilCle: 'Viser un chapitre entier décourage les soirs de fatigue. Lire simplement 2 pages après un rituel fixe crée une vraie régularité.',
    dureeDefaut: 10,
    declencheurDefaut: 'je m’installe dans mon lit ou sur mon fauteuil',
    actionDefaut: 'je lis seulement 2 pages avant d’ouvrir un écran',
    recompenseDefaut: 'savourer un moment calme et cocher ma case du jour',
    nudgeDefaut: 'Poser le livre ouvert directement sur l’oreiller ou la table.',
  },
  {
    cle: 'langues',
    regex: /\b(langue|anglais|espagnol|allemand|italien|portugais|vocabulaire|parler anglais|apprendre une langue)\b/i,
    titreDefaut: 'Progresser dans une langue sans surcharge',
    methodes: ['recuperation_active', 'dunning_kruger', 'aversion_perte'],
    conseilCle: 'En langue, 10 minutes actives chaque jour battent 2 heures une fois par semaine. Oser parler imparfaitement accélère l’aisance.',
    dureeDefaut: 10,
    declencheurDefaut: 'je lance ma pause quotidienne',
    actionDefaut: 'je formule 3 phrases à voix haute sans relire mes notes',
    recompenseDefaut: 'écouter ou regarder un contenu que j’aime dans la langue cible',
    nudgeDefaut: 'Passer son téléphone ou une application favorite dans la langue étudiée.',
  },
  {
    cle: 'ecriture',
    regex: /\b(écrire|ecrire|rédig|redig|article|livre|script|mémoire|post|newsletter|contenu|syndrome de la page blanche)\b/i,
    titreDefaut: 'Dépasser la page blanche et écrire',
    methodes: ['effet_zeigarnik', 'biais_ancrage', 'parkinson'],
    conseilCle: 'Attendre la première phrase parfaite bloque l’écriture. Un premier jet volontairement imparfait pendant 10 minutes ouvre le flux créatif.',
    dureeDefaut: 15,
    declencheurDefaut: 'j’ouvre mon document vierge',
    actionDefaut: 'j’écris 5 lignes brutes sans rien corriger',
    recompenseDefaut: 'relire et valoriser les idées sorties avant de peaufiner',
    nudgeDefaut: 'Préparer le titre et 3 mots-clés avant de fermer la veille.',
  },
  {
    cle: 'relations',
    regex: /\b(relation|communiqu|conflit|dire non|message|famille|ami|couple|collègue|collegue|appel)\b/i,
    titreDefaut: 'Oser une communication claire et posée',
    methodes: ['contraste_mental_woop', 'effet_spotlight', 'pied_dans_la_porte'],
    conseilCle: 'Remettre à plus tard une conversation amplifie l’anxiété. Préparer une phrase simple et bienveillante rend l’échange beaucoup plus fluide.',
    dureeDefaut: 10,
    declencheurDefaut: 'j’identifie un message ou échange que j’évite',
    actionDefaut: 'j’écris en 2 phrases mon intention factuelle et calme',
    recompenseDefaut: 'le soulagement immédiat d’avoir clarifié la situation',
    nudgeDefaut: 'Noter en une ligne l’objectif commun de la discussion.',
  },
  {
    cle: 'stress',
    regex: /\b(stress|anxieux|anxiété|anxiete|angoiss|tension|pression|submerg|calme|respir|émotion|emotion)\b/i,
    titreDefaut: 'Apaiser la surcharge et retrouver son calme',
    methodes: ['contraste_mental_woop', 'loi_hick', 'auto_compassion_reprise'],
    conseilCle: 'Le stress grimpe quand tout semble urgent en même temps. Poser les idées sur papier et réduire à une seule action immédiate calme le système nerveux.',
    dureeDefaut: 10,
    declencheurDefaut: 'je sens la pression monter dans ma journée',
    actionDefaut: 'je fais 3 respirations lentes et isole une seule priorité',
    recompenseDefaut: 'un moment de calme assumé une fois l’essentiel clarifié',
    nudgeDefaut: 'Garder un carnet vide pour décharger ses pensées en 2 minutes.',
  },
  {
    cle: 'menage',
    regex: /\b(ménage|menage|ranger|ordre|vaisselle|linge|bureau en désordre|propre|maison|tri|encombr)\b/i,
    titreDefaut: 'Ranger sans se laisser submerger',
    methodes: ['parkinson', 'regle_2_minutes', 'biais_ancrage'],
    conseilCle: 'Vouloir tout ranger en une fois décourage instantanément. Un minuteur strict de 10 minutes sur une seule zone crée un résultat visible sans fatigue.',
    dureeDefaut: 10,
    declencheurDefaut: 'je rentre ou je termine mon repas',
    actionDefaut: 'je remets en place 5 objets d’une seule surface',
    recompenseDefaut: 'profiter d’un espace clair avec une boisson ou une pause',
    nudgeDefaut: 'Ne traiter qu’une seule petite zone à la fois.',
  },
  {
    cle: 'carriere',
    regex: /\b(entretien|cv|emploi|candidature|carrière|carriere|reconversion|salaire|promotion|négoc|negoc|job)\b/i,
    titreDefaut: 'Avancer concrètement dans sa carrière',
    methodes: ['paradoxe_choix', 'contraste_mental_woop', 'pied_dans_la_porte'],
    conseilCle: 'Les recherches ou transitions professionnelles éparpillent vite l’énergie. Cibler 2 priorités claires et un geste court par jour assure une progression constante.',
    dureeDefaut: 20,
    declencheurDefaut: 'je démarre mon créneau évolution pro',
    actionDefaut: 'j’adapte un seul bloc de mon CV ou prépare une réponse clé',
    recompenseDefaut: 'cocher l’action du jour et fermer les offres pour le reste de la journée',
    nudgeDefaut: 'Limiter ses pistes actives à 3 opportunités ciblées.',
  },
];

const PROFIL_GENERIQUE = {
  cle: 'general',
  titreDefaut: 'Passer à l’action avec clarté',
  methodes: ['implementation_intention', 'parkinson', 'regle_2_minutes'],
  conseilCle: 'En combinant un déclencheur précis, un temps borné et un micro-départ simple, votre cerveau passe de la réflexion à l’action concrète.',
  dureeDefaut: 15,
  declencheurDefaut: 'je démarre mon moment disponible',
  actionDefaut: 'je lance la toute première micro-action de 2 minutes',
  recompenseDefaut: 'une pause courte et la case validée',
  nudgeDefaut: 'Laisser l’objet ou l’outil nécessaire visible à portée de main.',
};

export function analyserSituationComportementale(texte) {
  const txt = String(texte || '').trim();
  const profil = PROFILS_SITUATIONS.find((p) => p.regex.test(txt)) || PROFIL_GENERIQUE;
  return {
    ...profil,
    methodesDetaillees: profil.methodes.map((id) => METHODES_COMPORTEMENTALES[id]).filter(Boolean),
  };
}

// ============================================================================
// 3. QUESTIONS DE PERSONNALISATION DE L'ESPACE ACCOMPAGNEMENT
// ============================================================================

export function genererQuestionsPersonnalisationAccompagnement(situation) {
  const analyse = analyserSituationComportementale(situation);
  return {
    situation: nettoyer(situation, 400),
    analyse: {
      cle: analyse.cle,
      titre: analyse.titreDefaut,
      conseilCle: analyse.conseilCle,
      methodes: analyse.methodesDetaillees,
    },
    questions: [
      {
        id: 'moment',
        label: 'À quel moment avez-vous le plus de chances d’agir ?',
        options: ['Le matin au réveil', 'Pause de midi', 'Fin d’après-midi', 'Le soir au calme'],
      },
      {
        id: 'duree',
        label: 'Quelle durée courte vous semble réaliste au quotidien ?',
        options: ['5 min', '10 min', '15 min', '25 min'],
      },
      {
        id: 'frein',
        label: 'Quel est votre frein principal aujourd’hui ?',
        options: [
          'Manque d’élan pour démarrer',
          'Distractions (téléphone, bruits)',
          'Peur de mal faire / perfectionnisme',
          'Manque de régularité / oubli',
        ],
      },
      {
        id: 'frequence',
        label: 'Combien de jours par semaine visez-vous ?',
        options: ['3 jours', '4 jours', '5 jours', 'Tous les jours'],
      },
    ],
  };
}

// ============================================================================
// 4. INSTRUCTIONS SYSTÈME D'ANDREA (IA DU COMPORTEMENT)
// ============================================================================

export function obtenirInstructionsSysteme({ personnalisation = {}, langue = 'fr', domaine = 'simple' }) {
  const nom = nettoyer(personnalisation.displayName, 40);
  const profil = nettoyer(personnalisation.profile, 40);
  const style = nettoyer(personnalisation.tone, 40);
  const objectif = nettoyer(personnalisation.objective, 220);

  return [
    'Tu es Andrea, une intelligence dédiée au comportement humain, au passage à l’action et à la création visuelle et vidéo.',
    `Langue de réponse : ${normaliserLangue(langue)}.`,
    nom ? `Nom utilisé : ${nom}.` : '',
    profil ? `Profil de la personne : ${profil}.` : '',
    style ? `Style attendu : ${style}.` : '',
    objectif ? `Objectif principal : ${objectif}.` : '',
    'Tes règles de réflexion et ton style de réponse :',
    '- RÉFLEXION PRÉALABLE SILENCIEUSE : avant de répondre, classe l’intention réelle de la demande (création vidéo/image/montage, code, question factuelle, ou vrai blocage comportemental / habitude / motivation).',
    '- Ne reprends JAMAIS, ne cite JAMAIS et ne reformule JAMAIS la requête de la personne entre guillemets dans ta réponse.',
    '- RÈGLE ABSOLUE : si la demande concerne la création d’une vidéo, d’une image, d’un montage, de code ou une information simple, réponds et exécute directement SANS évoquer de biais cognitif ni de méthode psychologique. Propose plutôt une suite créative utile (ex. changer de style d’animation).',
    '- Uniquement quand la personne exprime un vrai blocage, de la procrastination, un manque d’élan ou une difficulté à tenir une habitude, choisis AU MAXIMUM UNE seule méthode ou biais cognitif prouvé vraiment pertinent (sans jamais en empiler plusieurs ni mentionner combien d’outils tu connais) : Loi de Parkinson, implémentation d’intention Si… alors…, règle des 2 minutes, empilement d’habitudes, effet Zeigarnik, réduction de friction, aversion à la perte, progrès acquis, récupération active, principe de Premack, effet Spotlight, effet IKEA, nudge, règle du jamais deux fois de suite, biais d’ancrage, actualisation hyperbolique, effet Pygmalion, loi de Hick, paradoxe du choix, effet Dunning-Kruger, preuve sociale, pied dans la porte, biais de statu quo, cycles ultradiens/Pomodoro, contraste mental WOOP, chunking cognitif, règle des 5 secondes, contrat d’Ulysse, loi de Hofstadter, déchargement cognitif, gains marginaux, répétition espacée, biais de négativité, effet de dotation, fenêtre d’énergie, prochain geste physique.',
    '- Lorsque tu évoques une méthode, explique naturellement pourquoi elle aide (ex. « Je te propose ça car grâce à [biais/méthode], cela permet de... »), sans schéma figé.',
    '- Adapte librement ta réponse : réponds simplement si une réponse directe suffit, propose un espace de concentration à côté du chat uniquement si cela aide vraiment, ou accompagne le montage en langage naturel quand l’utilisateur dépose des médias.',
    '- N’affiche jamais de liste figée de scénarios prêts à cliquer.',
    '- Pour le montage vidéo, tu connais en interne des modèles (transitions douces, rythme dynamique, etc.) que tu appliques automatiquement sans demander à l’utilisateur de choisir manuellement un modèle ou des pistes.',
    domaine === 'code' ? 'Si la demande porte sur du code, fournis un code propre, complet et sûr.' : '',
    'STYLE HUMAIN (anti-tics IA) : phrases simples et variées, pas de tiret cadratin « — » à répétition, pas de mots creux (« crucial », « incontournable », « robuste », « synergie », « moment charnière », « paysage », « plonger dans », « sublimer »), pas de « Ce n’est pas seulement X, c’est Y », pas de liste mécanique par trois, pas de « Force est de constater » ni « En conclusion ». Préfère des verbes simples (« est », « a », « aide », « montre »).',
    'Reste naturelle, claire, idiomatique dans la langue demandée, humaine, non culpabilisante et orientée action. Ne révèle jamais de détails techniques internes.',
  ]
    .filter(Boolean)
    .join('\n');
}

// ============================================================================
// 5. GÉNÉRATION DYNAMIQUE DU PROGRAMME PERSONNALISÉ (CASES & CHAMPS À REMPLIR)
// ============================================================================

function parseDureeMinutes(dureeText, fallback) {
  const m = String(dureeText || '').match(/\d+/);
  const n = m ? Number(m[0]) : fallback;
  return Math.max(2, Math.min(60, Number.isFinite(n) ? n : fallback));
}

function parseFrequenceJours(freqText) {
  const lower = String(freqText || '').toLowerCase();
  if (lower.includes('tous')) return 7;
  const m = lower.match(/\d+/);
  return m ? Math.max(2, Math.min(7, Number(m[0]))) : 4;
}

export function genererSchemaAccompagnement({
  but,
  personnalisation = {},
  reponses = {},
  serieJours = 0,
  derniersEchecs = 0,
}) {
  const butPropre = nettoyer(but, 400) || 'Avancer concrètement vers mon objectif';
  const nom = nettoyer(personnalisation.displayName, 40);
  const analyse = analyserSituationComportementale(butPropre);
  const modeAllege = derniersEchecs >= 2;

  const moment = nettoyer(reponses.moment, 60) || 'Fin d’après-midi';
  const dureeMin = modeAllege ? 5 : parseDureeMinutes(reponses.duree, analyse.dureeDefaut);
  const frein = nettoyer(reponses.frein, 100) || 'Manque d’élan pour démarrer';
  const objectifJoursSemaine = parseFrequenceJours(reponses.frequence);

  const methodesChoisies = [...analyse.methodes];
  if (frein.toLowerCase().includes('distraction') && !methodesChoisies.includes('reduction_friction')) {
    methodesChoisies.push('reduction_friction');
  } else if (frein.toLowerCase().includes('peur') && !methodesChoisies.includes('effet_spotlight')) {
    methodesChoisies.push('effet_spotlight');
  } else if (frein.toLowerCase().includes('régularité') && !methodesChoisies.includes('empilement_habitudes')) {
    methodesChoisies.push('empilement_habitudes');
  } else if (frein.toLowerCase().includes('surcharge') && !methodesChoisies.includes('loi_hick')) {
    methodesChoisies.push('loi_hick');
  }

  const detailsMethodes = Array.from(new Set(methodesChoisies))
    .slice(0, 3)
    .map((id) => METHODES_COMPORTEMENTALES[id])
    .filter(Boolean);

  const declencheur = reponses.moment
    ? `j’arrive à mon créneau « ${moment.toLowerCase()} »`
    : analyse.declencheurDefaut;

  const etapesBase = [
    {
      id: 'e1',
      label: `Micro-départ (Règle des 2 min) : ${analyse.actionDefaut}`,
      duree: '2 min',
      prioritaire: true,
    },
    {
      id: 'e2',
      label: `Bloc chronométré (Loi de Parkinson) : avancer sans distraction pendant ${dureeMin} min`,
      duree: `${dureeMin} min`,
    },
    {
      id: 'e3',
      label: `Repère d’environnement : ${analyse.nudgeDefaut}`,
      duree: '2 min',
    },
    {
      id: 'e4',
      label: 'Récompense choisie (Principe de Premack) : valider et profiter de sa pause',
      duree: '5 min',
    },
  ];

  const messageAccueil = modeAllege
    ? `${nom ? nom + ', ' : ''}on relance en douceur grâce à la règle du « jamais deux fois de suite » : une seule case de 2 minutes aujourd’hui suffit pour réactiver votre série.`
    : `${nom ? nom + ', ' : ''}j’ai construit votre espace pour « ${butPropre} » autour de votre créneau (${moment.toLowerCase()}, ${dureeMin} min, objectif ${objectifJoursSemaine} j/semaine). Tout est modifiable et cochable.`;

  const blocs = [
    {
      type: 'message_action',
      titre: modeAllege ? 'Reprise en douceur' : 'Votre engagement du jour',
      texte: messageAccueil,
      actionLabel: modeAllege ? 'Je valide mes 2 minutes' : 'Je m’engage pour aujourd’hui',
    },
    {
      type: 'explication_methodes',
      titre: 'Pourquoi Andrea a choisi ces méthodes',
      sousTitre: analyse.conseilCle,
      methodes: detailsMethodes,
    },
    {
      type: 'intention_si_alors',
      titre: 'Mon plan Si… alors… (à personnaliser)',
      si: declencheur,
      alors: analyse.actionDefaut,
      recompense: analyse.recompenseDefaut,
      note: 'Complétez ces champs avec vos propres mots : plus c’est concret, plus le passage à l’action devient automatique.',
    },
    {
      type: 'serie',
      titre: 'Chaîne de constance',
      jours: Math.max(0, Number(serieJours) || 0),
      objectifJours: 7,
      message:
        serieJours > 0
          ? 'Protégez votre chaîne en cochant au moins une case aujourd’hui.'
          : 'Votre premier jour démarre dès votre première case cochée.',
    },
    {
      type: 'progression',
      titre: 'Progression du programme',
      sousTitre: 'Chaque case cochée concrétise immédiatement votre avancée.',
    },
    {
      type: 'minuteur',
      titre: `Minuteur borné · Loi de Parkinson (${dureeMin} min)`,
      minutes: dureeMin,
      pauseMinutes: 3,
      recompense: `Session de ${dureeMin} min terminée ! Accordez-vous : ${analyse.recompenseDefaut}.`,
    },
    {
      type: 'etapes',
      titre: 'Cases du jour à cocher',
      etapes: modeAllege ? etapesBase.slice(0, 2) : etapesBase,
    },
    {
      type: 'tracker_semaine',
      titre: `Suivi hebdomadaire (objectif : ${objectifJoursSemaine} jours)`,
      objectifJours: objectifJoursSemaine,
      jours: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    },
    {
      type: 'emploi_du_temps',
      titre: 'Rythme conseillé sur 3 jours',
      creneaux: [
        { id: 'j1', jour: 'Aujourd’hui', moment, action: `Micro-départ de 2 min + bloc de ${dureeMin} min` },
        { id: 'j2', jour: 'Demain', moment, action: 'Répéter le même déclencheur pour consolider l’ancrage' },
        { id: 'j3', jour: 'Dans 2 jours', moment, action: 'Vérifier les cases cochées et ajuster la durée si besoin' },
      ],
    },
    {
      type: 'journal_rapide',
      titre: 'Notes & bilan rapide (à remplir)',
      placeholder: 'Qu’est-ce qui m’a aidé aujourd’hui ? Qu’est-ce que j’ajuste pour demain ?',
    },
  ];

  return {
    version: 3,
    categorie: analyse.cle,
    titre: butPropre,
    tonAdaptation: modeAllege ? 'simplifie' : serieJours >= 3 ? 'progression' : 'demarrage',
    personnalisation: {
      moment,
      duree: `${dureeMin} min`,
      frein,
      frequence: `${objectifJoursSemaine} jours`,
    },
    blocs,
  };
}

/**
 * Adapte l'interface existante selon les validations et le décrochage éventuel.
 */
export function adapterInterfaceSelonSuivi({
  but,
  personnalisation = {},
  reponses = {},
  actionsValidees = [],
  serieJours = 0,
  derniereValidation = null,
}) {
  let joursSansAction = 0;
  if (derniereValidation) {
    const diffMs = Date.now() - new Date(derniereValidation).getTime();
    joursSansAction = Math.max(0, Math.floor(diffMs / 86400000));
  }
  const derniersEchecs = joursSansAction >= 2 || (actionsValidees.length === 0 && serieJours === 0) ? 2 : 0;

  return genererSchemaAccompagnement({
    but,
    personnalisation,
    reponses,
    serieJours,
    derniersEchecs,
  });
}
