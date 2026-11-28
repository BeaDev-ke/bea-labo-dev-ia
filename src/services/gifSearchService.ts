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
const CATALOG_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes auto-refresh TTL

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
];

const isSafeTitle = (title: string): boolean => {
  const lower = title.toLowerCase();
  return !NSFW_BLOCKLIST.some((bad) => lower.includes(bad));
};

const cleanDisplayName = (raw: string): string => {
  return raw
    .replace(/^\d+[-_]?/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\.(gif|png|webp)$/i, '')
    .trim() || 'GIF';
};

const REACTION_KEYWORD_MAP: Array<{ keys: string[]; reactions: string[] }> = [
  { keys: ['mdr', 'lol', 'rire', 'laugh', 'haha', 'drole', 'drôle', 'funny'], reactions: ['laugh', 'yay', 'happy'] },
  { keys: ['bravo', 'clap', 'applaud', 'felicit', 'félicit'], reactions: ['clap', 'celebrate', 'cheers'] },
  { keys: ['amour', 'love', 'coeur', 'cœur', 'heart', 'bisou', 'kiss', 'hug', 'calin'], reactions: ['love', 'kiss', 'hug', 'blush'] },
  { keys: ['danse', 'dance', 'fete', 'fête', 'party', 'soiree'], reactions: ['dance', 'celebrate', 'cheers', 'yay'] },
  { keys: ['cool', 'top', 'ok', 'oui', 'yes', 'valide', 'pouce', 'super', 'genial'], reactions: ['cool', 'thumbsup', 'yes', 'ok', 'wink'] },
  { keys: ['choc', 'omg', 'quoi', 'what', 'surpris', 'wow'], reactions: ['shocked', 'confused', 'facepalm'] },
  { keys: ['triste', 'pleur', 'cry', 'sad', 'snif'], reactions: ['cry', 'sigh'] },
  { keys: ['colere', 'colère', 'angry', 'mad', 'enerve'], reactions: ['mad', 'angrystare'] },
  { keys: ['salut', 'bonjour', 'coucou', 'hello', 'hi', 'bye', 'ciao'], reactions: ['wave', 'smile', 'wink'] },
  { keys: ['non', 'no', 'nope', 'jamais'], reactions: ['no', 'facepalm', 'shrug'] },
];

const CATEGORY_REACTIONS: Record<'trending' | 'reactions' | 'love_party', string[]> = {
  trending: ['celebrate', 'laugh', 'clap', 'love', 'cool', 'dance', 'shocked', 'thumbsup', 'yay', 'wink', 'happy', 'yes'],
  reactions: ['laugh', 'clap', 'cool', 'shocked', 'shrug', 'thumbsup', 'yes', 'no', 'ok', 'facepalm', 'confused', 'wink'],
  love_party: ['love', 'kiss', 'hug', 'celebrate', 'cheers', 'dance', 'happy', 'yay', 'smile', 'blush', 'wave', 'cuddle'],
};

