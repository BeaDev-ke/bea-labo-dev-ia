import React from 'react';
import { PluginsState } from '../services/pluginsService';

export type ToolIllustrationKind =
  | 'silenceRhythmDetector'
  | 'cloudDriveSync'
  | 'accessibilityAudit'
  | 'brandKit'
  | 'voiceSubtitlesPro'
  | 'exportKits'
  | 'cloudWebhooks'
  | 'customRoutines';

interface ToolConnectorIllustrationProps {
  kind: ToolIllustrationKind;
  pluginsState: PluginsState;
}

export const ToolConnectorIllustration: React.FC<ToolConnectorIllustrationProps> = ({
  kind,
  pluginsState,
}) => {
  return (
    <div
      className="relative w-full h-20 rounded-xl overflow-hidden border border-[var(--andrea-border-strong)] bg-[#0B0E12] flex items-center justify-center px-3 select-none"
      aria-hidden="true"
    >
      {/* Lueur de fond discrète */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, #60A5FA, transparent 60%), radial-gradient(circle at 85% 80%, #93C5FD, transparent 60%)',
        }}
      />

      {kind === 'silenceRhythmDetector' && (
        <div className="relative w-full flex flex-col justify-between h-14">
          <div className="flex items-center justify-between text-[9px] font-mono text-[#60A5FA]">
            <span>AUDIO &amp; SILENCES</span>
            <span className="tabular-nums">
              -{pluginsState.silenceRhythmDetector.minSilenceMs}ms ·{' '}
              {pluginsState.silenceRhythmDetector.beatSnapSensitivity.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-0.5 h-8">
            {[75, 92, 58, 12, 10, 84, 96, 68, 12, 11, 88, 64, 90, 48].map((h, i) => {
              const isSilence = h < 20;
              return (
                <div
                  key={i}
                  className="flex-1 h-full flex items-center justify-center relative"
                >
                  {isSilence ? (
                    <div className="w-full h-5 border border-dashed border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] rounded-sm flex items-center justify-center">
                      <span className="text-[7px] font-bold text-[var(--andrea-text)]">×</span>
                    </div>
                  ) : (
                    <div
                      className="w-full rounded-full"
                      style={{
                        height: `${h}%`,
                        background:
                          i % 3 === 0
                            ? 'linear-gradient(180deg, #93C5FD, #60A5FA)'
                            : 'linear-gradient(180deg, #60A5FA, #1D4ED8)',
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {kind === 'cloudDriveSync' && (
        <div className="relative w-full flex items-center justify-between gap-2">
          <div className="w-16 h-12 rounded-lg bg-[#12161C] border border-[#60A5FA]/40 p-1.5 flex flex-col justify-between">
            <div className="w-6 h-1.5 rounded-full bg-[#60A5FA]/80" />
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded bg-[#F5F5F0]/70" />
              <div className="h-1.5 w-3/4 rounded bg-[#A1A1AA]/50" />
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full h-0.5 bg-gradient-to-r from-[#60A5FA] via-[#93C5FD] to-emerald-400 rounded-full relative">
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#60A5FA] border-2 border-[#0B0E12]" />
            </div>
            <span className="text-[9px] font-mono text-[var(--andrea-accent)] truncate max-w-[120px]">
              {pluginsState.cloudDriveSync.syncFolderName || 'Andrea_Cloud'}
            </span>
          </div>

          <div className="w-16 h-12 rounded-lg bg-[#12161C] border border-[var(--andrea-border-strong)] p-1.5 flex flex-col justify-between items-end">
            <span className="px-1 py-0.5 rounded bg-[var(--andrea-accent-soft)] text-[7px] font-bold text-[var(--andrea-accent)]">
              SYNC
            </span>
            <div className="w-full space-y-1">
              <div className="h-1.5 w-full rounded bg-[var(--andrea-accent-soft)]" />
              <div className="h-1.5 w-2/3 rounded bg-[#60A5FA]/50" />
            </div>
          </div>
        </div>
      )}

      {kind === 'accessibilityAudit' && (
        <div className="relative w-full flex items-center justify-between gap-3">
          <div className="relative w-12 h-14 rounded-lg border border-[#60A5FA]/45 bg-[#12161C] p-1 flex flex-col justify-between">
            <div className="flex-1 rounded border border-dashed border-[var(--andrea-border-strong)] flex items-center justify-center">
              <div className="px-1 py-0.5 rounded bg-black/80 text-[7px] font-extrabold text-[#F5F5F0]">
                {pluginsState.accessibilityAudit.minMobileFontPx}px
              </div>
            </div>
            <div className="h-1 w-6 mx-auto rounded-full bg-[#F5F5F0]/40" />
          </div>

          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-[9px] font-bold">
              <span className="text-[var(--andrea-accent)]">Contraste AA / AAA</span>
              <span className="font-mono text-[#60A5FA] tabular-nums">7.4:1</span>
            </div>
            <div className="h-2 rounded-full bg-[#12161C] overflow-hidden">
              <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA]" />
            </div>
            <div className="text-[9px] text-[#A1A1AA] truncate">
              {pluginsState.accessibilityAudit.enforceSafeZones
                ? 'Marges 9:16 protégées des icônes'
                : 'Contrôle contraste & police mobile'}
            </div>
          </div>
        </div>
      )}

      {kind === 'brandKit' && (
        <div className="relative w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <div
              className="w-9 h-12 rounded-lg border border-white/25 shadow-inner flex items-end p-1"
              style={{ backgroundColor: pluginsState.brandKit.primaryColor || '#60A5FA' }}
            >
              <span className="text-[7px] font-mono text-[#F5F5F0] bg-black/65 px-1 rounded">
                P1
              </span>
            </div>
            <div
              className="w-9 h-12 rounded-lg border border-white/25 shadow-inner flex items-end p-1"
              style={{ backgroundColor: pluginsState.brandKit.secondaryColor || '#12161C' }}
            >
              <span className="text-[7px] font-mono text-[#F5F5F0] bg-black/65 px-1 rounded">
                P2
              </span>
            </div>
          </div>

          <div className="flex-1 rounded-lg bg-[#12161C] border border-white/15 px-2.5 py-2 flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <div
                className="text-xs font-extrabold text-[#F5F5F0] truncate"
                style={{ fontFamily: pluginsState.brandKit.fontFamily }}
              >
                {pluginsState.brandKit.brandName?.trim() || 'Votre Signature'}
              </div>
              <div className="text-[9px] text-[#60A5FA] truncate">
                Typo + Couleurs + Filigrane
              </div>
            </div>
            {pluginsState.brandKit.logoUrl ? (
              <img
                src={pluginsState.brandKit.logoUrl}
                alt="Logo"
                className="w-7 h-7 rounded object-contain bg-white/10 shrink-0"
              />
            ) : (
              <div
                className="w-7 h-7 rounded-md shrink-0 border border-white/25 flex items-center justify-center text-[9px] font-black text-[#0B0E12]"
                style={{
                  background: `linear-gradient(135deg, ${pluginsState.brandKit.primaryColor}, ${pluginsState.brandKit.secondaryColor})`,
                }}
              >
                Aa
              </div>
            )}
          </div>
        </div>
      )}

      {kind === 'voiceSubtitlesPro' && (
        <div className="relative w-full flex flex-col justify-between h-14">
          <div className="flex items-center justify-between text-[9px] font-mono text-[#A1A1AA]">
            <span>CADENCE {pluginsState.voiceSubtitlesPro.voiceRate.toFixed(2)}x</span>
            <span className="text-[#60A5FA]">SOUS-TITRES SYNCHRO</span>
          </div>
          <div className="rounded-lg bg-[#12161C] border border-white/15 px-3 py-1.5 flex items-center justify-center">
            <span
              className={`text-xs font-black tracking-wide uppercase ${
                pluginsState.voiceSubtitlesPro.subtitlePreset === 'impact_jaune'
                  ? 'text-[#60A5FA] drop-shadow-[0_1px_4px_rgba(37, 99, 235,0.45)]'
                  : pluginsState.voiceSubtitlesPro.subtitlePreset === 'neon_bleu'
                  ? 'text-[#93C5FD] drop-shadow-[0_1px_6px_rgba(37, 99, 235,0.55)]'
                  : 'text-[#F5F5F0]'
              }`}
            >
              ACCROCHE VISUELLE 3S
            </span>
          </div>
        </div>
      )}

      {kind === 'exportKits' && (
        <div className="relative w-full flex items-center justify-around gap-2">
          {[
            { id: 'vertical_9_16', label: '9:16', w: 'w-7', h: 'h-12' },
            { id: 'landscape_16_9', label: '16:9', w: 'w-14', h: 'h-8' },
            { id: 'square_1_1', label: '1:1', w: 'w-10', h: 'h-10' },
            { id: 'pack_video_srt', label: '+SRT', w: 'w-11', h: 'h-10' },
          ].map((item) => {
            const active = pluginsState.exportKits.selectedKit === item.id;
            return (
              <div key={item.id} className="flex flex-col items-center gap-1">
                <div
                  className={`${item.w} ${item.h} rounded-md border flex items-center justify-center text-[8px] font-mono font-bold transition-colors ${
                    active
                      ? 'bg-[#60A5FA] border-[#60A5FA] text-[#0B0E12] shadow'
                      : 'bg-[#12161C] border-white/20 text-[#A1A1AA]'
                  }`}
                >
                  {item.label}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {kind === 'cloudWebhooks' && (
        <div className="relative w-full flex items-center justify-between gap-2">
          <div className="px-2.5 py-1.5 rounded-lg bg-[#12161C] border border-[#60A5FA]/40 text-[9px] font-mono text-[#F5F5F0]">
            HTTPS://MEDIA
          </div>
          <div className="flex-1 flex items-center gap-1 px-1">
            <div className="h-0.5 flex-1 bg-[#60A5FA]/60" />
            <span className="px-1.5 py-0.5 rounded bg-[#60A5FA] text-[8px] font-bold text-[#0B0E12]">
              {pluginsState.cloudWebhooks.sources.length} FLUX
            </span>
            <div className="h-0.5 flex-1 bg-[var(--andrea-accent-soft)]" />
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-[#12161C] border border-[var(--andrea-border-strong)] text-[9px] font-mono text-[var(--andrea-accent)]">
            POST EXPORT
          </div>
        </div>
      )}

      {kind === 'customRoutines' && (
        <div className="relative w-full flex items-center justify-between gap-2">
          {[
            { num: '1', label: 'Déclencheur' },
            { num: '2', label: 'Montage & Effet' },
            { num: '3', label: 'Audio + Export' },
          ].map((step, idx) => (
            <React.Fragment key={step.num}>
              <div className="flex-1 rounded-lg bg-[#12161C] border border-[#60A5FA]/40 px-2 py-1.5 flex items-center gap-1.5 min-w-0">
                <span className="w-4 h-4 rounded-full bg-[#60A5FA] text-[#0B0E12] text-[9px] font-black flex items-center justify-center shrink-0">
                  {step.num}
                </span>
                <span className="text-[9px] font-bold text-[#F5F5F0] truncate">
                  {step.label}
                </span>
              </div>
              {idx < 2 && <span className="text-[#60A5FA] font-bold text-xs">→</span>}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
