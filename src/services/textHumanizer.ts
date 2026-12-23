import type { AppLanguage } from '../types';

/**
 * Humaniseur de texte inspiré de :
 * - « Wikipedia: Signs of AI writing » (WikiProject AI Cleanup)
 * - Règles open-source de type blader/humanizer & humanize-ai-writing sur GitHub
 *
 * Supprime les tics lexicaux, structurels et typographiques propres aux textes générés par IA
 * tout en préservant strictement le sens factuel.
 */

export interface AiSignMatch {
  category: 'em_dash' | 'ai_vocab' | 'negative_parallelism' | 'opener' | 'puffery' | 'rule_of_three';
  match: string;
  suggestion: string;
}

const FR_BANNED_OPENERS: Array<[RegExp, string]> = [
  [/^(?:force est de constater que|il est important de noter que|il convient de souligner que|il est essentiel de rappeler que|il va sans dire que|à l’ère (?:du numérique|de l’ia|actuelle),?\s*|dans un monde (?:en constante évolution|où [^,.]+),?\s*)/gim, ''],
  [/^(?:en conclusion|en somme|en définitive|pour résumer|globalement|dans l’ensemble|en fin de compte)\s*[:,]\s*/gim, ''],
  [/^(?:par ailleurs|en outre|de plus|qui plus est)\s*,\s*/gim, 'Aussi, '],
  [/^en effet\s*,\s*/gim, ''],
];

const EN_BANNED_OPENERS: Array<[RegExp, string]> = [
  [/^(?:it is important to note that|it's important to note that|it is worth noting that|needless to say,?\s*|in today['’]s (?:world|fast-paced world|digital age),?\s*|when it comes to [^,.]+,?\s*)/gim, ''],
  [/^(?:in conclusion|overall|ultimately|to sum up|in summary)\s*[:,]\s*/gim, ''],
  [/^(?:additionally|moreover|furthermore|notably|importantly)\s*,\s*/gim, ''],
];

const FR_VOCAB_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bplongeons dans\b/gi, 'regardons'],
  [/\bplonger dans\b/gi, 'examiner'],
  [/\bpierre angulaire\b/gi, 'base'],
  [/\bmoment charnière\b/gi, 'moment clé'],
  [/\bgame[- ]?changer\b/gi, 'vrai changement'],
  [/\bvéritable tapisserie\b/gi, 'mélange'],
  [/\btapisserie\b/gi, 'ensemble'],
  [/\bpaysage (?:numérique|technologique|actuel|médiatique)\b/gi, 'milieu'],
  [/\bsans couture\b/gi, 'fluide'],
  [/\bholistique\b/gi, 'global'],
  [/\bsynergie(?:s)?\b/gi, 'complémentarité'],
  [/\bmyriade de\b/gi, 'beaucoup de'],
  [/\bpléthore de\b/gi, 'nombreux'],
  [/\bcatalyser\b/gi, 'accélérer'],
  [/\bsublimer\b/gi, 'améliorer'],
  [/\bpropulser\b/gi, 'faire avancer'],
  [/\bse positionne comme\b/gi, 'est'],
  [/\bfait figure de\b/gi, 'est'],
  [/\btémoigne d’un engagement\b/gi, 'montre un effort'],
  [/\btémoigne de\b/gi, 'montre'],
  [/\bsoulignant son importance\b/gi, 'ce qui compte'],
  [/\bmettant en lumière\b/gi, 'montrant'],
  [/\bincontournable(?:s)?\b/gi, 'utile'],
  [/\bcrucial(?:e|es|aux)?\b/gi, 'important'],
  [/\brobuste(?:s)?\b/gi, 'solide'],
  [/\bau cœur de\b/gi, 'dans'],
  [/\blibérer (?:votre|ton) potentiel\b/gi, 'avancer plus facilement'],
  [/\bsans précédent\b/gi, 'rare'],
];

