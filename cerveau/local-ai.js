// ============================================================================
// ANDREA — Moteur IA 100% autonome côté navigateur (téléchargeable & mis en cache)
// Indépendant de tout service API externe de génération de texte ou d'image.
// Emplacement dans le dépôt GitHub : cerveau/local-ai.js
// ============================================================================

const LANGUES = {
  fr: 'français',
  en: 'anglais',
  es: 'espagnol',
  de: 'allemand',
  pt: 'portugais',
  it: 'italien',
};

const PROFILS = {
  createur: 'créateur de contenu',
  developpeur: 'développeur',
  independant: 'indépendant',
  entreprise: 'entrepreneur / PME',
  etudiant: 'étudiant',
  autre: 'projet varié',
};

const STYLES = {
  expert: 'rigoureux, stratégique et structuré',
  bienveillant: 'bienveillant, pédagogue et motivant',
  synthetique: 'synthétique, direct et concis',
  challengeur: 'challengeur et socratique',
};

// Identifiants techniques internes (jamais affichés dans l'interface client)
const MODELE_WEBGPU_PRINCIPAL = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
const MODELE_WEBGPU_LEGER = 'Llama-3.2-1B-Instruct-q4f32_1-MLC';

let engineInstance = null;
let engineLoadingPromise = null;
let engineReady = false;

export function webGpuDisponible() {
  return typeof navigator !== 'undefined' && Boolean(navigator.gpu);
}

export function estMoteurLocalPret() {
  return engineReady && Boolean(engineInstance);
}

/**
 * Initialise et télécharge le moteur IA local dans le cache du navigateur.
 * Aucune clé API requise ; les progrès sont transmis sous forme neutre (%).
 */
export async function initialiserMoteurLocal(onProgress) {
  if (engineReady && engineInstance) {
    return engineInstance;
  }
  if (engineLoadingPromise) {
    return engineLoadingPromise;
  }
  if (!webGpuDisponible()) {
    return null;
  }

  engineLoadingPromise = (async () => {
    const notifier = (pct, message) => {
      if (typeof onProgress === 'function') {
        onProgress({ pct: Math.max(0, Math.min(100, Math.round(pct))), message });
      }
    };

    try {
      notifier(5, 'Préparation du moteur local Andrea…');
      const webllm = await import('https://esm.run/@mlc-ai/web-llm');
      const candidats = [MODELE_WEBGPU_PRINCIPAL, MODELE_WEBGPU_LEGER];

      for (const id of candidats) {
        try {
          const instance = await webllm.CreateMLCEngine(id, {
            initProgressCallback: (report) => {
              const p = typeof report?.progress === 'number' ? report.progress * 100 : 15;
              const etape =
                p < 20
                  ? 'Connexion et préparation des composants…'
                  : p < 85
                  ? `Téléchargement du moteur local… ${Math.round(p)}%`
                  : 'Finalisation sur votre appareil…';
              notifier(p, etape);
            },
          });
          engineInstance = instance;
          engineReady = true;
          notifier(100, 'Moteur local Andrea prêt sur votre appareil.');
          return engineInstance;
        } catch {
          continue;
        }
      }
    } catch {
      // Bascule silencieuse sur le moteur intégré léger
    } finally {
      engineLoadingPromise = null;
    }
    return null;
  })();

  return engineLoadingPromise;
}

function construireInstructionSysteme(personnalisation = {}, langue = 'fr', mode = 'chat') {
  const nom = String(personnalisation.displayName || '').trim().slice(0, 40);
  const profil = PROFILS[personnalisation.profile] || PROFILS.autre;
  const style = STYLES[personnalisation.tone] || STYLES.expert;
  const objectif = String(personnalisation.objective || '').trim().slice(0, 200);
  const libLang = LANGUES[langue] || 'français';

  const lignes = [
    `Tu es Andrea, une intelligence stratégique et créative fonctionnant directement sur l'appareil de l'utilisateur.`,
    `Réponds toujours en ${libLang}.`,
    `Style de réponse : ${style}.`,
    `Contexte utilisateur : ${profil}.`,
    nom ? `Adresse-toi naturellement à ${nom}.` : '',
    objectif ? `Objectif principal : ${objectif}.` : '',
    `Règle : n'invente jamais de blocage artificiel. Si l'utilisateur exprime un doute, une hésitation ou un blocage, aide-le à repérer le biais cognitif en jeu et propose une première micro-action concrète.`,
    `Ne mentionne jamais de nom technique de modèle ni de service tiers.`,
  ];

  if (mode === 'video_plan') {
    lignes.push(
      `Retourne uniquement un objet JSON valide sans texte autour : {"title":"Titre court","aspectRatio":"9:16","scenes":[{"duration":2.4,"headline":"Titre max 40 car.","subline":"Appui max 68 car.","transition":"fade|slide|zoom_in|white_flash"}]}`
    );
  }

  return lignes.filter(Boolean).join('\n');
}

