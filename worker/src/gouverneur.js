// ============================================================================
// ANDREA — Gouverneur : quotas, cache de réponses Supabase & préchauffage
// Emplacement dans le dépôt GitHub : worker/src/gouverneur.js
//
// - Dégradation Groq retirée (plus aucune API externe).
// - Garde les quotas par client (gratuit / pro / ultra), le compteur journalier
//   dans Supabase, et le cache des réponses (cache_reponses).
// - Préchauffage automatique ("faux clients") par priorité : principal d'abord,
//   puis écoute, puis voix. JAMAIS l'image.
// ============================================================================

import { chargerManifest, listerMorceauxAPrechauffer, urlMorceauValide } from './routeur.js';

// Quotas journaliers par statut (vérifiés uniquement côté base Supabase)
const POLITIQUES_QUOTA = {
  gratuit: { limiteJour: 25 },
  pro: { limiteJour: 150 },
  ultra: { limiteJour: 500 },
};

// Quotas journaliers dédiés à la recherche interne gratuite
const POLITIQUES_RECHERCHE = {
  gratuit: { limiteJour: 10 },
  pro: { limiteJour: 60 },
  ultra: { limiteJour: 250 },
};

// Anti-rafale en mémoire par isolat Worker
const FENETRE_RAFALE_MS = 30000;
const MAX_REQ_RAFALE = 16;
const compteurRafale = new Map();
const compteurRechercheSecours = new Map();

function headersServiceRole(env) {
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
}

function baseUrlSupabase(env) {
  return String(env.SUPABASE_URL || '').replace(/\/+$/, '');
}

export function verifierAntiRafale(userId) {
  const now = Date.now();
  const etat = compteurRafale.get(userId);
  if (!etat || now - etat.debut > FENETRE_RAFALE_MS) {
    compteurRafale.set(userId, { debut: now, count: 1 });
    if (compteurRafale.size > 2000) {
      for (const [k, v] of compteurRafale) {
        if (now - v.debut > FENETRE_RAFALE_MS) compteurRafale.delete(k);
      }
    }
    return true;
  }
  if (etat.count >= MAX_REQ_RAFALE) return false;
  etat.count += 1;
  return true;
}

export async function chargerProfilClient(env, userId) {
  const url = baseUrlSupabase(env);
  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { statut: 'gratuit', personnalisation: {} };
  }
  try {
    const resp = await fetch(
      `${url}/rest/v1/profils?id=eq.${encodeURIComponent(userId)}&select=statut,personnalisation&limit=1`,
      { method: 'GET', headers: headersServiceRole(env) }
    );
    if (!resp.ok) return { statut: 'gratuit', personnalisation: {} };
    const rows = await resp.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return { statut: 'gratuit', personnalisation: {} };
    return {
      statut: row.statut === 'ultra' || row.statut === 'pro' ? row.statut : 'gratuit',
      personnalisation: row.personnalisation && typeof row.personnalisation === 'object' ? row.personnalisation : {},
    };
  } catch {
    return { statut: 'gratuit', personnalisation: {} };
  }
}

export async function verifierEtConsommerQuota(env, userId, statut, niveauInterne) {
  const policy = POLITIQUES_QUOTA[statut] || POLITIQUES_QUOTA.gratuit;
  const dateJour = new Date().toISOString().slice(0, 10);
  const url = baseUrlSupabase(env);

  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { autorise: false, requetesJour: policy.limiteJour, limite: policy.limiteJour };
  }
  try {
    const resp = await fetch(`${url}/rest/v1/rpc/incrementer_quota`, {
      method: 'POST',
      headers: headersServiceRole(env),
      body: JSON.stringify({
        p_user_id: userId,
        p_date: dateJour,
        p_limite: policy.limiteJour,
        p_niveau: String(niveauInterne || '').slice(0, 80),
      }),
    });
    if (!resp.ok) {
      return { autorise: false, requetesJour: policy.limiteJour, limite: policy.limiteJour };
    }
    const rows = await resp.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    return {
      autorise: Boolean(row?.autorise),
      requetesJour: Number(row?.nombre_requetes || 0),
      limite: Number(row?.limite || policy.limiteJour),
    };
  } catch {
    return { autorise: false, requetesJour: policy.limiteJour, limite: policy.limiteJour };
  }
}

