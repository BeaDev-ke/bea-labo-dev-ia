import {
  AspectRatio,
  ClipTransitionType,
  LumetriConfig,
  PhototextEraseBox,
  VideoMusicAnalysisResult,
  VideoScene,
} from '../types';
import { runOpuscarSkill } from './andreaSkillsService';
import { generateWhisperSubtitles } from './voiceService';
import { searchOnlineMusic, OnlineMusicTrack } from './musicSearchService';
import { fetchLiveGifKeyboard, LiveGifItem } from './gifSearchService';
import { generateImageZImageTurbo } from './videoService';
import { runVideoMusicReverseEngineering } from './videoMusicAnalyzerService';
import {
  LUMETRI_PRESETS,
  enhanceImageQualityHD,
  removeImageBackgroundAI,
} from './videoCompositorService';

export interface StudioTextItem {
  id: string;
  text: string;
  style: string;
  startTime: number;
  duration: number;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily?: string;
  isBold?: boolean;
  isItalic?: boolean;
  isUnderline?: boolean;
  isStrikethrough?: boolean;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  highlightColor?: string;
  inAnimation?: string;
  outAnimation?: string;
  curveAngle?: number;
  rotateZ?: number;
}

export interface StudioPlacedElement {
  uid: string;
  elementId: string;
  name: string;
  kind: 'image' | 'gif';
  src: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
}

export interface StudioSlidePage {
  id: string;
  title: string;
  frameId: string;
  bgCss: string;
  filterId: string;
  effectId: string;
  bodyEffectId: string;
  texts: StudioTextItem[];
  elements: StudioPlacedElement[];
  eraseBoxes?: PhototextEraseBox[];
}

export interface StudioSnapshot {
  scenes: VideoScene[];
  selectedSceneId: string;
  slides: StudioSlidePage[];
  activeSlideId: string;
  aspectRatio: AspectRatio;
  musicTrack: OnlineMusicTrack | null;
}

export interface AndreaStudioMutation {
  reply: string;
  nextScenes?: VideoScene[];
  nextSelectedSceneId?: string;
  nextSlides?: StudioSlidePage[];
  nextActiveSlideId?: string;
  nextAspectRatio?: AspectRatio;
  nextMusicTrack?: OnlineMusicTrack;
  nextAudioClip?: { track: OnlineMusicTrack; startTime: number; endTime: number };
  nextSubtitles?: Array<{ id: number; startTime: number; endTime: number; text: string }>;
  mediaAnalysis?: VideoMusicAnalysisResult;
  previewTransitionAtSec?: number;
  triggerPlay?: boolean;
}

function detectTransitionFromPrompt(p: string): { type: ClipTransitionType; label: string } {
  if (p.includes('flash') || p.includes('blanc')) return { type: 'white_flash', label: 'Flash blanc' };
  if (p.includes('whip') || p.includes('fouet') || p.includes('pan')) return { type: 'whip_pan', label: 'Whip Pan cinématique' };
  if (p.includes('pouss') || p.includes('push')) return { type: 'push', label: 'Pousser' };
  if (p.includes('gliss') || p.includes('slide')) return { type: 'slide', label: 'Glisser' };
  if (p.includes('zoom arrière') || p.includes('zoom arriere') || p.includes('dezoom') || p.includes('dézoom')) {
    return { type: 'zoom_out', label: 'Zoom arrière' };
  }
  if (p.includes('zoom')) return { type: 'zoom_in', label: 'Zoom avant' };
  if (p.includes('masqu') || p.includes('rideau') || p.includes('wipe')) return { type: 'masking', label: 'Masquage' };
  if (p.includes('cut') || p.includes('net') || p.includes('sec')) return { type: 'cut', label: 'Cut direct' };
  return { type: 'fade', label: 'Fondu enchaîné' };
}

/**
 * Exécute les compétences internes d'Andrea directement à partir du langage naturel
 * (aucun bouton de compétence exposé : illustration logique, montage multi-vidéo,
 * étalonnage Lumetri, retouche texte photo, rythme dynamique, ajout de GIFs & musique).
 */
