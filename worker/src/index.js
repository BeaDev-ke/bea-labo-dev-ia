// ============================================================================
// ANDREA — Relais Cloudflare Worker caché (aucun HTML, aucune interface)
// Emplacement dans le dépôt GitHub : worker/src/index.js
//
// - GET / HEAD / PUT / DELETE / PATCH : strictement 403 Accès refusé.
// - POST : origine exacte autorisée + jeton de session Supabase valide (sinon 401).
// - scheduled (Cron) : préchauffage automatique des morceaux GitHub Releases.
// - Aucun appel à Groq, aucun appel à Hugging Face.
// ============================================================================

import {
  analyserDomaine,
  chargerManifest,
  construirePlanPrechargement,
  preparerRechercheSiNecessaire,
  selectionnerMorceaux,
  trouverMorceauParId,
} from './routeur.js';
import {
  chargerProfilClient,
  verifierEtConsommerQuota,
  verifierEtConsommerQuotaRecherche,
  verifierAntiRafale,
  calculerEmpreinteCache,
  lireCacheReponse,
  ecrireCacheReponse,
  lireCacheRecherche,
  ecrireCacheRecherche,
  prechaufferMorceaux,
  lireMorceauChaud,
} from './gouverneur.js';
import {
  normaliserLangue,
  obtenirInstructionsSysteme,
  genererQuestionsPersonnalisationAccompagnement,
  genererSchemaAccompagnement,
  adapterInterfaceSelonSuivi,
} from './cerveau.js';
import {
  analyserSecuriteEntree,
  filtrerSortieAndrea,
} from './securite.js';

const MAX_BODY_BYTES = 32768;

