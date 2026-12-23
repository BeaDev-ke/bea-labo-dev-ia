import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  User,
  Target,
  Rocket,
  Film,
  ArrowRight,
  ArrowLeft,
  Languages,
  Compass,
  Check,
  X,
} from 'lucide-react';
import { AppLanguage, UserPreferences, PlanType } from '../types';
import { apiLogin, apiRegister } from '../services/authClient';

interface VitrinePageProps {
  onLogin: (email: string, prefs?: UserPreferences, plan?: PlanType) => void;
  savedPreferences?: UserPreferences;
  savedEmail?: string;
  isLoggedIn?: boolean;
  selectedLanguage?: AppLanguage;
  onSelectLanguage?: (lang: AppLanguage) => void;
}

const VITRINE_SHARED_AI_LANGUAGES: Array<{ code: AppLanguage; label: string; short: string }> = [
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'es', label: 'Español', short: 'ES' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'pt', label: 'Português', short: 'PT' },
  { code: 'it', label: 'Italiano', short: 'IT' },
];

const VITRINE_COPY: Record<
  AppLanguage,
  {
    tarifsNav: string;
    loginHeaderBtn: string;
    signupHeaderBtn: string;
    langBtn: string;
    heroTag: string;
    heroTitleBefore: string;
    heroTitleHighlight: string;
    heroDesc: string;
    heroDescExtra: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    memberTitle: string;
    loginTab: string;
    registerTab: string;
    emailLabel: string;
    passwordLabel: string;
    secureLabel: string;
    loginBtn: string;
    registerNextBtn: string;
    registerFinishBtn: string;
    backBtn: string;
    skipBtn: string;
    closeBtn: string;
    stepLabel: string;
    prepTitle: string;
    prepSubtitle: string;
    callNameLabel: string;
    callNamePlaceholder: string;
    passwordMinPlaceholder: string;
    roleLabel: string;
    styleLabel: string;
    goalLabel: string;
    goalPlaceholder: string;
    roles: Record<string, string>;
    styles: Record<string, string>;
    footer: string;
    errEmail: string;
    errLoginPass: string;
    errWrongPass: string;
    errName: string;
    errRegPass: string;
    successLogin: string;
    successRegister: string;
    rememberMeLabel: string;
  }
