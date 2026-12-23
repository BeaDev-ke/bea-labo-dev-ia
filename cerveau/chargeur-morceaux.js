// ============================================================================
// ANDREA — Chargeur parallèle côté navigateur (avec mise en cache locale & SHA-256)
// Emplacement dans le dépôt GitHub : cerveau/chargeur-morceaux.js
// ============================================================================

const NOM_CACHE_LOCAL = 'andrea-ressources-v1';

/**
 * Calcule l'empreinte SHA-256 hexadécimale d'un ArrayBuffer pour vérifier l'intégrité.
 */
async function verifierIntegriteSha256(buffer, sha256Attendu) {
  const attendu = String(sha256Attendu || '').trim().toLowerCase();
  if (!attendu) return true; // Ignore tant que les empreintes ne sont pas renseignées dans routeur.js
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const calcule = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return calcule === attendu;
}

/**
 * Récupère un élément déjà en cache navigateur ou via le relais préchauffé.
 */
async function recupererElement({ element, relayUrl, token }) {
  const cacheKey = new Request(`https://local.andrea.invalid/item/${encodeURIComponent(element.id)}`);

  if ('caches' in window) {
    try {
      const cache = await caches.open(NOM_CACHE_LOCAL);
      const hit = await cache.match(cacheKey);
      if (hit) {
        return await hit.arrayBuffer();
      }
    } catch {
      // Poursuit sans bloquer
    }
  }

  const resp = await fetch(relayUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      action: 'morceau',
      id: element.id,
    }),
  });

  if (!resp.ok) {
    throw new Error('Impossible de charger la ressource nécessaire.');
  }

  const buffer = await resp.arrayBuffer();
  const valide = await verifierIntegriteSha256(buffer, element.sha256);
  if (!valide) {
    throw new Error('Vérification d’intégrité échouée.');
  }

  if ('caches' in window) {
    try {
      const cache = await caches.open(NOM_CACHE_LOCAL);
      await cache.put(
        cacheKey,
        new Response(buffer.slice(0), {
          headers: { 'Content-Type': 'application/octet-stream' },
        })
      );
    } catch {
      // Espace de stockage plein : garde en mémoire pour la session
    }
  }

  return buffer;
}

/**
 * Télécharge tous les éléments demandés en parallèle (concurrence contrôlée).
 * La progression envoyée à l'interface reste 100% neutre et non technique.
 */
export async function chargerRessourcesEnParallele({
  elements = [],
  relayUrl,
  token,
  concurrence = 4,
  onProgress,
}) {
  if (!Array.isArray(elements) || elements.length === 0) {
    return new ArrayBuffer(0);
  }

  const resultats = new Array(elements.length);
  let termines = 0;
  let indexSuivant = 0;

  async function worker() {
    while (indexSuivant < elements.length) {
      const idx = indexSuivant++;
      const el = elements[idx];
      resultats[idx] = await recupererElement({ element: el, relayUrl, token });
      termines += 1;
      if (typeof onProgress === 'function') {
        onProgress(Math.round((termines / elements.length) * 100));
      }
    }
  }

  const nbWorkers = Math.min(concurrence, elements.length);
  await Promise.all(Array.from({ length: nbWorkers }, () => worker()));

  // Assemblage en mémoire dans l'ordre exact
  const tailleTotale = resultats.reduce((sum, buf) => sum + buf.byteLength, 0);
  const fusion = new Uint8Array(tailleTotale);
  let offset = 0;
  for (const buf of resultats) {
    fusion.set(new Uint8Array(buf), offset);
    offset += buf.byteLength;
  }

  return fusion.buffer;
}

/**
 * Vérifie si une liste d'éléments est déjà présente dans le cache du navigateur.
 */
export async function elementsDejaEnCache(elements = []) {
  if (!('caches' in window) || !elements.length) return false;
  try {
    const cache = await caches.open(NOM_CACHE_LOCAL);
    const checks = await Promise.all(
      elements.map((el) =>
        cache.match(new Request(`https://local.andrea.invalid/item/${encodeURIComponent(el.id)}`))
      )
    );
    return checks.every(Boolean);
  } catch {
    return false;
  }
}
