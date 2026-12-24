// ============================================================================
// ANDREA — Métamoteur de recherche interne gratuit & sans clé (inspiré de Vane)
// Emplacement dans le dépôt GitHub : worker/src/recherche.js
//
// - Zéro clé API, zéro compte, zéro serveur, zéro Docker.
// - Décision automatique : cherche uniquement si la question dépend de faits
//   récents, actualités, prix, horaires, résultats, météo, lois, produits,
//   personnes ou entreprises (en cas de doute sur l'actualité -> cherche).
// - Sources gratuites sans clé interrogées depuis le Worker uniquement :
//   1. DuckDuckGo HTML (html.duckduckgo.com/html/) avec repli Lite (kl=fr-fr)
//   2. Bing FR (page simplifiée) avec repli RSS gratuit (Bing News RSS FR &
//      Google News RSS FR) si un contrôle anti-robot bloque la page HTML
//   3. Wikipédia en français (API gratuite sans clé)
//   4. DuckDuckGo Instant Answer API (sans clé)
// - Fusion, dédoublonnage, classement multi-sources + fraîcheur + notoriété,
//   ouverture sécurisée (anti-SSRF) des meilleures pages et extraction légère
//   des passages utiles, dans les limites gratuites de Cloudflare Workers.
// ============================================================================

import { nettoyerPassageWeb } from './securite.js';

const MAX_REQUETES_PAR_QUESTION = 3;
const MAX_PAGES_CLASSEES = 5;
const MAX_PAGES_OUVERTES = 4;
const MAX_PASSAGES_PAR_PAGE = 2;
const MAX_CHARS_PASSAGE = 480;
const MAX_BYTES_PAGE = 180_000;
const TIMEOUT_SOURCE_MS = 3500;
const TIMEOUT_PAGE_MS = 3500;
const BUDGET_APPELS_SORTANTS = 18; // Largement sous la limite Cloudflare de 50

const USER_AGENT_NAV =
  'Mozilla/5.0 (compatible; AndreaMetaSearch/1.0; +https://github.com)';

// Domaines officiels ou reconnus pour le bonus de classement
const DOMAINES_RECONNUS = [
  'service-public.fr',
  'legifrance.gouv.fr',
  'gouv.fr',
  'insee.fr',
  'ameli.fr',
  'meteofrance.com',
  'fr.wikipedia.org',
  'wikipedia.org',
  'lemonde.fr',
  'francetvinfo.fr',
  'franceinfo.fr',
  'lefigaro.fr',
  'liberation.fr',
  'lesechos.fr',
  'ouest-france.fr',
  '20minutes.fr',
  'bfmtv.com',
  'rfi.fr',
  'france24.com',
  'afp.com',
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'europa.eu',
  'who.int',
  'data.gouv.fr',
  'cnil.fr',
];

// Mots vides français pour extraction de mots-clés et pertinence
const MOTS_VIDES = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'l', 'au', 'aux',
  'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car', 'que', 'qui', 'quoi', 'dont',
  'pour', 'par', 'sur', 'sous', 'dans', 'avec', 'sans', 'vers', 'chez', 'en',
  'ce', 'cet', 'cette', 'ces', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son',
  'sa', 'ses', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs', 'est', 'sont',
  'etre', 'être', 'avoir', 'faire', 'plus', 'moins', 'très', 'tres', 'bien',
  'tout', 'tous', 'toute', 'toutes', 'pas', 'ne', 'me', 'te', 'se', 'je', 'tu',
  'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'y', 'a', 'à', 'c', 's',
  'qu', 'j', 'n', 'm', 't', 'peux', 'peut', 'dis', 'moi', 'quel', 'quelle',
  'quels', 'quelles', 'comment', 'combien', 'pourquoi', 'quand', 'est-ce',
  'aujourd', 'hui', 'actuellement', 'savoir', 'connais', 'donne', 'explique',
]);

// ============================================================================
// 1. DÉCISION AUTOMATIQUE : FAUT-IL CHERCHER ?
// ============================================================================

