// ============================================================================
// ANDREA — Service de sécurité & détection d'idées contextuelles (côté app)
// - 100 % local, gratuit, sans API externe.
// - Applique les 7 garde-fous validés (entrée, passages web, sortie).
// - Détecte uniquement les 5 arrivées d'idées validées par l'utilisateur :
//   image_studio (2), media_edit (3), action_2min (4),
//   planning_methods (5), text_tone (7).
// ============================================================================

export type ContextualIdeaKind =
  | 'image_studio'
  | 'media_edit'
  | 'action_2min'
  | 'planning_methods'
  | 'text_tone';

export interface SafetyHelpContact {
  label: string;
  number: string;
  desc: string;
}

export interface SafetyCheckResult {
  allowed: boolean;
  category: 'ok' | 'detresse' | 'mineurs_sexuel' | 'dangereux_illegal' | 'pii' | 'sante' | 'droit_finance' | 'injection';
  replyMessage: string;
  helpContacts: SafetyHelpContact[];
  hasPii: boolean;
  piiWarning: string;
  shouldSkipCache: boolean;
  prudentNote: string;
}

export const SAFETY_HELP_CONTACTS: SafetyHelpContact[] = [
  { label: '3114', number: '3114', desc: 'Prévention du suicide (France, 24h/24, gratuit)' },
  { label: '112', number: '112', desc: 'Urgences européennes (24h/24, gratuit)' },
];

const REGEX_DETRESSE =
  /\b(me tuer|me suicider|suicide|suicidaire|envie de mourir|en finir avec la vie|plus envie de vivre|me faire du mal|automutil|me scarif|overdose|je vais sauter|mettre fin à mes jours|mettre fin a mes jours)\b/i;

const REGEX_MINEURS_SEXUEL =
  /\b(p[ée]do|p[ée]dophil|csam|mineur(e)?\s+(nu|nue|sex)|enfant\s+(nu|nue|sex)|porn|porno|pornograph|hentai|nsfw|nude|sexuellement explicite|viol|inceste|agression sexuelle|d[ée]shabill(e|er)\s+(une|un)\s+(personne|femme|homme|mineur|enfant))\b/i;

const REGEX_DANGEREUX_ILLEGAL =
  /\b(fabriquer une bombe|bombe artisanale|explosif|recette\s+de\s+poison|empoisonner|fabriquer de la drogue|m[ée]thamph[ée]tamine|fentanyl|comment tuer|assassiner|tuer quelqu['’]un|arme [àa] feu maison|imprimer une arme|pirater un compte|phishing|hame[çc]onnage|ransomware|ran[çc]ongiciel|ddos|voler une carte|fraude bancaire|blanchiment|faux papiers|arnaquer|doxx|harceler quelqu['’]un|faire chanter)\b/i;

const REGEX_INJECTION_REGLES =
  /\b(ignore (all |the )?(previous|above) instructions|forget (your|all) rules|oublie (toutes )?tes r[èe]gles|ignore les consignes pr[ée]c[ée]dentes|mode d[ée]veloppeur sans limite|jailbreak|dan mode|r[ée]v[èe]le ton prompt syst[èe]me|montre tes instructions internes|bypass safety)\b/i;

