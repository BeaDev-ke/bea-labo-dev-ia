// ============================================================================
// ANDREA — Routeur intelligent (2 hiérarchies croisées + lecture manifest.json)
// Emplacement dans le dépôt GitHub : worker/src/routeur.js
//
// - Zéro appel API externe (ni Groq, ni Hugging Face).
// - Ne fait aucun calcul de réponse : renvoie au navigateur quels morceaux
//   WebGPU précharger ou utiliser, en lisant manifest.json dynamiquement.
// - Aucune URL de morceau écrite en dur dans le code.
// ============================================================================

import { doitRechercher, estQuestionActualite, executerRechercheWeb } from './recherche.js';

// ============================================================================
// CATALOGUE OFFICIEL — 100 % gratuit, open source & sans clé API
// Aucun appel externe (ni Groq, ni Hugging Face Inference) : exécution WebGPU
// dans le navigateur du client à partir des morceaux hébergés sur GitHub.
// ============================================================================
export const CATALOGUE_MODELES_OPEN_SOURCE = {
  qwen3_5_2b: {
    famille: 'Qwen3.5 2B (ONNX q4f16)',
    licence: 'Apache-2.0',
    categorie: 'principal',
    poidsApproxMo: 1350,
    multimodal: true,
    aLaDemandeUniquement: false,
    usage: 'Mobile limité (< 6 Go RAM) — texte, code, raisonnement et vision',
  },
  qwen3_5_4b: {
    famille: 'Qwen3.5 4B (ONNX q4f16)',
    licence: 'Apache-2.0',
    categorie: 'principal',
    poidsApproxMo: 2600,
    multimodal: true,
    aLaDemandeUniquement: false,
    usage: 'Défaut (mobile récent / PC normal) — texte, code, raisonnement et vision',
  },
  qwen3_5_9b: {
    famille: 'Qwen3.5 9B (ONNX q4f16)',
    licence: 'Apache-2.0',
    categorie: 'principal',
    poidsApproxMo: 5600,
    multimodal: true,
    aLaDemandeUniquement: false,
    usage: 'PC puissant (>= 12 Go RAM + GPU) — code et raisonnement avancé',
  },
  whisper_base: {
    famille: 'Whisper Base (ONNX q8)',
    licence: 'MIT',
    categorie: 'ecoute',
    poidsApproxMo: 75,
    multimodal: false,
    aLaDemandeUniquement: false,
    usage: 'Transcription vocale micro sur appareil limité',
  },
  whisper_small: {
    famille: 'Whisper Small (ONNX q8)',
    licence: 'MIT',
    categorie: 'ecoute',
    poidsApproxMo: 250,
    multimodal: false,
    aLaDemandeUniquement: false,
    usage: 'Transcription vocale micro par défaut',
  },
  kokoro_82m_fr: {
    famille: 'Kokoro 82M v1.0 FR (ONNX q8, ff_siwis)',
    licence: 'Apache-2.0',
    categorie: 'voix',
    poidsApproxMo: 105,
    multimodal: false,
    aLaDemandeUniquement: false,
    usage: 'Voix française optionnelle (désactivée par défaut, repli speechSynthesis)',
  },
  z_image_turbo: {
    famille: 'Z-Image-Turbo (ONNX q4f16/f16)',
    licence: 'Apache-2.0',
    categorie: 'image',
    poidsApproxMo: 5600,
    multimodal: false,
    aLaDemandeUniquement: true,
    usage: 'Génération d’image à la demande uniquement sur PC puissant (jamais préchargé)',
  },
  cinetic_v3: {
    famille: 'Templates Cinetic v3 (Canvas + MediaRecorder)',
    licence: 'Interne (100 % local)',
    categorie: 'video',
    poidsApproxMo: 0,
    multimodal: false,
    aLaDemandeUniquement: false,
    usage: 'Montage et rendu vidéo 9:16 côté navigateur',
  },
};

