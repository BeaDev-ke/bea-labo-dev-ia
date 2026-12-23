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
    <div className="rounded-2xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface)] overflow-hidden shadow-xl max-w-2xl">
      {/* En-tête de synthèse */}
      <div className="px-4 py-3 bg-[var(--andrea-surface-soft)] border-b border-[var(--andrea-border)] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-[var(--andrea-accent)] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>Rétro-ingénierie Vidéo &amp; Musique</span>
          </div>
          <h4 className="text-sm font-extrabold text-[var(--andrea-text)] truncate mt-0.5">{analysis.sourceName}</h4>
          <div className="text-[11px] text-[var(--andrea-text-sec)] font-mono tabular-nums flex flex-wrap items-center gap-1.5 mt-0.5">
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
                className="w-4 h-4 rounded border border-[var(--andrea-border-strong)] inline-block"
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
            <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Images clés analysées</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {analysis.keyframes.map((kf) => (
                <div
                  key={`${kf.timestampSec}_${kf.label}`}
                  className="rounded-lg border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] overflow-hidden"
                >
                  <div className="relative h-20 bg-black">
                    <img
                      src={kf.dataUrl}
                      alt={kf.label}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-1.5 py-1 flex items-center justify-between text-[10px] text-[#F5F1EB] font-mono tabular-nums">
                      <span>{kf.timestampSec}s</span>
                      <span>{kf.luminancePct}% lum</span>
                    </div>
                  </div>
                  <div className="px-2 py-1 text-[10px] font-semibold text-[var(--andrea-text-sec)] truncate">
                    {kf.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Courbe énergétique audio / waveform */}
        <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Dynamique Sonore &amp; Rythme ({analysis.tempoLabel})</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[var(--andrea-accent)]">
              Drop clé à {analysis.peakMomentSec}s
            </span>
          </div>
          <div className="h-10 flex items-end gap-1">
            {analysis.waveformBars.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-sm bg-[var(--andrea-accent)]"
                style={{
                  height: `${Math.max(14, val)}%`,
                  opacity: val > 82 ? 1 : 0.45 + val / 220,
                }}
              />
            ))}
          </div>
          <div className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed space-y-1 pt-1 border-t border-[var(--andrea-border)]">
            <p><strong className="text-[var(--andrea-text)]">Tempo :</strong> {analysis.musicBreakdown.bpmNote}</p>
            <p><strong className="text-[var(--andrea-text)]">Stratégie de pic :</strong> {analysis.musicBreakdown.dropStrategy}</p>
            <p><strong className="text-[var(--andrea-text)]">Impact psychoacoustique :</strong> {analysis.musicBreakdown.psychoacousticReason}</p>
          </div>
        </div>

        {/* Accroche & Pourquoi ça a marché */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-3 space-y-1.5">
            <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Mécanique des 3 premières secondes</span>
            </div>
            <p className="text-[11px] text-[var(--andrea-text)] leading-relaxed">{analysis.hookAnalysis}</p>
            <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed pt-1 border-t border-[var(--andrea-border)]">
              {analysis.pacingNotes}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-3 space-y-1.5">
            <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]" />
              <span>Pourquoi ça a fonctionné</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-[var(--andrea-text)] leading-snug">
              {analysis.whyItWorked.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="font-mono tabular-nums text-[var(--andrea-accent)] font-bold shrink-0">0{idx + 1}.</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Biais comportementaux activés */}
        <div className="space-y-1.5">
          <div className="font-bold text-[var(--andrea-text)]">Leviers psychologiques décortiqués</div>
          <div className="divide-y divide-[var(--andrea-border)] rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)]">
            {analysis.behavioralBiases.map((b, idx) => (
              <div key={idx} className="p-2.5 text-[11px] leading-relaxed">
                <span className="font-bold text-[var(--andrea-accent)]">{b.name} : </span>
                <span className="text-[var(--andrea-text)]">{b.mechanism}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Plan de réplication sur le projet client */}
        <div className="rounded-xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface-soft)] p-3 space-y-2">
          <div className="font-bold text-[var(--andrea-text)]">
            Méthode réplicable pour : <span className="text-[var(--andrea-accent)]">{analysis.clientProjectGoal}</span>
          </div>
          <ol className="space-y-1 text-[11px] text-[var(--andrea-text)]">
            {analysis.replicationSteps.map((st, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono tabular-nums font-bold text-[var(--andrea-accent)] shrink-0">{idx + 1}.</span>
                <span>{st}</span>
              </li>
            ))}
          </ol>

          <div className="text-[11px] text-[var(--andrea-text-sec)] pt-1.5 border-t border-[var(--andrea-border)] flex flex-wrap items-center gap-2">
            <span>Effets calibrés :</span>
            {analysis.recommendedEffects.map((ef) => (
              <span key={`${ef.effectId}_${ef.atSecond}`} className="font-mono tabular-nums text-[var(--andrea-accent)]">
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
            className="py-2 px-3 rounded-xl bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] disabled:opacity-40 border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Clapperboard className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
            <span>Appliquer à l’Atelier</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onCreateVisualFromAnalysis(analysis)}
            className="py-2 px-3 rounded-xl bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] disabled:opacity-40 border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
            <span>Visuel Animé sur ce modèle</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onCreateVideoFromAnalysis(analysis)}
            className="py-2 px-3 rounded-xl andrea-cta disabled:opacity-40 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5 shrink-0" />
            <span>Créer la vidéo par IA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
