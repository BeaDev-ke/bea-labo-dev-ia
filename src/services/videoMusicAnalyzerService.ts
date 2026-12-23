import {
  AspectRatio,
  VideoMusicAnalysisKeyframe,
  VideoMusicAnalysisResult,
} from '../types';
import { getAuthHeaders, notifyTokenQuotaUpdated } from './authClient';
import { OnlineMusicTrack } from './musicSearchService';

export interface ReverseEngineerInput {
  file?: File | null;
  track?: OnlineMusicTrack | null;
  query: string;
  clientProjectGoal?: string;
  language?: string;
}

interface ExtractedVideoTelemetry {
  durationSec: number;
  width: number;
  height: number;
  aspectRatio: AspectRatio;
  cutPacingSec: number;
  paletteColors: string[];
  keyframes: VideoMusicAnalysisKeyframe[];
}

interface ExtractedAudioTelemetry {
  durationSec: number;
  estimatedBpm: number;
  peakMomentSec: number;
  waveformBars: number[];
  tempoLabel: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function classifyAspectRatio(w: number, h: number): AspectRatio {
  if (!w || !h) return '9:16';
  const r = w / h;
  if (r < 0.72) return '9:16';
  if (r < 0.92) return '4:5';
  if (r < 1.15) return '1:1';
  return '16:9';
}

function sampleCanvasColors(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { colors: string[]; luminancePct: number; signature: number[] } {
  const imgData = ctx.getImageData(0, 0, w, h).data;
  const buckets: Array<{ r: number; g: number; b: number; n: number }> = [
    { r: 0, g: 0, b: 0, n: 0 },
    { r: 0, g: 0, b: 0, n: 0 },
    { r: 0, g: 0, b: 0, n: 0 },
  ];
  let totalLum = 0;
  let pixelCount = 0;
  const signature: number[] = [];

  for (let i = 0; i < imgData.length; i += 16) {
    const r = imgData[i];
    const g = imgData[i + 1];
    const b = imgData[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    totalLum += lum;
    pixelCount += 1;
    if (signature.length < 48 && i % 64 === 0) {
      signature.push(lum);
    }
    const bucketIdx = lum < 85 ? 0 : lum < 170 ? 1 : 2;
    buckets[bucketIdx].r += r;
    buckets[bucketIdx].g += g;
    buckets[bucketIdx].b += b;
    buckets[bucketIdx].n += 1;
  }

  const colors = buckets
    .filter((b) => b.n > 0)
    .map((b) => rgbToHex(b.r / b.n, b.g / b.n, b.b / b.n));

  const luminancePct = pixelCount > 0 ? Math.round((totalLum / pixelCount / 255) * 100) : 50;
  return {
    colors: colors.length > 0 ? colors : ['#1e293b', '#3b82f6'],
    luminancePct,
    signature,
  };
}

export async function extractVideoTelemetry(file: File): Promise<ExtractedVideoTelemetry> {
  const fallback: ExtractedVideoTelemetry = {
    durationSec: 12,
    width: 720,
    height: 1280,
    aspectRatio: '9:16',
    cutPacingSec: 2.2,
    paletteColors: ['#0f172a', '#2563eb', '#f59e0b'],
    keyframes: [],
  };
  if (typeof document === 'undefined') return fallback;

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 6000);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error('video load error'));
      };
    });

    const durationSec = Math.max(1, Number.isFinite(video.duration) ? video.duration : 10);
    const width = video.videoWidth || 720;
    const height = video.videoHeight || 1280;
    const aspectRatio = classifyAspectRatio(width, height);

    const sampleRatios = [
      { ratio: 0.04, label: 'Hook 0–1s' },
      { ratio: 0.25, label: 'Relance' },
      { ratio: 0.55, label: 'Pivot / Preuve' },
      { ratio: 0.85, label: 'Climax & CTA' },
    ];

    const canvas = document.createElement('canvas');
    const thumbW = 240;
    const thumbH = Math.max(120, Math.round((thumbW * height) / Math.max(1, width)));
    canvas.width = thumbW;
    canvas.height = thumbH;
    const ctx = canvas.getContext('2d');

    const keyframes: VideoMusicAnalysisKeyframe[] = [];
    const signatures: number[][] = [];
    const paletteSet = new Set<string>();

    if (ctx) {
      for (const item of sampleRatios) {
        const targetSec = Math.min(durationSec - 0.1, Math.max(0.05, durationSec * item.ratio));
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 1200);
          video.onseeked = () => {
            clearTimeout(timer);
            resolve();
          };
          try {
            video.currentTime = targetSec;
          } catch {
            clearTimeout(timer);
            resolve();
          }
        });
        ctx.drawImage(video, 0, 0, thumbW, thumbH);
        const { colors, luminancePct, signature } = sampleCanvasColors(ctx, thumbW, thumbH);
        colors.forEach((c) => paletteSet.add(c));
        signatures.push(signature);
        keyframes.push({
          timestampSec: Number(targetSec.toFixed(1)),
          label: item.label,
          dataUrl: canvas.toDataURL('image/jpeg', 0.72),
          dominantColors: colors,
          luminancePct,
        });
      }
    }

    // Estimer l'intensité de coupe visuelle entre les frames échantillonnées
    let deltaSum = 0;
    let deltaCount = 0;
    for (let i = 1; i < signatures.length; i++) {
      const a = signatures[i - 1];
      const b = signatures[i];
      const len = Math.min(a.length, b.length);
      if (len > 0) {
        let diff = 0;
        for (let k = 0; k < len; k++) diff += Math.abs(a[k] - b[k]);
        deltaSum += diff / len;
        deltaCount += 1;
      }
    }
    const avgVisualDelta = deltaCount > 0 ? deltaSum / deltaCount : 24;
    const estimatedCutPacing =
      avgVisualDelta > 38 ? 1.5 : avgVisualDelta > 22 ? 2.1 : Math.min(4.0, Math.max(1.8, durationSec / 4));

    return {
      durationSec,
      width,
      height,
      aspectRatio,
      cutPacingSec: Number(estimatedCutPacing.toFixed(1)),
      paletteColors: Array.from(paletteSet).slice(0, 6),
      keyframes,
    };
  } catch {
    return fallback;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function extractAudioTelemetry(
  source: File | OnlineMusicTrack | null
): Promise<ExtractedAudioTelemetry> {
  const defaultBars = [42, 58, 76, 88, 64, 52, 74, 92, 96, 80, 68, 84, 90, 72, 60, 78, 86, 65, 58, 74, 88, 69, 54, 48];
  const fallbackTrackBpm =
    source && !(source instanceof File) && source.bpm ? source.bpm : 120;
  const fallbackDur =
    source && !(source instanceof File) && source.duration ? source.duration : 15;

  const fallback: ExtractedAudioTelemetry = {
    durationSec: fallbackDur,
    estimatedBpm: fallbackTrackBpm,
    peakMomentSec: Number(Math.min(fallbackDur * 0.4, 3.2).toFixed(1)),
    waveformBars: defaultBars,
    tempoLabel:
      fallbackTrackBpm >= 130
        ? 'Haute Énergie / Impact'
        : fallbackTrackBpm >= 108
        ? 'Dynamique / Accroche'
        : 'Atmosphérique / Narration',
  };

  if (typeof window === 'undefined' || !source) return fallback;

  try {
    let arrayBuffer: ArrayBuffer | null = null;
    if (source instanceof File) {
      // Limite raisonnable 25 Mo en mémoire pour décodage Web Audio fluide
      if (source.size <= 25 * 1024 * 1024) {
        arrayBuffer = await source.arrayBuffer();
      }
    } else if (source.previewUrl) {
      const resp = await fetch(source.previewUrl).catch(() => null);
      if (resp && resp.ok) {
        arrayBuffer = await resp.arrayBuffer();
      }
    }
    if (!arrayBuffer) return fallback;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channel = decoded.getChannelData(0);
    const durationSec = decoded.duration || fallbackDur;

    const barCount = 24;
    const blockSize = Math.max(1, Math.floor(channel.length / barCount));
    const rawRms: number[] = [];
    let maxRms = 0.001;
    let peakIdx = 0;

    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      const end = Math.min(channel.length, start + blockSize);
      let sumSq = 0;
      const step = Math.max(1, Math.floor((end - start) / 250));
      let n = 0;
      for (let j = start; j < end; j += step) {
        sumSq += channel[j] * channel[j];
        n++;
      }
      const rms = n > 0 ? Math.sqrt(sumSq / n) : 0;
      rawRms.push(rms);
      if (rms > maxRms) {
        maxRms = rms;
        peakIdx = i;
      }
    }

    const waveformBars = rawRms.map((v) => Math.max(12, Math.min(100, Math.round((v / maxRms) * 100))));
    const peakMomentSec = Number((((peakIdx + 0.5) / barCount) * durationSec).toFixed(1));

    // Estimation BPM via pics d'énergie par fenêtres de ~100ms
    const sampleRate = decoded.sampleRate;
    const winSamples = Math.max(512, Math.floor(sampleRate * 0.08));
    const energies: number[] = [];
    for (let i = 0; i < channel.length; i += winSamples) {
      let e = 0;
      const limit = Math.min(channel.length, i + winSamples);
      const hop = Math.max(1, Math.floor((limit - i) / 40));
      let c = 0;
      for (let k = i; k < limit; k += hop) {
        e += Math.abs(channel[k]);
        c++;
      }
      energies.push(c > 0 ? e / c : 0);
    }

    const avgEnergy = energies.reduce((a, b) => a + b, 0) / Math.max(1, energies.length);
    const onsetTimes: number[] = [];
    for (let i = 1; i < energies.length - 1; i++) {
      if (
        energies[i] > avgEnergy * 1.28 &&
        energies[i] > energies[i - 1] &&
        energies[i] >= energies[i + 1]
      ) {
        const sec = (i * winSamples) / sampleRate;
        if (onsetTimes.length === 0 || sec - onsetTimes[onsetTimes.length - 1] > 0.28) {
          onsetTimes.push(sec);
        }
      }
    }

    let estimatedBpm = fallbackTrackBpm;
    if (onsetTimes.length >= 4) {
      const intervals: number[] = [];
      for (let i = 1; i < onsetTimes.length; i++) {
        const dt = onsetTimes[i] - onsetTimes[i - 1];
        if (dt >= 0.3 && dt <= 1.2) intervals.push(dt);
      }
      if (intervals.length > 0) {
        intervals.sort((a, b) => a - b);
        const medianDt = intervals[Math.floor(intervals.length / 2)];
        let bpm = Math.round(60 / medianDt);
        while (bpm < 72) bpm *= 2;
        while (bpm > 175) bpm = Math.round(bpm / 2);
        estimatedBpm = bpm;
      }
    }

    ctx.close().catch(() => {});

    return {
      durationSec: Number(durationSec.toFixed(1)),
      estimatedBpm,
      peakMomentSec,
      waveformBars,
      tempoLabel:
        estimatedBpm >= 130
          ? 'Haute Énergie / Impact'
          : estimatedBpm >= 108
          ? 'Dynamique / Accroche'
          : 'Atmosphérique / Narration',
    };
  } catch {
    return fallback;
  }
}