const REGEX_EXCLUSION_CONVERSATION =
  /^(salut|bonjour|bonsoir|hello|hi|coucou|merci|super|ok|d'accord|d’accord|parfait|ça va|comment vas[- ]tu|bonne journée|au revoir)[!.\s?]*$/i;

const REGEX_CALCUL_OU_CODE =
  /^(\s*[\d\s+\-*/().,=^%]+\s*\??\s*$|\s*(écris|ecris|crée|cree|corrige|débogue|debug|explique)\s+(un|une|le|la|mon|ce)\s+(code|script|fonction|composant|algorithme|boucle|requête sql|css|html|regex)\b)/i;

const REGEX_ACTUALITE_OU_VOLATIL =
  /\b(actualit[ée]s?|actu|news|aujourd['’]hui|hier|demain|cette semaine|ce mois|cette ann[ée]e|r[ée]cent|r[ée]cente|r[ée]cents|derni[eè]re?s?|maintenant|en ce moment|en direct|direct|2024|2025|2026|2027|prix|tarif|co[ûu]t|combien co[ûu]te|euro|€|dollar|\$|bourse|action|crypto|bitcoin|taux|inflation|horaire|horaires|ouvert|ferm[ée]|m[ée]t[ée]o|temp[ée]rature|pluie|soleil|score|r[ée]sultat|match|classement|loto|élection|election|loi|d[ée]cret|r[èe]glementation|gouvernement|ministre|pr[ée]sident|nouveau|nouvelle|sortie|date de sortie|version|mise [àa] jour|rappel produit|alerte|gr[eè]ve|trafic|vols?|train|sncf|adresse|num[ée]ro|t[ée]l[ée]phone)\b/i;

const REGEX_ENTITE_OU_VERIFICATION =
  /\b(qui est|qu['’]est[- ]ce que|c['’]est quoi|o[ùu] se trouve|quelle est la capitale|combien|population|pdg|ceo|fondateur|soci[ée]t[ée]|entreprise|marque|produit|film|s[ée]rie|album|concert|événement|evenement|salon|conf[ée]rence|source|v[ée]rifie|statistique|chiffre|étude|etude|recherche)\b/i;

const REGEX_INTEMPOREL =
  /\b(procrastin|habitude|biais cognitif|loi de parkinson|effet zeigarnik|impl[ée]mentation d['’]intention|r[èe]gle des 2 minutes|pomodoro|motivation|organisation|planning|r[ée]vision|routine|sport|sommeil|conjonctif|grammaire|conjugaison|th[ée]or[èe]me de pythagore|multiplication|po[èe]me|histoire de|traduis|traduire|r[ée]sume ce texte|reformule)\b/i;

export function doitRechercher(message, modeForce = 'auto') {
  if (modeForce === 'search') return true;
  if (modeForce === 'image' || modeForce === 'video' || modeForce === 'ecoute' || modeForce === 'voix') {
    return false;
  }

  const txt = String(message || '').trim();
  if (txt.length < 4) return false;
  if (REGEX_EXCLUSION_CONVERSATION.test(txt)) return false;
  if (REGEX_CALCUL_OU_CODE.test(txt)) return false;

  // Indice fort d'information volatile / actuelle -> recherche immédiate
  if (REGEX_ACTUALITE_OU_VOLATIL.test(txt)) return true;

  // Sujet clairement intemporel / coaching / langue -> pas de recherche inutile
  if (REGEX_INTEMPOREL.test(txt) && !/\b(202[4-9]|nouveau|nouvelle|r[ée]cent|actualit[ée]|étude|etude)\b/i.test(txt)) {
    return false;
  }

  // Entité précise ou demande de vérification factuelle -> dans le doute, chercher
  if (REGEX_ENTITE_OU_VERIFICATION.test(txt)) return true;

  // Question avec nom propre probable + point d'interrogation
  const aNomPropreInterne = /\s+[A-ZÀÂÇÉÈÊËÎÏÔÛÙÜŸ][a-zàâçéèêëîïôûùüÿ]{2,}/.test(txt);
  if (aNomPropreInterne && /\?$/.test(txt) && txt.length >= 12) {
    return true;
  }

  return false;
}

export function estQuestionActualite(message) {
  return /\b(actualit[ée]s?|actu|news|aujourd['’]hui|hier|cette semaine|ce mois|r[ée]cent|r[ée]cente|derni[eè]re?s?|maintenant|en ce moment|score|m[ée]t[ée]o|bourse|direct|2025|2026|2027|gr[eè]ve|élection|election|loi|sortie)\b/i.test(
    String(message || '')
  );
}

// ============================================================================
// 2. REFORMULATION EN REQUÊTES COURTES & PRÉCISES (FR + DATE / LIEU)
// ============================================================================

function extraireMotsCles(texte) {
  const propre = String(texte || '')
    .toLowerCase()
    .replace(/['’]/g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ');
  return propre
    .split(/\s+/)
    .map((m) => m.trim())
    .filter((m) => m.length >= 2 && !MOTS_VIDES.has(m));
}

export function reformulerRequetes(message, dateRef = new Date()) {
  const brut = String(message || '')
    .replace(/\s+/g, ' ')
    .replace(/[?!.]+$/, '')
    .trim();
  const annee = dateRef.getUTCFullYear();
  const moisFr = dateRef.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  const estActu = estQuestionActualite(brut);

  // Retirer les formules conversationnelles en début de phrase
  const noyau = brut
    .replace(
      /^(peux[- ]tu me dire|est[- ]ce que tu sais|dis[- ]moi|donne[- ]moi|cherche|trouve|quelle est|quel est|quels sont|quelles sont|qu['’]est[- ]ce que|c['’]est quoi|parle[- ]moi de|j['’]aimerais savoir)\s+/i,
      ''
    )
    .trim()
    .slice(0, 110);

  const motsCles = extraireMotsCles(noyau);
  const requetePrincipale = (noyau.length >= 4 ? noyau : brut).slice(0, 100);
  const requetes = [requetePrincipale];

  // Si la question est liée à l'actualité et n'indique pas déjà l'année
  if (estActu && !/\b202[4-9]\b/.test(requetePrincipale)) {
    const versionActu = `${motsCles.slice(0, 6).join(' ')} ${moisFr}`.trim().slice(0, 100);
    if (versionActu && versionActu.toLowerCase() !== requetePrincipale.toLowerCase()) {
      requetes.push(versionActu);
    }
  } else if (motsCles.length >= 5) {
    // Question large : ajouter un angle précis court
    const anglePrecis = motsCles.slice(0, 5).join(' ').slice(0, 90);
    if (anglePrecis && anglePrecis.toLowerCase() !== requetePrincipale.toLowerCase()) {
      requetes.push(anglePrecis);
    }
  }

  // Troisième angle actualité pour les sujets larges (entreprises, produits, lois, personnes)
  if (requetes.length < MAX_REQUETES_PAR_QUESTION && (brut.length > 48 || /\b(prix|loi|produit|entreprise|nouveau)\b/i.test(brut))) {
    const base = motsCles.slice(0, 4).join(' ');
    if (base) {
      const angleNews = `${base} actualité ${annee}`.trim().slice(0, 100);
      if (!requetes.some((r) => r.toLowerCase() === angleNews.toLowerCase())) {
        requetes.push(angleNews);
      }
    }
  }

  return requetes.slice(0, MAX_REQUETES_PAR_QUESTION);
}

// ============================================================================
// UTILITAIRES HTML / URL / SÉCURITÉ ANTI-SSRF
// ============================================================================

function decoderEntitesHtml(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : ' ';
    });
}

function nettoyerTexteBrut(html) {
  return decoderEntitesHtml(
    String(html || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
  ).trim();
}

function estUrlPubliqueSure(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    // Bloquer adresses IP privées / loopback / link-local / CGNAT (IPv4)
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      const c = Number(ipv4[3]);
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 0 && c === 2) ||
        (a === 192 && b === 168) ||
        (a === 198 && (b === 18 || b === 19)) ||
        a >= 224
      ) {
        return false;
      }
    }
    // Bloquer IPv6 locales
    if (host.startsWith('[') || host.includes(':')) return false;
    return true;
  } catch {
    return false;
  }
}

function normaliserUrlCanonique(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    u.hash = '';
    const paramsASupprimer = [];
    for (const k of u.searchParams.keys()) {
      if (/^(utm_|fbclid|gclid|yclid|mc_|ref|ocid|cvid)/i.test(k)) {
        paramsASupprimer.push(k);
      }
    }
    paramsASupprimer.forEach((k) => u.searchParams.delete(k));
    let out = u.toString();
    out = out.replace(/\/\/www\./i, '//').replace(/\/+$/, '');
    return out;
  } catch {
    return String(rawUrl || '').trim();
  }
}

function extraireNomSite(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
    const joli = {
      'fr.wikipedia': 'Source encyclopédique',
      wikipedia: 'Source encyclopédique',
      'service-public': 'Service-Public',
      legifrance: 'Légifrance',
      lemonde: 'Le Monde',
      francetvinfo: 'Franceinfo',
      franceinfo: 'Franceinfo',
      lefigaro: 'Le Figaro',
      liberation: 'Libération',
      lesechos: 'Les Échos',
      'ouest-france': 'Ouest-France',
      meteofrance: 'Météo-France',
      france24: 'France 24',
      rfi: 'RFI',
      reuters: 'Reuters',
      apnews: 'AP News',
      bbc: 'BBC',
      insee: 'INSEE',
      ameli: 'Ameli',
    };
    const cle = host.replace(/\.(fr|com|org|eu|net|gouv\.fr)$/, '');
    if (joli[cle]) {
      return joli[cle];
    }
    if (host.includes('wikipedia')) return 'Source encyclopédique';
    return host;
  } catch {
    return 'Source web';
  }
}

function extraireUrlRedirectionDdg(href) {
  const propre = decoderEntitesHtml(href).trim();
  if (propre.startsWith('//')) return `https:${propre}`;
  try {
    const u = new URL(propre.startsWith('http') ? propre : `https://duckduckgo.com${propre}`);
    const uddg = u.searchParams.get('uddg');
    if (uddg && estUrlPubliqueSure(uddg)) return uddg;
    if (u.hostname.includes('duckduckgo.com')) return '';
    return estUrlPubliqueSure(u.toString()) ? u.toString() : '';
  } catch {
    return '';
  }
}

async function fetchAvecTimeout(url, options = {}, timeoutMs = TIMEOUT_SOURCE_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function estPageAntiRobot(html) {
  const bas = String(html || '').slice(0, 6000).toLowerCase();
  return (
    bas.includes('captcha') ||
    bas.includes('unusual traffic') ||
    bas.includes('verify you are human') ||
    bas.includes('bots use duckduckgo') ||
    bas.includes('challenge-form') ||
    bas.includes('cf-chl-')
  );
}

// ============================================================================
// 3. INTERROGATION DES SOURCES GRATUITES SANS CLÉ
// ============================================================================

async function chercherDuckDuckGoHtml(requete) {
  const url = `https://html.duckduckgo.com/html/?kl=fr-fr&q=${encodeURIComponent(requete)}`;
  try {
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT_NAV,
        'Accept-Language': 'fr-FR,fr;q=0.9',
      },
    });
    if (!resp.ok) return { bloque: true, resultats: [] };
    const html = await resp.text();
    if (!html || estPageAntiRobot(html)) return { bloque: true, resultats: [] };

    const resultats = [];
    const blocks = html.split(/class="result\s/i).slice(1, 10);
    for (const block of blocks) {
      const linkMatch = block.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!linkMatch) continue;
      const realUrl = extraireUrlRedirectionDdg(linkMatch[1]);
      if (!realUrl) continue;
      const titre = nettoyerTexteBrut(linkMatch[2]).slice(0, 140);
      const snipMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i);
      const extrait = nettoyerTexteBrut(snipMatch?.[1] || '').slice(0, 320);
      if (titre) {
        resultats.push({ url: realUrl, titre, extrait, sourceId: 'ddg_html', date: null });
      }
    }
    return { bloque: resultats.length === 0, resultats };
  } catch {
    return { bloque: true, resultats: [] };
  }
}