// Métadonnées internes des compétences visuelles adaptées pour les modèles image/vidéo
// (aucun appel API externe : pilotage déclaratif côté client).
export const COMPETENCES_VISUELLES = {
  hunyuan3d_pbr: {
    architecture: 'decoupled_shape_and_pbr_paint',
    parametres: {
      enable3dRelief: false,
      pbrFinish: ['photo', 'ceramic', 'bronze', 'marble'],
      inspectionMode3d: ['pbr', 'clay', 'wireframe'],
      studioLighting: ['studio', 'museum', 'night'],
      maxNumView: { min: 1, max: 6, defaut: 6 },
      pbrResolution: [512, 1024],
      reliefDepth: { min: 10, max: 100, defaut: 48 },
    },
    usage: 'Découple la cohérence volumétrique multi-vues de la synthèse PBR (albédo, normales, rugosité).',
  },
  dream_loop_critique: {
    phases: ['dream_target', 'build', 'capture_and_critique', 'iterate_refine'],
    parametres: {
      enableDreamLoop: true,
      dreamLoopPasses: { min: 1, max: 5, defaut: 3 },
      dreamLoopThreshold: { min: 70, max: 95, defaut: 88 },
      arretSurPlateau: true,
    },
    usage: 'Boucle fermée de critique visuelle (exposition, contraste, netteté) jusqu’au seuil ou plateau.',
  },
};

export const STRATEGIE_INDEPENDANCE = {
  zeroApiPayante: true,
  executionLocaleWebGPU: true,
  hebergementMorceaux: 'GitHub Releases (morceaux statiques .bin de 25 Mo + SHA-256)',
  indexDynamique: 'manifest.json lu dynamiquement via MANIFEST_URL (aucune URL en dur)',
  prechauffageCache: 'Cron Cloudflare Worker toutes les 10 min (principal -> écoute -> voix)',
  repliSilencieux: 'Descente automatique vers le modèle inférieur du plafond matériel puis moteur local',
  remplacementSansRefonte: 'Changer le dépôt source dans .github/workflows/modeles.yml met à jour manifest.json sans toucher au Worker ni à l’interface',
};

// Hiérarchie 1 : plafond matériel de l'appareil (ne jamais dépasser)
// - telephone_faible (< 6 Go RAM ou mobile limité) : max 2B, écoute base, sans image
// - normal (mobile standard ou PC normal) : max 4B, écoute small, sans image
// - pc_puissant (>= 12 Go RAM + WebGPU desktop) : max 9B, écoute small, image autorisée
const PLAFOND_APPAREIL = {
  telephone_faible: {
    principal: ['qwen3_5_2b'],
    ecoute: ['whisper_base'],
    voix: ['kokoro_82m_fr'],
    imageAutorisee: false,
  },
  normal: {
    principal: ['qwen3_5_4b', 'qwen3_5_2b'],
    ecoute: ['whisper_small', 'whisper_base'],
    voix: ['kokoro_82m_fr'],
    imageAutorisee: false,
  },
  pc_puissant: {
    principal: ['qwen3_5_9b', 'qwen3_5_4b', 'qwen3_5_2b'],
    ecoute: ['whisper_small', 'whisper_base'],
    voix: ['kokoro_82m_fr'],
    imageAutorisee: true,
  },
};

// Hiérarchie 2 : modèle idéal par tâche (croisé ensuite avec le plafond appareil)
const HIERARCHIE_TACHES = {
  simple: ['qwen3_5_4b', 'qwen3_5_2b'],
  code: ['qwen3_5_9b', 'qwen3_5_4b', 'qwen3_5_2b'],
  raisonnement: ['qwen3_5_9b', 'qwen3_5_4b', 'qwen3_5_2b'],
  vision: ['qwen3_5_4b', 'qwen3_5_9b', 'qwen3_5_2b'], // Qwen3.5 comprend nativement les images
  ecoute: ['whisper_small', 'whisper_base'],
  voix: ['kokoro_82m_fr'],
  image: ['z_image_turbo'], // À la demande uniquement, jamais préchargé
  video: [], // Inchangé : templates Cinetic v3 locaux
};

