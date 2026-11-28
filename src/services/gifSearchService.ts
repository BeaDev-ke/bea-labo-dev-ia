export type GifKeyboardCategory =
  | 'recent'
  | 'trending'
  | 'reactions'
  | 'love_party'
  | 'stickers'
  | 'packs';

export interface LiveGifItem {
  id: string;
  name: string;
  url: string;
  kind: 'gif' | 'sticker';
  category: GifKeyboardCategory;
  source: string;
  duration: number;
  tags?: string;
}

interface EmojiGgRawItem {
  id: number;
  title: string;
  slug: string;
  image: string;
  category: number;
  faves?: number;
}

interface EmojiGgPackItem {
  id: number;
  name: string;
  category?: string;
  emojis?: string;
}

const RECENT_GIFS_KEY = 'andrea_recent_gifs_v1';
const CATALOG_CACHE_TTL_MS = 3 * 60 * 1000;

let cachedEmojiCatalog: LiveGifItem[] = [];
let cachedStickerCatalog: LiveGifItem[] = [];
let cachedPackCatalog: LiveGifItem[] = [];
let lastCatalogFetchAt = 0;

const NSFW_BLOCKLIST = [
  'nsfw',
  'porn',
  'hentai',
  'nude',
  'sex',
  'ballgag',
  'dick',
  'cock',
  'pussy',
  'boob',
  'lewd',
  'ero',
  'xxx',
  'bdsm',
  'ass_',
  '_ass',
  'ecchi',
  'ahegao',
];

const isSafeTitle = (title: string): boolean => {
  const lower = title.toLowerCase();
  return !NSFW_BLOCKLIST.some((bad) => lower.includes(bad));
};

const cleanDisplayName = (raw: string): string => {
  return (
    raw
      .replace(/^File:/i, '')
      .replace(/^\d+[-_]?/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\.(gif|png|webp)$/i, '')
      .trim() || 'GIF'
  );
};

const ALL_SAFE_REACTIONS = [
  'celebrate', 'cheers', 'clap', 'slowclap', 'cool', 'dance', 'happy', 'laugh',
  'evillaugh', 'love', 'hug', 'kiss', 'cuddle', 'smile', 'blush', 'wink',
  'thumbsup', 'yes', 'ok', 'yay', 'wave', 'woah', 'surprised', 'confused',
  'shrug', 'facepalm', 'cry', 'sad', 'sigh', 'mad', 'angrystare', 'nervous',
  'no', 'stop', 'run', 'roll', 'sleep', 'yawn', 'sip', 'nom', 'peek', 'pat',
  'brofist', 'handhold', 'shy', 'smug', 'tired',
];

const REACTION_KEYWORD_MAP: Array<{ keys: string[]; reactions: string[] }> = [
  { keys: ['mdr', 'lol', 'rire', 'laugh', 'haha', 'drole', 'drôle', 'funny', 'humour'], reactions: ['laugh', 'evillaugh', 'yay', 'happy', 'roll'] },
  { keys: ['bravo', 'clap', 'applaud', 'felicit', 'félicit', 'merci'], reactions: ['clap', 'slowclap', 'celebrate', 'cheers'] },
  { keys: ['amour', 'love', 'coeur', 'cœur', 'heart', 'bisou', 'kiss', 'hug', 'calin', 'câlin'], reactions: ['love', 'kiss', 'hug', 'cuddle', 'blush', 'handhold'] },
  { keys: ['danse', 'dance', 'fete', 'fête', 'party', 'soiree', 'musique', 'music'], reactions: ['dance', 'celebrate', 'cheers', 'yay', 'happy'] },
  { keys: ['cool', 'top', 'ok', 'oui', 'yes', 'valide', 'pouce', 'super', 'genial', 'génial', 'parfait'], reactions: ['cool', 'thumbsup', 'yes', 'ok', 'wink', 'brofist', 'smug'] },
  { keys: ['choc', 'omg', 'quoi', 'what', 'surpris', 'wow', 'incroyable'], reactions: ['surprised', 'woah', 'confused', 'facepalm', 'peek'] },
  { keys: ['triste', 'pleur', 'cry', 'sad', 'snif', 'fatigue'], reactions: ['cry', 'sad', 'sigh', 'tired', 'sleep'] },
  { keys: ['colere', 'colère', 'angry', 'mad', 'enerve', 'énervé'], reactions: ['mad', 'angrystare', 'stop'] },
  { keys: ['salut', 'bonjour', 'coucou', 'hello', 'hi', 'bye', 'ciao'], reactions: ['wave', 'smile', 'wink', 'peek'] },
  { keys: ['non', 'no', 'nope', 'jamais', 'bof'], reactions: ['no', 'stop', 'facepalm', 'shrug'] },
  { keys: ['manger', 'cafe', 'café', 'food', 'miam', 'boire'], reactions: ['nom', 'sip'] },
];