/**
 * Calcule l'empreinte SHA-256 hexadécimale pour le cache des réponses Supabase.
 */
export async function calculerEmpreinteCache(cleTexte) {
  const data = new TextEncoder().encode(String(cleTexte || '').trim().toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function lireCacheReponse(env, empreinte) {
  const url = baseUrlSupabase(env);
  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY || !/^[a-f0-9]{64}$/.test(empreinte)) return null;
  try {
    const resp = await fetch(
      `${url}/rest/v1/cache_reponses?empreinte=eq.${empreinte}&select=reponse&limit=1`,
      { method: 'GET', headers: headersServiceRole(env) }
    );
    if (!resp.ok) return null;
    const rows = await resp.json();
    return Array.isArray(rows) && rows[0]?.reponse ? String(rows[0].reponse) : null;
  } catch {
    return null;
  }
}

export async function verifierEtConsommerQuotaRecherche(env, userId, statut) {
  const policy = POLITIQUES_RECHERCHE[statut] || POLITIQUES_RECHERCHE.gratuit;
  const dateJour = new Date().toISOString().slice(0, 10);
  const url = baseUrlSupabase(env);

  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { autorise: false, recherchesJour: policy.limiteJour, limite: policy.limiteJour };
  }

  try {
    const resp = await fetch(`${url}/rest/v1/rpc/incrementer_quota_recherche`, {
      method: 'POST',
      headers: headersServiceRole(env),
      body: JSON.stringify({
        p_user_id: userId,
        p_date: dateJour,
        p_limite: policy.limiteJour,
      }),
    });

    if (resp.ok) {
      const rows = await resp.json();
      const row = Array.isArray(rows) ? rows[0] : rows;
      return {
        autorise: Boolean(row?.autorise),
        recherchesJour: Number(row?.nombre_recherches || 0),
        limite: Number(row?.limite || policy.limiteJour),
      };
    }

    // Repli transitoire tant que la migration SQL additive n'a pas encore été exécutée
    const errText = await resp.text().catch(() => '');
    if (resp.status === 404 || errText.includes('PGRST202') || errText.includes('incrementer_quota_recherche')) {
      const cle = `${userId}:${dateJour}`;
      const actuel = compteurRechercheSecours.get(cle) || 0;
      if (actuel >= policy.limiteJour) {
        return { autorise: false, recherchesJour: actuel, limite: policy.limiteJour };
      }
      compteurRechercheSecours.set(cle, actuel + 1);
      if (compteurRechercheSecours.size > 4000) {
        for (const k of compteurRechercheSecours.keys()) {
          if (!k.endsWith(`:${dateJour}`)) compteurRechercheSecours.delete(k);
        }
      }
      return { autorise: true, recherchesJour: actuel + 1, limite: policy.limiteJour };
    }

    return { autorise: false, recherchesJour: policy.limiteJour, limite: policy.limiteJour };
  } catch {
    return { autorise: false, recherchesJour: policy.limiteJour, limite: policy.limiteJour };
  }
}