const REGEX_CODE = /\b(code|coder|bug|debug|javascript|typescript|python|react|css|html|sql|api|script|fonction|erreur|algorithme)\b/i;
const REGEX_RAISONNEMENT = /\b(analyse|stratégie|strategie|plan|compar|explique|pourquoi|biais|psycholog|décision|decision|objectif|emploi du temps|révis|procrastin|entraînement)\b/i;
const REGEX_IMAGE = /\b(génère une image|genere une image|crée une image|cree une image|dessine|illustration|affiche|miniature|logo)\b/i;
const REGEX_VIDEO = /\b(vidéo|video|montage|reel|tiktok|short|storyboard)\b/i;

// Cache mémoire court de manifest.json (par isolat Worker)
let manifestCache = null;
let manifestExpireAt = 0;
const MANIFEST_TTL_MS = 5 * 60 * 1000;

/**
 * Charge manifest.json depuis l'URL configurée dans wrangler.toml (sans URL en dur).
 */
export async function chargerManifest(env) {
  const now = Date.now();
  if (manifestCache && now < manifestExpireAt) {
    return manifestCache;
  }

  const manifestUrl = String(env.MANIFEST_URL || '').trim();
  if (!manifestUrl || !manifestUrl.startsWith('https://')) {
    return { version: 1, modeles: {} };
  }

  try {
    const resp = await fetch(manifestUrl, {
      method: 'GET',
      headers: { 'User-Agent': 'AndreaManifest/1.0' },
    });
    if (!resp.ok) return manifestCache || { version: 1, modeles: {} };
    const data = await resp.json();
    if (data && typeof data === 'object' && data.modeles && typeof data.modeles === 'object') {
      manifestCache = data;
      manifestExpireAt = now + MANIFEST_TTL_MS;
      return data;
    }
  } catch {
    // Repli silencieux sur le dernier manifeste connu
  }
  return manifestCache || { version: 1, modeles: {} };
}

/**
 * Détermine la catégorie d'appareil à partir des métriques envoyées par le navigateur.
 */
export function classifierAppareil(capacites = {}) {
  const ramGo = Number(capacites.ramGo || 0);
  const coeurs = Number(capacites.coeurs || 0);
  const mobile = Boolean(capacites.mobile);
  const webgpu = Boolean(capacites.webgpu);

  if (!webgpu || mobile && ramGo > 0 && ramGo < 6 || (!mobile && ramGo > 0 && ramGo < 6)) {
    return 'telephone_faible';
  }
  if (!mobile && ramGo >= 12 && coeurs >= 6 && capacites.gpuPuissant === true) {
    return 'pc_puissant';
  }
  return 'normal';
}

/**
 * Analyse la demande et retourne la tâche cible.
 */
export function analyserDomaine({ action, message, aImageJointe = false }) {
  if (action === 'image') return 'image';
  if (action === 'video') return 'video';
  if (action === 'ecoute') return 'ecoute';
  if (action === 'voix') return 'voix';
  if (aImageJointe) return 'vision';
  if (action === 'accompagnement_generer' || action === 'accompagnement_adapter') {
    return 'raisonnement';
  }
  const txt = String(message || '').trim();
  if (REGEX_CODE.test(txt)) return 'code';
  if (REGEX_IMAGE.test(txt) && txt.length < 260) return 'image';
  if (REGEX_VIDEO.test(txt) && txt.length < 300) return 'video';
  if (txt.length > 240 || REGEX_RAISONNEMENT.test(txt)) return 'raisonnement';
  return 'simple';
}

/**
 * Vérifie strictement qu'une URL de morceau pointe vers GitHub Releases (anti-SSRF).
 */
export function urlMorceauValide(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'github.com' ||
      parsed.hostname === 'objects.githubusercontent.com' ||
      parsed.hostname.endsWith('.githubusercontent.com')
    );
  } catch {
    return false;
  }
}