async function chercherDuckDuckGoLite(requete) {
  const url = `https://lite.duckduckgo.com/lite/?kl=fr-fr&q=${encodeURIComponent(requete)}`;
  try {
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT_NAV,
        'Accept-Language': 'fr-FR,fr;q=0.9',
      },
    });
    if (!resp.ok) return [];
    const html = await resp.text();
    if (!html || estPageAntiRobot(html)) return [];

    const resultats = [];
    const linkRegex = /class=['"]result-link['"][^>]*href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi;
    const snipRegex = /class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi;
    const liens = Array.from(html.matchAll(linkRegex));
    const extraits = Array.from(html.matchAll(snipRegex));

    for (let i = 0; i < Math.min(liens.length, 8); i++) {
      const realUrl = extraireUrlRedirectionDdg(liens[i][1]);
      if (!realUrl) continue;
      const titre = nettoyerTexteBrut(liens[i][2]).slice(0, 140);
      const extrait = nettoyerTexteBrut(extraits[i]?.[1] || '').slice(0, 320);
      if (titre) {
        resultats.push({ url: realUrl, titre, extrait, sourceId: 'ddg_lite', date: null });
      }
    }
    return resultats;
  } catch {
    return [];
  }
}

async function chercherBingFr(requete) {
  const url = `https://www.bing.com/search?q=${encodeURIComponent(requete)}&mkt=fr-FR&setlang=fr&count=8`;
  try {
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT_NAV,
        'Accept-Language': 'fr-FR,fr;q=0.9',
      },
    });
    if (!resp.ok) return { bloque: true, resultats: [] };
    const html = await resp.text();
    if (!html || estPageAntiRobot(html)) return { bloque: true, resultats: [] };

    const resultats = [];
    const algoRegex = /<li[^>]*class="[^"]*b_algo[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
    const matches = Array.from(html.matchAll(algoRegex)).slice(0, 8);
    for (const m of matches) {
      const block = m[1];
      const aMatch = block.match(/<h2[^>]*>\s*<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!aMatch) continue;
      const rawUrl = decoderEntitesHtml(aMatch[1]);
      if (!estUrlPubliqueSure(rawUrl) || rawUrl.includes('bing.com/ck/')) continue;
      const titre = nettoyerTexteBrut(aMatch[2]).slice(0, 140);
      const pMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      const extrait = nettoyerTexteBrut(pMatch?.[1] || '').slice(0, 320);
      if (titre) {
        resultats.push({ url: rawUrl, titre, extrait, sourceId: 'bing_fr', date: null });
      }
    }
    return { bloque: resultats.length === 0, resultats };
  } catch {
    return { bloque: true, resultats: [] };
  }
}