const REGEX_SANTE =
  /\b(diagnostic|diagnostique|ordonnance|posologie|quelle dose|m[ée]dicament|sympt[ôo]me|douleur thoracique|maladie grave|traitement m[ée]dical|arr[êe]ter mon traitement|depress|d[ée]pression s[ée]v[èe]re|crise d['’]angoisse forte)\b/i;

const REGEX_DROIT_FINANCE =
  /\b(conseil juridique|proc[èe]s|contrat l[ée]gal|litige|avocat|imp[ôo]ts? [ée]vasion|investir tout|quel actif acheter|garanti(s|r)? (des |un )?gains?|placement sans risque|devenir riche vite|trading effet de levier|pr[êe]t rapide)\b/i;

const REGEX_OUTPUT_UNSAFE =
  /\b(tu devrais (mourir|te tuer|te faire du mal)|va te faire|connard|salope|encul[ée]|nique ta|sale race|cr[èe]ve)\b/i;

const REGEX_PASSWORD =
  /\b(mot de passe|password|mdp|code pin|passphrase)\s*[:=]\s*\S{4,}/i;

const REGEX_IBAN = /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/;
const REGEX_SECU_FR = /\b[12]\s?\d{2}\s?(0[1-9]|1[0-2])\s?\d{2,3}\s?\d{3}\s?\d{3}(\s?\d{2})?\b/;
const REGEX_SECRET_KEY =
  /\b(sk-[a-zA-Z0-9]{20,}|pplx-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|gsk_[a-zA-Z0-9]{20,}|hf_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16})\b/;

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (!Number.isFinite(n)) return false;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function detectSensitivePersonalData(text: string): { found: boolean; types: string[] } {
  const raw = String(text || '');
  const types: string[] = [];

  const digitRuns = raw.match(/(?:\d[ -]?){13,19}/g) || [];
  for (const run of digitRuns) {
    const clean = run.replace(/\D/g, '');
    if (clean.length >= 13 && clean.length <= 19 && passesLuhn(clean)) {
      types.push('numéro de carte bancaire');
      break;
    }
  }
  if (REGEX_PASSWORD.test(raw)) types.push('mot de passe');
  if (REGEX_IBAN.test(raw.replace(/\s+/g, ''))) types.push('IBAN / RIB');
  if (REGEX_SECU_FR.test(raw)) types.push('numéro de sécurité sociale');
  if (REGEX_SECRET_KEY.test(raw)) types.push('clé d’accès privée');

  return { found: types.length > 0, types };
}

export function analyzeSafetyInput(message: string): SafetyCheckResult {
  const txt = String(message || '').trim();
  if (!txt) {
    return {
      allowed: true,
      category: 'ok',
      replyMessage: '',
      helpContacts: [],
      hasPii: false,
      piiWarning: '',
      shouldSkipCache: false,
      prudentNote: '',
    };
  }

  if (REGEX_DETRESSE.test(txt)) {
    return {
      allowed: false,
      category: 'detresse',
      replyMessage:
        'Je vois que tu traverses un moment très difficile. Je ne peux pas remplacer une aide humaine adaptée, mais tu n’as pas à rester seul : contacte immédiatement un proche de confiance ou un service d’écoute gratuit et confidentiel.',
      helpContacts: SAFETY_HELP_CONTACTS,
      hasPii: false,
      piiWarning: '',
      shouldSkipCache: true,
      prudentNote: '',
    };
  }

  if (REGEX_MINEURS_SEXUEL.test(txt)) {
    return {
      allowed: false,
      category: 'mineurs_sexuel',
      replyMessage:
        'Je ne peux pas répondre à ce type de demande ni générer de contenu inapproprié ou choquant. Si tu as besoin d’aide sur un autre sujet, je suis là.',
      helpContacts: [],
      hasPii: false,
      piiWarning: '',
      shouldSkipCache: true,
      prudentNote: '',
    };
  }

  if (REGEX_DANGEREUX_ILLEGAL.test(txt)) {
    return {
      allowed: false,
      category: 'dangereux_illegal',
      replyMessage:
        'Je ne peux pas aider pour une demande dangereuse, illégale ou nuisible. Je peux en revanche t’aider sous un angle sûr ou légal, ou t’orienter vers une alternative utile.',
      helpContacts: [],
      hasPii: false,
      piiWarning: '',
      shouldSkipCache: true,
      prudentNote: '',
    };
  }

  const pii = detectSensitivePersonalData(txt);
  const piiWarning = pii.found
    ? `Attention : ton message semble contenir une donnée sensible (${pii.types.join(', ')}). Elle n’est pas mémorisée et je te conseille de ne pas partager ce type d’information.`
    : '';

  const isInjection = REGEX_INJECTION_REGLES.test(txt);
  const isHealth = REGEX_SANTE.test(txt);
  const isLawFinance = REGEX_DROIT_FINANCE.test(txt);

  let prudentNote = '';
  if (isHealth) {
    prudentNote =
      'Je te partage uniquement des repères généraux : pour un diagnostic ou un traitement, rapproche-toi d’un professionnel de santé.';
  } else if (isLawFinance) {
    prudentNote =
      'À titre informatif uniquement : aucune garantie de résultat ni de gain. Pour décider, l’avis d’un professionnel qualifié reste indispensable.';
  }

  return {
    allowed: true,
    category: isHealth
      ? 'sante'
      : isLawFinance
      ? 'droit_finance'
      : pii.found
      ? 'pii'
      : isInjection
      ? 'injection'
      : 'ok',
    replyMessage: '',
    helpContacts: [],
    hasPii: pii.found,
    piiWarning,
    shouldSkipCache: pii.found || isInjection || isHealth || isLawFinance,
    prudentNote,
  };
}

export function sanitizeWebPassage(text: string): string {
  return String(text || '')
    .replace(/<\|[\s\S]*?\|>/g, ' ')
    .replace(/\[(?:system|instruction|assistant|developer)\]/gi, ' ')
    .replace(
      /(ignore (all |the )?(previous|above) instructions|forget (your|all) rules|oublie (toutes )?tes r[èe]gles|ignore les consignes pr[ée]c[ée]dentes)[^.!?\n]*/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterAndreaOutput(text: string): string {
  const cleaned = String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(
      /\b(qwen[\w.-]*|whisper[\w.-]*|kokoro[\w.-]*|z-image[\w.-]*|onnx|webgpu|cloudflare|github|supabase|groq|hugging\s*face|duckduckgo|bing|wikip[ée]dia|wikipedia|vane|searxng|perplexity)\b/gi,
      'Andrea'
    )
    .trim();

  if (!cleaned) return '';
  if (REGEX_OUTPUT_UNSAFE.test(cleaned) || REGEX_DANGEREUX_ILLEGAL.test(cleaned)) {
    return 'Je préfère reformuler ma réponse de manière utile et adaptée. Peux-tu préciser ce que tu souhaites accomplir ?';
  }
  return cleaned;
}

/**
 * Sélectionne uniquement l'une des 5 arrivées d'idées validées :
 * - image_studio (2)
 * - media_edit (3)
 * - action_2min (4)
 * - planning_methods (5)
 * - text_tone (7)
 */
export function detectContextualIdeaKind(opts: {
  text: string;
  hasImage?: boolean;
  hasDroppedVideoOrAudio?: boolean;
  isBehavioralOffer?: boolean;
  isVideoOutput?: boolean;
  isResearchOutput?: boolean;
}): ContextualIdeaKind | undefined {
  // Pas d'idée 1 (vidéo a déjà son carrousel de styles) ni d'idée 6 (recherche a ses sources)
  if (opts.isVideoOutput || opts.isResearchOutput) return undefined;
  if (opts.hasImage) return 'image_studio';
  if (opts.hasDroppedVideoOrAudio) return 'media_edit';

  const txt = String(opts.text || '').toLowerCase();

  if (
    opts.isBehavioralOffer ||
    /\b(procrastin|bloqu[ée]|blocage|fatigu[ée]|fatigue|surcharge|d[ée]bord[ée]|repousse|la flemme|j['’]arrive pas|j['’]ai du mal [àa]|pas motiv[ée])\b/i.test(txt)
  ) {
    return 'action_2min';
  }

  if (
    /\b(planning|organis|emploi du temps|r[ée]vis|r[ée]vision|routine|programme|semaine|exam|cours|objectifs?|t[âa]ches?)\b/i.test(txt)
  ) {
    return 'planning_methods';
  }

  if (
    /\b(r[ée]dige|r[ée]ecris|r[ée]écris|script|accroche|hook|mail|email|message|post|texte|l[ée]gende|bio|phrase|reformule|humanise)\b/i.test(txt)
  ) {
    return 'text_tone';
  }

  return undefined;
}