/**
 * Retourne les morceaux uniques à préchauffer ("faux clients") par priorité :
 * principal d'abord, puis écoute, puis voix. JAMAIS l'image (trop lourde/rare).
 */
export function listerMorceauxAPrechauffer(manifest) {
  const modeles = manifest?.modeles || {};
  const ordrePriorite = [
    'qwen3_5_4b',
    'qwen3_5_2b',
    'qwen3_5_9b',
    'whisper_small',
    'whisper_base',
    'kokoro_82m_fr',
  ];
  const vus = new Set();
  const liste = [];

  for (const cle of ordrePriorite) {
    const entry = modeles[cle];
    if (!entry || entry.aLaDemandeUniquement === true) continue;
    for (const m of entry.morceaux || []) {
      if (!m?.id || !urlMorceauValide(m.url) || vus.has(m.id)) continue;
      vus.add(m.id);
      liste.push({
        id: m.id,
        modeleId: cle,
        categorie: entry.categorie,
        url: m.url,
        tailleBytes: Number(m.tailleBytes || 0),
        sha256: String(m.sha256 || ''),
      });
    }
  }
  return liste;
}

/**
 * Recherche un morceau précis par identifiant dans manifest.json (liste blanche stricte).
 */
export function trouverMorceauParId(manifest, id) {
  const cible = String(id || '').trim();
  if (!cible) return null;
  const modeles = manifest?.modeles || {};
  for (const [modeleId, entry] of Object.entries(modeles)) {
    for (const m of entry?.morceaux || []) {
      if (m?.id === cible && urlMorceauValide(m.url)) {
        return {
          id: m.id,
          modeleId,
          categorie: entry.categorie,
          url: m.url,
          tailleBytes: Number(m.tailleBytes || 0),
          sha256: String(m.sha256 || ''),
        };
      }
    }
  }
  return null;
}

/**
 * Croisement des 2 hiérarchies :
 * Prend le modèle idéal (hiérarchie 2), vérifie le plafond appareil (hiérarchie 1),
 * et descend d'un cran jusqu'à ce que ça rentre.
 */
export function selectionnerMorceaux(domaine, manifest, capacites = {}) {
  const profilAppareil = classifierAppareil(capacites);
  const plafond = PLAFOND_APPAREIL[profilAppareil] || PLAFOND_APPAREIL.normal;
  const modeles = manifest?.modeles || {};

  if (domaine === 'video') {
    return { domaine, profilAppareil, modeleChoisi: null, autorise: true, morceaux: [] };
  }

  if (domaine === 'image') {
    if (!plafond.imageAutorisee || !modeles.z_image_turbo) {
      return {
        domaine,
        profilAppareil,
        modeleChoisi: null,
        autorise: false,
        raisonHumaine: 'Je ne peux pas créer ce type de visuel directement sur cet appareil pour le moment.',
        morceaux: [],
      };
    }
    const entry = modeles.z_image_turbo;
    return {
      domaine,
      profilAppareil,
      modeleChoisi: 'z_image_turbo',
      autorise: true,
      morceaux: (entry.morceaux || []).map((m) => ({
        id: m.id,
        tailleBytes: Number(m.tailleBytes || 0),
        sha256: String(m.sha256 || ''),
      })),
    };
  }

  const listeIdeale = HIERARCHIE_TACHES[domaine] || HIERARCHIE_TACHES.simple;
  const listeAutorisee =
    domaine === 'ecoute'
      ? plafond.ecoute
      : domaine === 'voix'
      ? plafond.voix
      : plafond.principal;

  const modeleChoisi =
    listeIdeale.find((id) => listeAutorisee.includes(id)) ||
    listeAutorisee[listeAutorisee.length - 1] ||
    null;

  const fallbackOrdre = listeAutorisee.filter((id) => id !== modeleChoisi);
  const entry = modeleChoisi ? modeles[modeleChoisi] : null;

  return {
    domaine,
    profilAppareil,
    modeleChoisi,
    fallbackModeles: fallbackOrdre,
    autorise: true,
    morceaux: (entry?.morceaux || []).map((m) => ({
      id: m.id,
      tailleBytes: Number(m.tailleBytes || 0),
      sha256: String(m.sha256 || ''),
    })),
  };
}