function nettoyerSortie(texte) {
  return String(texte || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/\b(groq|hugging\s*face|huggingface|cloudflare|qwen[\w.-]*|llama[\w.-]*|deepseek[\w.-]*|mistral[\w.-]*|gpt[\w.-]*|openai|gemini|claude|z-image[\w.-]*|flux[\w.-]*|sdxl[\w.-]*|smollm[\w.-]*)\b/gi, 'Andrea')
    .trim();
}

function reponseLocaleFallback({ message, personnalisation = {}, mode = 'chat' }) {
  const nom = String(personnalisation.displayName || '').trim();
  const salut = nom ? `${nom}, ` : '';
  const texte = String(message || '').trim();

  if (mode === 'video_plan') {
    const mots = texte.split(/\s+/).filter(Boolean);
    const titre = mots.slice(0, 5).join(' ') || 'Vidéo Andrea';
    return {
      title: titre,
      aspectRatio: '9:16',
      scenes: [
        {
          duration: 2.2,
          headline: titre.slice(0, 38),
          subline: 'Ce que presque personne ne remarque dès le départ.',
          transition: 'zoom_in',
        },
        {
          duration: 2.5,
          headline: 'Le point décisif',
          subline: 'Une seule idée claire vaut mieux que dix détails dispersés.',
          transition: 'slide',
        },
        {
          duration: 2.4,
          headline: 'Passez à l’action',
          subline: 'Appliquez cette méthode dès aujourd’hui et observez le résultat.',
          transition: 'fade',
        },
      ],
    };
  }

  return (
    `${salut}j’ai bien analysé « ${texte.slice(0, 90)} ».\n\n` +
    `Pour avancer efficacement sans vous disperser, commencez par isoler le résultat exact recherché, éliminez une friction inutile dès maintenant, puis validez une première version simple sur le terrain.\n\n` +
    `Si vous souhaitez des réponses encore plus riches hors connexion, cliquez sur « Télécharger le moteur local » dans la barre supérieure pour installer Andrea directement sur votre appareil.`
  );
}

/**
 * Génère une réponse texte localement dans le navigateur.
 */
export async function genererReponseLocale({
  message,
  history = [],
  personnalisation = {},
  langue = 'fr',
  onProgress,
}) {
  if (!estMoteurLocalPret() && webGpuDisponible() && onProgress) {
    await initialiserMoteurLocal(onProgress);
  }

  if (estMoteurLocalPret()) {
    try {
      const systemContent = construireInstructionSysteme(personnalisation, langue, 'chat');
      const messages = [
        { role: 'system', content: systemContent },
        ...history.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content || '').slice(0, 2000),
        })),
        { role: 'user', content: String(message || '').slice(0, 3000) },
      ];
      const completion = await engineInstance.chat.completions.create({
        messages,
        temperature: 0.65,
        max_tokens: 700,
      });
      const raw = completion?.choices?.[0]?.message?.content || '';
      const clean = nettoyerSortie(raw);
      if (clean) return { reply: clean, mode: 'local-neural' };
    } catch {
      // Fallback léger instantané
    }
  }

  return {
    reply: reponseLocaleFallback({ message, personnalisation, mode: 'chat' }),
    mode: 'local-lite',
  };
}

/**
 * Planifie un montage vidéo Cinetic v3 localement.
 */
export async function genererPlanVideoLocal({
  message,
  aspectRatio = '9:16',
  templateId = 'hook_3sec_viral_ultra',
  personnalisation = {},
  langue = 'fr',
}) {
  if (estMoteurLocalPret()) {
    try {
      const systemContent = construireInstructionSysteme(personnalisation, langue, 'video_plan');
      const completion = await engineInstance.chat.completions.create({
        messages: [
          { role: 'system', content: systemContent },
          { role: 'user', content: String(message || '').slice(0, 800) },
        ],
        temperature: 0.5,
        max_tokens: 600,
      });
      const raw = completion?.choices?.[0]?.message?.content || '';
      const first = raw.indexOf('{');
      const last = raw.lastIndexOf('}');
      if (first >= 0 && last > first) {
        const parsed = JSON.parse(raw.slice(first, last + 1));
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
          return { ...parsed, aspectRatio, templateId };
        }
      }
    } catch {
      // Fallback structuré instantané
    }
  }

  const base = reponseLocaleFallback({ message, personnalisation, mode: 'video_plan' });
  return { ...base, aspectRatio, templateId };
}

/**
 * Recherche web publique directe côté navigateur (CORS activé, aucune clé API).
 */
