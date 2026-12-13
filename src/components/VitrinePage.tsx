import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Lock,
  CheckCircle2,
  Eye,
  EyeOff,
  User,
  ShieldCheck,
  Target,
  Rocket,
  Film,
  Layers,
  Brain,
  ArrowRight,
  Languages,
} from 'lucide-react';
import { AppLanguage, UserPreferences, PlanType } from '../types';
import { apiFetchBootstrapStatus, apiLogin, apiRegister } from '../services/authClient';

interface VitrinePageProps {
  onLogin: (email: string, prefs?: UserPreferences, plan?: PlanType) => void;
  savedPreferences?: UserPreferences;
  savedEmail?: string;
  isLoggedIn?: boolean;
  selectedLanguage?: AppLanguage;
  onSelectLanguage?: (lang: AppLanguage) => void;
}

// Uniquement les 6 langues maîtrisées en commun par tous les modèles IA du site
// (Qwen 3.8, Llama 3.3 Groq, Whisper-large-v3-turbo, Coqui XTTS-v2, Z-Image-Turbo)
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
    brandTag: string;
    subtitle: string;
    secureBadge: string;
    langBtn: string;
    heroTag: string;
    heroTitleBefore: string;
    heroTitleHighlight: string;
    heroDesc: string;
    feat1Title: string;
    feat1Desc: string;
    feat2Title: string;
    feat2Desc: string;
    feat3Title: string;
    feat3Desc: string;
    feat4Title: string;
    feat4Desc: string;
    memberTitle: string;
    activeStatus: string;
    loginTab: string;
    registerTab: string;
    emailLabel: string;
    passwordLabel: string;
    secureLabel: string;
    loginBtn: string;
    registerBtn: string;
    callNameLabel: string;
    callNamePlaceholder: string;
    passwordMinPlaceholder: string;
    roleLabel: string;
    styleLabel: string;
    goalLabel: string;
    goalPlaceholder: string;
    roles: Record<string, string>;
    styles: Record<string, string>;
    bottom1Title: string;
    bottom1Desc: string;
    bottom2Title: string;
    bottom2Desc: string;
    bottom3Title: string;
    bottom3Desc: string;
    footer: string;
    errEmail: string;
    errLoginPass: string;
    errWrongPass: string;
    errName: string;
    errRegPass: string;
    successLogin: string;
    successRegister: string;
    rememberMeLabel: string;
    adminBootstrapNotice: string;
  }