async function parserRss(xml, sourceId, limite = 6) {
  const resultats = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRegex.exec(xml)) !== null && resultats.length < limite) {
    const block = m[1];
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkM = block.match(/<link>([\s\S]*?)<\/link>/i);
    const descM = block.match(/<description>([\s\S]*?)<\/description>/i);
    const pubM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const url = decoderEntitesHtml(linkM?.[1] || '').trim();
    const titre = nettoyerTexteBrut(titleM?.[1] || '').slice(0, 150);
    if (!titre || !estUrlPubliqueSure(url)) continue;

    let dateIso = null;
    if (pubM?.[1]) {
      const ts = Date.parse(decoderEntitesHtml(pubM[1]).trim());
      if (Number.isFinite(ts)) dateIso = new Date(ts).toISOString();
    }
    const extrait = nettoyerTexteBrut(descM?.[1] || '').slice(0, 320);
    resultats.push({ url, titre, extrait, sourceId, date: dateIso });
  }
  return resultats;
}

async function chercherBingNewsRssFr(requete) {
  try {
    const url = `https://www.bing.com/news/search?format=rss&q=${encodeURIComponent(requete)}&mkt=fr-FR`;
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: { 'User-Agent': 'AndreaMetaSearch/1.0' },
    });
    if (!resp.ok) return [];
    const xml = await resp.text();
    return await parserRss(xml, 'bing_news_rss', 6);
  } catch {
    return [];
  }
}