> = {
  fr: {
    tarifsNav: 'Tarifs',
    loginHeaderBtn: 'Se connecter',
    signupHeaderBtn: 'S’inscrire',
    langBtn: 'Langue',
    heroTag: 'Intelligence comportementale & créative',
    heroTitleBefore: 'Trouvez vos freins et ',
    heroTitleHighlight: 'arrêtez de procrastiner',
    heroDesc:
      'Andrea part de ce qui vous bloque au quotidien. Elle repère la vraie cause d’un doute ou d’un manque d’élan, puis elle propose des étapes concrètes pour reprendre le fil sans tourner en rond.',
    heroDescExtra:
      'Dans le même espace, elle ouvre un coin de concentration avec minuteur et suivi quotidien, rédige vos textes, crée vos visuels et sait rendre une vidéo plus attrayante : bon rythme, coupes, transitions, effets, sous-titres et musique ajoutés sur simple demande.',
    heroPrimaryCta: 'Créer mon compte',
    heroSecondaryCta: 'Voir les tarifs',
    memberTitle: 'Accès Andrea',
    loginTab: 'Se connecter',
    registerTab: 'S’inscrire',
    emailLabel: 'Adresse e-mail',
    passwordLabel: 'Mot de passe',
    secureLabel: 'Protégé',
    loginBtn: 'Démarrer',
    registerNextBtn: 'Continuer',
    registerFinishBtn: 'Créer mon espace',
    backBtn: 'Retour',
    skipBtn: 'Passer',
    closeBtn: 'Fermer',
    stepLabel: 'Question',
    prepTitle: 'Préparation de votre espace',
    prepSubtitle: 'Andrea ajuste votre rythme, vos méthodes et vos modules personnels…',
    callNameLabel: 'Comment Andrea doit-elle vous appeler ?',
    callNamePlaceholder: 'Votre prénom ou pseudo',
    passwordMinPlaceholder: '6+ caractères',
    roleLabel: 'Quel est votre rôle principal ?',
    styleLabel: 'Quel style d’échange préférez-vous ?',
    goalLabel: 'Quel est votre objectif principal ?',
    goalPlaceholder: 'Ex : rester régulier, lancer mon projet, créer des vidéos…',
    roles: {
      createur: 'Créateur de contenu',
      developpeur: 'Développeur / Tech',
      independant: 'Indépendant',
      entreprise: 'Entrepreneur / PME',
      etudiant: 'Étudiant',
      autre: 'Autre objectif',
    },
    styles: {
      expert: 'Expert & Stratégique',
      bienveillant: 'Bienveillant & Motivant',
      synthetique: 'Synthétique & Direct',
    },
    footer: '© 2026 Andrea · Comportement, Action & Création. Tous droits réservés.',
    errEmail: 'Veuillez renseigner une adresse e-mail valide.',
    errLoginPass: 'Veuillez renseigner votre mot de passe (4 caractères minimum).',
    errWrongPass: 'Mot de passe incorrect pour cette adresse e-mail.',
    errName: 'Veuillez indiquer comment Andrea doit vous appeler (2 caractères minimum).',
    errRegPass: 'Choisissez un mot de passe d’au moins 6 caractères pour sécuriser votre compte.',
    successLogin: 'Connexion réussie. Ouverture de votre espace Andrea…',
    successRegister: 'Votre compte est prêt. Ouverture de votre espace Andrea…',
    rememberMeLabel: 'Se souvenir de moi sur cet appareil',
  },
  en: {
    tarifsNav: 'Pricing',
    loginHeaderBtn: 'Log in',
    signupHeaderBtn: 'Sign up',
    langBtn: 'Language',
    heroTag: 'Behavioral & creative intelligence',
    heroTitleBefore: 'Find what holds you back and ',
    heroTitleHighlight: 'stop procrastinating',
    heroDesc:
      'Andrea starts from what stalls your day. It spots why you hesitate and lays out practical steps so you can get moving without overthinking.',
    heroDescExtra:
      'In the same workspace, it opens a focus area with a timer and daily tracking, writes your text, designs visuals, and knows how to make a video more engaging with tighter pacing, cuts, transitions, effects, captions, and background sound.',
    heroPrimaryCta: 'Create my account',
    heroSecondaryCta: 'View plans',
    memberTitle: 'Andrea Access',
    loginTab: 'Log in',
    registerTab: 'Sign up',
    emailLabel: 'Email address',
    passwordLabel: 'Password',
    secureLabel: 'Protected',
    loginBtn: 'Start',
    registerNextBtn: 'Continue',
    registerFinishBtn: 'Create my space',
    backBtn: 'Back',
    skipBtn: 'Skip',
    closeBtn: 'Close',
    stepLabel: 'Question',
    prepTitle: 'Preparing your workspace',
    prepSubtitle: 'Andrea is tailoring your pace, methods and personal modules…',
    callNameLabel: 'How should Andrea address you?',
    callNamePlaceholder: 'Your first name or handle',
    passwordMinPlaceholder: '6+ characters',
    roleLabel: 'What is your main role?',
    styleLabel: 'Which coaching style do you prefer?',
    goalLabel: 'What is your primary goal?',
    goalPlaceholder: 'e.g. stay consistent, ship a project, craft videos…',
    roles: {
      createur: 'Content Creator',
      developpeur: 'Developer / Tech',
      independant: 'Freelancer',
      entreprise: 'Founder / Business',
      etudiant: 'Student',
      autre: 'Other goal',
    },
    styles: {
      expert: 'Expert & Strategic',
      bienveillant: 'Supportive & Clear',
      synthetique: 'Concise & Direct',
    },
    footer: '© 2026 Andrea · Behavior, Action & Creation. All rights reserved.',
    errEmail: 'Please enter a valid email address.',
    errLoginPass: 'Please enter your password (4 characters minimum).',
    errWrongPass: 'Incorrect password for this email address.',
    errName: 'Please tell Andrea what to call you (2 characters minimum).',
    errRegPass: 'Choose a password of at least 6 characters to secure your account.',
    successLogin: 'Signed in. Opening your Andrea workspace…',
    successRegister: 'Your account is ready. Opening your Andrea workspace…',
    rememberMeLabel: 'Remember me on this device',
  },
  es: {
    tarifsNav: 'Precios',
    loginHeaderBtn: 'Iniciar sesión',
    signupHeaderBtn: 'Registrarse',
    langBtn: 'Idioma',
    heroTag: 'Inteligencia conductual y creativa',
    heroTitleBefore: 'Encuentra lo que te frena y ',
    heroTitleHighlight: 'deja de procrastinar',
    heroDesc:
      'Andrea parte de lo que te bloquea en el día a día. Detecta por qué dudas y propone pasos claros para retomar el ritmo sin dar vueltas.',
    heroDescExtra:
      'En el mismo espacio abre una zona de concentración con temporizador y seguimiento diario, redacta tus textos, crea visuales y hace tus vídeos más atractivos con mejor ritmo, cortes, transiciones, efectos, subtítulos y sonido.',
    heroPrimaryCta: 'Crear mi cuenta',
    heroSecondaryCta: 'Ver planes',
    memberTitle: 'Acceso Andrea',
    loginTab: 'Iniciar sesión',
    registerTab: 'Registrarse',
    emailLabel: 'Correo electrónico',
    passwordLabel: 'Contraseña',
    secureLabel: 'Protegido',
    loginBtn: 'Empezar',
    registerNextBtn: 'Continuar',
    registerFinishBtn: 'Crear mi espacio',
    backBtn: 'Atrás',
    skipBtn: 'Saltar',
    closeBtn: 'Cerrar',
    stepLabel: 'Pregunta',
    prepTitle: 'Preparando tu espacio',
    prepSubtitle: 'Andrea ajusta tu ritmo, métodos y módulos personales…',
    callNameLabel: '¿Cómo debe llamarte Andrea?',
    callNamePlaceholder: 'Tu nombre o alias',
    passwordMinPlaceholder: '6+ caracteres',
    roleLabel: '¿Cuál es tu rol principal?',
    styleLabel: '¿Qué estilo prefieres?',
    goalLabel: '¿Cuál es tu objetivo principal?',
    goalPlaceholder: 'Ej: constancia, lanzar un proyecto, crear vídeos…',
    roles: {
      createur: 'Creador de contenido',
      developpeur: 'Desarrollador / Tech',
      independant: 'Autónomo',
      entreprise: 'Emprendedor / Empresa',
      etudiant: 'Estudiante',
      autre: 'Otro objetivo',
    },
    styles: {
      expert: 'Experto y Estratégico',
      bienveillant: 'Cercano y Motivador',
      synthetique: 'Sintético y Directo',
    },
    footer: '© 2026 Andrea · Comportamiento, Acción y Creación. Todos los derechos reservados.',
    errEmail: 'Por favor, introduce un correo electrónico válido.',
    errLoginPass: 'Introduce tu contraseña (mínimo 4 caracteres).',
    errWrongPass: 'Contraseña incorrecta para este correo.',
    errName: 'Indica cómo debe llamarte Andrea (mínimo 2 caracteres).',
    errRegPass: 'Elige una contraseña de al menos 6 caracteres.',
    successLogin: 'Sesión iniciada. Abriendo tu espacio Andrea…',
    successRegister: 'Tu cuenta está lista. Abriendo tu espacio Andrea…',
    rememberMeLabel: 'Recordarme en este dispositivo',
  },
  de: {
    tarifsNav: 'Tarife',
    loginHeaderBtn: 'Anmelden',
    signupHeaderBtn: 'Registrieren',
    langBtn: 'Sprache',
    heroTag: 'Verhaltens- & Kreativintelligenz',
    heroTitleBefore: 'Erkennen Sie Ihre Blockaden und ',
    heroTitleHighlight: 'hören Sie auf zu prokrastinieren',
    heroDesc:
      'Andrea setzt genau dort an, wo Sie im Alltag feststecken. Sie erkennt den Grund für Ihr Zögern und schlägt klare Schritte vor, um wieder ins Handeln zu kommen.',
    heroDescExtra:
      'Im selben Bereich öffnet sie eine Fokuszone mit Timer und täglicher Übersicht, schreibt Texte, erstellt Bilder und macht Videos ansprechender mit passendem Tempo, Schnitten, Übergängen, Effekten, Untertiteln und Ton.',
    heroPrimaryCta: 'Konto erstellen',
    heroSecondaryCta: 'Tarife ansehen',
    memberTitle: 'Andrea Zugang',
    loginTab: 'Anmelden',
    registerTab: 'Registrieren',
    emailLabel: 'E-Mail-Adresse',
    passwordLabel: 'Passwort',
    secureLabel: 'Geschützt',
    loginBtn: 'Starten',
    registerNextBtn: 'Weiter',
    registerFinishBtn: 'Bereich erstellen',
    backBtn: 'Zurück',
    skipBtn: 'Überspringen',
    closeBtn: 'Schließen',
    stepLabel: 'Frage',
    prepTitle: 'Ihr Bereich wird vorbereitet',
    prepSubtitle: 'Andrea passt Rhythmus, Methoden und Module an Sie an…',
    callNameLabel: 'Wie soll Andrea Sie ansprechen?',
    callNamePlaceholder: 'Ihr Vorname oder Name',
    passwordMinPlaceholder: '6+ Zeichen',
    roleLabel: 'Was ist Ihre Hauptrolle?',
    styleLabel: 'Welchen Stil bevorzugen Sie?',
    goalLabel: 'Was ist Ihr Hauptziel?',
    goalPlaceholder: 'z. B. konsequent bleiben, Projekt abschließen, Videos erstellen…',
    roles: {
      createur: 'Content Creator',
      developpeur: 'Entwickler / Tech',
      independant: 'Selbstständig',
      entreprise: 'Unternehmer / KMU',
      etudiant: 'Student',
      autre: 'Anderes Ziel',
    },
    styles: {
      expert: 'Experte & Strategisch',
      bienveillant: 'Motivierend & Klar',
      synthetique: 'Kompakt & Direkt',
    },
    footer: '© 2026 Andrea · Verhalten, Aktion & Kreation. Alle Rechte vorbehalten.',
    errEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
    errLoginPass: 'Bitte geben Sie Ihr Passwort ein (mind. 4 Zeichen).',
    errWrongPass: 'Falsches Passwort für diese E-Mail-Adresse.',
    errName: 'Bitte geben Sie Ihren Namen an (mind. 2 Zeichen).',
    errRegPass: 'Wählen Sie ein Passwort mit mindestens 6 Zeichen.',
    successLogin: 'Anmeldung erfolgreich. Bereich wird geladen…',
    successRegister: 'Ihr Konto ist bereit. Bereich wird geladen…',
    rememberMeLabel: 'Auf diesem Gerät merken',
  },
  pt: {
    tarifsNav: 'Planos',
    loginHeaderBtn: 'Entrar',
    signupHeaderBtn: 'Criar conta',
    langBtn: 'Idioma',
    heroTag: 'Inteligência comportamental & criativa',
    heroTitleBefore: 'Encontre o que te trava e ',
    heroTitleHighlight: 'pare de procrastinar',
    heroDesc:
      'Andrea parte do que trava o seu dia. Ela identifica por que você hesita e mostra passos simples para voltar a agir sem enrolação.',
    heroDescExtra:
      'No mesmo espaço abre uma área de foco com cronômetro e acompanhamento diário, escreve seus textos, cria visuais e deixa seus vídeos mais atraentes com ritmo, cortes, transições, efeitos, legendas e som.',
    heroPrimaryCta: 'Criar minha conta',
    heroSecondaryCta: 'Ver planos',
    memberTitle: 'Acesso Andrea',
    loginTab: 'Entrar',
    registerTab: 'Criar conta',
    emailLabel: 'Endereço de e-mail',
    passwordLabel: 'Senha',
    secureLabel: 'Protegido',
    loginBtn: 'Começar',
    registerNextBtn: 'Continuar',
    registerFinishBtn: 'Criar meu espaço',
    backBtn: 'Voltar',
    skipBtn: 'Pular',
    closeBtn: 'Fechar',
    stepLabel: 'Pergunta',
    prepTitle: 'Preparando seu espaço',
    prepSubtitle: 'Andrea ajusta seu ritmo, métodos e módulos personalizados…',
    callNameLabel: 'Como Andrea deve chamar você?',
    callNamePlaceholder: 'Seu nome ou apelido',
    passwordMinPlaceholder: '6+ caracteres',
    roleLabel: 'Qual é o seu perfil principal?',
    styleLabel: 'Qual estilo você prefere?',
    goalLabel: 'Qual é o seu objetivo principal?',
    goalPlaceholder: 'Ex: manter constância, concluir um projeto, criar vídeos…',
    roles: {
      createur: 'Criador de conteúdo',
      developpeur: 'Desenvolvedor / Tech',
      independant: 'Autônomo',
      entreprise: 'Empreendedor / PME',
      etudiant: 'Estudante',
      autre: 'Outro objetivo',
    },
    styles: {
      expert: 'Especialista & Estratégico',
      bienveillant: 'Acolhedor & Motivador',
      synthetique: 'Direto & Objetivo',
    },
    footer: '© 2026 Andrea · Comportamento, Ação & Criação. Todos os direitos reservados.',
    errEmail: 'Por favor, informe um e-mail válido.',
    errLoginPass: 'Informe sua senha (mínimo 4 caracteres).',
    errWrongPass: 'Senha incorreta para este e-mail.',
    errName: 'Informe como Andrea deve chamar você (mínimo 2 caracteres).',
    errRegPass: 'Escolha uma senha com pelo menos 6 caracteres.',
    successLogin: 'Login realizado. Abrindo seu espaço Andrea…',
    successRegister: 'Sua conta está pronta. Abrindo seu espaço Andrea…',
    rememberMeLabel: 'Lembrar de mim neste dispositivo',
  },
  it: {
    tarifsNav: 'Piani',
    loginHeaderBtn: 'Accedi',
    signupHeaderBtn: 'Registrati',
    langBtn: 'Lingua',
    heroTag: 'Intelligenza comportamentale & creativa',
    heroTitleBefore: 'Trova ciò che ti blocca e ',
    heroTitleHighlight: 'smetti di procrastinare',
    heroDesc:
      'Andrea parte da ciò che ti ferma ogni giorno. Individua il motivo dell’esitazione e propone passi concreti per ripartire senza giri di parole.',
    heroDescExtra:
      'Nello stesso spazio apre una zona di concentrazione con timer e monitoraggio quotidiano, scrive i tuoi testi, crea immagini e rende i tuoi video più coinvolgenti con ritmo, tagli, transizioni, effetti, sottotitoli e audio.',
    heroPrimaryCta: 'Crea il mio account',
    heroSecondaryCta: 'Vedi i piani',
    memberTitle: 'Accesso Andrea',
    loginTab: 'Accedi',
    registerTab: 'Registrati',
    emailLabel: 'Indirizzo e-mail',
    passwordLabel: 'Password',
    secureLabel: 'Protetto',
    loginBtn: 'Inizia',
    registerNextBtn: 'Continua',
    registerFinishBtn: 'Crea il mio spazio',
    backBtn: 'Indietro',
    skipBtn: 'Salta',
    closeBtn: 'Chiudi',
    stepLabel: 'Domanda',
    prepTitle: 'Preparazione del tuo spazio',
    prepSubtitle: 'Andrea sta adattando ritmo, metodi e moduli personali…',
    callNameLabel: 'Come deve chiamarti Andrea?',
    callNamePlaceholder: 'Il tuo nome o nickname',
    passwordMinPlaceholder: '6+ caratteri',
    roleLabel: 'Qual è il tuo ruolo principale?',
    styleLabel: 'Quale stile preferisci?',
    goalLabel: 'Qual è il tuo obiettivo principale?',
    goalPlaceholder: 'Es: restare costante, lanciare un progetto, creare video…',
    roles: {
      createur: 'Content Creator',
      developpeur: 'Sviluppatore / Tech',
      independant: 'Libero professionista',
      entreprise: 'Imprenditore / PMI',
      etudiant: 'Studente',
      autre: 'Altro obiettivo',
    },
    styles: {
      expert: 'Esperto & Strategico',
      bienveillant: 'Empatico & Chiaro',
      synthetique: 'Sintetico & Diretto',
    },
    footer: '© 2026 Andrea · Comportamento, Azione & Creazione. Tutti i diritti riservati.',
    errEmail: 'Inserisci un indirizzo e-mail valido.',
    errLoginPass: 'Inserisci la tua password (minimo 4 caratteri).',
    errWrongPass: 'Password non corretta per questo indirizzo e-mail.',
    errName: 'Indica come deve chiamarti Andrea (minimo 2 caratteri).',
    errRegPass: 'Scegli una password di almeno 6 caratteri.',
    successLogin: 'Accesso riuscito. Apertura del tuo spazio Andrea…',
    successRegister: 'Il tuo account è pronto. Apertura dello spazio Andrea…',
    rememberMeLabel: 'Ricordami su questo dispositivo',
  },
};

const ONBOARDING_EXTRA_COPY: Record<
  AppLanguage,
  {
    customRoleLabel: string;
    customRolePlaceholder: string;
    errCustomRole: string;
    errCustomFocus: string;
    errGoal: string;
    focusLabel: string;
    focusSub: string;
    focusOptions: Array<{ id: string; label: string }>;
    customFocusLabel: string;
    customFocusPlaceholder: string;
    obstacleLabel: string;
    obstacleSub: string;
    obstacleOptions: Array<{ id: string; label: string }>;
    momentLabel: string;
    momentSub: string;
    momentOptions: Array<{ id: string; label: string }>;
    durationLabel: string;
    durationSub: string;
    durationOptions: Array<{ id: string; label: string }>;
    voiceLabel: string;
    voiceSub: string;
    voiceOff: string;
    voiceOn: string;
    styleChallengeur: string;
    accountHeading: string;
    accountSub: string;
    backToSite: string;
    roleSub: string;
    nameSub: string;
    styleSub: string;
    goalSub: string;
    genderLabel: string;
    genderSub: string;
    genderMale: string;
    genderFemale: string;
    skipOnlyThis: string;
  }