export async function executeAndreaMontageInstruction(
  rawPrompt: string,
  state: StudioSnapshot
): Promise<AndreaStudioMutation> {
  const prompt = rawPrompt.trim();
  const p = prompt.toLowerCase();
  const activeSlide = state.slides.find((s) => s.id === state.activeSlideId) || state.slides[0];
  const actionsDone: string[] = [];

  let nextScenes = state.scenes.map((s) => ({ ...s }));
  let nextSlides: StudioSlidePage[] = state.slides.map((sl) => ({
    ...sl,
    texts: [...sl.texts],
    elements: [...sl.elements],
    eraseBoxes: [...(sl.eraseBoxes || [])],
  }));
  let nextSelectedSceneId = state.selectedSceneId;
  let nextActiveSlideId = state.activeSlideId;
  let nextAspectRatio = state.aspectRatio;
  let nextMusicTrack: OnlineMusicTrack | undefined;
  let nextAudioClip: { track: OnlineMusicTrack; startTime: number; endTime: number } | undefined;
  let nextSubtitles: Array<{ id: number; startTime: number; endTime: number; text: string }> | undefined;
  let mediaAnalysis: VideoMusicAnalysisResult | undefined;
  let previewTransitionAtSec: number | undefined;
  let triggerPlay = false;

  // 0. RÉTRO-INGÉNIERIE VIDÉO & MUSIQUE (compétence interne sans bouton : ce qui a marché, pourquoi & application directe)
  const wantsMediaReverseEngineering =
    p.includes('analyse') ||
    p.includes('analyser') ||
    p.includes('décortique') ||
    p.includes('decortique') ||
    p.includes('rétro-ingénierie') ||
    p.includes('retro-ingenierie') ||
    p.includes('reverse engineer') ||
    p.includes('ce qui a marché') ||
    p.includes('ce qui a marche') ||
    p.includes('pourquoi ça marche') ||
    p.includes('pourquoi ca marche') ||
    p.includes('mêmes méthodes') ||
    p.includes('memes methodes');

  if (wantsMediaReverseEngineering) {
    mediaAnalysis = await runVideoMusicReverseEngineering({
      track: state.musicTrack,
      query: prompt,
      clientProjectGoal: state.scenes[0]?.description || prompt,
    });

    const pacing = Math.max(1.4, Math.min(3.2, mediaAnalysis.cutPacingSec || 2.1));
    let cursor = 0;
    nextScenes = nextScenes.map((sc, idx) => {
      const start = Number(cursor.toFixed(1));
      const end = Number((cursor + pacing).toFixed(1));
      cursor = end;
      return {
        ...sc,
        startTime: start,
        endTime: end,
        duration: pacing,
        transitionToNext:
          idx < nextScenes.length - 1
            ? idx === 0
              ? 'white_flash'
              : 'zoom_in'
            : sc.transitionToNext,
        transitionDuration: 0.45,
      };
    });

    if (!state.musicTrack && mediaAnalysis.recommendedMusicQuery) {
      const suggestedTracks = await searchOnlineMusic(mediaAnalysis.recommendedMusicQuery);
      if (suggestedTracks[0]) {
        nextMusicTrack = suggestedTracks[0];
        nextAudioClip = {
          track: suggestedTracks[0],
          startTime: 0,
          endTime: Math.max(6, Math.round(cursor)),
        };
      }
    }

    actionsDone.push(
      `Rétro-ingénierie terminée (${mediaAnalysis.estimatedBpm} BPM · pic ${mediaAnalysis.peakMomentSec}s · coupes ~${mediaAnalysis.cutPacingSec}s)`
    );
    actionsDone.push(
      `Pourquoi ça marche : ${mediaAnalysis.whyItWorked[0] || mediaAnalysis.hookAnalysis}`
    );
    actionsDone.push(
      `Méthode appliquée directement sur votre timeline (${pacing}s/plan et transitions calibrées)`
    );
  }

  // 1. ILLUSTRATION DE TEXTE / DIAPORAMA LOGIQUE (compétence interne de segmentation & narration visuelle)
  const wantsTextIllustration =
    p.includes('illustre') ||
    p.includes('diapo') ||
    p.includes('scène') ||
    p.includes('scene') ||
    p.includes('découpe ce texte') ||
    p.includes('decoupe ce texte') ||
    prompt.length > 140;

  if (wantsTextIllustration && !p.includes('transition') && !p.includes('gif')) {
    const cleanText = prompt
      .replace(/^(illustre|crée des diapos avec|mets en scènes?|découpe ce texte)\s*:?\s*/i, '')
      .trim() || prompt;

    const styleId =
      p.includes('tableau') || p.includes('croquis')
        ? 'sketch_board'
        : p.includes('peinture') || p.includes('artistique')
        ? 'painting_illustration'
        : p.includes('diagramme') || p.includes('schéma')
        ? 'line_diagrams'
        : p.includes('gravure') || p.includes('presse')
        ? 'print_printmaking'
        : 'edit_documentary';

    const opusProject = await runOpuscarSkill(cleanText, styleId);
    const paletteBgs = [
      'linear-gradient(155deg, #1b2458 0%, #0d122c 100%)',
      'linear-gradient(155deg, #3b1d7a 0%, #110b29 100%)',
      'linear-gradient(155deg, #0c4a6e 0%, #090d1f 100%)',
      'linear-gradient(155deg, #831843 0%, #1e1b4b 100%)',
      'linear-gradient(155deg, #065f46 0%, #061612 100%)',
      'linear-gradient(155deg, #92400e 0%, #1c1008 100%)',
    ];

    const generatedSlides: StudioSlidePage[] = opusProject.scenes.map((sc, idx) => ({
      id: `slide_ai_${Date.now()}_${idx}`,
      title: sc.title || `Page ${idx + 1}`,
      frameId: activeSlide?.frameId || '9:16',
      bgCss: paletteBgs[idx % paletteBgs.length],
      filterId: 'none',
      effectId: idx % 2 === 0 ? 'glow' : 'none',
      bodyEffectId: 'none',
      texts: [
        {
          id: `txt_h_${Date.now()}_${idx}`,
          text: sc.title,
          style: 'titre',
          startTime: 0,
          duration: sc.duration,
          x: 50,
          y: 34,
          fontSize: 28,
          color: '#ffffff',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          isBold: true,
          textAlign: 'center',
          highlightColor: 'rgba(37, 99, 235, 0.28)',
          inAnimation: 'Glissement haut',
        },
        {
          id: `txt_b_${Date.now()}_${idx}`,
          text: sc.narration,
          style: 'editorial',
          startTime: 0.2,
          duration: sc.duration,
          x: 50,
          y: 62,
          fontSize: 17,
          color: '#e2e8f0',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          isBold: false,
          textAlign: 'center',
          highlightColor: 'transparent',
          inAnimation: 'Fondu doux',
        },
      ],
      elements: [],
      eraseBoxes: [],
    }));

    if (generatedSlides.length > 0) {
      nextSlides = generatedSlides;
      nextActiveSlideId = generatedSlides[0].id;
    }

    let cursor = 0;
    nextScenes = opusProject.scenes.map((sc, idx) => {
      const start = Number(cursor.toFixed(1));
      const end = Number((cursor + sc.duration).toFixed(1));
      cursor = end;
      const existingMedia = state.scenes[idx]?.mediaUrl;
      return {
        id: `sc_ai_${idx + 1}_${Date.now()}`,
        sceneNumber: idx + 1,
        startTime: start,
        endTime: end,
        duration: sc.duration,
        thumbnailUrl: state.scenes[idx]?.thumbnailUrl || '',
        mediaUrl: existingMedia,
        mediaType: existingMedia ? 'video' : undefined,
        trackLayer: idx % 2 === 0 ? 1 : 2,
        description: sc.title,
        cameraMovement: idx % 2 === 0 ? 'Dolly In' : 'Orbit fluide',
        colorGrade: opusProject.styleLabel,
        subtitleSnippet: sc.narration,
        transitionToNext: idx % 2 === 0 ? 'zoom_in' : 'fade',
        transitionDuration: 0.7,
        speed: 1,
        speedCurve: 'normal',
      };
    });
    nextSelectedSceneId = nextScenes[0]?.id || nextSelectedSceneId;
    nextSubtitles = opusProject.subtitles;
    actionsDone.push(
      `${opusProject.scenes.length} pages & séquences structurées automatiquement (${opusProject.styleLabel}) avec sous-titres synchronisés`
    );
  }

  // 2. TRANSITION RÉELLE ENTRE DEUX VIDÉOS (Clip 1 <-> Clip 2)
  if (
    p.includes('transition') ||
    p.includes('deux vidéo') ||
    p.includes('deux video') ||
    p.includes('2 vidéo') ||
    p.includes('2 video') ||
    p.includes('enchaîn') ||
    p.includes('enchain') ||
    p.includes('fondu') ||
    p.includes('flash blanc') ||
    p.includes('whip') ||
    p.includes('raccord')
  ) {
    const { type, label } = detectTransitionFromPrompt(p);
    const durMatch = prompt.match(/(\d+(?:[.,]\d+)?)\s*(?:s|sec|seconde)/i);
    const transDur = durMatch ? Math.max(0.25, Math.min(2.2, parseFloat(durMatch[1].replace(',', '.')))) : 0.8;

    if (nextScenes.length < 2) {
      const base = nextScenes[0];
      const secondStart = base ? base.endTime : 3.5;
      nextScenes = [
        base || {
          id: `sc_v1_${Date.now()}`,
          sceneNumber: 1,
          startTime: 0,
          endTime: 3.5,
          duration: 3.5,
          thumbnailUrl: '',
          trackLayer: 1,
          description: 'Vidéo 1 (Ouverture)',
          cameraMovement: 'Plan fixe',
          colorGrade: 'Neutre',
          transitionToNext: type,
          transitionDuration: transDur,
        },
        {
          id: `sc_v2_${Date.now() + 1}`,
          sceneNumber: 2,
          startTime: secondStart,
          endTime: secondStart + 3.5,
          duration: 3.5,
          thumbnailUrl: '',
          trackLayer: 2,
          description: 'Vidéo 2 (Enchaînement)',
          cameraMovement: 'Travelling',
          colorGrade: 'Neutre',
          transitionToNext: 'fade',
          transitionDuration: 0.6,
        },
      ];
    }

    nextScenes = nextScenes.map((sc, idx) =>
      idx < nextScenes.length - 1
        ? { ...sc, transitionToNext: type, transitionDuration: transDur }
        : sc
    );

    const clip1End = nextScenes[0]?.endTime || 3;
    previewTransitionAtSec = Math.max(0, Number((clip1End - Math.min(transDur, 0.7)).toFixed(2)));
    triggerPlay = true;

    const loadedVideos = nextScenes.filter((s) => Boolean(s.mediaUrl)).length;
    if (loadedVideos >= 2) {
      actionsDone.push(
        `Transition « ${label} » (${transDur}s) appliquée entre vos 2 vidéos et lancée en lecture directe`
      );
    } else {
      actionsDone.push(
        `Transition « ${label} » (${transDur}s) configurée entre Clip 1 et Clip 2 — cliquez sur « + Insertion → Fichier multimédia » pour ajouter un deuxième média si besoin`
      );
    }
  }

  // 3. FORMAT / RATIO (9:16, 16:9, 1:1, 4:5)
  if (p.includes('16:9') || p.includes('miniature') || p.includes('paysage') || p.includes('horizontal')) {
    nextAspectRatio = '16:9';
    nextSlides = nextSlides.map((sl) => (sl.id === nextActiveSlideId ? { ...sl, frameId: '16:9' } : sl));
    actionsDone.push('Format basculé en 16:9 Paysage HD');
  } else if (p.includes('1:1') || p.includes('carré') || p.includes('carre')) {
    nextAspectRatio = '1:1';
    nextSlides = nextSlides.map((sl) => (sl.id === nextActiveSlideId ? { ...sl, frameId: '1:1' } : sl));
    actionsDone.push('Format basculé en 1:1 Carré');
  } else if (p.includes('4:5') || p.includes('portrait')) {
    nextAspectRatio = '4:5';
    nextSlides = nextSlides.map((sl) => (sl.id === nextActiveSlideId ? { ...sl, frameId: '4:5' } : sl));
    actionsDone.push('Format basculé en 4:5 Portrait');
  } else if (p.includes('9:16') || p.includes('vertical') || p.includes('reel') || p.includes('short')) {
    nextAspectRatio = '9:16';
    nextSlides = nextSlides.map((sl) => (sl.id === nextActiveSlideId ? { ...sl, frameId: '9:16' } : sl));
    actionsDone.push('Format basculé en 9:16 Vertical');
  }

  // 4. ÉTALONNAGE COULEUR LUMETRI & FILTRES
  if (
    p.includes('lumetri') ||
    p.includes('couleur') ||
    p.includes('cinéma') ||
    p.includes('cinema') ||
    p.includes('rétro') ||
    p.includes('retro') ||
    p.includes('noir et blanc') ||
    p.includes('n&b') ||
    p.includes('lumineux') ||
    p.includes('chaud') ||
    p.includes('étalon') ||
    p.includes('etalon')
  ) {
    let chosenPreset = LUMETRI_PRESETS[1]; // Cinéma Teal & Orange
    let filterId = 'film';
    if (p.includes('noir et blanc') || p.includes('n&b')) {
      chosenPreset = LUMETRI_PRESETS[3];
      filterId = 'bw';
    } else if (p.includes('rétro') || p.includes('retro') || p.includes('vintage')) {
      chosenPreset = LUMETRI_PRESETS[2];
      filterId = 'retro';
    } else if (p.includes('lumineux') || p.includes('clair') || p.includes('studio')) {
      chosenPreset = LUMETRI_PRESETS[5];
      filterId = 'none';
    } else if (p.includes('mmv') || p.includes('néon') || p.includes('neon')) {
      chosenPreset = LUMETRI_PRESETS[4];
      filterId = 'cyber';
    }

    const patchedLumetri: LumetriConfig = {
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
      temperature: 0,
      tint: 0,
      vibrance: 0,
      saturation: 100,
      vignette: 0,
      ...chosenPreset.lumetri,
    };

    nextScenes = nextScenes.map((sc) => ({
      ...sc,
      colorGrade: chosenPreset.label,
      lumetri: patchedLumetri,
    }));
    nextSlides = nextSlides.map((sl) =>
      sl.id === nextActiveSlideId ? { ...sl, filterId } : sl
    );
    actionsDone.push(`Étalonnage Lumetri « ${chosenPreset.label} » appliqué aux plans actifs`);
  }

  // 5. RYTHME & ADAPTATION DE STYLE / STRUCTURE (compétence interne Replica & rythme)
  if (
    p.includes('dynamique') ||
    p.includes('rapide') ||
    p.includes('speed') ||
    p.includes('rythme') ||
    p.includes('ralenti') ||
    p.includes('reprodui') ||
    p.includes('clone') ||
    p.includes('adapte le style') ||
    p.includes('duo') ||
    p.includes('grille')
  ) {
    const isSlow = p.includes('ralenti') || p.includes('slow');
    const speedVal = isSlow ? 0.65 : 1.25;
    nextScenes = nextScenes.map((sc, idx) => ({
      ...sc,
      speed: speedVal,
      speedCurve: isSlow ? 'hero' : 'montage',
      transitionToNext: idx < nextScenes.length - 1 ? (isSlow ? 'fade' : 'zoom_in') : sc.transitionToNext,
      animation: {
        inAnim: isSlow ? 'Zoom doux' : 'Impact dynamique',
        outAnim: 'Glissement',
        comboAnim: 'Rebond Cinéma',
        duration: 0.6,
      },
    }));
    if (p.includes('duo')) {
      nextSlides = nextSlides.map((sl) => (sl.id === nextActiveSlideId ? { ...sl, frameId: 'duo_h' } : sl));
      actionsDone.push('Mise en page adaptée en cadre Duo Côte à Côte');
    } else if (p.includes('grille')) {
      nextSlides = nextSlides.map((sl) => (sl.id === nextActiveSlideId ? { ...sl, frameId: 'grid_4' } : sl));
      actionsDone.push('Mise en page adaptée en Grille 2×2');
    } else {
      actionsDone.push(
        isSlow
          ? 'Ralenti cinématique 0.65x avec courbe Héroïsme activé'
          : 'Rythme dynamique 1.25x avec zooms enchaînés et courbe Montage activé'
      );
    }
  }

  // 6. RETOUCHE TEXTE PHOTO & TYPOGRAPHIE / GRAPHISMES ESSENTIELS
  if (p.includes('efface') || p.includes('gomme')) {
    nextSlides = nextSlides.map((sl) =>
      sl.id === nextActiveSlideId
        ? {
            ...sl,
            eraseBoxes: [
              ...(sl.eraseBoxes || []),
              {
                id: `erase_ai_${Date.now()}`,
                x: 22,
                y: 72,
                width: 56,
                height: 16,
                sampledColor: '#131b3d',
                label: 'Zone reconstruite',
              },
            ],
          }
        : sl
    );
    actionsDone.push('Zone de texte d’arrière-plan masquée & reconstruite sur le canevas');
  }

  const textQuoteMatch = prompt.match(/["«']([^"»']{2,80})["»']/);
  if (
    textQuoteMatch ||
    p.includes('ajoute un titre') ||
    p.includes('mets un titre') ||
    p.includes('lower third') ||
    p.includes('bandeau')
  ) {
    const titleStr = textQuoteMatch ? textQuoteMatch[1] : 'Titre Essentiel Studio';
    const isLowerThird = p.includes('lower') || p.includes('bandeau');
    nextSlides = nextSlides.map((sl) =>
      sl.id === nextActiveSlideId
        ? {
            ...sl,
            texts: [
              ...sl.texts,
              {
                id: `txt_ai_${Date.now()}`,
                text: titleStr,
                style: isLowerThird ? 'bandeau' : 'titre',
                startTime: 0,
                duration: 4.5,
                x: isLowerThird ? 42 : 50,
                y: isLowerThird ? 82 : 24,
                fontSize: isLowerThird ? 20 : 28,
                color: '#ffffff',
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                isBold: true,
                textAlign: 'center',
                highlightColor: isLowerThird ? '#2563eb' : 'transparent',
                inAnimation: 'Glissement latéral',
                rotateZ: p.includes('courb') || p.includes('3d') ? -4 : 0,
                curveAngle: p.includes('courb') ? 32 : 0,
              },
            ],
          }
        : sl
    );
    actionsDone.push(`Texte « ${titleStr} » ajouté et mis en page sur la diapo active`);
  }

  // 7. SOUS-TITRES AUTOMATIQUES
  if (p.includes('sous-titre') || p.includes('sous titre') || p.includes('srt')) {
    const fullScript = nextScenes.map((s) => s.subtitleSnippet || s.description).join('. ');
    const totalDur = nextScenes.reduce((acc, s) => acc + s.duration, 0) || 6;
    const { cues } = await generateWhisperSubtitles(fullScript, totalDur);
    nextSubtitles = cues;
    actionsDone.push(`${cues.length} blocs de sous-titres synchronisés générés sur la piste texte`);
  }

  // 8. AJOUT DE GIF RÉEL EN DIRECT
  if (p.includes('gif')) {
    const gifKeyword = prompt
      .replace(/.*?\bgif\b\s*(de|d'|du|avec)?\s*/i, '')
      .trim() || 'bravo';
    const res = await fetchLiveGifKeyboard({ category: 'trending', query: gifKeyword });
    const picked: LiveGifItem | undefined = res.items[0];
    if (picked) {
      nextSlides = nextSlides.map((sl) =>
        sl.id === nextActiveSlideId
          ? {
              ...sl,
              elements: [
                ...sl.elements,
                {
                  uid: `gif_ai_${Date.now()}`,
                  elementId: picked.id,
                  name: picked.name,
                  kind: 'gif',
                  src: picked.url,
                  x: 72,
                  y: 28,
                  size: 26,
                  rotation: 0,
                },
              ],
            }
          : sl
      );
      actionsDone.push(`GIF réel « ${picked.name} » inséré directement sur la scène active`);
    }
  }

  // 9. MUSIQUE / BANDE SON EN LIGNE (avec intervalle temporel optionnel, ex. "de 10 à 32s")
  if (p.includes('musique') || p.includes('son ') || p.includes('audio') || p.includes('beat')) {
    const cleanMusQuery = prompt
      .replace(/.*?\b(musique|son|audio|piste)\b\s*(de|d'|du|avec)?\s*/i, '')
      .replace(/de\s+\d+\s*(?:à|a|-)\s*\d+\s*s?/gi, '')
      .trim();
    const musQuery = p.includes('lofi')
      ? 'lofi chill'
      : p.includes('épique') || p.includes('epique') || p.includes('cinéma')
      ? 'epic trailer'
      : p.includes('trap') || p.includes('rap')
      ? 'trap beat'
      : cleanMusQuery.length >= 2
      ? cleanMusQuery
      : 'instrumental';
    const tracks = await searchOnlineMusic(musQuery);
    if (tracks[0]) {
      const rangeMatch = prompt.match(/(?:de|entre)\s+(\d+(?:[.,]\d+)?)\s*s?\s*(?:à|a|et|-)\s*(\d+(?:[.,]\d+)?)\s*s?/i);
      const startTime = rangeMatch ? Math.max(0, parseFloat(rangeMatch[1].replace(',', '.'))) : 0;
      const endTime = rangeMatch
        ? Math.max(startTime + 1, parseFloat(rangeMatch[2].replace(',', '.')))
        : Math.max(4, Number((tracks[0].duration || 15).toFixed(1)));
      nextMusicTrack = tracks[0];
      nextAudioClip = { track: tracks[0], startTime, endTime };
      actionsDone.push(
        `Piste audio « ${tracks[0].title} » (${tracks[0].artist}) placée sur sa propre piste (${startTime}s → ${endTime}s)`
      );
    }
  }

  // 9B. GÉNÉRATION D'IMAGE SUR MESURE (Studio Visuel Andrea)
  if (
    (p.includes('génère une image') ||
      p.includes('genere une image') ||
      p.includes('crée une image') ||
      p.includes('cree une image') ||
      p.includes('image de ') ||
      p.includes('visuel de ')) &&
    !p.includes('arrière-plan') &&
    !p.includes('qualité')
  ) {
    const gen = await generateImageZImageTurbo(prompt);
    if (gen.imageUrl) {
      nextSlides = nextSlides.map((sl) =>
        sl.id === nextActiveSlideId
          ? {
              ...sl,
              elements: [
                ...sl.elements,
                {
                  uid: `img_gen_${Date.now()}`,
                  elementId: `zimg_${Date.now()}`,
                  name: 'Visuel généré',
                  kind: 'image',
                  src: gen.imageUrl!,
                  x: 50,
                  y: 50,
                  size: 56,
                  rotation: 0,
                },
              ],
            }
          : sl
      );
      actionsDone.push('Visuel généré haute définition ajouté directement sur votre scène active');
    }
  }

  // 9C. INVERSER / FIGER / MASQUE / CHROMA KEY
  if (p.includes('invers') || p.includes('reverse')) {
    nextScenes = nextScenes.map((sc) =>
      sc.id === nextSelectedSceneId ? { ...sc, isReversed: !sc.isReversed } : sc
    );
    actionsDone.push('Sens de lecture inversé sur le plan sélectionné');
  }
  if (p.includes('fige') || p.includes('freeze') || p.includes('arrêt sur image')) {
    nextScenes = nextScenes.map((sc) =>
      sc.id === nextSelectedSceneId ? { ...sc, isFrozen: !sc.isFrozen } : sc
    );
    actionsDone.push('Arrêt sur image appliqué sur le plan sélectionné');
  }
  if (p.includes('masque cercle') || p.includes('masque rond') || p.includes('circulaire')) {
    nextScenes = nextScenes.map((sc) =>
      sc.id === nextSelectedSceneId
        ? { ...sc, mask: { type: 'circle', feather: 10, scale: 78, x: 50, y: 50 } }
        : sc
    );
    actionsDone.push('Masque circulaire appliqué au plan actif');
  }
  if (p.includes('fond vert') || p.includes('chroma')) {
    nextScenes = nextScenes.map((sc) =>
      sc.id === nextSelectedSceneId
        ? {
            ...sc,
            chromaKey: { enabled: true, keyColor: '#22c55e', tolerance: 35, edgeFeather: 6 },
          }
        : sc
    );
    actionsDone.push('Incrustation Chroma Key activée sur le plan actif');
  }

  // 10. SUPPRIMER L'ARRIÈRE-PLAN D'UN VISUEL / ÉLÉMENT
  if (
    p.includes('arrière-plan') ||
    p.includes('arriere-plan') ||
    p.includes('arriere plan') ||
    p.includes('enlève le fond') ||
    p.includes('enleve le fond') ||
    p.includes('supprimer le fond') ||
    p.includes('détoure') ||
    p.includes('detoure')
  ) {
    const targetEl = activeSlide?.elements.find((e) => e.kind === 'image') || activeSlide?.elements[0];
    const targetScene = nextScenes.find((s) => s.mediaType === 'image' && s.mediaUrl) || nextScenes.find((s) => s.thumbnailUrl);
    const srcUrl = targetEl?.src || targetScene?.mediaUrl || targetScene?.thumbnailUrl;

    if (srcUrl) {
      const rmRes = await removeImageBackgroundAI(srcUrl);
      if (targetEl) {
        nextSlides = nextSlides.map((sl) =>
          sl.id === nextActiveSlideId
            ? {
                ...sl,
                elements: sl.elements.map((el) =>
                  el.uid === targetEl.uid ? { ...el, src: rmRes.dataUrl, name: `${el.name} (détouré)` } : el
                ),
              }
            : sl
        );
      } else if (targetScene) {
        nextScenes = nextScenes.map((sc) =>
          sc.id === targetScene.id
            ? { ...sc, mediaUrl: rmRes.dataUrl, thumbnailUrl: rmRes.dataUrl }
            : sc
        );
      }
      actionsDone.push(`Arrière-plan supprimé (${rmRes.method}) avec transparence PNG`);
    } else {
      nextSlides = nextSlides.map((sl) =>
        sl.id === nextActiveSlideId ? { ...sl, bgCss: 'linear-gradient(155deg, #0b1024 0%, #090d1f 100%)' } : sl
      );
      actionsDone.push('Fond de scène nettoyé — insérez une photo ou un élément pour détourage automatique');
    }
  }

  // 11. AMÉLIORER LA QUALITÉ / NETTETÉ HD D'UNE IMAGE
  if (
    p.includes('qualité') ||
    p.includes('qualite') ||
    p.includes('upscale') ||
    p.includes('netteté') ||
    p.includes('nettete') ||
    p.includes('4k') ||
    p.includes('plus net')
  ) {
    const targetEl = activeSlide?.elements.find((e) => e.kind === 'image') || activeSlide?.elements[0];
    const targetScene = nextScenes.find((s) => s.mediaType === 'image' && s.mediaUrl) || nextScenes.find((s) => s.thumbnailUrl);
    const srcUrl = targetEl?.src || targetScene?.mediaUrl || targetScene?.thumbnailUrl;

    if (srcUrl) {
      const hdRes = await enhanceImageQualityHD(srcUrl);
      if (targetEl) {
        nextSlides = nextSlides.map((sl) =>
          sl.id === nextActiveSlideId
            ? {
                ...sl,
                elements: sl.elements.map((el) =>
                  el.uid === targetEl.uid ? { ...el, src: hdRes.dataUrl, name: `${el.name} (HD)` } : el
                ),
              }
            : sl
        );
      } else if (targetScene) {
        nextScenes = nextScenes.map((sc) =>
          sc.id === targetScene.id ? { ...sc, mediaUrl: hdRes.dataUrl, thumbnailUrl: hdRes.dataUrl } : sc
        );
      }
      actionsDone.push(`Qualité visuelle améliorée en HD (${hdRes.width}×${hdRes.height} px) avec netteté renforcée`);
    } else {
      const hdPreset = LUMETRI_PRESETS[5];
      nextScenes = nextScenes.map((sc) => ({
        ...sc,
        colorGrade: 'Studio HD Netteté',
        lumetri: {
          exposure: 6,
          contrast: 18,
          highlights: 8,
          shadows: 12,
          whites: 8,
          blacks: -8,
          temperature: 0,
          tint: 0,
          vibrance: 24,
          saturation: 112,
          vignette: 0,
          ...hdPreset.lumetri,
        },
      }));
      actionsDone.push('Clarté HD, micro-contraste et vibrance appliqués aux plans de la timeline');
    }
  }

  // 12. MODE HAUTE RÉTENTION (Punch Zooms, Coupes rapides, Captions Pop)
  if (
    p.includes('haute rétention') ||
    p.includes('haute retention') ||
    p.includes('dynamise') ||
    p.includes('rétention') ||
    p.includes('retention') ||
    p.includes('punch') ||
    p.includes('silence')
  ) {
    let cursor = 0;
    const retentionPreset = LUMETRI_PRESETS[4];
    nextScenes = nextScenes.map((sc, idx) => {
      const dur = Math.max(1.8, Math.min(2.4, sc.duration || 2.2));
      const start = Number(cursor.toFixed(1));
      const end = Number((cursor + dur).toFixed(1));
      cursor = end;
      return {
        ...sc,
        sceneNumber: idx + 1,
        startTime: start,
        endTime: end,
        duration: dur,
        speed: 1.15,
        speedCurve: 'montage',
        transitionToNext: idx < nextScenes.length - 1 ? (idx % 2 === 0 ? 'white_flash' : 'whip_pan') : sc.transitionToNext,
        transitionDuration: 0.35,
        colorGrade: 'Rétention CTR Boost',
        transform: {
          x: 0,
          y: 0,
          scale: idx % 2 === 0 ? 114 : 100,
          rotation: 0,
          opacity: 100,
          anchorX: 50,
          anchorY: 50,
        },
        lumetri: {
          exposure: 4,
          contrast: 26,
          highlights: 12,
          shadows: 6,
          whites: 10,
          blacks: -12,
          temperature: 4,
          tint: 0,
          vibrance: 36,
          saturation: 132,
          vignette: 12,
          ...retentionPreset.lumetri,
        },
      };
    });

    const fullScript = nextScenes.map((s) => s.subtitleSnippet || s.description).join('. ');
    const { cues } = await generateWhisperSubtitles(fullScript, Math.max(2, cursor));
    nextSubtitles = cues;
    nextSlides = nextSlides.map((sl) =>
      sl.id === nextActiveSlideId
        ? {
            ...sl,
            texts: sl.texts.map((t) => ({
              ...t,
              color: '#facc15',
              isBold: true,
              fontFamily: 'Impact, Charcoal, sans-serif',
              inAnimation: 'Rebond Pop',
            })),
          }
        : sl
    );
    triggerPlay = true;
    actionsDone.push(
      'Montage Haute Rétention appliqué : coupes dynamiques (~2.2s), Punch Zooms alternés 114%, transitions Flash/Whip et sous-titres cinétiques jaunes'
    );
  }

  if (actionsDone.length === 0) {
    return {
      reply:
        "Je peux agir directement sur ton montage et tes visuels : demande-moi par exemple « Optimise pour une rétention maximale », « Supprime l'arrière-plan de l'image », « Améliore la qualité en HD », « Ajoute une transition flash blanc entre mes deux vidéos » ou « Illustre ce texte en plusieurs pages : ... ».",
    };
  }

  return {
    reply: `Modifications appliquées sur votre espace :\n• ${actionsDone.join('\n• ')}`,
    nextScenes,
    nextSelectedSceneId,
    nextSlides,
    nextActiveSlideId,
    nextAspectRatio,
    nextMusicTrack,
    nextAudioClip,
    nextSubtitles,
    mediaAnalysis,
    previewTransitionAtSec,
    triggerPlay,
  };
}