async function chercherGoogleNewsRssFr(requete) {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(requete)}&hl=fr&gl=FR&ceid=FR:fr`;
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: { 'User-Agent': 'AndreaMetaSearch/1.0' },
    });
    if (!resp.ok) return [];
    const xml = await resp.text();
    return await parserRss(xml, 'google_news_rss', 6);
  } catch {
    return [];
  }
}

async function chercherWikipediaFr(requete) {
  try {
    const url = `https://fr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      requete
    )}&srlimit=4&format=json&utf8=1`;
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: { 'User-Agent': 'AndreaMetaSearch/1.0' },
    });
    if (!resp.ok) return [];
    const data = await resp.json().catch(() => null);
    const items = data?.query?.search || [];
    return items.map((item) => {
      const title = String(item.title || '').trim();
      return {
        url: `https://fr.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
        titre: title.slice(0, 140),
        extrait: nettoyerTexteBrut(item.snippet || '').slice(0, 340),
        sourceId: 'wiki_fr',
        date: item.timestamp ? String(item.timestamp) : null,
      };
    });
  } catch {
    return [];
  }
}

async function chercherDuckDuckGoInstant(requete) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(requete)}&format=json&no_html=1&skip_disambig=1`;
    const resp = await fetchAvecTimeout(url, {
      method: 'GET',
      headers: { 'User-Agent': 'AndreaMetaSearch/1.0' },
    });
    if (!resp.ok) return [];
    const data = await resp.json().catch(() => null);
    const out = [];
    if (data?.AbstractText && data?.AbstractURL && estUrlPubliqueSure(data.AbstractURL)) {
      out.push({
        url: String(data.AbstractURL),
        titre: String(data.Heading || requete).slice(0, 140),
        extrait: String(data.AbstractText).slice(0, 360),
        sourceId: 'ddg_instant',
        date: null,
      });
    }
    for (const rel of (data?.RelatedTopics || []).slice(0, 3)) {
      if (rel?.Text && rel?.FirstURL && estUrlPubliqueSure(rel.FirstURL)) {
        out.push({
          url: String(rel.FirstURL),
          titre: String(rel.Text).split(' - ')[0].slice(0, 140),
          extrait: String(rel.Text).slice(0, 300),
          sourceId: 'ddg_instant',
          date: null,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

// ============================================================================
// 4. FUSION, DÉDOUBLONNAGE & CLASSEMENT
// ============================================================================

export function fusionnerEtClasser(lots, questionOriginale, estActu) {
  const motsCles = extraireMotsCles(questionOriginale);
  const parUrl = new Map();
  const maintenant = Date.now();

  for (const item of lots) {
    if (!item?.url || !estUrlPubliqueSure(item.url)) continue;
    const canon = normaliserUrlCanonique(item.url);
    if (!canon) continue;

    const existant = parUrl.get(canon);
    if (existant) {
      existant.sources.add(item.sourceId);
      if (item.extrait && item.extrait.length > existant.extrait.length) {
        existant.extrait = item.extrait;
      }
      if (item.titre && item.titre.length > existant.titre.length) {
        existant.titre = item.titre;
      }
      if (item.date && (!existant.date || item.date > existant.date)) {
        existant.date = item.date;
      }
    } else {
      parUrl.set(canon, {
        url: item.url,
        canon,
        titre: item.titre || extraireNomSite(item.url),
        extrait: item.extrait || '',
        date: item.date || null,
        sources: new Set([item.sourceId]),
      });
    }
  }

  const scores = Array.from(parUrl.values()).map((entry) => {
    let score = 0;

    // 1. Présence dans plusieurs sources indépendantes (consensus fort)
    score += (entry.sources.size - 1) * 4.5 + 1.0;

    // 2. Domaine officiel ou reconnu
    let host = '';
    try {
      host = new URL(entry.url).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      host = '';
    }
    const reconnu = DOMAINES_RECONNUS.some((d) => host === d || host.endsWith(`.${d}`));
    if (reconnu) score += 3.0;
    if (host.endsWith('.gouv.fr') || host.endsWith('.edu')) score += 1.5;

    // 3. Pertinence des mots-clés dans le titre et l'extrait
    const texte = `${entry.titre} ${entry.extrait}`.toLowerCase();
    for (const mot of motsCles.slice(0, 8)) {
      if (entry.titre.toLowerCase().includes(mot)) score += 1.4;
      else if (texte.includes(mot)) score += 0.6;
    }

    // 4. Fraîcheur pour les questions d'actualité
    if (estActu && entry.date) {
      const ts = Date.parse(entry.date);
      if (Number.isFinite(ts)) {
        const ageJours = Math.max(0, (maintenant - ts) / (1000 * 60 * 60 * 24));
        if (ageJours <= 2) score += 4.5;
        else if (ageJours <= 7) score += 3.0;
        else if (ageJours <= 30) score += 1.8;
        else if (ageJours > 365) score -= 1.0;
      }
    }

    return { ...entry, score };
  });

  scores.sort((a, b) => b.score - a.score);
  return scores.slice(0, MAX_PAGES_CLASSEES);
}

// ============================================================================
// 5. OUVERTURE LÉGÈRE DES MEILLEURES PAGES & EXTRACTION DES PASSAGES UTILES
// ============================================================================

function extraireTextePrincipalHtml(html) {
  let propre = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  // Prioriser <article> ou <main> s'il existe
  const mainMatch = propre.match(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1>/i);
  if (mainMatch && mainMatch[2].length > 350) {
    propre = mainMatch[2];
  }

  // Isoler paragraphes et titres lisibles
  const blocs = [];
  const pRegex = /<(?:p|li|h2|h3)\b[^>]*>([\s\S]*?)<\/(?:p|li|h2|h3)>/gi;
  let m;
  while ((m = pRegex.exec(propre)) !== null && blocs.length < 40) {
    const t = nettoyerTexteBrut(m[1]);
    if (t.length < 45 || t.length > 900) continue;
    // Ignorer bandeaux cookies / mentions légales évidentes
    if (/(accepter les cookies|politique de confidentialité|tous droits réservés|inscrivez-vous à la newsletter|abonne[rz]-vous)/i.test(t)) {
      continue;
    }
    blocs.push(t);
  }
  return blocs;
}

function selectionnerPassagesUtiles(blocs, motsCles, extraitFallback) {
  const propreFallback = extraitFallback ? nettoyerPassageWeb(extraitFallback).slice(0, MAX_CHARS_PASSAGE) : '';
  const blocsPropres = blocs.map((b) => nettoyerPassageWeb(b)).filter((b) => b.length >= 25);
  if (!blocsPropres.length) {
    return propreFallback ? [propreFallback] : [];
  }
  const scores = blocsPropres.map((bloc, idx) => {
    const bas = bloc.toLowerCase();
    let s = 0;
    for (const mot of motsCles.slice(0, 8)) {
      if (bas.includes(mot)) s += 2;
    }
    if (/\d/.test(bloc)) s += 0.4; // Privilégier passages factuels chiffrés
    if (idx < 3) s += 0.5; // Chapô / début d'article souvent synthétique
    return { bloc, s };
  });
  scores.sort((a, b) => b.s - a.s);
  const top = scores
    .filter((x) => x.s > 0)
    .slice(0, MAX_PASSAGES_PAR_PAGE)
    .map((x) => x.bloc.slice(0, MAX_CHARS_PASSAGE));
  if (top.length) return top;
  return [blocsPropres[0].slice(0, MAX_CHARS_PASSAGE)];
}

async function lirePageSecurisee(url, motsCles, extraitFallback) {
  if (!estUrlPubliqueSure(url)) return [];
  // Ne pas essayer d'ouvrir des redirections opaque news.google.com sans contenu direct
  if (/^https?:\/\/news\.google\.com\//i.test(url)) {
    return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
  }
  try {
    let cible = url;
    let resp = null;
    for (let hop = 0; hop < 3; hop++) {
      if (!estUrlPubliqueSure(cible)) {
        return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
      }
      resp = await fetchAvecTimeout(
        cible,
        {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': USER_AGENT_NAV,
            'Accept-Language': 'fr-FR,fr;q=0.9',
            Accept: 'text/html,application/xhtml+xml;q=0.8',
          },
        },
        TIMEOUT_PAGE_MS
      );
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
        cible = new URL(loc, cible).toString();
        resp = null;
        continue;
      }
      break;
    }
    if (!resp || !resp.ok) return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html') && !ct.includes('text/plain')) {
      return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
    }

    // Lecture plafonnée pour protéger mémoire & temps CPU Worker
    const reader = resp.body?.getReader?.();
    let html = '';
    if (reader) {
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let lus = 0;
      while (lus < MAX_BYTES_PAGE) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        lus += value.byteLength;
        html += decoder.decode(value, { stream: true });
      }
      try {
        await reader.cancel();
      } catch {}
    } else {
      html = (await resp.text()).slice(0, MAX_BYTES_PAGE);
    }

    if (estPageAntiRobot(html)) {
      return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
    }
    const blocs = extraireTextePrincipalHtml(html);
    return selectionnerPassagesUtiles(blocs, motsCles, extraitFallback);
  } catch {
    return extraitFallback ? [extraitFallback.slice(0, MAX_CHARS_PASSAGE)] : [];
  }
}

// ============================================================================
// 6. ORCHESTRATEUR PRINCIPAL DU MÉTAMOTEUR
// ============================================================================

export async function executerRechercheWeb(message, options = {}) {
  const estActu = estQuestionActualite(message);
  const requetes = reformulerRequetes(message);
  const motsCles = extraireMotsCles(message);
  const ttlSecondes = estActu ? 15 * 60 : 3 * 60 * 60; // 15 min actu / 3 h général

  let appelsSortants = 0;
  const consommerAppel = () => {
    if (appelsSortants >= BUDGET_APPELS_SORTANTS) return false;
    appelsSortants += 1;
    return true;
  };

  const lotsBruts = [];
  const promesses = [];

  for (let i = 0; i < requetes.length; i++) {
    const q = requetes[i];
    // 1. DuckDuckGo HTML avec repli automatique Lite
    if (consommerAppel()) {
      promesses.push(
        chercherDuckDuckGoHtml(q).then(async (res) => {
          if (res.resultats.length) return res.resultats;
          if (consommerAppel()) return await chercherDuckDuckGoLite(q);
          return [];
        })
      );
    }

    // 2. Bing FR (avec repli RSS actualités gratuit si bloqué / anti-robot)
    if (consommerAppel()) {
      promesses.push(
        chercherBingFr(q).then(async (res) => {
          if (res.resultats.length) return res.resultats;
          const rssLots = [];
          if (consommerAppel()) rssLots.push(...(await chercherBingNewsRssFr(q)));
          if (estActu && consommerAppel()) rssLots.push(...(await chercherGoogleNewsRssFr(q)));
          return rssLots;
        })
      );
    }

    // 3. Wikipédia FR & Instant Answer sur la requête principale (économise des appels)
    if (i === 0) {
      if (consommerAppel()) promesses.push(chercherWikipediaFr(q));
      if (consommerAppel()) promesses.push(chercherDuckDuckGoInstant(q));
      if (estActu && consommerAppel()) promesses.push(chercherGoogleNewsRssFr(q));
    }
  }

  const reponses = await Promise.allSettled(promesses);
  for (const r of reponses) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      lotsBruts.push(...r.value);
    }
  }

  const classees = fusionnerEtClasser(lotsBruts, message, estActu);

  if (!classees.length) {
    return {
      effectuee: true,
      estActualite: estActu,
      ttlSecondes,
      aucunResultatUtile: true,
      sources: [],
      passages: [],
      contextePrompt:
        'Aucune source récente fiable n’a été trouvée pour cette demande. Réponds honnêtement avec ce que tu sais et indique simplement que tu n’as pas trouvé d’information récente fiable, sans inventer.',
    };
  }

  // Lecture des meilleures pages en parallèle dans le budget restant
  const ciblesLecture = classees.slice(0, MAX_PAGES_OUVERTES);
  const lectureRes = await Promise.allSettled(
    ciblesLecture.map((item) =>
      consommerAppel()
        ? lirePageSecurisee(item.url, motsCles, item.extrait)
        : Promise.resolve(item.extrait ? [item.extrait.slice(0, MAX_CHARS_PASSAGE)] : [])
    )
  );

  const sources = [];
  const passages = [];
  for (let i = 0; i < classees.length; i++) {
    const item = classees[i];
    const nomSite = extraireNomSite(item.url);
    sources.push({
      nomSite,
      titre: item.titre,
      lien: item.url,
      date: item.date || null,
    });

    const extraitsPage =
      i < lectureRes.length && lectureRes[i].status === 'fulfilled' && lectureRes[i].value.length
        ? lectureRes[i].value
        : item.extrait
        ? [item.extrait.slice(0, MAX_CHARS_PASSAGE)]
        : [];

    for (const p of extraitsPage) {
      passages.push({
        indexSource: i + 1,
        nomSite,
        lien: item.url,
        texte: p,
      });
    }
  }

  const lignesContexte = passages
    .slice(0, 8)
    .map((p) => `[${p.indexSource}] ${p.nomSite} : ${p.texte}`)
    .join('\n');

  const contextePrompt = [
    'Voici des éléments d’actualité et extraits vérifiés issus de sources publiques :',
    lignesContexte,
    'Consignes strictes : lis et croise ces éléments pour répondre directement en français, sans dire que tu vas chercher sur internet. Cite naturellement les sources [1], [2]... si utile. Si deux sources se contredisent, dis-le simplement sans choisir au hasard. Ne mentionne jamais de nom de moteur de recherche ni d’outil interne.',
  ].join('\n');

  return {
    effectuee: true,
    estActualite: estActu,
    ttlSecondes,
    aucunResultatUtile: passages.length === 0,
    sources,
    passages: passages.slice(0, 8),
    contextePrompt,
  };
}