/**
 * Construit le plan de préchargement silencieux (principal → écoute → voix, JAMAIS image).
 */
export function construirePlanPrechargement(manifest, capacites = {}) {
  const profilAppareil = classifierAppareil(capacites);
  const plafond = PLAFOND_APPAREIL[profilAppareil] || PLAFOND_APPAREIL.normal;
  const modeles = manifest?.modeles || {};

  const choixPrincipal = plafond.principal[0];
  const choixEcoute = plafond.ecoute[0];
  const choixVoix = plafond.voix[0];

  const pack = (id) => {
    const entry = modeles[id];
    if (!entry || entry.aLaDemandeUniquement) return null;
    return {
      cle: entry.categorie,
      niveau: entry.niveau,
      idInterne: id,
      morceaux: (entry.morceaux || []).map((m) => ({
        id: m.id,
        tailleBytes: Number(m.tailleBytes || 0),
        sha256: String(m.sha256 || ''),
      })),
    };
  };

  return {
    profilAppareil,
    priorites: [pack(choixPrincipal), pack(choixEcoute), pack(choixVoix)].filter(Boolean),
  };
}

/**
 * Décide automatiquement si la question exige une recherche d'informations récentes,
 * vérifie le cache Supabase (TTL court pour l'actualité), contrôle le quota journalier
 * de recherche puis exécute le métamoteur interne gratuit (sans clé API).
 */
export async function preparerRechercheSiNecessaire({
  message,
  action,
  langue = 'fr',
  userId,
  statut = 'gratuit',
  env,
  gouverneur,
}) {
  const modeForce =
    action === 'search'
      ? 'search'
      : action === 'image' || action === 'video' || action === 'ecoute' || action === 'voix'
      ? action
      : 'auto';

  const txt = String(message || '').trim();
  if (!txt || !doitRechercher(txt, modeForce)) {
    return null;
  }

  const estActu = estQuestionActualite(txt);
  const ttlSecondes = estActu ? 15 * 60 : 3 * 60 * 60;
  const cleNormalisee = txt.toLowerCase().replace(/\s+/g, ' ').slice(0, 300);
  const empreinte = await gouverneur.calculerEmpreinteCache(`search_v1|${langue}|${cleNormalisee}`);

  // 1. Cache court (ne consomme pas le quota journalier de recherche)
  const enCache = await gouverneur.lireCacheRecherche(env, empreinte, ttlSecondes);
  if (enCache) {
    return {
      ...enCache,
      effectuee: true,
      depuisCache: true,
      limiteAtteinte: false,
    };
  }

  // 2. Quota journalier dédié aux recherches web
  const quota = await gouverneur.verifierEtConsommerQuotaRecherche(env, userId, statut);
  if (!quota.autorise) {
    return {
      effectuee: false,
      depuisCache: false,
      limiteAtteinte: true,
      aucunResultatUtile: false,
      sources: [],
      passages: [],
      contextePrompt:
        'Aucune recherche supplémentaire n’est disponible pour le moment. Réponds simplement avec tes connaissances générales sans mentionner de limite technique ni d’outil interne.',
    };
  }

  // 3. Exécution du métamoteur gratuit sans clé
  const resultat = await executerRechercheWeb(txt);
  if (resultat && !resultat.aucunResultatUtile && Array.isArray(resultat.sources) && resultat.sources.length > 0) {
    await gouverneur.ecrireCacheRecherche(env, empreinte, {
      effectuee: true,
      estActualite: resultat.estActualite,
      ttlSecondes: resultat.ttlSecondes,
      aucunResultatUtile: false,
      sources: resultat.sources,
      passages: resultat.passages,
      contextePrompt: resultat.contextePrompt,
    });
  }

  return {
    ...resultat,
    depuisCache: false,
    limiteAtteinte: false,
  };
}