const EN_VOCAB_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bdelve(?:s|d|ing)? into\b/gi, 'look at'],
  [/\btapestry of\b/gi, 'mix of'],
  [/\btestament to\b/gi, 'proof of'],
  [/\bunderscore(?:s|d)?\b/gi, 'show'],
  [/\bpivotal\b/gi, 'key'],
  [/\bintricate\b/gi, 'complex'],
  [/\bmeticulous(?:ly)?\b/gi, 'careful'],
  [/\bfoster(?:s|ed|ing)?\b/gi, 'build'],
  [/\bbolster(?:s|ed|ing)?\b/gi, 'support'],
  [/\benduring\b/gi, 'lasting'],
  [/\binterplay\b/gi, 'link'],
  [/\bcrucial\b/gi, 'important'],
  [/\bgroundbreaking\b/gi, 'new'],
  [/\bseamless(?:ly)?\b/gi, 'smooth'],
  [/\brobust\b/gi, 'solid'],
  [/\bholistic\b/gi, 'complete'],
  [/\bmyriad(?: of)?\b/gi, 'many'],
  [/\bplethora of\b/gi, 'many'],
  [/\bgame[- ]?changer\b/gi, 'big shift'],
  [/\bserves as\b/gi, 'is'],
  [/\bboasts\b/gi, 'has'],
  [/\bembark on\b/gi, 'start'],
  [/\bunleash\b/gi, 'use'],
  [/\bharness\b/gi, 'use'],
  [/\belevate\b/gi, 'improve'],
  [/\bleverage\b/gi, 'use'],
  [/\bcornerstone\b/gi, 'base'],
  [/\bsynergy\b/gi, 'teamwork'],
  [/\brealm\b/gi, 'area'],
];

/**
 * Réduit les structures artificielles (« Ce n'est pas seulement X, c'est Y » / « It's not just X, it's Y »)
 * et limite les tirets cadratins « — » surutilisés.
 */
function softenStructuralTells(input: string, lang: AppLanguage): string {
  let text = input;

  if (lang === 'fr') {
    // Parallélisme négatif binaire
    text = text.replace(
      /\bce n['’]est pas (?:seulement|juste|simplement) ([^,.!?]+),\s*c['’]est ([^.!?]+)/gi,
      '$1, et surtout $2'
    );
    text = text.replace(
      /\bplus qu['’]un(?:e)? simple ([^,.!?]+),\s*c['’]est ([^.!?]+)/gi,
      'un(e) $1 conçu(e) comme $2'
    );
  } else if (lang === 'en') {
    text = text.replace(
      /\bit['’]s not (?:just|merely|only) ([^,.!?]+),\s*it['’]s ([^.!?]+)/gi,
      '$1, and also $2'
    );
  }

  // Remplacer les tirets cadratins « — » par une ponctuation humaine (virgule ou parenthèses)
  text = text.replace(/\s*—\s*([^—\n]{3,75})\s*—\s*/g, ', $1, ');
  text = text.replace(/\s+—\s+/g, ', ');
  text = text.replace(/—/g, ', ');

  // Éviter le sur-gras markdown répétitif dans les phrases courtes (garder le gras uniquement sur les vrais titres/noms)
  const boldCount = (text.match(/\*\*[^*]+\*\*/g) || []).length;
  if (boldCount > 4) {
    let seen = 0;
    text = text.replace(/\*\*([^*]+)\*\*/g, (full, inner) => {
      seen += 1;
      return seen <= 2 ? full : inner;
    });
  }

  // Nettoyer les doubles virgules / espaces parasites et re-capitaliser début de phrase
  text = text
    .replace(/,\s*,+/g, ',')
    .replace(/\s+([,.;:!?])/g, (m, p) => ([';', ':', '!', '?'].includes(p) ? ` ${p}` : p))
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/(^|[.!?]\s+)([a-zàâéèêëîïôùûüç])/g, (_, prefix: string, ch: string) => prefix + ch.toUpperCase())
    .trim();

  return text;
}