const CATEGORY_REACTIONS: Record<'trending' | 'reactions' | 'love_party', string[]> = {
  trending: [
    'celebrate', 'laugh', 'clap', 'love', 'cool', 'dance', 'surprised', 'thumbsup',
    'yay', 'wink', 'happy', 'yes', 'woah', 'cheers', 'smile', 'wave', 'brofist',
    'slowclap', 'smug', 'roll', 'run', 'sip', 'peek', 'ok',
  ],
  reactions: [
    'laugh', 'clap', 'slowclap', 'cool', 'surprised', 'woah', 'shrug', 'thumbsup',
    'yes', 'no', 'ok', 'facepalm', 'confused', 'wink', 'smug', 'nervous', 'mad',
    'angrystare', 'cry', 'sad', 'sigh', 'roll', 'stop', 'sip',
  ],
  love_party: [
    'love', 'kiss', 'hug', 'cuddle', 'handhold', 'celebrate', 'cheers', 'dance',
    'happy', 'yay', 'smile', 'blush', 'wave', 'pat', 'shy', 'wink',
  ],
};

const REACTION_FR_LABELS: Record<string, string> = {
  celebrate: 'Fête',
  laugh: 'MDR',
  evillaugh: 'Rire malicieux',
  clap: 'Bravo',
  slowclap: 'Bravo lent',
  love: 'Amour',
  cool: 'Cool',
  dance: 'Danse',
  surprised: 'OMG',
  woah: 'Waouh',
  thumbsup: 'Top',
  yay: 'Youpi',
  wink: 'Clin d’œil',
  happy: 'Joie',
  yes: 'Oui',
  no: 'Non',
  ok: 'OK',
  shrug: 'Bof',
  facepalm: 'Aïe',
  confused: 'Hein ?',
  kiss: 'Bisou',
  hug: 'Câlin',
  cheers: 'Santé',
  smile: 'Sourire',
  blush: 'Timide',
  wave: 'Coucou',
  cuddle: 'Tendresse',
  handhold: 'Main dans la main',
  cry: 'Triste',
  sad: 'Mélancolie',
  sigh: 'Soupir',
  mad: 'Colère',
  angrystare: 'Énervé',
  nervous: 'Stress',
  stop: 'Stop',
  run: 'Course',
  roll: 'Roule',
  sleep: 'Dodo',
  yawn: 'Bâillement',
  sip: 'Pause café',
  nom: 'Miam',
  peek: 'Coucou caché',
  pat: 'Réconfort',
  brofist: 'Check',
  shy: 'Timide',
  smug: 'Malin',
  tired: 'Fatigué',
};