export async function lireCacheRecherche(env, empreinte, ttlSecondes = 900) {
  const url = baseUrlSupabase(env);
  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY || !/^[a-f0-9]{64}$/.test(empreinte)) return null;
  try {
    const resp = await fetch(
      `${url}/rest/v1/cache_reponses?empreinte=eq.${empreinte}&select=reponse,date&limit=1`,
      { method: 'GET', headers: headersServiceRole(env) }
    );
    if (!resp.ok) return null;
    const rows = await resp.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row?.reponse || !row?.date) return null;

    const ageSec = (Date.now() - Date.parse(row.date)) / 1000;
    if (!Number.isFinite(ageSec) || ageSec < 0 || ageSec >= ttlSecondes) {
      return null;
    }

    const parsed = JSON.parse(String(row.reponse));
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sources)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function ecrireCacheRecherche(env, empreinte, payloadObj) {
  const url = baseUrlSupabase(env);
  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY || !/^[a-f0-9]{64}$/.test(empreinte) || !payloadObj) {
    return false;
  }
  try {
    const serialise = JSON.stringify(payloadObj);
    if (!serialise || serialise.length > 16000) return false;

    const resp = await fetch(`${url}/rest/v1/cache_reponses`, {
      method: 'POST',
      headers: {
        ...headersServiceRole(env),
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        empreinte,
        reponse: serialise,
        date: new Date().toISOString(),
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function ecrireCacheReponse(env, empreinte, reponse) {
  const url = baseUrlSupabase(env);
  const propre = String(reponse || '').trim().slice(0, 8000);
  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY || !/^[a-f0-9]{64}$/.test(empreinte) || !propre) {
    return false;
  }
  try {
    const resp = await fetch(`${url}/rest/v1/cache_reponses`, {
      method: 'POST',
      headers: {
        ...headersServiceRole(env),
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        empreinte,
        reponse: propre,
        date: new Date().toISOString(),
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

/**
 * PRÉCHAUFFAGE AUTOMATIQUE ("faux clients").
 * Déclenché périodiquement par le Cron Cloudflare : demande chaque morceau
 * de manifest.json (principal → écoute → voix, JAMAIS l'image) et le garde
 * au chaud dans le cache rapide (caches.default).
 */
export async function prechaufferMorceaux(env) {
  const manifest = await chargerManifest(env);
  const cache = caches.default;
  const morceaux = listerMorceauxAPrechauffer(manifest);

  // Par vagues contrôlées pour respecter l'ordre de priorité et les limites Worker
  const TAILLE_VAGUE = 6;
  for (let i = 0; i < morceaux.length; i += TAILLE_VAGUE) {
    const vague = morceaux.slice(i, i + TAILLE_VAGUE);
    await Promise.allSettled(
      vague.map(async (morceau) => {
        if (!urlMorceauValide(morceau.url)) return;
        const cacheKey = new Request(morceau.url, { method: 'GET' });
        const dejaChaud = await cache.match(cacheKey);
        if (dejaChaud) return;

        const resp = await fetch(morceau.url, {
          method: 'GET',
          headers: { 'User-Agent': 'AndreaWarmup/2.0' },
        });
        if (!resp.ok) return;

        const headers = new Headers(resp.headers);
        headers.set('Cache-Control', 'public, max-age=86400, s-maxage=86400');
        await cache.put(cacheKey, new Response(resp.body, { status: 200, headers }));
      })
    );
  }
}

/**
 * Sert un morceau précis depuis le cache chaud (avec repli GitHub Releases si froid).
 * Utilisé uniquement après vérification de la session Supabase et de l'origine.
 */
export async function lireMorceauChaud(morceau) {
  if (!morceau?.url || !urlMorceauValide(morceau.url)) return null;

  const cache = caches.default;
  const cacheKey = new Request(morceau.url, { method: 'GET' });
  let resp = await cache.match(cacheKey);

  if (!resp) {
    const fetchRes = await fetch(morceau.url, {
      method: 'GET',
      headers: { 'User-Agent': 'AndreaFetch/2.0' },
    });
    if (!fetchRes.ok) return null;

    const headers = new Headers(fetchRes.headers);
    headers.set('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    await cache.put(cacheKey, new Response(fetchRes.clone().body, { status: 200, headers }));
    resp = fetchRes;
  }

  return resp;
}