> = {
  fr: {
    customRoleLabel: 'Précisez votre objectif ou votre rôle',
    customRolePlaceholder: 'Ex : reprendre le sport, écrire un livre, changer de métier…',
    errCustomRole: 'Merci d’indiquer votre autre objectif (2 caractères minimum).',
    errCustomFocus: 'Merci de préciser ce que vous voulez accomplir (2 caractères minimum).',
    errGoal: 'Décrivez brièvement votre objectif principal.',
    focusLabel: 'Que souhaitez-vous faire en priorité avec Andrea ?',
    focusSub: 'Cela nous permet d’ouvrir directement les bons outils dans votre espace.',
    focusOptions: [
      { id: 'action', label: 'Passer à l’action & discipline personnelle' },
      { id: 'video', label: 'Créer des visuels & vidéos 9:16' },
      { id: 'structurer', label: 'Apprendre, réviser ou structurer mes idées' },
      { id: 'projet', label: 'Lancer un projet ou développer mon activité' },
      { id: 'autre', label: 'Autre objectif' },
    ],
    customFocusLabel: 'Décrivez votre priorité',
    customFocusPlaceholder: 'Ex : organiser mon quotidien, préparer un examen…',
    obstacleLabel: 'Qu’est-ce qui vous freine le plus souvent aujourd’hui ?',
    obstacleSub: 'Andrea choisira les leviers comportementaux adaptés à votre situation.',
    obstacleOptions: [
      { id: 'procrastination', label: 'Procrastination / du mal à démarrer' },
      { id: 'distractions', label: 'Distractions & dispersion' },
      { id: 'perfectionnisme', label: 'Perfectionnisme / peur de mal faire' },
      { id: 'energie', label: 'Manque de temps ou fatigue décisionnelle' },
      { id: 'regularite', label: 'Difficulté à tenir dans la durée' },
    ],
    momentLabel: 'À quel moment de la journée êtes-vous le plus concentré ?',
    momentSub: 'Cela nous aide à vous proposer vos sessions au moment où vous avancez le plus facilement.',
    momentOptions: [
      { id: 'matin', label: 'Le matin au calme' },
      { id: 'midi', label: 'En milieu de journée' },
      { id: 'aprem', label: 'En fin d’après-midi' },
      { id: 'soir', label: 'Le soir' },
      { id: 'variable', label: 'Variable selon les jours' },
    ],
    durationLabel: 'Quelle durée courte vous semble réaliste pour commencer ?',
    durationSub: 'L’important est de rendre le premier pas facile, même les jours chargés.',
    durationOptions: [
      { id: '2min', label: '2 minutes (micro-départ)' },
      { id: '10min', label: '10 minutes' },
      { id: '15min', label: '15 minutes' },
      { id: '25min', label: '25 minutes ou plus' },
    ],
    voiceLabel: 'Souhaitez-vous que Andrea puisse vous répondre aussi à l’oral ?',
    voiceSub: 'La voix reste désactivée par défaut et peut être changée à tout moment.',
    voiceOff: 'Texte uniquement (silencieux, par défaut)',
    voiceOn: 'Activer la voix d’Andrea',
    styleChallengeur: 'Challengeur & Socratique',
    accountHeading: 'Créer votre compte',
    accountSub: 'Renseignez vos identifiants avant de personnaliser votre espace étape par étape.',
    backToSite: 'Retour à l’accueil',
    roleSub: 'Sélectionnez le profil qui vous correspond le mieux.',
    nameSub: 'Votre prénom ou pseudo sera utilisé naturellement dans vos échanges.',
    styleSub: 'Choisissez la manière dont Andrea vous accompagne au quotidien.',
    goalSub: 'Décrivez en une phrase ce que vous voulez débloquer ou construire en priorité.',
    genderLabel: 'Quel est votre sexe ?',
    genderSub: 'Facultatif : cette information permet simplement d’adapter les formulations. C’est la seule question que vous pouvez passer.',
    genderMale: 'Masculin',
    genderFemale: 'Féminin',
    skipOnlyThis: 'Passer',
  },
  en: {
    customRoleLabel: 'Specify your goal or role',
    customRolePlaceholder: 'e.g. build a fitness habit, write a book, switch careers…',
    errCustomRole: 'Please enter your other goal (2 characters minimum).',
    errCustomFocus: 'Please describe your priority (2 characters minimum).',
    errGoal: 'Briefly describe your primary goal.',
    focusLabel: 'What is your top priority with Andrea?',
    focusSub: 'This lets us tailor your workspace modules right away.',
    focusOptions: [
      { id: 'action', label: 'Take action & stay consistent' },
      { id: 'video', label: 'Create visuals & 9:16 videos' },
      { id: 'structurer', label: 'Learn, study & structure ideas' },
      { id: 'projet', label: 'Launch a project or grow a business' },
      { id: 'autre', label: 'Other goal' },
    ],
    customFocusLabel: 'Describe your priority',
    customFocusPlaceholder: 'e.g. organize my week, prepare an exam…',
    obstacleLabel: 'What holds you back most often?',
    obstacleSub: 'Andrea selects behavioral levers adapted to your real friction.',
    obstacleOptions: [
      { id: 'procrastination', label: 'Procrastination / hard to get started' },
      { id: 'distractions', label: 'Distractions & scattered focus' },
      { id: 'perfectionnisme', label: 'Perfectionism / fear of doing it wrong' },
      { id: 'energie', label: 'Lack of time or decision fatigue' },
      { id: 'regularite', label: 'Staying consistent over time' },
    ],
    momentLabel: 'What time of day are you most focused?',
    momentSub: 'This helps schedule your sessions when working feels easiest.',
    momentOptions: [
      { id: 'matin', label: 'Calm morning' },
      { id: 'midi', label: 'Midday' },
      { id: 'aprem', label: 'Late afternoon' },
      { id: 'soir', label: 'Evening' },
      { id: 'variable', label: 'Varies by day' },
    ],
    durationLabel: 'What short session feels realistic to start?',
    durationSub: 'Making the first step effortless keeps momentum alive.',
    durationOptions: [
      { id: '2min', label: '2 minutes (micro-start)' },
      { id: '10min', label: '10 minutes' },
      { id: '15min', label: '15 minutes' },
      { id: '25min', label: '25 minutes or more' },
    ],
    voiceLabel: 'Would you like Andrea to reply out loud as well?',
    voiceSub: 'Voice stays off by default and can be toggled anytime.',
    voiceOff: 'Text only (silent, default)',
    voiceOn: 'Enable Andrea voice',
    styleChallengeur: 'Challenging & Socratic',
    accountHeading: 'Create your account',
    accountSub: 'Enter your details before personalizing your space one question at a time.',
    backToSite: 'Back to home',
    roleSub: 'Select the profile that fits you best.',
    nameSub: 'Your first name or handle will be used naturally in your chats.',
    styleSub: 'Choose how Andrea guides you each day.',
    goalSub: 'Describe in one sentence what you want to unlock or build first.',
    genderLabel: 'What is your sex?',
    genderSub: 'Optional: only used to adapt wording. This is the only question you can skip.',
    genderMale: 'Male',
    genderFemale: 'Female',
    skipOnlyThis: 'Skip',
  },
  es: {
    customRoleLabel: 'Especifica tu objetivo o rol',
    customRolePlaceholder: 'Ej: hacer deporte, escribir un libro, cambiar de rumbo…',
    errCustomRole: 'Indica tu otro objetivo (mínimo 2 caracteres).',
    errCustomFocus: 'Describe tu prioridad (mínimo 2 caracteres).',
    errGoal: 'Describe brevemente tu objetivo principal.',
    focusLabel: '¿Qué quieres priorizar con Andrea?',
    focusSub: 'Así ajustamos directamente las herramientas de tu espacio.',
    focusOptions: [
      { id: 'action', label: 'Pasar a la acción y mantener constancia' },
      { id: 'video', label: 'Crear visuales y vídeos 9:16' },
      { id: 'structurer', label: 'Aprender, estudiar y ordenar ideas' },
      { id: 'projet', label: 'Lanzar un proyecto o negocio' },
      { id: 'autre', label: 'Otro objetivo' },
    ],
    customFocusLabel: 'Describe tu prioridad',
    customFocusPlaceholder: 'Ej: organizar mi semana, preparar un examen…',
    obstacleLabel: '¿Qué te frena con más frecuencia?',
    obstacleSub: 'Andrea elegirá las palancas conductuales adecuadas.',
    obstacleOptions: [
      { id: 'procrastination', label: 'Procrastinación / cuesta empezar' },
      { id: 'distractions', label: 'Distracciones y dispersión' },
      { id: 'perfectionnisme', label: 'Perfeccionismo / miedo a fallar' },
      { id: 'energie', label: 'Falta de tiempo o fatiga mental' },
      { id: 'regularite', label: 'Mantener el ritmo en el tiempo' },
    ],
    momentLabel: '¿En qué momento del día te concentras mejor?',
    momentSub: 'Así te proponemos tus sesiones cuando te resulta más fácil avanzar.',
    momentOptions: [
      { id: 'matin', label: 'Por la mañana' },
      { id: 'midi', label: 'A mediodía' },
      { id: 'aprem', label: 'Por la tarde' },
      { id: 'soir', label: 'Por la noche' },
      { id: 'variable', label: 'Variable según el día' },
    ],
    durationLabel: '¿Qué duración corta te parece realista para empezar?',
    durationSub: 'Un primer paso fácil mantiene la continuidad.',
    durationOptions: [
      { id: '2min', label: '2 minutos (micro-inicio)' },
      { id: '10min', label: '10 minutos' },
      { id: '15min', label: '15 minutos' },
      { id: '25min', label: '25 minutos o más' },
    ],
    voiceLabel: '¿Quieres que Andrea pueda responder también por voz?',
    voiceSub: 'La voz está desactivada por defecto y puedes cambiarla cuando quieras.',
    voiceOff: 'Solo texto (silencioso, por defecto)',
    voiceOn: 'Activar la voz de Andrea',
    styleChallengeur: 'Desafiante y Socrático',
    accountHeading: 'Crear tu cuenta',
    accountSub: 'Introduce tus datos antes de personalizar tu espacio paso a paso.',
    backToSite: 'Volver al inicio',
    roleSub: 'Selecciona el perfil que mejor encaja contigo.',
    nameSub: 'Tu nombre o alias se usará de forma natural.',
    styleSub: 'Elige cómo te acompaña Andrea cada día.',
    goalSub: 'Describe en una frase qué quieres lograr en primer lugar.',
    genderLabel: '¿Cuál es tu sexo?',
    genderSub: 'Opcional: solo sirve para adaptar la redacción. Es la única pregunta que puedes omitir.',
    genderMale: 'Masculino',
    genderFemale: 'Femenino',
    skipOnlyThis: 'Omitir',
  },
  de: {
    customRoleLabel: 'Geben Sie Ihr Ziel oder Ihre Rolle an',
    customRolePlaceholder: 'z. B. Sportgewohnheit, Buch schreiben, Berufswechsel…',
    errCustomRole: 'Bitte geben Sie Ihr anderes Ziel an (mind. 2 Zeichen).',
    errCustomFocus: 'Bitte beschreiben Sie Ihre Priorität (mind. 2 Zeichen).',
    errGoal: 'Beschreiben Sie kurz Ihr Hauptziel.',
    focusLabel: 'Was möchten Sie mit Andrea vorrangig erreichen?',
    focusSub: 'So richten wir die passenden Module direkt für Sie ein.',
    focusOptions: [
      { id: 'action', label: 'Ins Handeln kommen & dranbleiben' },
      { id: 'video', label: 'Visuals & 9:16-Videos erstellen' },
      { id: 'structurer', label: 'Lernen & Ideen strukturieren' },
      { id: 'projet', label: 'Projekt starten oder Geschäft ausbauen' },
      { id: 'autre', label: 'Anderes Ziel' },
    ],
    customFocusLabel: 'Beschreiben Sie Ihre Priorität',
    customFocusPlaceholder: 'z. B. Woche strukturieren, Prüfung vorbereiten…',
    obstacleLabel: 'Was bremst Sie aktuell am häufigsten?',
    obstacleSub: 'Andrea wählt passende verhaltenspsychologische Hebel.',
    obstacleOptions: [
      { id: 'procrastination', label: 'Aufschieben / schwerer Start' },
      { id: 'distractions', label: 'Ablenkungen & fehlender Fokus' },
      { id: 'perfectionnisme', label: 'Perfektionismus' },
      { id: 'energie', label: 'Zeitmangel oder Entscheidungsmüdigkeit' },
      { id: 'regularite', label: 'Dranbleiben über die Zeit' },
    ],
    momentLabel: 'Zu welcher Tageszeit sind Sie am konzentriertesten?',
    momentSub: 'So richten wir Ihre Sitzungen nach Ihrer besten Arbeitszeit aus.',
    momentOptions: [
      { id: 'matin', label: 'Morgens' },
      { id: 'midi', label: 'Mittags' },
      { id: 'aprem', label: 'Nachmittags' },
      { id: 'soir', label: 'Abends' },
      { id: 'variable', label: 'Unterschiedlich je Tag' },
    ],
    durationLabel: 'Welche kurze Dauer passt realistisch zum Start?',
    durationSub: 'Ein leichter erster Schritt hält den Schwung aufrecht.',
    durationOptions: [
      { id: '2min', label: '2 Minuten (Mikro-Start)' },
      { id: '10min', label: '10 Minuten' },
      { id: '15min', label: '15 Minuten' },
      { id: '25min', label: '25 Minuten oder mehr' },
    ],
    voiceLabel: 'Soll Andrea auch per Stimme antworten können?',
    voiceSub: 'Stimme bleibt standardmäßig aus und ist jederzeit umschaltbar.',
    voiceOff: 'Nur Text (standardmäßig lautlos)',
    voiceOn: 'Stimme aktivieren',
    styleChallengeur: 'Herausfordernd & Sokratisch',
    accountHeading: 'Konto erstellen',
    accountSub: 'Geben Sie Ihre Zugangsdaten ein und personalisieren Sie Schritt für Schritt.',
    backToSite: 'Zurück zur Startseite',
    roleSub: 'Wählen Sie das Profil, das am besten zu Ihnen passt.',
    nameSub: 'Ihr Name wird ganz natürlich in den Gesprächen genutzt.',
    styleSub: 'Wählen Sie, wie Andrea Sie im Alltag begleitet.',
    goalSub: 'Beschreiben Sie kurz Ihr wichtigstes Ziel.',
    genderLabel: 'Was ist Ihr Geschlecht?',
    genderSub: 'Optional: dient nur der Formulierung. Dies ist die einzige Frage, die Sie überspringen können.',
    genderMale: 'Männlich',
    genderFemale: 'Weiblich',
    skipOnlyThis: 'Überspringen',
  },
  pt: {
    customRoleLabel: 'Especifique seu objetivo ou perfil',
    customRolePlaceholder: 'Ex: criar hábito de treino, escrever um livro…',
    errCustomRole: 'Informe seu outro objetivo (mínimo 2 caracteres).',
    errCustomFocus: 'Descreva sua prioridade (mínimo 2 caracteres).',
    errGoal: 'Descreva brevemente seu objetivo principal.',
    focusLabel: 'Qual é a sua prioridade com a Andrea?',
    focusSub: 'Assim preparamos as ferramentas certas no seu espaço.',
    focusOptions: [
      { id: 'action', label: 'Agir & manter constância' },
      { id: 'video', label: 'Criar visuais & vídeos 9:16' },
      { id: 'structurer', label: 'Estudar & estruturar ideias' },
      { id: 'projet', label: 'Lançar um projeto ou negócio' },
      { id: 'autre', label: 'Outro objetivo' },
    ],
    customFocusLabel: 'Descreva sua prioridade',
    customFocusPlaceholder: 'Ex: organizar minha rotina, estudar para prova…',
    obstacleLabel: 'O que mais trava você hoje?',
    obstacleSub: 'Andrea escolhe as alavancas comportamentais certas.',
    obstacleOptions: [
      { id: 'procrastination', label: 'Procrastinação / difícil começar' },
      { id: 'distractions', label: 'Distrações e falta de foco' },
      { id: 'perfectionnisme', label: 'Perfeccionismo' },
      { id: 'energie', label: 'Falta de tempo ou cansaço mental' },
      { id: 'regularite', label: 'Manter constância' },
    ],
    momentLabel: 'Em que período do dia você se concentra melhor?',
    momentSub: 'Assim sugerimos suas sessões quando é mais fácil avançar.',
    momentOptions: [
      { id: 'matin', label: 'Manhã' },
      { id: 'midi', label: 'Meio-dia' },
      { id: 'aprem', label: 'Fim de tarde' },
      { id: 'soir', label: 'Noite' },
      { id: 'variable', label: 'Varia conforme o dia' },
    ],
    durationLabel: 'Qual duração curta é realista para começar?',
    durationSub: 'Facilitar o primeiro passo mantém o ritmo vivo.',
    durationOptions: [
      { id: '2min', label: '2 minutos (micro-início)' },
      { id: '10min', label: '10 minutos' },
      { id: '15min', label: '15 minutos' },
      { id: '25min', label: '25 minutos ou mais' },
    ],
    voiceLabel: 'Deseja que a Andrea também responda por voz?',
    voiceSub: 'A voz fica desligada por padrão e pode ser alterada depois.',
    voiceOff: 'Somente texto (silencioso, padrão)',
    voiceOn: 'Ativar voz da Andrea',
    styleChallengeur: 'Desafiador & Socrático',
    accountHeading: 'Criar sua conta',
    accountSub: 'Informe seus dados antes de personalizar uma pergunta por vez.',
    backToSite: 'Voltar ao início',
    roleSub: 'Selecione o perfil que melhor combina com você.',
    nameSub: 'Seu nome será usado naturalmente nas conversas.',
    styleSub: 'Escolha como a Andrea acompanha seu dia.',
    goalSub: 'Descreva em uma frase o que você quer destravar primeiro.',
    genderLabel: 'Qual é o seu sexo?',
    genderSub: 'Opcional: usado apenas para ajustar a linguagem. É a única pergunta que você pode pular.',
    genderMale: 'Masculino',
    genderFemale: 'Feminino',
    skipOnlyThis: 'Pular',
  },
  it: {
    customRoleLabel: 'Specifica il tuo obiettivo o ruolo',
    customRolePlaceholder: 'Es: iniziare ad allenarti, scrivere un libro…',
    errCustomRole: 'Inserisci il tuo altro obiettivo (minimo 2 caratteri).',
    errCustomFocus: 'Descrivi la tua priorità (minimo 2 caratteri).',
    errGoal: 'Descrivi brevemente il tuo obiettivo principale.',
    focusLabel: 'Qual è la tua priorità con Andrea?',
    focusSub: 'Così adattiamo subito gli strumenti del tuo spazio.',
    focusOptions: [
      { id: 'action', label: 'Passare all’azione e restare costante' },
      { id: 'video', label: 'Creare immagini e video 9:16' },
      { id: 'structurer', label: 'Studiare e organizzare le idee' },
      { id: 'projet', label: 'Lanciare un progetto o un’attività' },
      { id: 'autre', label: 'Altro obiettivo' },
    ],
    customFocusLabel: 'Descrivi la tua priorità',
    customFocusPlaceholder: 'Es: organizzare la settimana, preparare un esame…',
    obstacleLabel: 'Cosa ti frena più spesso?',
    obstacleSub: 'Andrea sceglierà le leve comportamentali più adatte.',
    obstacleOptions: [
      { id: 'procrastination', label: 'Procrastinazione / fatica a iniziare' },
      { id: 'distractions', label: 'Distrazioni e dispersione' },
      { id: 'perfectionnisme', label: 'Perfezionismo' },
      { id: 'energie', label: 'Poco tempo o stanchezza mentale' },
      { id: 'regularite', label: 'Mantenere la costanza' },
    ],
    momentLabel: 'In quale momento della giornata sei più concentrato?',
    momentSub: 'Così adattiamo le sessioni alla fascia in cui ti è più facile avanzare.',
    momentOptions: [
      { id: 'matin', label: 'Mattina' },
      { id: 'midi', label: 'Metà giornata' },
      { id: 'aprem', label: 'Tardo pomeriggio' },
      { id: 'soir', label: 'Sera' },
      { id: 'variable', label: 'Variabile' },
    ],
    durationLabel: 'Quale breve durata è realistica per iniziare?',
    durationSub: 'Rendere semplice il primo passo mantiene vivo lo slancio.',
    durationOptions: [
      { id: '2min', label: '2 minuti (micro-avvio)' },
      { id: '10min', label: '10 minuti' },
      { id: '15min', label: '15 minuti' },
      { id: '25min', label: '25 minuti o più' },
    ],
    voiceLabel: 'Vuoi che Andrea possa rispondere anche a voce?',
    voiceSub: 'La voce resta disattivata di default e si può attivare quando vuoi.',
    voiceOff: 'Solo testo (silenzioso, default)',
    voiceOn: 'Attiva la voce di Andrea',
    styleChallengeur: 'Stimolante & Socratico',
    accountHeading: 'Crea il tuo account',
    accountSub: 'Inserisci i tuoi dati prima di personalizzare una domanda alla volta.',
    backToSite: 'Torna alla home',
    roleSub: 'Seleziona il profilo più adatto a te.',
    nameSub: 'Il tuo nome verrà usato naturalmente nelle conversazioni.',
    styleSub: 'Scegli come Andrea ti accompagna ogni giorno.',
    goalSub: 'Descrivi in una frase cosa vuoi sbloccare per primo.',
    genderLabel: 'Qual è il tuo sesso?',
    genderSub: 'Facoltativo: serve solo ad adattare le formulazioni. È l’unica domanda che puoi saltare.',
    genderMale: 'Maschile',
    genderFemale: 'Femminile',
    skipOnlyThis: 'Salta',
  },
};

