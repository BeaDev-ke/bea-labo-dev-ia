import { MontageTimelineMarker } from './projectStorageService';
import { BUILTIN_MUSIC_TRACKS, BUILTIN_SFX_TRACKS, OnlineMusicTrack } from './musicSearchService';

export function formatMarkerTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return m > 0 ? `${m}m${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function extractRequestedSecond(text: string): number {
  const lower = text.toLowerCase();
  const minSec = lower.match(/(\d{1,2})\s*(?:m|min|:)\s*(\d{1,2})\s*s?/);
  if (minSec) {
    return Math.max(0, parseInt(minSec[1], 10) * 60 + parseInt(minSec[2], 10));
  }
  const secMatch = lower.match(/(?:à|a|vers|au bout de|en)?\s*(\d{1,3})\s*(?:['’]?\s*s\b|sec(?:onde)?s?\b)/);
  if (secMatch) {
    return Math.max(0, parseInt(secMatch[1], 10));
  }
  if (/dès le début|au début|à l'ouverture|start|beginning/.test(lower)) return 0;
  return 0;
}

export function isMontageEditIntent(text: string, hasLoadedMedia: boolean): boolean {
  const lower = text.toLowerCase();
  if (!lower.trim()) return false;
  if (
    /(montage|monte[- ]?(moi|la|les|cette)|assemble|transition|éclairs?|eclair|agite|secou|shake|flash|zoom|ralenti|slow[- ]?mo|noir et blanc|sous[- ]?titres?|fond sonore|musique de fond|bruit de fond|chant d['’]oiseau|oiseaux?|pluie douce|feu de camp|vent léger|met[st]? (en fond|du son|une musique|un son|des éclairs|des transitions|un zoom))/.test(
      lower
    )
  ) {
    return true;
  }
  if (hasLoadedMedia && /(\d+\s*(?:['’]?s|sec)|retire|enleve|enlève|supprime|modifi|change|ajoute|coupe|baisse le son|monte le son)/.test(lower)) {
    return true;
  }
  return false;
}

export function findMatchingAudioFromText(text: string): OnlineMusicTrack | null {
  const lower = text.toLowerCase();
  const all = [...BUILTIN_SFX_TRACKS, ...BUILTIN_MUSIC_TRACKS];
  if (/oiseau|bird|gazouill|nature/.test(lower)) return all.find((t) => t.id === 'snd_13') || null;
  if (/pluie|rain|averse/.test(lower)) return all.find((t) => t.id === 'snd_11') || null;
  if (/vent|wind|arbre|souffle/.test(lower)) return all.find((t) => t.id === 'snd_14') || null;
  if (/feu de camp|cheminée|braise|fire/.test(lower)) return all.find((t) => t.id === 'snd_15') || null;
  if (/ruisseau|rivière|eau calme|stream/.test(lower)) return all.find((t) => t.id === 'snd_16') || null;
  if (/tonnerre|orage|éclair|eclair/.test(lower)) return all.find((t) => t.id === 'snd_7') || null;
  if (/lofi|chill|calme|doux/.test(lower)) return all.find((t) => t.id === 'mus_1') || null;
  if (/piano|émotion|emotion/.test(lower)) return all.find((t) => t.id === 'mus_5') || null;
  if (/trap|dynamique|rap/.test(lower)) return all.find((t) => t.id === 'mus_2') || null;
  if (/cinéma|épique|epique|cordes|trailer/.test(lower)) return all.find((t) => t.id === 'mus_3') || null;
  if (/synth|électro|electro|nuit/.test(lower)) return all.find((t) => t.id === 'mus_4') || null;
  if (/afro|groove|solaire/.test(lower)) return all.find((t) => t.id === 'mus_6') || null;
  return null;
}

export function parseMontageMarkersFromRequest(
  text: string,
  videoDurationSec = 45
): {
  markersToAdd: MontageTimelineMarker[];
  removeFilter?: MontageTimelineMarker['effectKind'] | 'all';
  matchedAudio?: OnlineMusicTrack | null;
  summaryLine: string;
} {
  const lower = text.toLowerCase();
  const atSec = Math.min(Math.max(0, videoDurationSec), extractRequestedSecond(text));
  const now = Date.now();
  const markersToAdd: MontageTimelineMarker[] = [];

  if (/(retire|enlève|enleve|supprime|efface)\s+(tout|tous les effets|la piste)/.test(lower)) {
    return {
      markersToAdd: [],
      removeFilter: 'all',
      summaryLine: 'Tous les marqueurs ont été retirés de la piste.',
    };
  }
  if (/(retire|enlève|enleve|supprime).*(éclair|eclair)/.test(lower)) {
    return { markersToAdd: [], removeFilter: 'lightning', summaryLine: 'Les éclairs ont été retirés.' };
  }
  if (/(retire|enlève|enleve|supprime).*(secou|agite|shake)/.test(lower)) {
    return { markersToAdd: [], removeFilter: 'shake', summaryLine: 'La secousse a été retirée.' };
  }
  if (/(retire|enlève|enleve|supprime).*(transition|fondu)/.test(lower)) {
    return { markersToAdd: [], removeFilter: 'fade', summaryLine: 'Les transitions douces ont été retirées.' };
  }
  if (/(retire|enlève|enleve|supprime).*(son|musique|audio|oiseau|pluie|vent)/.test(lower)) {
    return { markersToAdd: [], removeFilter: 'audio', summaryLine: 'Le son de fond a été retiré.' };
  }

  const hasLightning = /(éclair|eclair|foudre|orage|tonnerre)/.test(lower);
  const hasShake = /(agite|secou|trembl|shake|vibr)/.test(lower);
  const hasFade = /(transition[s]?\s+douce[s]?|fondu[s]?|en douceur|fade)/.test(lower);
  const hasZoom = /\b(zoom|rapproch|avant)\b/.test(lower);
  const hasFlash = /\bflash\b/.test(lower);
  const hasSubs = /(sous[- ]?titres?|texte|légende|legende)/.test(lower);
  const hasBw = /(noir et blanc|monochrome|désatur|desatur)/.test(lower);
  const hasSlowmo = /(ralenti|slow[- ]?mo|plus lent)/.test(lower);

  if (hasLightning && hasShake) {
    markersToAdd.push({
      id: `mk_${now}_ls`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 3),
      label: 'Secousse et animation avec des éclairs',
      effectKind: 'lightning',
    });
  } else if (hasLightning) {
    markersToAdd.push({
      id: `mk_${now}_lt`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 3),
      label: 'Animation avec des éclairs',
      effectKind: 'lightning',
    });
  } else if (hasShake) {
    markersToAdd.push({
      id: `mk_${now}_sh`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 2),
      label: 'Effet de secousse',
      effectKind: 'shake',
    });
  }

  if (hasFade) {
    markersToAdd.push({
      id: `mk_${now}_fd`,
      atSec: /(partout|entre les|les vidéos|ces vidéos)/.test(lower) ? 0 : atSec,
      endSec: Math.min(videoDurationSec, atSec + 2),
      label: /(partout|entre les|les vidéos|ces vidéos)/.test(lower)
        ? 'Transitions douces entre les plans'
        : 'Transition douce',
      effectKind: 'fade',
    });
  }

  if (hasZoom) {
    markersToAdd.push({
      id: `mk_${now}_zm`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 2.5),
      label: 'Zoom progressif',
      effectKind: 'zoom',
    });
  }

  if (hasFlash) {
    markersToAdd.push({
      id: `mk_${now}_fl`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 1),
      label: 'Flash lumineux',
      effectKind: 'flash',
    });
  }

  if (hasSubs) {
    markersToAdd.push({
      id: `mk_${now}_sb`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 4),
      label: 'Sous-titres synchronisés',
      effectKind: 'subtitles',
    });
  }

  if (hasBw) {
    markersToAdd.push({
      id: `mk_${now}_bw`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 4),
      label: 'Passage en noir et blanc',
      effectKind: 'bw',
    });
  }

  if (hasSlowmo) {
    markersToAdd.push({
      id: `mk_${now}_sl`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 3),
      label: 'Ralenti fluide',
      effectKind: 'slowmo',
    });
  }

  const matchedAudio = /(fond|musique|son\b|audio|bruit|oiseau|pluie|vent|feu|ruisseau|lofi|piano|trap)/.test(lower)
    ? findMatchingAudioFromText(text)
    : null;

  if (matchedAudio) {
    markersToAdd.push({
      id: `mk_${now}_au`,
      atSec: 0,
      endSec: videoDurationSec,
      label: `${matchedAudio.title} (fond sonore)`,
      effectKind: 'audio',
    });
  }

  // Si aucune balise précise n'est reconnue mais c'est une demande de montage libre, placer un repère résumé propre
  if (markersToAdd.length === 0 && text.trim().length > 4) {
    const shortLabel = text
      .trim()
      .replace(/^(ajoute|mets|met|fait|fais|peux[- ]tu|je veux que)\s+/i, '')
      .slice(0, 56);
    markersToAdd.push({
      id: `mk_${now}_cu`,
      atSec,
      endSec: Math.min(videoDurationSec, atSec + 3),
      label: shortLabel.charAt(0).toUpperCase() + shortLabel.slice(1),
      effectKind: 'custom',
    });
  }

  const summaryParts = markersToAdd.map((m) => `${formatMarkerTime(m.atSec)} : ${m.label}`);
  const summaryLine =
    summaryParts.length > 0
      ? `Ajouté sur la piste — ${summaryParts.join(' · ')}.`
      : 'La piste a été mise à jour.';

  return { markersToAdd, matchedAudio, summaryLine };
}
