import React from 'react';
import {
  Activity,
  Clapperboard,
  Film,
  Layers,
  Music,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import { VideoMusicAnalysisResult } from '../types';

interface VideoMusicAnalysisCardProps {
  analysis: VideoMusicAnalysisResult;
  onApplyBlueprintToAtelier: (analysis: VideoMusicAnalysisResult) => void;
  onCreateVideoFromAnalysis: (analysis: VideoMusicAnalysisResult) => void;
  onCreateVisualFromAnalysis: (analysis: VideoMusicAnalysisResult) => void;
  disabled?: boolean;
}

export const VideoMusicAnalysisCard: React.FC<VideoMusicAnalysisCardProps> = ({
  analysis,
  onApplyBlueprintToAtelier,
  onCreateVideoFromAnalysis,
  onCreateVisualFromAnalysis,
  disabled = false,
}) => {
  return (
    <div className="rounded-2xl border border-[#2b3c8a] bg-[#0e1430] overflow-hidden shadow-xl max-w-2xl">
      {/* En-tête de synthèse télémétrique */}
      <div className="px-4 py-3 bg-[#0b1026] border-b border-[#1e2961] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-sky-300 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>Rétro-ingénierie Vidéo &amp; Musique</span>
          </div>
          <h4 className="text-sm font-extrabold text-white truncate mt-0.5">{analysis.sourceName}</h4>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums flex flex-wrap items-center gap-1.5 mt-0.5">
            <span>{analysis.durationSec}s</span>
            <span aria-hidden="true">·</span>
            <span>{analysis.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span>{analysis.estimatedBpm} BPM</span>
            <span aria-hidden="true">·</span>
            <span>Pic {analysis.peakMomentSec}s</span>
            <span aria-hidden="true">·</span>
            <span>Coupes ~{analysis.cutPacingSec}s</span>
          </div>
        </div>

        {/* Nuancier extrait */}
        {analysis.paletteColors.length > 0 && (
          <div className="flex items-center gap-1 shrink-0" title="Palette chromatique extraite">
            {analysis.paletteColors.slice(0, 5).map((hex) => (
              <span
                key={hex}
                className="w-4 h-4 rounded border border-white/25 inline-block"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-4 space-y-4 text-xs">
        {/* Images clés capturées (si vidéo) */}
        {analysis.keyframes.length > 0 && (
          <div className="space-y-1.5">
            <div className="font-bold text-slate-200 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-sky-400" />
              <span>Images clés analysées</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {analysis.keyframes.map((kf) => (
                <div
                  key={`${kf.timestampSec}_${kf.label}`}
                  className="rounded-lg border border-[#223070] bg-[#0b1026] overflow-hidden"
                >
                  <div className="relative h-20 bg-black">
                    <img
                      src={kf.dataUrl}
                      alt={kf.label}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-1.5 py-1 flex items-center justify-between text-[10px] text-white font-mono tabular-nums">
                      <span>{kf.timestampSec}s</span>
                      <span>{kf.luminancePct}% lum</span>
                    </div>
                  </div>
                  <div className="px-2 py-1 text-[10px] font-semibold text-slate-300 truncate">
                    {kf.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Courbe énergétique audio / waveform */}
        <div className="rounded-xl border border-[#1e2961] bg-[#0b1026] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-100 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-amber-300" />
              <span>Dynamique Sonore &amp; Rythme ({analysis.tempoLabel})</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-sky-300">
              Drop clé à {analysis.peakMomentSec}s
            </span>
          </div>
          <div className="h-10 flex items-end gap-1">
            {analysis.waveformBars.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-sm bg-[#2563eb]"
                style={{
                  height: `${Math.max(14, val)}%`,
                  opacity: val > 82 ? 1 : 0.45 + val / 220,
                }}
              />
            ))}
          </div>
          <div className="text-[11px] text-slate-300 leading-relaxed space-y-1 pt-1 border-t border-[#1e2961]">
            <p><strong className="text-white">Tempo :</strong> {analysis.musicBreakdown.bpmNote}</p>
            <p><strong className="text-white">Stratégie de pic :</strong> {analysis.musicBreakdown.dropStrategy}</p>
            <p><strong className="text-white">Impact psychoacoustique :</strong> {analysis.musicBreakdown.psychoacousticReason}</p>
          </div>
        </div>

        {/* Accroche & Pourquoi ça a marché */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[#1e2961] bg-[#11183b] p-3 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span>Mécanique des 3 premières secondes</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-relaxed">{analysis.hookAnalysis}</p>
            <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-[#1e2961]">
              {analysis.pacingNotes}
            </p>
          </div>

          <div className="rounded-xl border border-[#1e2961] bg-[#11183b] p-3 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pourquoi ça a fonctionné</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-slate-200 leading-snug">
              {analysis.whyItWorked.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="font-mono tabular-nums text-sky-400 font-bold shrink-0">0{idx + 1}.</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Biais comportementaux activés */}
        <div className="space-y-1.5">
          <div className="font-bold text-white">Leviers psychologiques décortiqués</div>
          <div className="divide-y divide-[#1e2961] rounded-xl border border-[#1e2961] bg-[#11183b]">
            {analysis.behavioralBiases.map((b, idx) => (
              <div key={idx} className="p-2.5 text-[11px] leading-relaxed">
                <span className="font-bold text-amber-300">{b.name} : </span>
                <span className="text-slate-200">{b.mechanism}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Plan de réplication sur le projet client */}
        <div className="rounded-xl border border-[#2b3c8a] bg-[#0d1838] p-3 space-y-2">
          <div className="font-bold text-white">
            Méthode réplicable pour : <span className="text-sky-300">{analysis.clientProjectGoal}</span>
          </div>
          <ol className="space-y-1 text-[11px] text-slate-200">
            {analysis.replicationSteps.map((st, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono tabular-nums font-bold text-sky-400 shrink-0">{idx + 1}.</span>
                <span>{st}</span>
              </li>
            ))}
          </ol>

          <div className="text-[11px] text-slate-400 pt-1.5 border-t border-[#1e2961] flex flex-wrap items-center gap-2">
            <span>Effets calibrés :</span>
            {analysis.recommendedEffects.map((ef) => (
              <span key={`${ef.effectId}_${ef.atSecond}`} className="font-mono tabular-nums text-sky-300">
                {ef.label} ({ef.atSecond}s)
              </span>
            ))}
          </div>
        </div>

        {/* Boutons d'application directe au projet du client */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onApplyBlueprintToAtelier(analysis)}
            className="py-2 px-3 rounded-xl bg-[#182252] hover:bg-[#223278] disabled:opacity-40 border border-[#2e439c] text-sky-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Clapperboard className="w-3.5 h-3.5 shrink-0" />
            <span>Appliquer à l’Atelier</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onCreateVisualFromAnalysis(analysis)}
            className="py-2 px-3 rounded-xl bg-[#182252] hover:bg-[#223278] disabled:opacity-40 border border-[#2e439c] text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Visuel Animé sur ce modèle</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onCreateVideoFromAnalysis(analysis)}
            className="py-2 px-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-40 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5 shrink-0" />
            <span>Créer Vidéo Z-Image</span>
          </button>
        </div>
      </div>
    </div>
  );
};