const DEMO_SLIDES = [
  {
    id: 'bias',
    badge: '1 · Comportement',
    title: 'Analyse instantanée de vos freins',
    desc: 'Andrea détecte le biais caché derrière votre demande et explique clairement la méthode adaptée.',
  },
  {
    id: 'canvas',
    badge: '2 · Espace dédié',
    title: 'Ouverture à côté de la discussion',
    desc: 'Votre espace de concentration s’ouvre avec minuteur, déclencheur et cases à cocher.',
  },
  {
    id: 'media',
    badge: '3 · Visuels & Vidéo',
    title: 'Création guidée 9:16 et visuels nets',
    desc: 'Structurez vos hooks, visuels et montages rythmés sans quitter votre espace de travail.',
  },
  {
    id: 'ready',
    badge: '4 · Personnalisé',
    title: 'Adapté à votre rythme quotidien',
    desc: 'Chaque étape s’ajuste à vos réponses, à votre énergie et à votre progression réelle.',
  },
];

// Aperçu ambiant en lecture seule (aucun bouton de scénario cliquable)
const AMBIENT_LOOP_ITEMS = [
  {
    phase: 'Diagnostic comportemental',
    quote: '« Je remets sans arrêt ce projet au lendemain. »',
    lever: 'Loi de Parkinson · Prochain geste physique',
    insight: 'Le projet paraît trop vaste et sans limite claire : on réduit la première étape à une action observable en deux minutes.',
    timer: '15:00',
    steps: [
      { label: 'Ouvrir le support et poser le premier titre', done: true },
      { label: 'Avancer 15 min sans notification', done: false },
    ],
  },
  {
    phase: 'Reprise sans culpabilité',
    quote: '« J’ai sauté deux séances et je perds le rythme. »',
    lever: 'Jamais deux fois de suite · Recadrage du biais de négativité',
    insight: 'Rater une journée est normal : on protège la continuité grâce à une version allégée immédiate au lieu de tout abandonner.',
    timer: '02:00',
    steps: [
      { label: 'Version allégée de 2 minutes validée', done: true },
      { label: 'Reprise complète prévue au prochain créneau', done: false },
    ],
  },
  {
    phase: 'Création structurée',
    quote: '« J’ai une idée de vidéo mais je m’éparpille. »',
    lever: 'Loi de Hick · Découpage cognitif',
    insight: 'Trop d’options figent le montage : une seule accroche, trois scènes rythmées et des sous-titres synchronisés.',
    timer: '20:00',
    steps: [
      { label: 'Accroche 0–3 s clarifiée', done: true },
      { label: 'Assemblage vertical 9:16', done: false },
    ],
  },
];