> = {
  fr: {
    brandTag: 'Stratégique & Créative',
    subtitle: "L'IA qui vous accompagne pas à pas vers la réussite concrète",
    secureBadge: 'Connexion Sécurisée',
    langBtn: 'Langue',
    heroTag: 'Intelligence Stratégique & Créative',
    heroTitleBefore: 'L’IA qui vous propulse vers la ',
    heroTitleHighlight: 'réussite concrète',
    heroDesc:
      "Création de contenu percutant, montage vidéo viral 9:16 avec 66 modèles Pro & Ultra, analyse vidéo & musique par IA comportementale — Andrea s'adapte à votre vision pour passer à l'action.",
    feat1Title: 'Accompagnement sur-mesure',
    feat1Desc: "S'aligne sur vos méthodes et priorités.",
    feat2Title: 'Montage & Visuels 9:16',
    feat2Desc: 'Découpage rythmé, effets IA et sous-titres.',
    feat3Title: '66 Modèles Pro & Ultra',
    feat3Desc: 'Transitions rythmées, collages et création Z-Image.',
    feat4Title: "Passage à l'action immédiat",
    feat4Desc: 'Clarté mentale et progression continue.',
    memberTitle: 'Espace Membre Andrea',
    activeStatus: 'Actif',
    loginTab: 'Se connecter',
    registerTab: 'Créer un compte',
    emailLabel: 'Adresse e-mail',
    passwordLabel: 'Mot de passe',
    secureLabel: 'Sécurisé',
    loginBtn: 'Se connecter et démarrer',
    registerBtn: 'Créer mon compte et démarrer',
    callNameLabel: 'Comment Andrea doit-elle vous appeler ?',
    callNamePlaceholder: 'Votre prénom ou pseudo',
    passwordMinPlaceholder: '6+ caractères',
    roleLabel: 'Rôle principal',
    styleLabel: 'Style préféré',
    goalLabel: 'Votre objectif principal',
    goalPlaceholder: 'Décrivez votre objectif principal',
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
    bottom1Title: 'Montage & Vidéo 9:16',
    bottom1Desc: 'Découpage de scènes, recherche musicale et sous-titres synchronisés.',
    bottom2Title: 'Analyse Vidéo & Musique',
    bottom2Desc: "Décortique les hooks, le rythme et les biais cognitifs pour vos projets.",
    bottom3Title: "Clarté & Passage à l'action",
    bottom3Desc: 'Suppression de la surcharge mentale et mémoire contextuelle continue.',
    footer: '© 2026 Andrea · Intelligence Stratégique & Créative. Tous droits réservés.',
    errEmail: 'Veuillez renseigner une adresse e-mail valide.',
    errLoginPass: 'Veuillez renseigner votre mot de passe (4 caractères minimum).',
    errWrongPass: 'Mot de passe incorrect pour cette adresse e-mail.',
    errName: 'Veuillez indiquer comment Andrea doit vous appeler (2 caractères minimum).',
    errRegPass: 'Choisissez un mot de passe d’au moins 6 caractères pour sécuriser votre compte.',
    successLogin: 'Connexion réussie ! Chargement de votre espace Andrea...',
    successRegister: 'Votre compte est prêt. Chargement de votre espace Andrea...',
    rememberMeLabel: 'Se souvenir de moi sur cet appareil',
    adminBootstrapNotice:
      'Première activation Administrateur : créez votre compte ci-dessous pour enregistrer durablement votre e-mail et votre mot de passe.',
  },
  en: {
    brandTag: 'Strategic & Creative',
    subtitle: 'The AI assistant built to turn your ideas into real execution',
    secureBadge: 'Secure Access',
    langBtn: 'Language',
    heroTag: 'Strategic & Creative Intelligence',
    heroTitleBefore: 'The AI built to accelerate your ',
    heroTitleHighlight: 'real-world results',
    heroDesc:
      'High-retention 9:16 video editing with 66 Pro & Ultra templates, Z-Image visuals, and behavioral video & music reverse-engineering — Andrea adapts to your goals in real time.',
    feat1Title: 'Tailored Guidance',
    feat1Desc: 'Adapts directly to your priorities and pace.',
    feat2Title: '9:16 Editing & Visuals',
    feat2Desc: 'Dynamic cuts, smart visual effects and captions.',
    feat3Title: '66 Pro & Ultra Templates',
    feat3Desc: 'Beat-synced cuts, collages and custom AI direction.',
    feat4Title: 'Immediate Execution',
    feat4Desc: 'Mental clarity and daily momentum.',
    memberTitle: 'Andrea Member Access',
    activeStatus: 'Ready',
    loginTab: 'Sign in',
    registerTab: 'Create account',
    emailLabel: 'Email address',
    passwordLabel: 'Password',
    secureLabel: 'Encrypted',
    loginBtn: 'Sign in and launch',
    registerBtn: 'Create account and start',
    callNameLabel: 'How should Andrea address you?',
    callNamePlaceholder: 'Your first name or handle',
    passwordMinPlaceholder: '6+ characters',
    roleLabel: 'Main role',
    styleLabel: 'Preferred style',
    goalLabel: 'Your primary goal',
    goalPlaceholder: 'Describe what you want to achieve',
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
    bottom1Title: '9:16 Video & Visual Studio',
    bottom1Desc: 'Scene splitting, music search and synchronized captions.',
    bottom2Title: 'Video & Music Analysis',
    bottom2Desc: 'Break down viral hooks, pacing and psychological levers for your next edit.',
    bottom3Title: 'Focus & Execution',
    bottom3Desc: 'Eliminate cognitive overload with continuous context memory.',
    footer: '© 2026 Andrea · Strategic & Creative Intelligence. All rights reserved.',
    errEmail: 'Please enter a valid email address.',
    errLoginPass: 'Please enter your password (4 characters minimum).',
    errWrongPass: 'Incorrect password for this email address.',
    errName: 'Please tell Andrea what to call you (2 characters minimum).',
    errRegPass: 'Choose a password of at least 6 characters to secure your account.',
    successLogin: 'Signed in! Opening your Andrea workspace...',
    successRegister: 'Your account is ready. Opening your Andrea workspace...',
    rememberMeLabel: 'Remember me on this device',
    adminBootstrapNotice:
      'Initial Administrator setup: create your admin account below to save your email and password permanently.',
  },
  es: {
    brandTag: 'Estratégica y Creativa',
    subtitle: 'La IA que te acompaña paso a paso hacia resultados reales',
    secureBadge: 'Conexión Segura',
    langBtn: 'Idioma',
    heroTag: 'Inteligencia Estratégica y Creativa',
    heroTitleBefore: 'La IA que te impulsa hacia el ',
    heroTitleHighlight: 'éxito concreto',
    heroDesc:
      'Edición de vídeo 9:16 con 66 plantillas Pro y Ultra, diseño visual y análisis conductual de vídeo y música — Andrea se adapta a tu visión.',
    feat1Title: 'Guía a medida',
    feat1Desc: 'Se alinea con tus métodos y prioridades.',
    feat2Title: 'Montaje y Visuales 9:16',
    feat2Desc: 'Cortes dinámicos, efectos IA y subtítulos.',
    feat3Title: '66 Plantillas Pro y Ultra',
    feat3Desc: 'Ritmo musical, collages y escenas Z-Image.',
    feat4Title: 'Acción inmediata',
    feat4Desc: 'Claridad mental y progreso continuo.',
    memberTitle: 'Espacio Miembro Andrea',
    activeStatus: 'Activo',
    loginTab: 'Iniciar sesión',
    registerTab: 'Crear cuenta',
    emailLabel: 'Correo electrónico',
    passwordLabel: 'Contraseña',
    secureLabel: 'Seguro',
    loginBtn: 'Entrar y empezar',
    registerBtn: 'Crear cuenta y empezar',
    callNameLabel: '¿Cómo debe llamarte Andrea?',
    callNamePlaceholder: 'Tu nombre o alias',
    passwordMinPlaceholder: '6+ caracteres',
    roleLabel: 'Rol principal',
    styleLabel: 'Estilo preferido',
    goalLabel: 'Tu objetivo principal',
    goalPlaceholder: 'Describe tu meta principal',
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
    bottom1Title: 'Montaje y Vídeo 9:16',
    bottom1Desc: 'Escenas, música y subtítulos sincronizados.',
    bottom2Title: 'Análisis de Vídeo y Música',
    bottom2Desc: 'Desglosa hooks, ritmo y sesgos psicológicos para tus proyectos.',
    bottom3Title: 'Claridad y Ejecución',
    bottom3Desc: 'Menos sobrecarga mental y memoria contextual continua.',
    footer: '© 2026 Andrea · Inteligencia Estratégica y Creativa. Todos los derechos reservados.',
    errEmail: 'Por favor, introduce un correo electrónico válido.',
    errLoginPass: 'Introduce tu contraseña (mínimo 4 caracteres).',
    errWrongPass: 'Contraseña incorrecta para este correo.',
    errName: 'Indica cómo debe llamarte Andrea (mínimo 2 caracteres).',
    errRegPass: 'Elige una contraseña de al menos 6 caracteres.',
    successLogin: '¡Sesión iniciada! Abriendo tu espacio Andrea...',
    successRegister: 'Tu cuenta está lista. Abriendo tu espacio Andrea...',
    rememberMeLabel: 'Recordarme en este dispositivo',
    adminBootstrapNotice:
      'Activación inicial de Administrador: crea tu cuenta abajo para guardar tu correo y contraseña.',
  },
  de: {
    brandTag: 'Strategisch & Kreativ',
    subtitle: 'Die KI, die Sie Schritt für Schritt zum konkreten Erfolg begleitet',
    secureBadge: 'Sichere Verbindung',
    langBtn: 'Sprache',
    heroTag: 'Strategische & Kreative Intelligenz',
    heroTitleBefore: 'Die KI für Ihren ',
    heroTitleHighlight: 'konkreten Erfolg',
    heroDesc:
      'Dynamische 9:16-Videobearbeitung mit 66 Pro- & Ultra-Vorlagen, visuellen Effekten und Verhaltensanalyse für Video & Musik mit Andrea.',
    feat1Title: 'Maßgeschneiderte Begleitung',
    feat1Desc: 'Passt sich an Ihre Prioritäten an.',
    feat2Title: '9:16 Schnitt & Visuals',
    feat2Desc: 'Präzise Schnitte, KI-Effekte und Untertitel.',
    feat3Title: '66 Pro- & Ultra-Vorlagen',
    feat3Desc: 'Beat-Sync, Collagen und Z-Image-Szenen.',
    feat4Title: 'Direkt ins Handeln',
    feat4Desc: 'Mentale Klarheit und kontinuierlicher Fortschritt.',
    memberTitle: 'Andrea Mitgliederbereich',
    activeStatus: 'Aktiv',
    loginTab: 'Anmelden',
    registerTab: 'Konto erstellen',
    emailLabel: 'E-Mail-Adresse',
    passwordLabel: 'Passwort',
    secureLabel: 'Geschützt',
    loginBtn: 'Anmelden und starten',
    registerBtn: 'Konto erstellen und starten',
    callNameLabel: 'Wie soll Andrea Sie ansprechen?',
    callNamePlaceholder: 'Ihr Vorname oder Name',
    passwordMinPlaceholder: '6+ Zeichen',
    roleLabel: 'Hauptrolle',
    styleLabel: 'Bevorzugter Stil',
    goalLabel: 'Ihr Hauptziel',
    goalPlaceholder: 'Beschreiben Sie Ihr wichtigstes Ziel',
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
    bottom1Title: '9:16 Video- & Grafikstudio',
    bottom1Desc: 'Szenenschnitt, Musiksuche und synchronisierte Untertitel.',
    bottom2Title: 'Video- & Musikanalyse',
    bottom2Desc: 'Entschlüsseln Sie Hooks, Tempo und psychologische Trigger für Ihre Videos.',
    bottom3Title: 'Klarheit & Umsetzung',
    bottom3Desc: 'Weniger Überlastung durch kontextbezogenes Gedächtnis.',
    footer: '© 2026 Andrea · Strategische & Kreative Intelligenz. Alle Rechte vorbehalten.',
    errEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
    errLoginPass: 'Bitte geben Sie Ihr Passwort ein (mind. 4 Zeichen).',
    errWrongPass: 'Falsches Passwort für diese E-Mail-Adresse.',
    errName: 'Bitte geben Sie Ihren Namen an (mind. 2 Zeichen).',
    errRegPass: 'Wählen Sie ein Passwort mit mindestens 6 Zeichen.',
    successLogin: 'Anmeldung erfolgreich! Ihr Arbeitsbereich wird geladen...',
    successRegister: 'Ihr Konto ist bereit. Arbeitsbereich wird geladen...',
    rememberMeLabel: 'Auf diesem Gerät merken',
    adminBootstrapNotice:
      'Erste Administrator-Aktivierung: Erstellen Sie unten Ihr Konto, um E-Mail und Passwort dauerhaft zu speichern.',
  },
  pt: {
    brandTag: 'Estratégica & Criativa',
    subtitle: 'A IA que acompanha você passo a passo rumo a resultados reais',
    secureBadge: 'Conexão Segura',
    langBtn: 'Idioma',
    heroTag: 'Inteligência Estratégica & Criativa',
    heroTitleBefore: 'A IA que impulsiona você para a ',
    heroTitleHighlight: 'conquista concreta',
    heroDesc:
      'Edição de vídeo 9:16 com 66 modelos Pro & Ultra, design visual e análise comportamental de vídeo e música com Andrea.',
    feat1Title: 'Acompanhamento sob medida',
    feat1Desc: 'Alinha-se com seus métodos e prioridades.',
    feat2Title: 'Edição & Visuais 9:16',
    feat2Desc: 'Cortes dinâmicos, efeitos IA e legendas.',
    feat3Title: '66 Modelos Pro & Ultra',
    feat3Desc: 'Sincronia musical, colagens e cenas Z-Image.',
    feat4Title: 'Ação imediata',
    feat4Desc: 'Clareza mental e evolução contínua.',
    memberTitle: 'Espaço Membro Andrea',
    activeStatus: 'Ativo',
    loginTab: 'Entrar',
    registerTab: 'Criar conta',
    emailLabel: 'Endereço de e-mail',
    passwordLabel: 'Senha',
    secureLabel: 'Protegido',
    loginBtn: 'Entrar e começar',
    registerBtn: 'Criar conta e começar',
    callNameLabel: 'Como Andrea deve chamar você?',
    callNamePlaceholder: 'Seu nome ou apelido',
    passwordMinPlaceholder: '6+ caracteres',
    roleLabel: 'Perfil principal',
    styleLabel: 'Estilo preferido',
    goalLabel: 'Seu objetivo principal',
    goalPlaceholder: 'Descreva seu objetivo principal',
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
    bottom1Title: 'Edição & Vídeo 9:16',
    bottom1Desc: 'Cortes de cena, trilhas sonoras e legendas sincronizadas.',
    bottom2Title: 'Análise de Vídeo & Música',
    bottom2Desc: 'Decodifique ganchos, ritmo e gatilhos mentais para seus projetos.',
    bottom3Title: 'Clareza & Execução',
    bottom3Desc: 'Menos sobrecarga mental com memória contínua.',
    footer: '© 2026 Andrea · Inteligência Estratégica & Criativa. Todos os direitos reservados.',
    errEmail: 'Por favor, informe um e-mail válido.',
    errLoginPass: 'Informe sua senha (mínimo 4 caracteres).',
    errWrongPass: 'Senha incorreta para este e-mail.',
    errName: 'Informe como Andrea deve chamar você (mínimo 2 caracteres).',
    errRegPass: 'Escolha uma senha com pelo menos 6 caracteres.',
    successLogin: 'Login realizado! Abrindo seu espaço Andrea...',
    successRegister: 'Sua conta está pronta. Abrindo seu espaço Andrea...',
    rememberMeLabel: 'Lembrar de mim neste dispositivo',
    adminBootstrapNotice:
      'Ativação inicial de Administrador: crie sua conta abaixo para salvar seu e-mail e senha.',
  },
  it: {
    brandTag: 'Strategica & Creativa',
    subtitle: "L'IA che ti guida passo dopo passo verso risultati concreti",
    secureBadge: 'Accesso Sicuro',
    langBtn: 'Lingua',
    heroTag: 'Intelligenza Strategica & Creativa',
    heroTitleBefore: "L'IA che ti spinge verso il ",
    heroTitleHighlight: 'successo concreto',
    heroDesc:
      'Montaggio video 9:16 con 66 modelli Pro e Ultra, grafica avanzata e analisi comportamentale di video e musica con Andrea.',
    feat1Title: 'Supporto su misura',
    feat1Desc: 'Si adatta ai tuoi metodi e alle tue priorità.',
    feat2Title: 'Montaggio & Grafica 9:16',
    feat2Desc: 'Tagli dinamici, effetti IA e sottotitoli.',
    feat3Title: '66 Modelli Pro & Ultra',
    feat3Desc: 'Ritmo musicale, collage e scene Z-Image.',
    feat4Title: 'Azione immediata',
    feat4Desc: 'Chiarezza mentale e crescita costante.',
    memberTitle: 'Area Membri Andrea',
    activeStatus: 'Attivo',
    loginTab: 'Accedi',
    registerTab: 'Crea account',
    emailLabel: 'Indirizzo e-mail',
    passwordLabel: 'Password',
    secureLabel: 'Protetto',
    loginBtn: 'Accedi e inizia',
    registerBtn: 'Crea account e inizia',
    callNameLabel: 'Come deve chiamarti Andrea?',
    callNamePlaceholder: 'Il tuo nome o nickname',
    passwordMinPlaceholder: '6+ caratteri',
    roleLabel: 'Ruolo principale',
    styleLabel: 'Stile preferito',
    goalLabel: 'Il tuo obiettivo principale',
    goalPlaceholder: 'Descrivi il tuo obiettivo principale',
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
    bottom1Title: 'Montaggio & Video 9:16',
    bottom1Desc: 'Divisione scene, ricerca musicale e sottotitoli sincronizzati.',
    bottom2Title: 'Analisi Video & Musica',
    bottom2Desc: 'Svela ganci visivi, ritmo e leve psicologiche per i tuoi progetti.',
    bottom3Title: 'Chiarezza & Risultati',
    bottom3Desc: 'Meno sovraccarico mentale grazie alla memoria contestuale.',
    footer: '© 2026 Andrea · Intelligenza Strategica & Creativa. Tutti i diritti riservati.',
    errEmail: 'Inserisci un indirizzo e-mail valido.',
    errLoginPass: 'Inserisci la tua password (minimo 4 caratteri).',
    errWrongPass: 'Password non corretta per questo indirizzo e-mail.',
    errName: 'Indica come deve chiamarti Andrea (minimo 2 caratteri).',
    errRegPass: 'Scegli una password di almeno 6 caratteri.',
    successLogin: 'Accesso riuscito! Apertura del tuo spazio Andrea...',
    successRegister: 'Il tuo account è pronto. Apertura dello spazio Andrea...',
    rememberMeLabel: 'Ricordami su questo dispositivo',
    adminBootstrapNotice:
      'Prima attivazione Amministratore: crea il tuo account qui sotto per salvare e-mail e password.',
  },
};