function originesAutorisees(env) {
  return String(env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function construireCors(origin, allowedList) {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  if (!cleanOrigin || !allowedList.includes(cleanOrigin)) return null;
  return {
    'Access-Control-Allow-Origin': cleanOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

function jsonReponse(payload, status, corsHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...corsHeaders,
    },
  });
}

async function verifierSessionSupabase(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const jwt = authHeader.slice(7).trim();
  if (jwt.length < 20 || jwt.length > 4096) return null;

  const supabaseUrl = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const supabaseAnonKey = String(env.SUPABASE_ANON_KEY || '').trim();
  if (!supabaseUrl || !supabaseAnonKey) return null;

  try {
    const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${jwt}`,
        apikey: supabaseAnonKey,
      },
    });
    if (!resp.ok) return null;
    const user = await resp.json();
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

export default {
  // Préchauffage automatique ("faux clients") déclenché à intervalle régulier
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(prechaufferMorceaux(env));
  },

  async fetch(request, env) {
    const allowedList = originesAutorisees(env);
    const origin = request.headers.get('Origin') || '';
    const corsHeaders = construireCors(origin, allowedList);

    if (request.method === 'OPTIONS') {
      if (!corsHeaders) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Accès direct navigateur (GET, etc.) : refusé net, aucun HTML
    if (request.method !== 'POST') {
      return jsonReponse({ error: 'Accès refusé.' }, 403);
    }

    // Origine exacte obligatoire
    if (!corsHeaders) {
      return jsonReponse({ error: 'Origine non autorisée.' }, 403);
    }

    // Client connecté vérifié dans Supabase obligatoire
    const user = await verifierSessionSupabase(request, env);
    if (!user) {
      return jsonReponse({ error: 'Session invalide ou expirée.' }, 401, corsHeaders);
    }

    if (!verifierAntiRafale(user.id)) {
      return jsonReponse({ error: 'Merci de patienter un instant.' }, 429, corsHeaders);
    }

    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch {
      return jsonReponse({ error: 'Requête illisible.' }, 400, corsHeaders);
    }
    if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
      return jsonReponse({ error: 'Requête trop volumineuse.' }, 413, corsHeaders);
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonReponse({ error: 'Contenu invalide.' }, 400, corsHeaders);
    }

    const action = typeof payload.action === 'string' ? payload.action : 'planifier';
    const message = typeof payload.message === 'string' ? payload.message.trim().slice(0, 6000) : '';
    const capacites = payload.capacites && typeof payload.capacites === 'object' ? payload.capacites : {};
    const manifest = await chargerManifest(env);

    // 1. Plan de préchargement silencieux (principal → écoute → voix, jamais image)
    if (action === 'plan_prechargement') {
      const planPreload = construirePlanPrechargement(manifest, capacites);
      return jsonReponse({ ok: true, preload: planPreload }, 200, corsHeaders);
    }

    // 2. Récupération sécurisée d'un morceau déjà préchauffé (liste blanche manifest.json)
    if (action === 'morceau') {
      const morceau = trouverMorceauParId(manifest, payload.id);
      if (!morceau) {
        return jsonReponse({ error: 'Ressource introuvable.' }, 404, corsHeaders);
      }
      const respChaude = await lireMorceauChaud(morceau);
      if (!respChaude) {
        return jsonReponse({ error: 'Ressource temporairement indisponible.' }, 503, corsHeaders);
      }
      const headers = new Headers(corsHeaders);
      headers.set('Content-Type', 'application/octet-stream');
      headers.set('Cache-Control', 'private, max-age=86400');
      headers.set('X-Content-Type-Options', 'nosniff');
      return new Response(respChaude.body, { status: 200, headers });
    }

    // 3. Chargement profil réel & vérification quota dans Supabase
    const profil = await chargerProfilClient(env, user.id);
    const personnalisation = profil.personnalisation || {};
    const langue = normaliserLangue(payload.language || personnalisation.language || 'fr');
    const domaine = analyserDomaine({
      action,
      message,
      aImageJointe: Boolean(payload.aImageJointe),
    });

    // Mise en cache des réponses générées côté client (écriture silencieuse + filtrage)
    if (action === 'cache_ecrire' && message && typeof payload.reponse === 'string') {
      const secMsg = analyserSecuriteEntree(message, langue);
      const secRep = analyserSecuriteEntree(payload.reponse, langue);
      const reponsePropre = filtrerSortieAndrea(payload.reponse);
      if (secMsg.doitNePasMettreEnCache || secRep.doitNePasMettreEnCache || !secMsg.autorise || !secRep.autorise || !reponsePropre) {
        return jsonReponse({ ok: true, cacheIgnore: true }, 200, corsHeaders);
      }
      const empreinte = await calculerEmpreinteCache(`${langue}|${domaine}|${message}`);
      await ecrireCacheReponse(env, empreinte, reponsePropre);
      return jsonReponse({ ok: true }, 200, corsHeaders);
    }

    // Garde-fou de sécurité avant recherche, cache ou planification
    const securite = message ? analyserSecuriteEntree(message, langue) : null;
    if (securite && !securite.autorise) {
      return jsonReponse(
        {
          ok: true,
          cacheReponse: null,
          recherche: null,
          plan: null,
          securite: {
            bloque: true,
            categorie: securite.categorie,
            message: securite.reponseHumaine,
            contactsAide: securite.contactsAide,
          },
        },
        200,
        corsHeaders
      );
    }

    const controleQuota = await verifierEtConsommerQuota(env, user.id, profil.statut, domaine);
    if (!controleQuota.autorise) {
      return jsonReponse(
        {
          ok: false,
          error: 'Votre espace a atteint sa limite quotidienne. Revenez demain pour continuer.',
        },
        429,
        corsHeaders
      );
    }

    // 4. Accompagnement : analyse, génération et adaptation dynamique
    if (action === 'accompagnement_analyser') {
      const analyse = genererQuestionsPersonnalisationAccompagnement(message);
      return jsonReponse({ ok: true, ...analyse }, 200, corsHeaders);
    }

    if (action === 'accompagnement_generer') {
      const reponses = payload.reponses && typeof payload.reponses === 'object' ? payload.reponses : {};
      const schema = genererSchemaAccompagnement({
        but: message,
        personnalisation,
        reponses,
        serieJours: Number(payload.serieJours || 0),
        derniersEchecs: Number(payload.derniersEchecs || 0),
      });
      return jsonReponse({ ok: true, interfaceGeneree: schema }, 200, corsHeaders);
    }

    if (action === 'accompagnement_adapter') {
      const reponses = payload.reponses && typeof payload.reponses === 'object' ? payload.reponses : {};
      const schema = adapterInterfaceSelonSuivi({
        but: message,
        personnalisation,
        reponses,
        actionsValidees: Array.isArray(payload.actionsValidees) ? payload.actionsValidees : [],
        serieJours: Number(payload.serieJours || 0),
        derniereValidation: payload.derniereValidation || null,
      });
      return jsonReponse({ ok: true, interfaceGeneree: schema }, 200, corsHeaders);
    }

    // 5. Décision automatique de recherche gratuite (sans clé API) avant réponse
    let recherche = null;
    if (
      message &&
      !payload.aImageJointe &&
      !securite?.sensiblePii &&
      (action === 'planifier' || action === 'search')
    ) {
      recherche = await preparerRechercheSiNecessaire({
        message,
        action,
        langue,
        userId: user.id,
        statut: profil.statut,
        env,
        gouverneur: {
          calculerEmpreinteCache,
          lireCacheRecherche,
          ecrireCacheRecherche,
          verifierEtConsommerQuotaRecherche,
        },
      });
    }

    // 6. Lecture cache de réponse existante (uniquement hors recherche et hors données sensibles)
    let reponseEnCache = null;
    const horsRecherche =
      action !== 'search' &&
      !recherche?.effectuee &&
      !recherche?.limiteAtteinte &&
      !securite?.doitNePasMettreEnCache;
    if (
      horsRecherche &&
      message &&
      !payload.aImageJointe &&
      (domaine === 'simple' || domaine === 'raisonnement' || domaine === 'code')
    ) {
      const empreinte = await calculerEmpreinteCache(`${langue}|${domaine}|${message}`);
      reponseEnCache = await lireCacheReponse(env, empreinte);
    }

    // 7. Planification par croisement des 2 hiérarchies (aucun calcul de réponse ici)
    const selection = selectionnerMorceaux(domaine, manifest, capacites);
    const instructionsBase = obtenirInstructionsSysteme({ personnalisation, langue, domaine });
    const instructions = securite?.notePrudence
      ? `${instructionsBase}\n\n${securite.notePrudence}`
      : instructionsBase;

    return jsonReponse(
      {
        ok: true,
        cacheReponse: reponseEnCache,
        securite: securite
          ? {
              bloque: false,
              categorie: securite.categorie,
              avertissementPii: securite.avertissementPii || null,
              doitNePasMettreEnCache: Boolean(securite.doitNePasMettreEnCache),
            }
          : null,
        recherche: recherche
          ? {
              effectuee: Boolean(recherche.effectuee),
              aucunResultatUtile: Boolean(recherche.aucunResultatUtile),
              limiteAtteinte: Boolean(recherche.limiteAtteinte),
              sources: Array.isArray(recherche.sources) ? recherche.sources : [],
              passages: Array.isArray(recherche.passages) ? recherche.passages : [],
              contextePrompt: String(recherche.contextePrompt || ''),
            }
          : null,
        plan: {
          domaine: selection.domaine,
          autorise: selection.autorise,
          raisonHumaine: selection.raisonHumaine || null,
          modeleId: selection.modeleChoisi || null,
          fallbackModeles: selection.fallbackModeles || [],
          elements: selection.morceaux,
          instructions,
        },
      },
      200,
      corsHeaders
    );
  },
};
