import React from 'react';
import { ChatMontageTemplate } from '../services/chatMontageDirector';

interface TemplateIllustrationProps {
  template: ChatMontageTemplate;
}

export const TemplateIllustration: React.FC<TemplateIllustrationProps> = ({ template }) => {
  const accent = template.accentColor || '#3b82f6';
  const secondary = template.secondaryColor || '#38bdf8';
  const arch = template.visualArchetype;

  return (
    <div
      className="relative w-full h-24 rounded-xl overflow-hidden border border-[#273473]/80 bg-[#080d22] flex items-center justify-center select-none shrink-0"
      aria-hidden="true"
    >
      {/* Ambiance colorée du modèle */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 25% 20%, ${accent}, transparent 65%), radial-gradient(circle at 80% 85%, ${secondary}, transparent 65%)`,
        }}
      />

      {/* Illustrations distinctes selon le style visuel du montage */}
      {arch === 'film_roll_sprocket' || arch === 'retro_grain' || arch === 'old_film_sepia' || arch === 'kodak_warm' ? (
        <div className="relative w-[84%] h-[74%] bg-[#13111c] border-y-2 border-dashed border-amber-400/70 rounded flex items-center justify-around px-1.5 shadow-inner">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="w-[29%] h-[76%] rounded-sm border border-white/15 flex items-end justify-end p-0.5"
              style={{
                background:
                  arch === 'old_film_sepia'
                    ? 'linear-gradient(135deg, #44403c, #78716c)'
                    : `linear-gradient(135deg, ${accent}66, ${secondary}44)`,
              }}
            >
              <span className="text-[8px] font-mono text-amber-300/90 tabular-nums">0{idx}</span>
            </div>
          ))}
        </div>
      ) : arch === 'polaroid_stack' || arch === 'stacked_frames' || arch === 'scrapbook_tape' ? (
        <div className="relative w-full h-full flex items-center justify-center">
          <div
            className="w-14 h-16 bg-slate-100 rounded-sm p-1 shadow-md -rotate-6 -translate-x-4 flex flex-col"
          >
            <div className="flex-1 rounded-[2px]" style={{ background: `linear-gradient(135deg, ${accent}, #1e293b)` }} />
            <div className="h-2.5" />
          </div>
          <div
            className="w-14 h-16 bg-white rounded-sm p-1 shadow-xl rotate-6 translate-x-3 flex flex-col border border-slate-200"
          >
            <div className="flex-1 rounded-[2px]" style={{ background: `linear-gradient(135deg, ${secondary}, ${accent})` }} />
            <div className="h-2.5 flex items-center justify-center">
              <span className="w-5 h-0.5 bg-slate-300 rounded-full" />
            </div>
          </div>
        </div>
      ) : arch === 'camcorder_90s' || arch === 'vhs_analog' || arch === 'disposable_cam' ? (
        <div className="relative w-[86%] h-[78%] rounded-md border border-white/25 bg-[#0b1024] p-1.5 flex flex-col justify-between overflow-hidden">
          {arch === 'vhs_analog' && (
            <div
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 3px)',
              }}
            />
          )}
          <div className="flex items-center justify-between text-[8px] font-mono">
            <span className="text-rose-400 font-bold flex items-center gap-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500" />
              {arch === 'disposable_cam' ? 'FLASH' : 'REC'}
            </span>
            <span className="text-sky-300 tabular-nums">00:14:08</span>
          </div>
          <div className="mx-auto w-8 h-5 border border-white/30 rounded-[2px]" />
          <div className="flex items-center justify-between text-[7px] font-mono text-amber-400 tabular-nums">
            <span>{arch === 'disposable_cam' ? "'98 07 14" : 'PLAY ▸'}</span>
            <span>SP</span>
          </div>
        </div>
      ) : arch === 'split_screen_3' || arch === 'dual_comparison' ? (
        <div className="w-[84%] h-[76%] rounded-lg overflow-hidden border border-white/20 grid grid-cols-2 gap-1 bg-[#0b122b] p-1">
          <div
            className="rounded-sm relative flex items-end p-1"
            style={{ background: `linear-gradient(160deg, ${accent}cc, #0f172a)` }}
          >
            <span className="text-[7px] font-bold text-white/90">A</span>
          </div>
          <div
            className="rounded-sm relative flex items-end p-1"
            style={{ background: `linear-gradient(160deg, ${secondary}cc, #0f172a)` }}
          >
            <span className="text-[7px] font-bold text-white/90">B</span>
          </div>
        </div>
      ) : arch === 'photo_grid_collage' || arch === 'animated_grid_3x3' || arch === 'moodboard_free' ? (
        <div className="w-[82%] h-[78%] grid grid-cols-3 grid-rows-2 gap-1 p-1 rounded-lg bg-[#0d1533] border border-white/15">
          {[0, 1, 2, 3, 4, 5].map((cell) => (
            <div
              key={cell}
              className="rounded-[3px]"
              style={{
                background:
                  cell % 2 === 0
                    ? `linear-gradient(135deg, ${accent}aa, ${secondary}44)`
                    : `linear-gradient(135deg, ${secondary}88, #1e293b)`,
                opacity: cell === 4 ? 1 : 0.72,
              }}
            />
          ))}
        </div>
      ) : arch === 'torn_paper_edge' || arch === 'magazine_cover' ? (
        <div className="relative w-[62%] h-[84%] rounded-md overflow-hidden border border-white/25 bg-[#121a3d] flex flex-col justify-between p-1.5 shadow-md">
          <div className="text-[8px] font-black tracking-widest uppercase text-white/95 border-b border-white/25 pb-0.5">
            {arch === 'magazine_cover' ? 'ÉDITION' : 'APERÇU'}
          </div>
          <div
            className="flex-1 my-1 rounded-sm"
            style={{
              background: `linear-gradient(135deg, ${accent}cc, ${secondary}88)`,
              clipPath: arch === 'torn_paper_edge' ? 'polygon(0 8%, 100% 0, 96% 92%, 4% 100%)' : undefined,
            }}
          />
          <div className="h-1.5 w-3/4 bg-white/75 rounded-full" />
        </div>
      ) : arch === 'beat_waveform' ||
        arch === 'shot_hot_zoom' ||
        arch === 'velocity_curve' ||
        arch === 'fast_cut_bars' ||
        arch === 'shake_impact' ||
        arch === 'glitch_slice' ||
        arch === 'flash_white_cut' ? (
        <div className="w-[84%] h-[76%] rounded-lg bg-[#0b122b] border border-white/15 px-2.5 py-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[8px] font-mono text-sky-300">
            <span>{arch === 'flash_white_cut' ? 'FLASH' : arch === 'glitch_slice' ? 'GLITCH' : 'BEAT'}</span>
            <span>⚡ 128 BPM</span>
          </div>
          <div className="flex items-end justify-between gap-1 h-9">
            {[38, 84, 52, 96, 44, 78, 92, 48, 86, 60].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-sm"
                style={{
                  height: `${h}%`,
                  background: i % 2 === 0 ? accent : secondary,
                }}
              />
            ))}
          </div>
        </div>
      ) : arch === 'zoom_tunnel' || arch === 'spin_vortex' || arch === 'tween_3d_depth' || arch === 'dynamic_flip_card' ? (
        <div className="relative w-full h-full flex items-center justify-center">
          <div className="w-20 h-14 rounded-lg border border-white/25" style={{ borderColor: `${secondary}88` }} />
          <div
            className="absolute w-14 h-10 rounded-md border-2 shadow-lg"
            style={{
              borderColor: accent,
              transform: arch === 'spin_vortex' ? 'rotate(18deg)' : arch === 'tween_3d_depth' ? 'perspective(120px) rotateY(-18deg)' : 'none',
              background: `linear-gradient(135deg, ${accent}55, ${secondary}33)`,
            }}
          />
          <div className="absolute w-6 h-4 rounded-sm bg-white/80" />
        </div>
      ) : (
        /* Diaporamas, Photo Dumps, Galerie, Calendrier, Thématiques */
        <div className="relative w-[84%] h-[76%] flex items-center justify-center gap-1.5">
          <div
            className="w-11 h-14 rounded-md border border-white/20 opacity-65 -rotate-3"
            style={{ background: `linear-gradient(145deg, ${secondary}77, #11173b)` }}
          />
          <div
            className="w-13 h-16 rounded-md border-2 border-white/60 shadow-lg z-10 flex flex-col justify-between p-1"
            style={{ background: `linear-gradient(145deg, ${accent}, #0f172a)` }}
          >
            <div className="w-3 h-1 rounded-full bg-white/75" />
            <div className="w-full h-2 rounded-sm bg-black/35 flex items-center px-1">
              <span className="w-5 h-0.5 bg-white/80 rounded-full" />
            </div>
          </div>
          <div
            className="w-11 h-14 rounded-md border border-white/20 opacity-65 rotate-3"
            style={{ background: `linear-gradient(145deg, ${accent}77, #11173b)` }}
          />
        </div>
      )}

      {/* Badge discret du ratio en coin supérieur droit */}
      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-mono font-bold text-slate-200 tabular-nums border border-white/10">
        {template.aspectRatio}
      </span>
    </div>
  );
};