export function humanizeText(raw: string, lang: AppLanguage = 'fr'): string {
  if (!raw || !raw.trim()) return raw;
  let text = raw;

  const openers = lang === 'en' ? EN_BANNED_OPENERS : FR_BANNED_OPENERS;
  const vocab = lang === 'en' ? EN_VOCAB_REPLACEMENTS : FR_VOCAB_REPLACEMENTS;

  for (const [pattern, replacement] of openers) {
    text = text.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of vocab) {
    text = text.replace(pattern, replacement);
  }

  text = softenStructuralTells(text, lang);
  return text;
}

export function detectAiWritingSigns(raw: string): AiSignMatch[] {
  const matches: AiSignMatch[] = [];
  if (!raw) return matches;

  const emDashMatches = raw.match(/—/g);
  if (emDashMatches && emDashMatches.length > 0) {
    matches.push({
      category: 'em_dash',
      match: `${emDashMatches.length} tiret(s) cadratin(s) « — »`,
      suggestion: 'Remplacer par une virgule, un point ou des parenthèses.',
    });
  }

  const vocabHits = raw.match(
    /\b(delve|tapestry|testament|pivotal|underscore|crucial|robust|seamless|holistic|incontournable|synergie|plonger dans|tapisserie|moment charnière|game[- ]?changer|catalyser|sublimer)\b/gi
  );
  if (vocabHits) {
    Array.from(new Set(vocabHits.map((v) => v.toLowerCase()))).forEach((word) => {
      matches.push({
        category: 'ai_vocab',
        match: word,
        suggestion: 'Utiliser un mot simple et précis.',
      });
    });
  }

  const negMatch = raw.match(
    /(ce n['’]est pas (?:seulement|juste) [^,.!?]+,\s*c['’]est |it['’]s not just [^,.!?]+,\s*it['’]s )/i
  );
  if (negMatch) {
    matches.push({
      category: 'negative_parallelism',
      match: negMatch[0].trim(),
      suggestion: 'Aller droit au fait sans formule d’opposition.',
    });
  }

  const openerMatch = raw.match(
    /(il est important de noter|force est de constater|en conclusion|dans un monde où|it is important to note|in today['’]s world)/i
  );
  if (openerMatch) {
    matches.push({
      category: 'opener',
      match: openerMatch[0].trim(),
      suggestion: 'Couper l’introduction automatique.',
    });
  }

  return matches;
}

/**
 * Règles anti-tics IA à injecter dans les prompts système d'Andrea.
 * Basées sur Wikipedia: Signs of AI writing & les humaniseurs open-source GitHub.
 */
export const ANTI_AI_STYLE_RULES_FR = [
  'STYLE HUMAIN (inspiré de Wikipedia "Signs of AI writing" et des règles humanizer) :',
  '- Écris comme une personne réelle, calme et directe : phrases courtes ou moyennes, rythme varié.',
  '- Pas de tiret cadratin « — » à répétition : utilise des virgules, deux-points ou points.',
  '- Pas d’emphase artificielle ni de superlatifs creux (jamais « crucial », « incontournable », « révolutionnaire », « moment charnière », « robuste », « seamless », « paysage », « tapisserie », « plonger dans », « synergie », « propulser », « sublimer »).',
  '- Pas de formules d’opposition toutes faites (« Ce n’est pas seulement X, c’est Y » / « Plus qu’un simple X, c’est Y »).',
  '- Pas d’adjectifs ou d’exemples alignés systématiquement par trois (évite la règle de trois mécanique).',
  '- Pas d’ouvertures ou conclusions robotiques (« Force est de constater », « Il est important de noter », « En effet, », « Par ailleurs, », « En conclusion, », « En somme, »).',
  '- Utilise des verbes simples (« est », « a », « aide », « montre ») au lieu de « se positionne comme », « fait figure de », « témoigne de ».',
  '- Pas de gras abusif : réserve le gras uniquement à 1 ou 2 repères vraiment utiles.',
].join('\n');