export async function rechercherWebLocal(query, langue = 'fr') {
  const clean = String(query || '').trim().slice(0, 280);
  if (!clean) return { sources: [], reply: 'Saisissez un sujet de recherche.' };
  const lang = ['fr', 'en', 'es', 'de', 'pt', 'it'].includes(langue) ? langue : 'fr';
  const sources = [];

  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&origin=*&srsearch=${encodeURIComponent(
      clean
    )}&srlimit=4&format=json&utf8=1`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      for (const item of data?.query?.search || []) {
        const title = String(item.title || '').trim();
        const snippet = String(item.snippet || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (title && snippet) {
          sources.push({
            title,
            url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
            snippet,
          });
        }
      }
    }
  } catch {
    // Hors connexion ou bloqué
  }

  if (sources.length === 0) {
    return {
      sources: [],
      reply: `Aucun résultat direct trouvé pour « ${clean} ». Précisez votre question ou vérifiez votre connexion.`,
    };
  }

  const contexte = sources.map((s, i) => `[${i + 1}] ${s.title} : ${s.snippet}`).join('\n');
  if (estMoteurLocalPret()) {
    try {
      const res = await genererReponseLocale({
        message: `Synthétise de façon factuelle et concise avec les repères [1], [2]... sans inventer de faits :\n${contexte}\n\nQuestion : ${clean}`,
        langue: lang,
      });
      return { sources, reply: res.reply };
    } catch {
      // Continue vers synthèse directe
    }
  }

  const reply = sources.map((s, i) => `• [${i + 1}] ${s.title} — ${s.snippet}`).join('\n\n');
  return { sources, reply };
}

/**
 * Synthèse visuelle HD locale sur Canvas (palette Vinted + formes procédurales riches).
 */
export function genererVisuelLocal({ prompt, width = 1024, height = 1024, style = '' }) {
  const w = Math.max(256, Math.min(1536, Math.round(Number(width) || 1024)));
  const h = Math.max(256, Math.min(1536, Math.round(Number(height) || 1024)));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Graine déterministe depuis le texte saisi
  let seed = 2166136261;
  const input = `${prompt}|${style}`;
  for (let i = 0; i < input.length; i++) {
    seed ^= input.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const rand = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507);
    seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
    return ((seed ^ (seed >>> 16)) >>> 0) / 4294967296;
  };

  const estClair = /épuré|minimal|clair|illustration/i.test(style);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (estClair) {
    bg.addColorStop(0, '#F5F6F7');
    bg.addColorStop(1, '#DCEEEF');
  } else {
    bg.addColorStop(0, '#0E1719');
    bg.addColorStop(0.55, '#0F3338');
    bg.addColorStop(1, '#081113');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Nappes lumineuses organiques
  const teintes = estClair ? ['#2563EB', '#3B82F6', '#DBEAFE'] : ['#2563EB', '#60A5FA', '#93C5FD'];
  for (let i = 0; i < 6; i++) {
    const cx = rand() * w;
    const cy = rand() * h * 0.85;
    const r = (0.2 + rand() * 0.4) * Math.min(w, h);
    const halo = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    halo.addColorStop(0, teintes[i % teintes.length] + (estClair ? '44' : '55'));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
  }

  // Géométrie éditoriale équilibrée
  ctx.save();
  ctx.strokeStyle = estClair ? 'rgba(37, 99, 235,0.22)' : 'rgba(122,216,223,0.22)';
  ctx.lineWidth = Math.max(2, w * 0.0025);
  for (let i = 0; i < 5; i++) {
    const r = (0.14 + i * 0.08) * Math.min(w, h);
    ctx.beginPath();
    ctx.arc(w * (0.45 + (rand() - 0.5) * 0.14), h * 0.42, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Grain subtil cinéma
  ctx.fillStyle = estClair ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Cartouche éditorial propre en bas
  const pad = Math.round(w * 0.07);
  const boxH = Math.round(h * 0.22);
  const boxY = h - boxH - pad;
  ctx.fillStyle = estClair ? 'rgba(255,255,255,0.88)' : 'rgba(15,24,27,0.82)';
  ctx.strokeStyle = estClair ? 'rgba(37, 99, 235,0.35)' : 'rgba(96, 165, 250,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, boxY, w - pad * 2, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = estClair ? '#2563EB' : '#60A5FA';
  ctx.font = `800 ${Math.round(w * 0.022)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText('ANDREA STUDIO', pad + 32, boxY + Math.round(boxH * 0.34));

  ctx.fillStyle = estClair ? '#111819' : '#F4F7F7';
  const fontSize = Math.round(w * 0.032);
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  const words = String(prompt || 'Visuel créatif').trim().split(/\s+/);
  let line1 = '';
  let line2 = '';
  for (const word of words) {
    if ((line1 + ' ' + word).trim().length <= 36) line1 = (line1 + ' ' + word).trim();
    else if ((line2 + ' ' + word).trim().length <= 36) line2 = (line2 + ' ' + word).trim();
  }
  ctx.fillText(line1, pad + 32, boxY + Math.round(boxH * 0.62));
  if (line2) ctx.fillText(line2, pad + 32, boxY + Math.round(boxH * 0.84));

  return canvas.toDataURL('image/png');
}