export const VitrinePage: React.FC<VitrinePageProps> = ({
  onLogin,
  savedPreferences,
  selectedLanguage = 'fr',
  onSelectLanguage,
}) => {
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('andrea_remember_me') === 'true';
    }
    return false;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  // Parcours dédié 1 question = 1 page :
  // 0 = identifiants, 1 = nom, 2 = rôle (+ autre objectif libre), 3 = priorité (+ autre objectif libre),
  // 4 = frein principal, 5 = moment de concentration, 6 = durée de départ, 7 = style, 8 = voix,
  // 9 = sexe (seule question facultative avec bouton Passer), 10 = objectif principal, 11 = préparation
  const TOTAL_QUESTIONS = 10;
  const [regStep, setRegStep] = useState<number>(0);

  const [loginEmail, setLoginEmail] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [unlockedFields, setUnlockedFields] = useState<Record<string, boolean>>({});

  const unlockField = (key: string) => {
    setUnlockedFields((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const [callName, setCallName] = useState('');
  const [selectedRole, setSelectedRole] = useState(savedPreferences?.profile || 'createur');
  const [customRole, setCustomRole] = useState(savedPreferences?.customProfile || '');
  const [selectedFocus, setSelectedFocus] = useState(savedPreferences?.focusDomain || 'action');
  const [customFocus, setCustomFocus] = useState(savedPreferences?.customFocusDomain || '');
  const [selectedObstacle, setSelectedObstacle] = useState(savedPreferences?.mainObstacle || 'procrastination');
  const [selectedMoment, setSelectedMoment] = useState(savedPreferences?.bestMoment || 'matin');
  const [selectedDuration, setSelectedDuration] = useState(savedPreferences?.sessionDuration || '15min');
  const [selectedStyle, setSelectedStyle] = useState(savedPreferences?.tone || 'expert');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(Boolean(savedPreferences?.voiceEnabled));
  const [selectedGender, setSelectedGender] = useState<'masculin' | 'feminin' | ''>(savedPreferences?.gender || '');
  const [selectedGoal, setSelectedGoal] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);

  // Aperçu ambiant automatique dans le Hero (lent + pause au survol)
  const [ambientIdx, setAmbientIdx] = useState(0);
  const [ambientPaused, setAmbientPaused] = useState(false);

  // Animation de démonstration des capacités (déclenchée sur « Créer mon compte » / « S’inscrire » / « Démarrer »)
  const [demoVisible, setDemoVisible] = useState(false);
  const [demoSlideIdx, setDemoSlideIdx] = useState(0);
  const pendingActionRef = useRef<(() => void) | null>(null);
  const demoTimerRef = useRef<number | null>(null);

  const activeLang: AppLanguage = VITRINE_COPY[selectedLanguage] ? selectedLanguage : 'fr';
  const copy = VITRINE_COPY[activeLang];
  const extraCopy = ONBOARDING_EXTRA_COPY[activeLang];
  const currentLangMeta =
    VITRINE_SHARED_AI_LANGUAGES.find((l) => l.code === activeLang) || VITRINE_SHARED_AI_LANGUAGES[0];

  const clearDemoTimers = () => {
    if (demoTimerRef.current !== null) {
      window.clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (ambientPaused) return;
    const cycle = window.setInterval(() => {
      setAmbientIdx((prev) => (prev + 1) % AMBIENT_LOOP_ITEMS.length);
    }, 11500);
    return () => window.clearInterval(cycle);
  }, [ambientPaused]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('andrea_remembered_email');
    }
    return () => {
      clearDemoTimers();
    };
  }, []);

  const finishDemo = () => {
    clearDemoTimers();
    setDemoVisible(false);
    const fn = pendingActionRef.current;
    pendingActionRef.current = null;
    if (fn) fn();
  };

  const launchCapabilitiesDemo = (afterAction: () => void) => {
    clearDemoTimers();
    pendingActionRef.current = afterAction;
    setDemoSlideIdx(0);
    setDemoVisible(true);
    let idx = 0;
    demoTimerRef.current = window.setInterval(() => {
      idx += 1;
      if (idx >= DEMO_SLIDES.length) {
        finishDemo();
      } else {
        setDemoSlideIdx(idx);
      }
    }, 2400);
  };

  const persistRememberPreference = (shouldRemember: boolean) => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('andrea_remembered_email');
    if (shouldRemember) {
      localStorage.setItem('andrea_remember_me', 'true');
    } else {
      localStorage.removeItem('andrea_remember_me');
    }
  };

  const handleToggleRememberMe = (checked: boolean) => {
    setRememberMe(checked);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('andrea_remembered_email');
      if (!checked) {
        localStorage.removeItem('andrea_remember_me');
      }
    }
  };

  const openLoginModal = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setAuthMode('login');
    setRegStep(0);
    setAuthModalOpen(true);
  };

  const openRegisterWithDemo = () => {
    launchCapabilitiesDemo(() => {
      setErrorMsg(null);
      setSuccessMsg(null);
      setAuthMode('register');
      setRegStep(0);
      setAuthModalOpen(true);
    });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingAuth) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = loginEmail.trim().toLowerCase();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);
    if (!emailValid) {
      setErrorMsg(copy.errEmail);
      return;
    }
    if (password.length < 4) {
      setErrorMsg(copy.errLoginPass);
      return;
    }

    setIsSubmittingAuth(true);
    const res = await apiLogin({ email: cleanEmail, password });
    setIsSubmittingAuth(false);

    if (!res.ok || !res.user) {
      setErrorMsg(res.error || copy.errWrongPass);
      return;
    }

    const serverPrefs = res.user.prefs;
    const mappedTone: UserPreferences['tone'] =
      serverPrefs?.style === 'Doux'
        ? 'bienveillant'
        : serverPrefs?.style === 'Direct'
        ? 'synthetique'
        : 'expert';

    const updatedPrefs: UserPreferences = {
      displayName: serverPrefs?.displayName || callName.trim() || res.user.email.split('@')[0],
      profile: (serverPrefs?.profileType as UserPreferences['profile']) || savedPreferences?.profile || selectedRole,
      tone: mappedTone || savedPreferences?.tone || selectedStyle,
      objective: savedPreferences?.objective || 'Avancer concrètement chaque jour sur mes projets',
      language: activeLang,
    };

    persistRememberPreference(rememberMe);
    setSuccessMsg(copy.successLogin);
    setAuthModalOpen(false);
    launchCapabilitiesDemo(() => {
      onLogin(res.user!.email, updatedPrefs, res.user!.plan || 'free');
    });
  };

  const handleNextRegisterStep = () => {
    setErrorMsg(null);
    if (regStep === 0) {
      const cleanEmail = regEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setErrorMsg(copy.errEmail);
        return;
      }
      if (regPassword.length < 6) {
        setErrorMsg(copy.errRegPass);
        return;
      }
      setRegStep(1);
      return;
    }
    if (regStep === 1) {
      if (callName.trim().length < 2) {
        setErrorMsg(copy.errName);
        return;
      }
      setRegStep(2);
      return;
    }
    if (regStep === 2) {
      if (selectedRole === 'autre' && customRole.trim().length < 2) {
        setErrorMsg(extraCopy.errCustomRole);
        return;
      }
      setRegStep(3);
      return;
    }
    if (regStep === 3) {
      if (selectedFocus === 'autre' && customFocus.trim().length < 2) {
        setErrorMsg(extraCopy.errCustomFocus);
        return;
      }
      setRegStep(4);
      return;
    }
    if (regStep < TOTAL_QUESTIONS) {
      setRegStep((s) => s + 1);
    }
  };

  const handleFinalizeRegister = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmittingAuth) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanName = callName.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setRegStep(0);
      setErrorMsg(copy.errEmail);
      return;
    }
    if (regPassword.length < 6) {
      setRegStep(0);
      setErrorMsg(copy.errRegPass);
      return;
    }
    if (cleanName.length < 2) {
      setRegStep(1);
      setErrorMsg(copy.errName);
      return;
    }
    if (selectedRole === 'autre' && customRole.trim().length < 2) {
      setRegStep(2);
      setErrorMsg(extraCopy.errCustomRole);
      return;
    }
    if (selectedFocus === 'autre' && customFocus.trim().length < 2) {
      setRegStep(3);
      setErrorMsg(extraCopy.errCustomFocus);
      return;
    }

    if (!selectedGoal.trim()) {
      setRegStep(10);
      setErrorMsg(extraCopy.errGoal);
      return;
    }

    const finalObjective = selectedGoal.trim();

    setRegStep(TOTAL_QUESTIONS + 1);
    setIsSubmittingAuth(true);

    const serverStyle =
      selectedStyle === 'bienveillant'
        ? 'Doux'
        : selectedStyle === 'synthetique'
        ? 'Direct'
        : 'Expert comportemental';

    const res = await apiRegister({
      email: cleanEmail,
      password: regPassword,
      displayName: cleanName,
      profileType: selectedRole,
      customProfile: selectedRole === 'autre' ? customRole.trim() : '',
      focusDomain: selectedFocus,
      customFocusDomain: selectedFocus === 'autre' ? customFocus.trim() : '',
      mainObstacle: selectedObstacle,
      bestMoment: selectedMoment,
      sessionDuration: selectedDuration,
      voiceEnabled,
      gender: selectedGender,
      objective: finalObjective,
      style: serverStyle,
      language: activeLang,
    });

    if (!res.ok || !res.user) {
      setIsSubmittingAuth(false);
      setRegStep(0);
      setErrorMsg(res.error || copy.errEmail);
      return;
    }

    const newPrefs: UserPreferences = {
      displayName: res.user.prefs?.displayName || cleanName,
      profile: selectedRole,
      customProfile: selectedRole === 'autre' ? customRole.trim() : undefined,
      focusDomain: selectedFocus,
      customFocusDomain: selectedFocus === 'autre' ? customFocus.trim() : undefined,
      mainObstacle: selectedObstacle,
      bestMoment: selectedMoment,
      sessionDuration: selectedDuration,
      voiceEnabled,
      gender: selectedGender,
      tone: selectedStyle,
      objective: finalObjective,
      language: activeLang,
    };

    persistRememberPreference(rememberMe);

    window.setTimeout(() => {
      setIsSubmittingAuth(false);
      setAuthModalOpen(false);
      onLogin(res.user!.email, newPrefs, res.user!.plan || 'free');
    }, 1100);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const registerProgressPct =
    regStep <= 0 ? 0 : Math.min(100, Math.round((regStep / TOTAL_QUESTIONS) * 100));
  const currentAmbient = AMBIENT_LOOP_ITEMS[ambientIdx];
  const allStyleOptions = {
    ...copy.styles,
    challengeur: extraCopy.styleChallengeur,
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--andrea-bg)] text-[var(--andrea-text)] flex flex-col justify-between overflow-x-hidden font-sans">
      {/* Animation de démonstration des capacités Andrea (sur clic Créer mon compte / S’inscrire / Démarrer) */}
      {demoVisible && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Aperçu des capacités d’Andrea"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] p-6 sm:p-7 shadow-2xl space-y-5 vitrine-scale-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="/logo_andrea.svg" alt="Andrea" className="w-7 h-7 object-contain" />
                <span className="text-xs font-semibold text-[var(--andrea-text-sec)]">
                  {DEMO_SLIDES[demoSlideIdx]?.badge}
                </span>
              </div>
              <button
                type="button"
                onClick={finishDemo}
                className="text-xs font-semibold text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
              >
                {copy.skipBtn}
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] p-4 min-h-[156px] flex flex-col justify-center gap-3">
              {demoSlideIdx === 0 && (
                <div className="space-y-2.5 vitrine-fade-up">
                  <div className="ml-auto max-w-[82%] rounded-xl px-3 py-2 text-xs bg-[var(--andrea-cta-bg)] text-[var(--andrea-cta-text)] font-medium">
                    « Je n’arrive pas à me concentrer sur mon projet »
                  </div>
                  <div className="rounded-xl p-3 bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-xs space-y-1">
                    <div className="font-semibold text-[var(--andrea-accent)]">Loi de Parkinson · Règle des 2 min</div>
                    <div className="text-[var(--andrea-text-sec)]">
                      Réduisons le démarrage à 2 min puis lançons un bloc chronométré court.
                    </div>
                  </div>
                </div>
              )}

              {demoSlideIdx === 1 && (
                <div className="grid grid-cols-12 gap-2.5 vitrine-fade-up">
                  <div className="col-span-5 rounded-xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] p-2.5 space-y-1.5">
                    <div className="h-2 w-3/4 rounded bg-[var(--andrea-surface-hover)]" />
                    <div className="h-2 w-full rounded bg-[var(--andrea-surface-hover)]" />
                    <div className="h-2 w-2/3 rounded bg-[var(--andrea-accent)]/35" />
                  </div>
                  <div className="col-span-7 rounded-xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>Espace focus</span>
                      <span className="font-mono text-[var(--andrea-accent)] tabular-nums">15:00</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="w-4 h-4 rounded bg-[var(--andrea-cta-bg)] text-[var(--andrea-cta-text)] flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                      <span className="line-through opacity-70">Micro-départ de 2 min</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="w-4 h-4 rounded border border-[var(--andrea-border-strong)]" />
                      <span>Bloc sans distraction</span>
                    </div>
                  </div>
                </div>
              )}

              {demoSlideIdx === 2 && (
                <div className="flex items-center justify-center gap-4 vitrine-fade-up">
                  <div className="w-20 h-32 rounded-xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface)] p-2 flex flex-col justify-between">
                    <div className="text-[9px] font-mono text-[var(--andrea-accent)] tabular-nums">9:16</div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded bg-[var(--andrea-text)]/70" />
                      <div className="h-1.5 w-2/3 rounded bg-[var(--andrea-accent)]/70" />
                    </div>
                  </div>
                  <div className="space-y-2 text-xs max-w-[230px]">
                    <div className="font-semibold text-[var(--andrea-text)]">Visuels &amp; montage rythmé</div>
                    <div className="h-1 w-full rounded-full bg-[var(--andrea-surface)] overflow-hidden">
                      <div className="h-full w-4/5 bg-[var(--andrea-accent)] vitrine-progress-bar" />
                    </div>
                    <div className="text-[11px] text-[var(--andrea-text-sec)]">
                      Sous-titres synchronisés, transitions propres et hooks clairs.
                    </div>
                  </div>
                </div>
              )}

              {demoSlideIdx === 3 && (
                <div className="text-center space-y-2.5 vitrine-fade-up">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] text-[var(--andrea-accent)] flex items-center justify-center mx-auto">
                    <Rocket className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold text-[var(--andrea-text)]">
                    Tout est calibré pour votre rythme
                  </div>
                  <div className="h-1 w-48 mx-auto rounded-full bg-[var(--andrea-surface)] overflow-hidden">
                    <div className="h-full w-full bg-[var(--andrea-accent)] vitrine-progress-bar" />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1 text-center">
              <h3 className="text-base font-bold text-[var(--andrea-text)]">
                {DEMO_SLIDES[demoSlideIdx]?.title}
              </h3>
              <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                {DEMO_SLIDES[demoSlideIdx]?.desc}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1.5">
              {DEMO_SLIDES.map((s, idx) => (
                <span
                  key={s.id}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    idx === demoSlideIdx
                      ? 'w-7 bg-[var(--andrea-accent)]'
                      : idx < demoSlideIdx
                      ? 'w-3 bg-[var(--andrea-text-sec)]/60'
                      : 'w-2 bg-[var(--andrea-border)]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Connexion (modale compacte) */}
      {authModalOpen && authMode === 'login' && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.memberTitle}
          onClick={() => {
            if (!isSubmittingAuth) setAuthModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] rounded-3xl p-6 shadow-2xl space-y-5 vitrine-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--andrea-border)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <img src="/logo_andrea.svg" alt="Andrea" className="w-6 h-6 object-contain" />
                <span className="font-bold text-sm text-[var(--andrea-text)]">{copy.memberTitle}</span>
              </div>
              {!isSubmittingAuth && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  aria-label={copy.closeBtn}
                  className="p-1.5 rounded-lg text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-soft)] cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--andrea-surface-soft)] rounded-xl border border-[var(--andrea-border)]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setRegStep(0);
                  setErrorMsg(null);
                }}
                className="py-2 rounded-lg text-xs font-semibold transition cursor-pointer andrea-cta"
              >
                {copy.loginTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setRegStep(0);
                  setErrorMsg(null);
                }}
                className="py-2 rounded-lg text-xs font-semibold transition cursor-pointer text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]"
              >
                {copy.registerTab}
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] text-xs space-y-1.5">
                <div>{errorMsg}</div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setRegStep(0);
                    setErrorMsg(null);
                  }}
                  className="text-[11px] font-semibold text-[var(--andrea-accent)] hover:underline cursor-pointer text-left"
                >
                  {copy.signupHeaderBtn}
                </button>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--andrea-text)]">{copy.emailLabel}</label>
                <input
                  type="email"
                  name="andrea_usr_contact_login"
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  readOnly={!unlockedFields.loginEmail}
                  onFocus={() => unlockField('loginEmail')}
                  onMouseDown={() => unlockField('loginEmail')}
                  onKeyDown={() => unlockField('loginEmail')}
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={copy.emailLabel}
                  className="w-full andrea-input rounded-xl px-3.5 py-2.5 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--andrea-text)]">{copy.passwordLabel}</label>
                  <span className="text-[11px] text-[var(--andrea-text-sec)]">{copy.secureLabel}</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="andrea_usr_secret_login"
                    autoComplete="new-password"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-form-type="other"
                    readOnly={!unlockedFields.loginPass}
                    onFocus={() => unlockField('loginPass')}
                    onMouseDown={() => unlockField('loginPass')}
                    onKeyDown={() => unlockField('loginPass')}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full andrea-input rounded-xl px-3.5 py-2.5 text-xs pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide' : 'Show'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--andrea-text-sec)] cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => handleToggleRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-[var(--andrea-border-strong)] accent-[var(--andrea-accent)] cursor-pointer"
                />
                <span>{copy.rememberMeLabel}</span>
              </label>

              <button
                type="submit"
                disabled={isSubmittingAuth}
                className="w-full py-2.5 rounded-xl andrea-cta disabled:opacity-50 text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{copy.loginBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Parcours d'inscription dédié : 1 question = 1 page complète */}
      {authModalOpen && authMode === 'register' && (
        <div
          className="fixed inset-0 z-50 bg-[var(--andrea-bg)] flex flex-col overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={copy.registerTab}
        >
          <div className="shrink-0 w-full border-b border-[var(--andrea-border)] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <img src="/logo_andrea.svg" alt="Andrea" className="w-7 h-7 object-contain" />
              <span className="font-extrabold text-base tracking-tight text-[var(--andrea-text)]">Andrea</span>
            </div>

            {regStep > 0 && regStep <= TOTAL_QUESTIONS && (
              <div className="hidden sm:flex items-center gap-3 flex-1 max-w-md">
                <div className="flex-1 h-1.5 rounded-full bg-[var(--andrea-surface-soft)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--andrea-accent)] transition-all duration-300"
                    style={{ width: `${registerProgressPct}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-[var(--andrea-text-sec)] tabular-nums whitespace-nowrap">
                  {copy.stepLabel} {regStep} / {TOTAL_QUESTIONS}
                </span>
              </div>
            )}

            {!isSubmittingAuth && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-soft)] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">{extraCopy.backToSite}</span>
              </button>
            )}
          </div>

          {regStep > 0 && regStep <= TOTAL_QUESTIONS && (
            <div className="sm:hidden px-4 pt-4">
              <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                <span className="text-[var(--andrea-accent)] tabular-nums">
                  {copy.stepLabel} {regStep} / {TOTAL_QUESTIONS}
                </span>
                <span className="text-[var(--andrea-text-sec)] tabular-nums">{registerProgressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--andrea-surface-soft)] overflow-hidden">
                <div
                  className="h-full bg-[var(--andrea-accent)] transition-all duration-300"
                  style={{ width: `${registerProgressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
            <div className="w-full max-w-xl">
              {regStep === TOTAL_QUESTIONS + 1 ? (
                <div className="py-12 text-center space-y-5 vitrine-scale-in">
                  <div className="w-16 h-16 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] flex items-center justify-center mx-auto vitrine-float">
                    <img src="/logo_andrea.svg" alt="Andrea" className="w-9 h-9 object-contain" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)]">{copy.prepTitle}</h2>
                    <p className="text-sm text-[var(--andrea-text-sec)]">{copy.prepSubtitle}</p>
                  </div>
                  <div className="h-1.5 max-w-sm mx-auto rounded-full bg-[var(--andrea-surface-soft)] overflow-hidden">
                    <div className="h-full w-full bg-[var(--andrea-accent)] vitrine-progress-bar" />
                  </div>
                  <div className="text-xs font-medium text-[var(--andrea-text-sec)]">
                    {callName.trim() ? `${callName.trim()} · ` : ''}
                    {selectedRole === 'autre' && customRole.trim()
                      ? customRole.trim()
                      : copy.roles[selectedRole] || selectedRole}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (regStep < TOTAL_QUESTIONS) handleNextRegisterStep();
                    else void handleFinalizeRegister(e);
                  }}
                  autoComplete="off"
                  className="bg-[var(--andrea-surface)] border border-[var(--andrea-border)] rounded-3xl p-6 sm:p-10 space-y-6 shadow-2xl"
                >
                  {errorMsg && (
                    <div className="p-3.5 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] text-xs font-medium">
                      {errorMsg}
                    </div>
                  )}

                  {regStep === 0 && (
                    <div key="step-0" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)]">
                          {copy.registerTab}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.accountHeading}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.accountSub}</p>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-[var(--andrea-text)]">{copy.emailLabel}</label>
                          <input
                            type="email"
                            name="andrea_usr_contact_reg"
                            autoComplete="off"
                            data-lpignore="true"
                            data-1p-ignore="true"
                            data-form-type="other"
                            readOnly={!unlockedFields.regEmail}
                            onFocus={() => unlockField('regEmail')}
                            onMouseDown={() => unlockField('regEmail')}
                            onKeyDown={() => unlockField('regEmail')}
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder={copy.emailLabel}
                            className="w-full andrea-input rounded-xl px-4 py-3 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-[var(--andrea-text)]">{copy.passwordLabel}</label>
                          <div className="relative">
                            <input
                              type={showRegPassword ? 'text' : 'password'}
                              name="andrea_usr_secret_reg"
                              autoComplete="new-password"
                              data-lpignore="true"
                              data-1p-ignore="true"
                              data-form-type="other"
                              readOnly={!unlockedFields.regPass}
                              onFocus={() => unlockField('regPass')}
                              onMouseDown={() => unlockField('regPass')}
                              onKeyDown={() => unlockField('regPass')}
                              required
                              minLength={6}
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder={copy.passwordMinPlaceholder}
                              className="w-full andrea-input rounded-xl px-4 py-3 text-sm pr-11"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword((v) => !v)}
                              aria-label={showRegPassword ? 'Hide' : 'Show'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                            >
                              {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-[var(--andrea-text-sec)] pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('login');
                            setRegStep(0);
                            setErrorMsg(null);
                          }}
                          className="text-[var(--andrea-accent)] hover:underline font-semibold cursor-pointer"
                        >
                          {copy.loginHeaderBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {regStep === 1 && (
                    <div key="step-1" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 1 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight flex items-center gap-2.5">
                          <User className="w-6 h-6 text-[var(--andrea-accent)] shrink-0" />
                          <span>{copy.callNameLabel}</span>
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.nameSub}</p>
                      </div>
                      <input
                        type="text"
                        name="andrea_usr_alias_reg"
                        autoComplete="off"
                        autoFocus
                        data-lpignore="true"
                        data-1p-ignore="true"
                        required
                        value={callName}
                        onChange={(e) => setCallName(e.target.value)}
                        placeholder={copy.callNamePlaceholder}
                        className="w-full andrea-input rounded-xl px-4 py-3.5 text-base"
                      />
                    </div>
                  )}

                  {regStep === 2 && (
                    <div key="step-2" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 2 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {copy.roleLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.roleSub}</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {Object.entries(copy.roles).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setSelectedRole(key);
                              setErrorMsg(null);
                            }}
                            className={`p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedRole === key
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{label}</span>
                            {selectedRole === key && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                      {selectedRole === 'autre' && (
                        <div className="space-y-1.5 pt-2 vitrine-fade-up">
                          <label className="text-xs font-semibold text-[var(--andrea-accent)] block">
                            {extraCopy.customRoleLabel}
                          </label>
                          <input
                            type="text"
                            autoFocus
                            maxLength={120}
                            value={customRole}
                            onChange={(e) => setCustomRole(e.target.value)}
                            placeholder={extraCopy.customRolePlaceholder}
                            className="w-full andrea-input rounded-xl px-4 py-3 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {regStep === 3 && (
                    <div key="step-3" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 3 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.focusLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.focusSub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {extraCopy.focusOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedFocus(opt.id);
                              setErrorMsg(null);
                            }}
                            className={`w-full p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedFocus === opt.id
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selectedFocus === opt.id && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                      {selectedFocus === 'autre' && (
                        <div className="space-y-1.5 pt-2 vitrine-fade-up">
                          <label className="text-xs font-semibold text-[var(--andrea-accent)] block">
                            {extraCopy.customFocusLabel}
                          </label>
                          <input
                            type="text"
                            autoFocus
                            maxLength={120}
                            value={customFocus}
                            onChange={(e) => setCustomFocus(e.target.value)}
                            placeholder={extraCopy.customFocusPlaceholder}
                            className="w-full andrea-input rounded-xl px-4 py-3 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {regStep === 4 && (
                    <div key="step-4" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 4 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.obstacleLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.obstacleSub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {extraCopy.obstacleOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedObstacle(opt.id)}
                            className={`w-full p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedObstacle === opt.id
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selectedObstacle === opt.id && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regStep === 5 && (
                    <div key="step-5" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 5 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.momentLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.momentSub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {extraCopy.momentOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedMoment(opt.id)}
                            className={`w-full p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedMoment === opt.id
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selectedMoment === opt.id && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regStep === 6 && (
                    <div key="step-6" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 6 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.durationLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.durationSub}</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {extraCopy.durationOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedDuration(opt.id)}
                            className={`p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedDuration === opt.id
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selectedDuration === opt.id && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regStep === 7 && (
                    <div key="step-7" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 7 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {copy.styleLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.styleSub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {Object.entries(allStyleOptions).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSelectedStyle(key)}
                            className={`w-full p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedStyle === key
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{label}</span>
                            {selectedStyle === key && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regStep === 8 && (
                    <div key="step-8" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 8 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.voiceLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.voiceSub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { val: false, label: extraCopy.voiceOff },
                          { val: true, label: extraCopy.voiceOn },
                        ].map((opt) => (
                          <button
                            key={String(opt.val)}
                            type="button"
                            onClick={() => setVoiceEnabled(opt.val)}
                            className={`w-full p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              voiceEnabled === opt.val
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {voiceEnabled === opt.val && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regStep === 9 && (
                    <div key="step-9" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 9 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {extraCopy.genderLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.genderSub}</p>
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { id: 'masculin' as const, label: extraCopy.genderMale },
                          { id: 'feminin' as const, label: extraCopy.genderFemale },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedGender(opt.id)}
                            className={`w-full p-4 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors flex items-center justify-between ${
                              selectedGender === opt.id
                                ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] text-[var(--andrea-text)]'
                                : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selectedGender === opt.id && <Check className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regStep === 10 && (
                    <div key="step-10" className="space-y-5 vitrine-fade-up">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[var(--andrea-accent)] tabular-nums">
                          {copy.stepLabel} 10 / {TOTAL_QUESTIONS}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight">
                          {copy.goalLabel}
                        </h2>
                        <p className="text-sm text-[var(--andrea-text-sec)]">{extraCopy.goalSub}</p>
                      </div>
                      <textarea
                        rows={4}
                        autoFocus
                        required
                        value={selectedGoal}
                        onChange={(e) => setSelectedGoal(e.target.value)}
                        placeholder={copy.goalPlaceholder}
                        className="w-full andrea-input rounded-xl px-4 py-3 text-sm resize-none"
                      />
                      <label className="flex items-center gap-2 text-xs text-[var(--andrea-text-sec)] cursor-pointer select-none pt-1">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => handleToggleRememberMe(e.target.checked)}
                          className="w-3.5 h-3.5 rounded border-[var(--andrea-border-strong)] accent-[var(--andrea-accent)] cursor-pointer"
                        />
                        <span>{copy.rememberMeLabel}</span>
                      </label>
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    {regStep > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setRegStep((s) => Math.max(0, s - 1));
                        }}
                        className="bea-btn-secondary px-4 py-3 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{copy.backBtn}</span>
                      </button>
                    )}
                    {regStep === 9 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGender('');
                          setErrorMsg(null);
                          setRegStep(10);
                        }}
                        className="bea-btn-secondary px-4 py-3 text-sm font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {extraCopy.skipOnlyThis}
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmittingAuth}
                      className="flex-1 py-3 rounded-xl andrea-cta disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{regStep < TOTAL_QUESTIONS ? copy.registerNextBtn : copy.registerFinishBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header épuré : Marque | Tarifs (à la place de Clair) · Langue · Log in / Sign up */}
      <header className="shrink-0 w-full border-b border-[var(--andrea-border)] bg-[var(--andrea-bg)]/95 backdrop-blur-sm px-4 sm:px-8 lg:px-12 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
        >
          <img src="/logo_andrea.svg" alt="Andrea" className="w-7 h-7 object-contain shrink-0" />
          <span className="font-extrabold text-base tracking-tight text-[var(--andrea-text)]">Andrea</span>
        </a>

        <div className="flex items-center gap-2 sm:gap-2.5 text-xs shrink-0">
          <button
            type="button"
            onClick={() => scrollToSection('tarifs')}
            className="px-3 py-1.5 rounded-lg text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copy.tarifsNav}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowLangMenu((v) => !v)}
              aria-label={copy.langBtn}
              aria-expanded={showLangMenu}
              className="flex items-center gap-1.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] font-semibold px-2.5 py-1.5 rounded-lg border border-[var(--andrea-border)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--andrea-text-sec)] shrink-0" />
              <span>{currentLangMeta.short}</span>
            </button>

            {showLangMenu && (
              <>
                <button
                  type="button"
                  aria-label="Close"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setShowLangMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-44 bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] rounded-2xl p-1.5 shadow-2xl z-50 space-y-0.5">
                  {VITRINE_SHARED_AI_LANGUAGES.map((langItem) => {
                    const isActive = langItem.code === activeLang;
                    return (
                      <button
                        key={langItem.code}
                        type="button"
                        onClick={() => {
                          onSelectLanguage?.(langItem.code);
                          setShowLangMenu(false);
                        }}
                        className={`w-full px-3 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)]'
                            : 'text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-soft)]'
                        }`}
                      >
                        <span>{langItem.label}</span>
                        <span className={`text-[10px] ${isActive ? 'text-[var(--andrea-accent)]' : 'opacity-70'}`}>
                          {langItem.short}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={openLoginModal}
            className="px-3 py-1.5 rounded-lg text-[var(--andrea-text)] hover:bg-[var(--andrea-surface-soft)] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copy.loginHeaderBtn}
          </button>

          <button
            type="button"
            onClick={openRegisterWithDemo}
            className="andrea-cta px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {copy.signupHeaderBtn}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] mx-auto w-full px-4 sm:px-8 lg:px-12 py-12 lg:py-20 space-y-24">
        {/* HERO : proposition comportementale développée + aperçu ambiant en lecture seule */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="text-xs font-semibold text-[var(--andrea-accent)] tracking-wide vitrine-fade-up">
              {copy.heroTag}
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[var(--andrea-text)] tracking-tight leading-[1.09] text-balance vitrine-fade-up vitrine-delay-1">
              {copy.heroTitleBefore}
              <span className="text-[var(--andrea-accent)]">{copy.heroTitleHighlight}</span>.
            </h1>

            <div className="space-y-3.5 max-w-2xl vitrine-fade-up vitrine-delay-2">
              <p className="text-sm sm:text-base text-[var(--andrea-text)]/90 leading-relaxed">
                {copy.heroDesc}
              </p>
              <p className="text-xs sm:text-sm text-[var(--andrea-text-sec)] leading-relaxed">
                {copy.heroDescExtra}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 vitrine-fade-up vitrine-delay-3">
              <button
                type="button"
                onClick={openRegisterWithDemo}
                className="andrea-cta px-6 py-3 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
              >
                <span>{copy.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('tarifs')}
                className="bea-btn-secondary px-5 py-3 text-sm font-medium cursor-pointer"
              >
                {copy.heroSecondaryCta}
              </button>
            </div>

            {/* Trois repères discrets (sans nombre ni badge) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[var(--andrea-border)] vitrine-fade-up vitrine-delay-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[var(--andrea-text)] flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                  <span>Méthodes prouvées</span>
                </div>
                <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
                  Des leviers cognitifs sélectionnés et expliqués selon votre situation réelle.
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[var(--andrea-text)] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                  <span>Espace fusionné</span>
                </div>
                <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
                  Votre plan d’action s’ouvre à côté de la discussion dès que vous le souhaitez.
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[var(--andrea-text)] flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
                  <span>Visuels &amp; vidéos captivantes</span>
                </div>
                <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
                  Des montages plus attrayants : rythme, transitions, effets, sons et sous-titres.
                </p>
              </div>
            </div>
          </div>

          {/* Aperçu visuel calme en lecture seule (pause au survol + points cliquables) */}
          <div
            className="lg:col-span-5 vitrine-fade-up vitrine-delay-2"
            aria-label="Aperçu du fonctionnement d’Andrea"
            onMouseEnter={() => setAmbientPaused(true)}
            onMouseLeave={() => setAmbientPaused(false)}
          >
            <div className="rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] p-6 space-y-5">
              <div className="flex items-center justify-between text-xs border-b border-[var(--andrea-border)] pb-3">
                <span className="font-semibold text-[var(--andrea-text)]">{currentAmbient.phase}</span>
                <span className="font-mono text-[var(--andrea-accent)] tabular-nums">{currentAmbient.timer}</span>
              </div>

              <div key={ambientIdx} className="space-y-4 vitrine-fade-up">
                <div className="rounded-2xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] p-3.5 text-xs text-[var(--andrea-text)] font-medium leading-relaxed">
                  {currentAmbient.quote}
                </div>

                <div className="space-y-1.5 px-1">
                  <div className="text-[11px] font-semibold text-[var(--andrea-accent)]">
                    {currentAmbient.lever}
                  </div>
                  <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                    {currentAmbient.insight}
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  {currentAmbient.steps.map((step) => (
                    <div
                      key={step.label}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-xs"
                    >
                      <span
                        className={`w-4 h-4 rounded shrink-0 flex items-center justify-center ${
                          step.done
                            ? 'bg-[var(--andrea-cta-bg)] text-[var(--andrea-cta-text)]'
                            : 'border border-[var(--andrea-border-strong)]'
                        }`}
                      >
                        {step.done && <Check className="w-3 h-3" />}
                      </span>
                      <span className={step.done ? 'line-through text-[var(--andrea-text-sec)]' : 'text-[var(--andrea-text)]'}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--andrea-border)] text-[11px] text-[var(--andrea-text-sec)]">
                <span>{ambientPaused ? 'En pause' : 'Aperçu continu'}</span>
                <div className="flex items-center gap-1.5">
                  {AMBIENT_LOOP_ITEMS.map((item, i) => (
                    <button
                      key={item.phase}
                      type="button"
                      onClick={() => setAmbientIdx(i)}
                      aria-label={`Voir ${item.phase}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        i === ambientIdx ? 'w-5 bg-[var(--andrea-accent)]' : 'w-2 bg-[var(--andrea-border-strong)] hover:bg-[var(--andrea-text-sec)]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TARIFS — sans tableau, avec avantages détaillés & bloc éditorial */}
        <section id="tarifs" className="space-y-10 pt-10 border-t border-[var(--andrea-border)] vitrine-fade-up">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[var(--andrea-accent)] tracking-wide">
              {copy.tarifsNav}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--andrea-text)] tracking-tight text-balance">
              Choisissez le niveau d’accompagnement adapté à votre rythme.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--andrea-text-sec)] leading-relaxed">
              Commencez gratuitement, calibrez Andrea à votre fonctionnement en quelques questions et passez à la formule supérieure lorsque vos projets s’accélèrent.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[
              {
                name: 'Gratuit',
                price: '0 €',
                subtitle: 'Pour comprendre vos blocages et poser des bases durables',
                cta: copy.heroPrimaryCta,
                highlight: false,
                groups: [
                  {
                    label: 'Action & comportement',
                    items: [
                      'Discussion libre orientée clarté et passage à l’action',
                      'Méthodes comportementales et biais cognitifs expliqués selon vos mots',
                      'Espace Accompagnement ouvert juste à côté de la discussion',
                      'Mode allégé de 2 minutes pour maintenir votre élan les jours chargés',
                    ],
                  },
                  {
                    label: 'Espace & création',
                    items: [
                      'Personnalisation guidée une question par écran',
                      'Minuteur de concentration & suivi hebdomadaire',
                      'Création visuelle essentielle',
                      'Interface sombre pensée pour la concentration, en 6 langues',
                    ],
                  },
                ],
              },
              {
                name: 'Pro',
                price: 'Sur mesure',
                badge: 'Recommandé',
                subtitle: 'Pour avancer chaque semaine sur vos objectifs et vos contenus',
                cta: copy.heroPrimaryCta,
                highlight: true,
                groups: [
                  {
                    label: 'Tout ce qui est dans Gratuit, plus',
                    items: [
                      'Capacité quotidienne élargie pour échanger et planifier',
                      'Personnalisation avancée des modules, questions et plans Si… alors…',
                      'Suivi continu de vos objectifs, routines et projets enregistrés',
                      'Accompagnement approfondi pour débloquer les tâches complexes',
                    ],
                  },
                  {
                    label: 'Visuels & vidéo',
                    items: [
                      'Création visuelle haute définition',
                      'Montage vidéo vertical 9:16 avec scènes et transitions',
                      'Sous-titres synchronisés pour des formats nets et rythmés',
                      'Analyse de vos vidéos et ambiances musicales',
                    ],
                  },
                ],
              },
              {
                name: 'Ultra',
                price: 'Complet',
                subtitle: 'Pour une cadence créative et stratégique maximale',
                cta: copy.heroPrimaryCta,
                highlight: false,
                groups: [
                  {
                    label: 'Tout ce qui est dans Pro, plus',
                    items: [
                      'Capacité maximale pour enchaîner échanges et créations',
                      'Ensemble des gabarits vidéo et finitions créatives',
                      'Organisation étendue de vos programmes, routines et suivis',
                      'Accompagnement multi-étapes sur vos projets ambitieux',
                    ],
                  },
                  {
                    label: 'Confort & continuité',
                    items: [
                      'Mémoire de contexte longue sur vos préférences et travaux',
                      'Exportations haute qualité pour vos visuels et vidéos',
                      'Priorité sur les nouvelles méthodes comportementales et outils',
                      'Fluidité maximale sans coupure dans votre rythme',
                    ],
                  },
                ],
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`p-6 rounded-3xl border flex flex-col justify-between gap-6 ${
                  tier.highlight
                    ? 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border-strong)]'
                    : 'bg-[var(--andrea-surface)] border-[var(--andrea-border)]'
                }`}
              >
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--andrea-text)]">
                        {tier.name}
                      </span>
                      {tier.badge && (
                        <span className="text-[11px] font-semibold text-[var(--andrea-accent)]">
                          {tier.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-3xl font-bold text-[var(--andrea-text)] tracking-tight tabular-nums">
                      {tier.price}
                    </div>
                    <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                      {tier.subtitle}
                    </p>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-[var(--andrea-border)]">
                    {tier.groups.map((group) => (
                      <div key={group.label} className="space-y-2">
                        <div className="text-[11px] font-semibold text-[var(--andrea-text)]">
                          {group.label}
                        </div>
                        <ul className="space-y-2 text-xs text-[var(--andrea-text-sec)]">
                          {group.items.map((item) => (
                            <li key={item} className="flex items-start gap-2.5 leading-snug">
                              <Check className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openRegisterWithDemo}
                  className={`${
                    tier.highlight ? 'andrea-cta' : 'bea-btn-secondary'
                  } w-full py-3 rounded-xl text-xs font-semibold cursor-pointer`}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>

          {/* Remplacement du tableau : bénéfices concrets en bande éditoriale asymétrique */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
            <div className="lg:col-span-5 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] p-6 space-y-2.5">
              <div className="text-xs font-semibold text-[var(--andrea-accent)]">
                Comprendre avant d’exiger
              </div>
              <h3 className="text-base font-bold text-[var(--andrea-text)] leading-snug">
                Andrea ne vous pousse pas à forcer : elle retire la friction qui vous bloque.
              </h3>
              <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                Charge mentale, perfectionnisme, fatigue décisionnelle ou environnement bruyant : chaque échange aide à nommer ce qui freine réellement votre cerveau et à choisir une réponse simple, applicable tout de suite.
              </p>
            </div>

            <div className="lg:col-span-4 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] p-6 space-y-2.5">
              <div className="text-xs font-semibold text-[var(--andrea-accent)]">
                Tenir dans la durée
              </div>
              <h3 className="text-base font-bold text-[var(--andrea-text)] leading-snug">
                Un rythme pensé pour les vrais jours chargés.
              </h3>
              <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                Version allégée de deux minutes, reprise bienveillante après un oubli et ajustement selon votre niveau d’énergie pour éviter le tout-ou-rien.
              </p>
            </div>

            <div className="lg:col-span-3 rounded-3xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] p-6 space-y-2.5">
              <div className="text-xs font-semibold text-[var(--andrea-accent)]">
                Penser &amp; créer
              </div>
              <h3 className="text-base font-bold text-[var(--andrea-text)] leading-snug">
                De l’idée à la vidéo dans le même fil.
              </h3>
              <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                Structuration, visuels nets et montage vertical 9:16 restent reliés à vos objectifs.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="shrink-0 border-t border-[var(--andrea-border)] bg-[var(--andrea-surface)] px-6 py-4 text-center text-[11px] text-[var(--andrea-text-sec)]">
        <p>{copy.footer}</p>
      </footer>
    </div>
  );
};