export function getRecentGifs(): LiveGifItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_GIFS_KEY);
    const parsed = raw ? (JSON.parse(raw) as LiveGifItem[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentGif(item: LiveGifItem): LiveGifItem[] {
  const existing = getRecentGifs().filter((x) => x.url !== item.url);
  const next = [{ ...item, category: 'recent' as const }, ...existing].slice(0, 60);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(RECENT_GIFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

/**
 * Interroge plusieurs réactions en parallèle (multi-passes possibles car chaque requête retourne un GIF aléatoire)
 */
async function fetchLiveReactionBatch(
  reactions: string[],
  category: GifKeyboardCategory,
  rounds = 2
): Promise<LiveGifItem[]> {
  const jobs: Array<{ reaction: string; round: number }> = [];
  for (let r = 0; r < rounds; r++) {
    for (const reaction of reactions) {
      jobs.push({ reaction, round: r });
    }
  }

  const results = await Promise.allSettled(
    jobs.map(async ({ reaction, round }, idx) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(
          `https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(reaction)}&_r=${round}_${idx}_${Date.now()}`,
          { signal: controller.signal, cache: 'no-store' }
        );
        if (!res.ok) return null;
        const data = (await res.json()) as { url?: string };
        if (!data?.url) return null;
        const label = REACTION_FR_LABELS[reaction] || reaction;
        return {
          id: `react_${reaction}_${round}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
          name: label,
          url: data.url,
          kind: 'gif' as const,
          category,
          source: 'Réactions Live',
          duration: 3,
          tags: `${reaction} ${label}`.toLowerCase(),
        };
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const items: LiveGifItem[] = [];
  const seenUrls = new Set<string>();
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value && !seenUrls.has(r.value.url)) {
      seenUrls.add(r.value.url);
      items.push(r.value);
    }
  }
  return items;
}

/**
 * Recherche universelle de vrais GIFs animés libres via Wikimedia Commons (CORS natif, sans clé)
 */
async function fetchWikimediaGifSearch(query: string, limit = 36): Promise<LiveGifItem[]> {
  const cleanQ = query.trim();
  if (!cleanQ) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: `filemime:image/gif ${cleanQ}`,
      gsrlimit: String(limit),
      prop: 'imageinfo',
      iiprop: 'url|mime|size',
    });
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title: string;
            imageinfo?: Array<{ url?: string; mime?: string; size?: number }>;
          }
        >;
      };
    };
    const pages = data.query?.pages ? Object.values(data.query.pages) : [];
    const items: LiveGifItem[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info?.url || info.mime !== 'image/gif') continue;
      if (info.size && info.size > 6_500_000) continue; // éviter les GIFs > 6.5 Mo trop lents
      if (!isSafeTitle(page.title)) continue;
      const name = cleanDisplayName(page.title).slice(0, 32);
      items.push({
        id: `wm_gif_${page.pageid}`,
        name,
        url: info.url,
        kind: 'gif',
        category: 'trending',
        source: 'Médiathèque GIF',
        duration: 3,
        tags: `${cleanQ} ${name}`.toLowerCase(),
      });
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchOptionalGiphyFeed(query: string, kind: 'gifs' | 'stickers', offset = 0): Promise<LiveGifItem[]> {
  const apiKey = import.meta.env?.VITE_GIPHY_API_KEY;
  if (!apiKey) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const base = `https://api.giphy.com/v1/${kind}/${query ? 'search' : 'trending'}`;
    const qs = new URLSearchParams({
      api_key: apiKey,
      limit: '50',
      offset: String(offset),
      rating: 'g',
      ...(query ? { q: query, lang: 'fr' } : {}),
    });
    const res = await fetch(`${base}?${qs.toString()}`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: Array<{
        id: string;
        title?: string;
        images?: { fixed_height_small?: { url?: string }; fixed_height?: { url?: string } };
      }>;
    };
    return (data.data || [])
      .map((g): LiveGifItem | null => {
        const url = g.images?.fixed_height_small?.url || g.images?.fixed_height?.url;
        if (!url) return null;
        return {
          id: `gph_${g.id}`,
          name: cleanDisplayName(g.title || 'GIF'),
          url,
          kind: kind === 'stickers' ? 'sticker' : 'gif',
          category: kind === 'stickers' ? 'stickers' : 'trending',
          source: 'Flux Live',
          duration: 3,
          tags: (g.title || '').toLowerCase(),
        };
      })
      .filter((x): x is LiveGifItem => x !== null);
  } catch {
    return [];
  }
}

async function ensureLiveEmojiCatalog(forceRefresh = false): Promise<{
  gifs: LiveGifItem[];
  stickers: LiveGifItem[];
  packs: LiveGifItem[];
}> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedEmojiCatalog.length > 0 &&
    now - lastCatalogFetchAt < CATALOG_CACHE_TTL_MS
  ) {
    return {
      gifs: cachedEmojiCatalog,
      stickers: cachedStickerCatalog,
      packs: cachedPackCatalog,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8500);
    const [emojiRes, packsRes] = await Promise.allSettled([
      fetch('https://emoji.gg/api/', { signal: controller.signal }),
      fetch('https://emoji.gg/api/packs', { signal: controller.signal }),
    ]);
    clearTimeout(timer);

    const nextGifs: LiveGifItem[] = [];
    const nextStickers: LiveGifItem[] = [];
    const nextPacks: LiveGifItem[] = [];
    const seenGifUrls = new Set<string>();
    const seenPackUrls = new Set<string>();

    if (emojiRes.status === 'fulfilled' && emojiRes.value.ok) {
      const list = (await emojiRes.value.json()) as EmojiGgRawItem[];
      const sorted = [...list].sort((a, b) => (b.faves || 0) - (a.faves || 0));

      for (const item of sorted) {
        if (!item?.image || item.category === 9 || !isSafeTitle(item.title || '')) continue;
        const name = cleanDisplayName(item.title);
        const isGif = item.image.toLowerCase().endsWith('.gif');
        if (isGif) {
          if (!seenGifUrls.has(item.image)) {
            seenGifUrls.add(item.image);
            nextGifs.push({
              id: `egg_gif_${item.id}`,
              name,
              url: item.image,
              kind: 'gif',
              category: 'trending',
              source: 'Catalogue GIF Live',
              duration: 3,
              tags: `${item.title} ${item.slug}`.toLowerCase(),
            });
          }
        } else if (nextStickers.length < 1500) {
          nextStickers.push({
            id: `egg_stk_${item.id}`,
            name,
            url: item.image,
            kind: 'sticker',
            category: 'stickers',
            source: 'Stickers Live',
            duration: 3,
            tags: `${item.title} ${item.slug}`.toLowerCase(),
          });
        }
      }
    }

    if (packsRes.status === 'fulfilled' && packsRes.value.ok) {
      const packs = (await packsRes.value.json()) as EmojiGgPackItem[];
      for (const pack of packs) {
        if (!pack?.emojis || !isSafeTitle(`${pack.name} ${pack.category || ''}`)) continue;
        const files = pack.emojis.split(',').map((f) => f.trim()).filter(Boolean);
        for (const file of files) {
          if (!isSafeTitle(file)) continue;
          const url = `https://cdn3.emoji.gg/emojis/${file}`;
          const isGif = file.toLowerCase().endsWith('.gif');
          if (isGif && !seenGifUrls.has(url)) {
            seenGifUrls.add(url);
            nextGifs.push({
              id: `pack_gif_${pack.id}_${file}`,
              name: cleanDisplayName(file),
              url,
              kind: 'gif',
              category: 'packs',
              source: pack.name,
              duration: 3,
              tags: `${pack.name} ${pack.category || ''} ${file}`.toLowerCase(),
            });
          }
          if (!seenPackUrls.has(url) && nextPacks.length < 1500) {
            seenPackUrls.add(url);
            nextPacks.push({
              id: `pack_${pack.id}_${file}`,
              name: cleanDisplayName(file),
              url,
              kind: isGif ? 'gif' : 'sticker',
              category: 'packs',
              source: pack.name,
              duration: 3,
              tags: `${pack.name} ${pack.category || ''} ${file}`.toLowerCase(),
            });
          }
        }
      }
    }

    if (nextGifs.length > 0) cachedEmojiCatalog = nextGifs;
    if (nextStickers.length > 0) cachedStickerCatalog = nextStickers;
    if (nextPacks.length > 0) cachedPackCatalog = nextPacks;
    lastCatalogFetchAt = now;
  } catch {
    // Keep existing cached catalogs on transient errors
  }

  return {
    gifs: cachedEmojiCatalog,
    stickers: cachedStickerCatalog,
    packs: cachedPackCatalog,
  };
}

function dedupeItems(items: LiveGifItem[]): LiveGifItem[] {
  const seen = new Set<string>();
  const out: LiveGifItem[] = [];
  for (const it of items) {
    if (!it.url || seen.has(it.url)) continue;
    seen.add(it.url);
    out.push(it);
  }
  return out;
}

/**
 * Charge des centaines de vrais GIFs et stickers existants avec mise à jour automatique façon clavier smartphone
 */
export async function fetchLiveGifKeyboard(options: {
  category: GifKeyboardCategory;
  query?: string;
  forceRefresh?: boolean;
}): Promise<{ items: LiveGifItem[]; updatedAt: number; totalCatalogCount: number }> {
  const { category, query = '', forceRefresh = false } = options;
  const q = query.trim().toLowerCase();

  if (category === 'recent' && !q) {
    const recents = getRecentGifs();
    return {
      items: recents,
      updatedAt: Date.now(),
      totalCatalogCount: recents.length,
    };
  }

  const [catalog, giphyItems] = await Promise.all([
    ensureLiveEmojiCatalog(forceRefresh),
    fetchOptionalGiphyFeed(q, category === 'stickers' ? 'stickers' : 'gifs'),
  ]);

  if (q) {
    const matchedReactions = new Set<string>();
    for (const rule of REACTION_KEYWORD_MAP) {
      if (rule.keys.some((k) => q.includes(k) || k.includes(q))) {
        rule.reactions.forEach((r) => matchedReactions.add(r));
      }
    }
    const reactionList =
      matchedReactions.size > 0
        ? Array.from(matchedReactions).slice(0, 10)
        : ['celebrate', 'laugh', 'cool', 'surprised', 'love', 'dance'];

    const [liveReactGifs, wikimediaGifs] = await Promise.all([
      fetchLiveReactionBatch(reactionList, 'reactions', 2),
      fetchWikimediaGifSearch(q, 32),
    ]);

    const pool =
      category === 'stickers'
        ? catalog.stickers
        : category === 'packs'
        ? catalog.packs
        : [...catalog.gifs, ...catalog.packs, ...catalog.stickers];

    const catalogMatches = pool.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.tags && item.tags.includes(q)) ||
        item.source.toLowerCase().includes(q)
    );

    const deduped = dedupeItems([...giphyItems, ...liveReactGifs, ...wikimediaGifs, ...catalogMatches]);
    return { items: deduped.slice(0, 600), updatedAt: Date.now(), totalCatalogCount: deduped.length };
  }

  if (category === 'stickers') {
    const deduped = dedupeItems([...giphyItems, ...catalog.stickers]);
    return { items: deduped.slice(0, 800), updatedAt: Date.now(), totalCatalogCount: deduped.length };
  }

  if (category === 'packs') {
    const packGifsFirst = [
      ...catalog.packs.filter((p) => p.kind === 'gif'),
      ...catalog.packs.filter((p) => p.kind === 'sticker'),
    ];
    const deduped = dedupeItems(packGifsFirst);
    return { items: deduped.slice(0, 800), updatedAt: Date.now(), totalCatalogCount: deduped.length };
  }

  if (category === 'reactions' || category === 'love_party') {
    const liveReact = await fetchLiveReactionBatch(CATEGORY_REACTIONS[category], category, 2);
    const matchingCatalog = catalog.gifs.filter((g) => {
      const t = g.tags || g.name.toLowerCase();
      if (category === 'love_party') {
        return /(love|heart|kiss|hug|party|dance|happy|yay|cat|cute|blob|sparkle)/.test(t);
      }
      return /(laugh|lol|clown|bonk|thonk|pog|kek|pepe|dance|shock|clap|yes|no|cool|hype|sus)/.test(t);
    });
    const deduped = dedupeItems([...liveReact, ...matchingCatalog, ...catalog.gifs]);
    return { items: deduped.slice(0, 800), updatedAt: Date.now(), totalCatalogCount: deduped.length };
  }

  // Default: 'trending' -> 24+ reactions x 2 rounds + all 700+ live catalog animated GIFs
  const liveTrending = await fetchLiveReactionBatch(CATEGORY_REACTIONS.trending, 'trending', 2);
  const deduped = dedupeItems([...giphyItems, ...liveTrending, ...catalog.gifs]);
  return { items: deduped.slice(0, 900), updatedAt: Date.now(), totalCatalogCount: deduped.length };
}

/**
 * Charge une vague supplémentaire de nouveaux GIFs en direct (pour alimenter le clavier à l'infini)
 */
export async function loadMoreLiveGifs(
  category: GifKeyboardCategory,
  existingUrls: Set<string>,
  query = ''
): Promise<LiveGifItem[]> {
  const samplePool =
    category === 'love_party'
      ? CATEGORY_REACTIONS.love_party
      : category === 'reactions'
      ? CATEGORY_REACTIONS.reactions
      : ALL_SAFE_REACTIONS;

  const shuffled = [...samplePool].sort(() => Math.random() - 0.5).slice(0, 18);
  const [reactWave, giphyExtra, wikiExtra] = await Promise.all([
    fetchLiveReactionBatch(shuffled, category, 2),
    fetchOptionalGiphyFeed(query.trim(), category === 'stickers' ? 'stickers' : 'gifs', existingUrls.size),
    query.trim() ? fetchWikimediaGifSearch(`${query.trim()} animated`, 24) : Promise.resolve([]),
  ]);

  return dedupeItems([...reactWave, ...giphyExtra, ...wikiExtra]).filter((it) => !existingUrls.has(it.url));
}