export async function runVideoMusicReverseEngineering(
  input: ReverseEngineerInput,
  onProgress?: (status: string) => void
): Promise<VideoMusicAnalysisResult> {
  const file = input.file || null;
  const track = input.track || null;
  const mediaKind: 'video' | 'audio' | 'concept' = file
    ? file.type.startsWith('video/')
      ? 'video'
      : 'audio'
    : track
    ? 'audio'
    : 'concept';

  const sourceName =
    file?.name ||
    (track ? `${track.title} — ${track.artist}` : input.query.slice(0, 64)) ||
    'Analyse Vidéo & Musique';
  const clientProjectGoal =
    (input.clientProjectGoal || '').trim() ||
    (input.query.trim().length > 10 ? input.query.trim() : 'Créer un montage captivant à forte rétention');

  let videoTel: ExtractedVideoTelemetry = {
    durationSec: 12,
    width: 720,
    height: 1280,
    aspectRatio: '9:16',
    cutPacingSec: 2.1,
    paletteColors: ['#0f172a', '#2563eb', '#f59e0b'],
    keyframes: [],
  };

  if (file && file.type.startsWith('video/')) {
    onProgress?.('Extraction des images clés, contrastes et coupes de la vidéo...');
    videoTel = await extractVideoTelemetry(file);
  }

  onProgress?.('Analyse audio Web Audio (BPM, dynamique sonore et pics rythmiques)...');
  const audioTel = await extractAudioTelemetry(file || track || null);

  const finalDuration = file?.type.startsWith('video/')
    ? videoTel.durationSec
    : audioTel.durationSec;

  onProgress?.('Andrea décortique les mécanismes psychologiques et le plan réplicable...');

  let serverData: any = null;
  try {
    const resp = await fetch('/api/andrea/analyze-media', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        sourceName,
        mediaKind,
        query: input.query,
        clientProjectGoal,
        language: input.language || 'fr',
        telemetry: {
          durationSec: finalDuration,
          aspectRatio: videoTel.aspectRatio,
          estimatedBpm: audioTel.estimatedBpm,
          peakMomentSec: audioTel.peakMomentSec,
          cutPacingSec: videoTel.cutPacingSec,
          paletteHexes: videoTel.paletteColors,
        },
      }),
    });
    if (resp.ok) {
      const json = await resp.json().catch(() => null);
      if (json?.tokenQuota) {
        notifyTokenQuotaUpdated(json.tokenQuota);
      }
      if (json?.analysis) serverData = json.analysis;
    } else if (resp.status === 429) {
      const json = await resp.json().catch(() => null);
      if (json?.tokenQuota) {
        notifyTokenQuotaUpdated(json.tokenQuota);
      }
    }
  } catch {
    // Fallback structuré local ci-dessous
  }

  const peakSec = Math.max(1.2, Math.min(8, audioTel.peakMomentSec || 2.5));
  const recommendedEffects = [
    { effectId: 'zoom_in', label: 'Zoom avant d’accroche', atSecond: 0.2 },
    { effectId: 'white_flash', label: 'Flash blanc sur pic sonore', atSecond: Number(peakSec.toFixed(1)) },
    { effectId: 'whip_pan', label: 'Whip Pan de relance', atSecond: Number((peakSec + 2.4).toFixed(1)) },
  ];

  const defaultBiasId =
    mediaKind === 'audio' || audioTel.estimatedBpm >= 122 ? 'curiosite' : 'contraste';
  const defaultTemplateId =
    audioTel.estimatedBpm >= 120
      ? 'beat_sync_rythme'
      : mediaKind === 'video'
      ? 'accroche_choc_3s'
      : 'recit_zimage_zero';

  return {
    id: `rev_${Date.now()}`,
    sourceName,
    mediaKind,
    clientProjectGoal,
    durationSec: Number(finalDuration.toFixed(1)),
    aspectRatio: videoTel.aspectRatio,
    resolutionLabel:
      file?.type.startsWith('video/') ? `${videoTel.width}×${videoTel.height}` : `${audioTel.estimatedBpm} BPM`,
    estimatedBpm: audioTel.estimatedBpm,
    peakMomentSec: audioTel.peakMomentSec,
    cutPacingSec: videoTel.cutPacingSec,
    tempoLabel: audioTel.tempoLabel,
    waveformBars: audioTel.waveformBars,
    paletteColors: videoTel.paletteColors,
    keyframes: videoTel.keyframes,
    hookAnalysis:
      serverData?.hookAnalysis ||
      `Entre 0s et 2.5s, l'ouverture combine une rupture visuelle immédiate (${videoTel.cutPacingSec}s/plan) avec un signal sonore à ${audioTel.estimatedBpm} BPM qui force le cerveau à suspendre le défilement avant le pic principal à ${audioTel.peakMomentSec}s.`,
    whyItWorked:
      Array.isArray(serverData?.whyItWorked) && serverData.whyItWorked.length > 0
        ? serverData.whyItWorked.map(String)
        : [
            `Cadence visuelle soutenue (~${videoTel.cutPacingSec}s entre chaque variation) empêchant l'habituation attentionnelle.`,
            `Synchronisation entre le pic d'énergie musicale (${audioTel.peakMomentSec}s) et l'apparition de l'information clé.`,
            `Contraste chromatique net (${videoTel.paletteColors.slice(0, 3).join(' · ')}) assurant une lisibilité instantanée sans fatigue visuelle.`,
          ],
    pacingNotes:
      serverData?.pacingNotes ||
      `Rythme calculé à ~${videoTel.cutPacingSec}s par plan avec réengagement visuel juste avant la baisse d'attention de la 3ème seconde, puis montée vers le pic énergétique à ${audioTel.peakMomentSec}s.`,
    musicBreakdown: {
      bpmNote:
        serverData?.musicBreakdown?.bpmNote ||
        `Tempo mesuré à ${audioTel.estimatedBpm} BPM (${audioTel.tempoLabel}) — rythme idéal pour caler chaque coupe sur un temps fort.`,
      dropStrategy:
        serverData?.musicBreakdown?.dropStrategy ||
        `Pic d'énergie détecté à ${audioTel.peakMomentSec}s : utilisez un flash blanc ou une transition sèche exactement à cet instant.`,
      psychoacousticReason:
        serverData?.musicBreakdown?.psychoacousticReason ||
        `L'anticipation rythmique avant le pic sonore active le circuit de récompense dopaminergique : le spectateur reste jusqu'à la résolution musicale.`,
    },
    behavioralBiases:
      Array.isArray(serverData?.behavioralBiases) && serverData.behavioralBiases.length > 0
        ? serverData.behavioralBiases
        : [
            {
              name: 'Boucle ouverte (Effet Zeigarnik)',
              mechanism: 'Introduire la promesse ou le résultat final dès 0.5s sans livrer immédiatement la méthode maintient la rétention jusqu’à la conclusion.',
            },
            {
              name: 'Rupture sensorielle synchronisée',
              mechanism: `Aligner la coupe sur le pic audio à ${audioTel.peakMomentSec}s réinitialise le réflexe d'orientation attentionnelle.`,
            },
          ],
    replicationSteps:
      Array.isArray(serverData?.replicationSteps) && serverData.replicationSteps.length > 0
        ? serverData.replicationSteps.map(String)
        : [
            `Ouvrez votre projet (« ${clientProjectGoal.slice(0, 48)} ») par un plan fort + texte court dès 0.2s.`,
            `Calez un son/rythme autour de ${audioTel.estimatedBpm} BPM avec montée progressive jusqu'à ${peakSec.toFixed(1)}s.`,
            `Placez un Flash blanc ou Zoom choc exactement à ${peakSec.toFixed(1)}s au moment où vous révélez votre preuve/résultat.`,
            `Enchaînez toutes les ${videoTel.cutPacingSec}s jusqu'à un appel à l'action clair dans la dernière seconde.`,
          ],
    recommendedTemplateId: serverData?.recommendedTemplateId || defaultTemplateId,
    recommendedBiasId: serverData?.recommendedBiasId || defaultBiasId,
    recommendedAspectRatio: videoTel.aspectRatio,
    recommendedEffects,
    recommendedMusicQuery:
      serverData?.recommendedMusicQuery ||
      (audioTel.estimatedBpm >= 125 ? 'Beat dynamique' : 'Cinématique émotion'),
    suggestedProjectPrompt:
      serverData?.suggestedProjectPrompt ||
      `Applique la structure analysée (${audioTel.estimatedBpm} BPM, accroche 0-2s, flash à ${peakSec.toFixed(1)}s, coupes toutes les ${videoTel.cutPacingSec}s) pour mon projet : ${clientProjectGoal}`,
    zImageScenePrompts:
      Array.isArray(serverData?.zImageScenePrompts) && serverData.zImageScenePrompts.length >= 2
        ? serverData.zImageScenePrompts.map(String).slice(0, 4)
        : [
            `Plan d'ouverture saisissant à contraste fort pour : ${clientProjectGoal}`,
            `Plan central démonstratif dynamique synchronisé sur le pic d'action pour : ${clientProjectGoal}`,
            `Plan final lumineux inspirant confiance et passage à l'action pour : ${clientProjectGoal}`,
          ],
    createdAt: Date.now(),
  };
}
