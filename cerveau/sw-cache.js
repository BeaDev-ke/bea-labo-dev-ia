// ============================================================================
// ANDREA — Service Worker bonus pour la mise en cache en arrière-plan
// Emplacement dans le dépôt GitHub : cerveau/sw-cache.js
//
// Optionnel : permet aux visiteurs du site public de conserver discrètement
// les ressources statiques en arrière-plan. Le système fonctionne aussi sans eux
// grâce au préchauffage automatique du relais.
// ============================================================================

const NOM_CACHE = 'andrea-ressources-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'PRECHARGER' || !Array.isArray(data.urls)) return;

  event.waitUntil(
    (async () => {
      const cache = await caches.open(NOM_CACHE);
      await Promise.allSettled(
        data.urls.slice(0, 6).map(async (rawUrl) => {
          try {
            const url = new URL(String(rawUrl));
            if (url.protocol !== 'https:') return;
            const req = new Request(url.toString(), { mode: 'cors' });
            const existing = await cache.match(req);
            if (existing) return;
            const res = await fetch(req);
            if (res.ok) await cache.put(req, res);
          } catch {
            // Silencieux en arrière-plan
          }
        })
      );
    })()
  );
});