const REACTION_FR_LABELS: Record<string, string> = {
  celebrate: 'Fête',
  laugh: 'MDR',
  clap: 'Bravo',
  love: 'Amour',
  cool: 'Cool',
  dance: 'Danse',
  shocked: 'OMG',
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
  cry: 'Triste',
  sigh: 'Soupir',
  mad: 'Colère',
  angrystare: 'Énervé',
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
  const next = [{ ...item, category: 'recent' as const }, ...existing].slice(0, 36);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(RECENT_GIFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

async function fetchLiveReactionBatch(reactions: string[], category: GifKeyboardCategory): Promise<LiveGifItem[]> {
  const results = await Promise.allSettled(
    reactions.map(async (reaction, idx) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(`https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(reaction)}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { url?: string };
        if (!data?.url) return null;
        const label = REACTION_FR_LABELS[reaction] || reaction;
        return {
          id: `react_${reaction}_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: label,
          url: data.url,
          kind: 'gif' as const,
          category,
          source: 'Live Réactions',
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

async function fetchOptionalGiphyFeed(query: string, kind: 'gifs' | 'stickers'): Promise<LiveGifItem[]> {
  const apiKey = import.meta.env?.VITE_GIPHY_API_KEY;
  if (!apiKey) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const base = `https://api.giphy.com/v1/${kind}/${query ? 'search' : 'trending'}`;
    const qs = new URLSearchParams({
      api_key: apiKey,
      limit: '24',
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
    const timer = setTimeout(() => controller.abort(), 7000);
    const [emojiRes, packsRes] = await Promise.allSettled([
      fetch('https://emoji.gg/api/', { signal: controller.signal }),
      fetch('https://emoji.gg/api/packs', { signal: controller.signal }),
    ]);
    clearTimeout(timer);

    const nextGifs: LiveGifItem[] = [];
    const nextStickers: LiveGifItem[] = [];
    const nextPacks: LiveGifItem[] = [];
    const seenGifUrls = new Set<string>();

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
        } else if (nextStickers.length < 400) {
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
          if (nextPacks.length < 360) {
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
    // Keep existing cached catalogs on transient network errors
  }

  return {
    gifs: cachedEmojiCatalog,
    stickers: cachedStickerCatalog,
    packs: cachedPackCatalog,
  };
}

/**
 * Charge et met à jour automatiquement les GIFs et stickers existants (façon clavier de smartphone)
 */
export async function fetchLiveGifKeyboard(options: {
  category: GifKeyboardCategory;
  query?: string;
  forceRefresh?: boolean;
}): Promise<{ items: LiveGifItem[]; updatedAt: number }> {
  const { category, query = '', forceRefresh = false } = options;
  const q = query.trim().toLowerCase();

  if (category === 'recent' && !q) {
    return {
      items: getRecentGifs(),
      updatedAt: Date.now(),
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
        ? Array.from(matchedReactions).slice(0, 8)
        : ['celebrate', 'laugh', 'cool', 'shocked'];

    const liveReactGifs = await fetchLiveReactionBatch(reactionList, 'reactions');
    const pool =
      category === 'stickers'
        ? catalog.stickers
        : category === 'packs'
        ? catalog.packs
        : [...catalog.gifs, ...catalog.stickers];

    const catalogMatches = pool.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.tags && item.tags.includes(q)) ||
        item.source.toLowerCase().includes(q)
    );

    const merged = [...giphyItems, ...liveReactGifs, ...catalogMatches];
    const deduped: LiveGifItem[] = [];
    const seen = new Set<string>();
    for (const it of merged) {
      if (!seen.has(it.url)) {
        seen.add(it.url);
        deduped.push(it);
      }
    }
    return { items: deduped.slice(0, 180), updatedAt: Date.now() };
  }

  if (category === 'stickers') {
    const items = [...giphyItems, ...catalog.stickers];
    return { items: items.slice(0, 240), updatedAt: Date.now() };
  }

  if (category === 'packs') {
    return { items: catalog.packs.slice(0, 240), updatedAt: Date.now() };
  }

  if (category === 'reactions' || category === 'love_party') {
    const liveReact = await fetchLiveReactionBatch(CATEGORY_REACTIONS[category], category);
    const matchingCatalog = catalog.gifs.filter((g) => {
      const t = g.tags || g.name.toLowerCase();
      if (category === 'love_party') {
        return /(love|heart|kiss|hug|party|dance|happy|yay|cat|cute|blob)/.test(t);
      }
      return /(laugh|lol|clown|bonk|thonk|pog|kek|pepe|dance|shock|clap|yes|no|cool|hype)/.test(t);
    });
    const combined = [...liveReact, ...matchingCatalog, ...catalog.gifs];
    const seen = new Set<string>();
    const deduped = combined.filter((it) => {
      if (seen.has(it.url)) return false;
      seen.add(it.url);
      return true;
    });
    return { items: deduped.slice(0, 200), updatedAt: Date.now() };
  }

  // Default: 'trending' -> live reaction batch + rotating popular existing animated GIFs
  const liveTrending = await fetchLiveReactionBatch(CATEGORY_REACTIONS.trending, 'trending');
  const combined = [...giphyItems, ...liveTrending, ...catalog.gifs];
  const seen = new Set<string>();
  const deduped = combined.filter((it) => {
    if (seen.has(it.url)) return false;
    seen.add(it.url);
    return true;
  });
  return { items: deduped.slice(0, 240), updatedAt: Date.now() };
}