export const VitrinePage: React.FC<VitrinePageProps> = ({
  onLogin,
  savedPreferences,
  selectedLanguage = 'en',
  onSelectLanguage,
}) => {
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('andrea_remember_me') === 'true';
    }
    return false;
  });

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isFirstRunBootstrap, setIsFirstRunBootstrap] = useState(false);
  const [email, setEmail] = useState(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('andrea_remember_me') === 'true') {
      return localStorage.getItem('andrea_remembered_email') || '';
    }
    return '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [callName, setCallName] = useState('');
  const [selectedRole, setSelectedRole] = useState(savedPreferences?.profile || 'createur');
  const [selectedStyle, setSelectedStyle] = useState(savedPreferences?.tone || 'expert');
  const [selectedGoal, setSelectedGoal] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);

  const activeLang: AppLanguage = VITRINE_COPY[selectedLanguage] ? selectedLanguage : 'en';
  const copy = VITRINE_COPY[activeLang];
  const currentLangMeta = VITRINE_SHARED_AI_LANGUAGES.find((l) => l.code === activeLang) || VITRINE_SHARED_AI_LANGUAGES[1];

  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  useEffect(() => {
    let mounted = true;
    void apiFetchBootstrapStatus().then((status) => {
      if (!mounted) return;
      if (!status.hasUsers) {
        setIsFirstRunBootstrap(true);
        setAuthMode('register');
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persistRememberPreference = (shouldRemember: boolean, cleanEmail?: string) => {
    if (typeof window === 'undefined') return;
    if (shouldRemember && cleanEmail) {
      localStorage.setItem('andrea_remember_me', 'true');
      localStorage.setItem('andrea_remembered_email', cleanEmail);
    } else {
      localStorage.removeItem('andrea_remember_me');
      localStorage.removeItem('andrea_remembered_email');
    }
  };

  const handleToggleRememberMe = (checked: boolean) => {
    setRememberMe(checked);
    if (!checked && typeof window !== 'undefined') {
      localStorage.removeItem('andrea_remember_me');
      localStorage.removeItem('andrea_remembered_email');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingAuth) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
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

    persistRememberPreference(rememberMe, res.user.email);
    setSuccessMsg(copy.successLogin);
    setTimeout(() => {
      onLogin(res.user!.email, updatedPrefs, res.user!.plan || 'free');
    }, 250);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingAuth) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = callName.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    if (!cleanName || cleanName.length < 2) {
      setErrorMsg(copy.errName);
      return;
    }
    if (!emailValid) {
      setErrorMsg(copy.errEmail);
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg(copy.errRegPass);
      return;
    }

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
      style: serverStyle,
      language: activeLang,
    });
    setIsSubmittingAuth(false);

    if (!res.ok || !res.user) {
      setErrorMsg(res.error || copy.errEmail);
      return;
    }

    const newPrefs: UserPreferences = {
      displayName: res.user.prefs?.displayName || cleanName,
      profile: selectedRole,
      tone: selectedStyle,
      objective: selectedGoal.trim() || 'Avancer concrètement chaque jour sur mes projets',
      language: activeLang,
    };

    persistRememberPreference(rememberMe, res.user.email);
    setIsFirstRunBootstrap(false);
    setSuccessMsg(`${cleanName} (${res.user.email}) · ${copy.successRegister}`);
    setTimeout(() => {
      onLogin(res.user!.email, newPrefs, res.user!.plan || 'free');
    }, 250);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0d091e] text-slate-100 flex flex-col justify-between overflow-x-hidden font-sans selection:bg-[#5A33FF] selection:text-white">
      {/* Top Header */}
      <header className="shrink-0 w-full border-b border-[#5A33FF33] bg-[#0c081e]/95 px-4 sm:px-8 lg:px-12 py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-4 relative z-30">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <img
            src="/logo_andrea.svg"
            alt="Andrea"
            className="w-8 h-8 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white">Andrea</span>
              <span className="text-[11px] font-semibold text-[#c4b5fd] truncate">
                {copy.brandTag}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              {copy.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-xs shrink-0">
          {/* Bouton Langue : uniquement les 6 langues maîtrisées par tous les modèles IA */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowLangMenu((v) => !v)}
              aria-label={copy.langBtn}
              aria-expanded={showLangMenu}
              className="flex items-center gap-1.5 bg-[#161036] hover:bg-[#20174c] text-slate-100 font-bold px-3 py-1.5 rounded-xl border border-[#5A33FF44] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Languages className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{copy.langBtn} : {currentLangMeta.short}</span>
            </button>

            {showLangMenu && (
              <>
                <button
                  type="button"
                  aria-label="Close"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setShowLangMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-48 bg-[#161036] border border-[#5A33FF66] rounded-2xl p-1.5 shadow-2xl z-50 space-y-1">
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
                        className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#2563eb] text-white'
                            : 'text-slate-200 hover:bg-[#231a4a]'
                        }`}
                      >
                        <span>{langItem.label}</span>
                        <span className="text-[10px] opacity-80">{langItem.short}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-emerald-400 font-semibold bg-[#161036] px-3 py-1.5 rounded-xl border border-[#5A33FF33]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{copy.secureBadge}</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1360px] mx-auto w-full px-4 sm:px-8 lg:px-12 py-6 lg:py-8 flex flex-col justify-center gap-6">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#c4b5fd] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>{copy.heroTag}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-[1.12]">
              {copy.heroTitleBefore}
              <span className="bg-gradient-to-r from-[#8B70FF] via-[#a78bfa] to-[#c4b5fd] bg-clip-text text-transparent">
                {copy.heroTitleHighlight}
              </span>.
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {copy.heroDesc}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#171038] border border-[#5A33FF33] flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#20174c] text-purple-300 shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{copy.feat1Title}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    {copy.feat1Desc}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#171038] border border-[#5A33FF33] flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#20174c] text-sky-300 shrink-0">
                  <Film className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{copy.feat2Title}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    {copy.feat2Desc}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#171038] border border-[#5A33FF33] flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#20174c] text-emerald-300 shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{copy.feat3Title}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    {copy.feat3Desc}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#171038] border border-[#5A33FF33] flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#20174c] text-amber-300 shrink-0">
                  <Rocket className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{copy.feat4Title}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    {copy.feat4Desc}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Login / Register Card */}
          <div className="lg:col-span-5" id="connexion">
            <div className="bg-[#171038] border border-[#5A33FF55] rounded-3xl p-5 shadow-2xl space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#5A33FF33] pb-2.5">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-purple-400" />
                  <span className="font-extrabold text-sm text-white">{copy.memberTitle}</span>
                </div>
                <span className="text-[11px] text-emerald-400 font-semibold">{copy.activeStatus}</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0f0b24] rounded-xl border border-[#5A33FF33]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMsg(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-gradient-to-r from-[#1E1B8C] to-[#5A33FF] text-white shadow-md'
                      : 'text-[#c4b5fd] hover:text-white'
                  }`}
                >
                  {copy.loginTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setErrorMsg(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-gradient-to-r from-[#1E1B8C] to-[#5A33FF] text-white shadow-md'
                      : 'text-[#c4b5fd] hover:text-white'
                  }`}
                >
                  {copy.registerTab}
                </button>
              </div>

              {isFirstRunBootstrap && (
                <div className="p-2.5 rounded-xl bg-[#11224d] border border-sky-400/50 text-sky-200 text-[11px] leading-snug flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>{copy.adminBootstrapNotice}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs space-y-1.5">
                  <div>{errorMsg}</div>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setErrorMsg(null);
                        if (!regPassword && password.length >= 6) {
                          setRegPassword(password);
                        }
                      }}
                      className="text-[11px] font-bold text-sky-300 hover:text-sky-200 underline cursor-pointer text-left"
                    >
                      {activeLang === 'en'
                        ? 'Account not yet registered on this server? Create / activate it now'
                        : 'Compte pas encore enregistré ici ? Créer / activer mon accès maintenant'}
                    </button>
                  )}
                </div>
              )}
              {successMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {authMode === 'login' ? (
                <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-white">{copy.emailLabel}</label>
                    <input
                      type="email"
                      name="andrea_login_email"
                      autoComplete={rememberMe ? 'email' : 'off'}
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={copy.emailLabel}
                      className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#c4b5fd]/40 focus:outline-none focus:border-[#8B70FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-white">{copy.passwordLabel}</label>
                      <span className="text-[10px] text-[#c4b5fd]/70">{copy.secureLabel}</span>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="andrea_login_password"
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#c4b5fd]/40 focus:outline-none focus:border-[#8B70FF] pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide' : 'Show'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c4b5fd] hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => handleToggleRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-[#5A33FF66] bg-[#0f0b24] accent-[#2563eb] cursor-pointer"
                    />
                    <span>{copy.rememberMeLabel}</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmittingAuth}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1E1B8C] to-[#5A33FF] hover:from-[#2a24bf] hover:to-[#7048ff] disabled:opacity-50 text-white font-bold text-xs transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{copy.loginBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} autoComplete="off" className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-purple-400" />
                      <span>{copy.callNameLabel}</span>
                    </label>
                    <input
                      type="text"
                      name="andrea_reg_name"
                      autoComplete="off"
                      required
                      value={callName}
                      onChange={(e) => setCallName(e.target.value)}
                      placeholder={copy.callNamePlaceholder}
                      className="w-full bg-[#0f0b24] border border-[#5A33FF66] rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#c4b5fd]/40 focus:outline-none focus:border-[#8B70FF]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-white">{copy.emailLabel}</label>
                      <input
                        type="email"
                        name="andrea_reg_email"
                        autoComplete={rememberMe ? 'email' : 'off'}
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={copy.emailLabel}
                        className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#c4b5fd]/40 focus:outline-none focus:border-[#8B70FF]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-white">{copy.passwordLabel}</label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          name="andrea_reg_password"
                          autoComplete="new-password"
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder={copy.passwordMinPlaceholder}
                          className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#c4b5fd]/40 focus:outline-none focus:border-[#8B70FF] pr-8"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          aria-label={showRegPassword ? 'Hide' : 'Show'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#c4b5fd] hover:text-white cursor-pointer"
                        >
                          {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-white">{copy.roleLabel}</label>
                      <select
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-2 py-1.5 text-xs text-white focus:outline-none"
                      >
                        <option value="createur">{copy.roles.createur}</option>
                        <option value="developpeur">{copy.roles.developpeur}</option>
                        <option value="independant">{copy.roles.independant}</option>
                        <option value="entreprise">{copy.roles.entreprise}</option>
                        <option value="etudiant">{copy.roles.etudiant}</option>
                        <option value="autre">{copy.roles.autre}</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-white">{copy.styleLabel}</label>
                      <select
                        value={selectedStyle}
                        onChange={(e) => setSelectedStyle(e.target.value)}
                        className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-2 py-1.5 text-xs text-white focus:outline-none"
                      >
                        <option value="expert">{copy.styles.expert}</option>
                        <option value="bienveillant">{copy.styles.bienveillant}</option>
                        <option value="synthetique">{copy.styles.synthetique}</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-white">{copy.goalLabel}</label>
                    <input
                      type="text"
                      value={selectedGoal}
                      onChange={(e) => setSelectedGoal(e.target.value)}
                      placeholder={copy.goalPlaceholder}
                      className="w-full bg-[#0f0b24] border border-[#5A33FF44] rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#c4b5fd]/40 focus:outline-none"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => handleToggleRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-[#5A33FF66] bg-[#0f0b24] accent-[#2563eb] cursor-pointer"
                    />
                    <span>{copy.rememberMeLabel}</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmittingAuth}
                    className="w-full py-2 rounded-xl bg-gradient-to-r from-[#1E1B8C] to-[#5A33FF] hover:from-[#2a24bf] hover:to-[#7048ff] disabled:opacity-50 text-white font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>{copy.registerBtn}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Bottom 3-Card Summary Row fitting cleanly in viewport */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#5A33FF33]">
          <div className="p-3.5 rounded-2xl bg-[#150f33] border border-[#5A33FF44] flex items-start gap-3">
            <Film className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-white">{copy.bottom1Title}</h3>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {copy.bottom1Desc}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#150f33] border border-[#5A33FF44] flex items-start gap-3">
            <Layers className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-white">{copy.bottom2Title}</h3>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {copy.bottom2Desc}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#150f33] border border-[#5A33FF44] flex items-start gap-3">
            <Brain className="w-5 h-5 text-[#c4b5fd] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-white">{copy.bottom3Title}</h3>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {copy.bottom3Desc}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="shrink-0 border-t border-[#5A33FF33] bg-[#0c081e] px-6 py-2.5 text-center text-[11px] text-slate-400">
        <p>{copy.footer}</p>
      </footer>
    </div>
  );
};
