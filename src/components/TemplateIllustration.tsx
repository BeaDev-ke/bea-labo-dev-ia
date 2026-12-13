import React from 'react';
import { ChatMontageTemplate } from '../services/chatMontageDirector';

interface TemplateIllustrationProps {
  template: ChatMontageTemplate;
}

const MiniSceneArt: React.FC<{ accent: string; secondary: string; variant?: 'landscape' | 'portrait' | 'abstract' }> = ({
  accent,
  secondary,
  variant = 'landscape',
}) => (
  <div
    className="relative w-full h-full overflow-hidden rounded-[3px]"
    style={{ background: `linear-gradient(155deg, ${accent}cc, #0b122b 82%)` }}
  >
    {/* Soleil / Halo */}
    <div
      className="absolute -top-2 -right-2 w-6 h-6 rounded-full opacity-75 blur-[1px]"
      style={{ background: secondary }}
    />
    {variant === 'portrait' ? (
      <>
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white/85" />
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-3.5 rounded-t-full bg-white/65" />
      </>
    ) : variant === 'abstract' ? (
      <>
        <div
          className="absolute inset-x-1 top-2 h-2 rounded-full opacity-80"
          style={{ background: `linear-gradient(90deg, ${secondary}, transparent)` }}
        />
        <div className="absolute bottom-1.5 left-1.5 right-1.5 h-1.5 rounded bg-white/45" />
      </>
    ) : (
      <>
        <div
          className="absolute bottom-0 inset-x-0 h-[42%] opacity-75"
          style={{
            background: '#090e24',
            clipPath: 'polygon(0 100%, 28% 32%, 56% 72%, 80% 24%, 100% 100%)',
          }}
        />
      </>
    )}
  </div>
);

export const TemplateIllustration: React.FC<TemplateIllustrationProps> = ({ template }) => {
  const accent = template.accentColor || '#3b82f6';
  const secondary = template.secondaryColor || '#38bdf8';
  const arch = template.visualArchetype;
  const primaryTransition = template.transitionPattern[0] || 'fade';

  return (
    <div
      className="relative w-full h-28 rounded-xl overflow-hidden border border-[#273473]/90 bg-[#070b1e] flex flex-col justify-between p-1.5 select-none shrink-0 shadow-inner"
      aria-hidden="true"
    >
      {/* Ambiance colorée du modèle */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 22% 18%, ${accent}, transparent 62%), radial-gradient(circle at 82% 82%, ${secondary}, transparent 62%)`,
        }}
      />

      {/* Zone de composition centrale détaillée */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center">
        {/* 1. Modèles Pro & Ultra dédiés */}
        {arch === 'kinetic_type_pro' ? (
          <div className="w-[88%] h-[88%] rounded-lg bg-[#0d1433] border border-white/20 p-2 flex flex-col justify-center gap-1 relative overflow-hidden">
            <div className="text-[11px] font-black tracking-tight text-amber-300 leading-none">
              STOP SCROLL
            </div>
            <div className="flex items-center gap-1">
              <span className="px-1.5 py-0.5 rounded bg-[#2563eb] text-[8px] font-black text-white">
                3 SECONDES
              </span>
              <span className="text-[9px] font-extrabold text-white/90">IMPACT</span>
            </div>
            <div className="h-1 w-3/4 rounded-full bg-gradient-to-r from-amber-300 to-sky-400" />
          </div>
        ) : arch === 'before_after_slider' ? (
          <div className="relative w-[86%] h-[86%] rounded-lg overflow-hidden border border-white/25 flex">
            <div className="w-1/2 h-full bg-slate-800/90 flex flex-col justify-between p-1.5 grayscale">
              <span className="text-[7px] font-mono text-slate-300">AVANT</span>
              <div className="h-4 rounded bg-slate-600/70" />
            </div>
            <div
              className="w-1/2 h-full flex flex-col justify-between p-1.5"
              style={{ background: `linear-gradient(135deg, ${accent}dd, ${secondary}88)` }}
            >
              <span className="text-[7px] font-mono font-bold text-white text-right">APRÈS</span>
              <div className="h-4 rounded bg-white/30" />
            </div>
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 bg-white shadow">
              <div className="w-4 h-4 rounded-full bg-white text-[#080d24] text-[8px] font-black flex items-center justify-center absolute top-1/2 -translate-y-1/2 -translate-x-[7px] shadow">
                ↔
              </div>
            </div>
          </div>
        ) : arch === 'mini_vlog_chapter' ? (
          <div className="w-[86%] h-[88%] rounded-lg bg-[#0d1433] border border-white/20 p-1.5 flex flex-col justify-between">
            <div className="grid grid-cols-3 gap-1">
              <div className="h-1 rounded-full bg-sky-400" />
              <div className="h-1 rounded-full bg-sky-400" />
              <div className="h-1 rounded-full bg-white/25" />
            </div>
            <div className="flex-1 my-1 grid grid-cols-3 gap-1">
              {[1, 2, 3].map((step) => (
                <div key={step} className="rounded border border-white/15 relative overflow-hidden">
                  <MiniSceneArt accent={accent} secondary={secondary} variant={step === 2 ? 'portrait' : 'landscape'} />
                  <span className="absolute top-0.5 left-0.5 px-1 rounded bg-black/70 text-[7px] font-mono text-white">
                    0{step}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : arch === 'paper_cutout_pro' ? (
          <div className="relative w-[86%] h-[88%] flex items-center justify-center">
            <div
              className="w-20 h-14 rounded-md border-2 border-dashed border-amber-300/80 -rotate-3 p-1 shadow-lg"
              style={{ background: `linear-gradient(135deg, ${accent}, #111827)` }}
            >
              <div className="w-full h-full bg-white/90 rounded-sm p-1 flex items-center gap-1">
                <div className="w-6 h-full rounded-sm bg-amber-500/80" />
                <div className="flex-1 space-y-1">
                  <div className="h-1.5 w-full bg-slate-800 rounded" />
                  <div className="h-1.5 w-2/3 bg-slate-500 rounded" />
                </div>
              </div>
            </div>
          </div>
        ) : arch === 'podcast_clip_pro' ? (
          <div className="w-[86%] h-[88%] rounded-lg bg-[#0d1433] border border-white/20 p-1.5 flex flex-col justify-between">
            <div className="flex items-center gap-2 flex-1 min-h-0">
              <div className="w-10 h-11 rounded-md overflow-hidden border border-sky-400/50 shrink-0">
                <MiniSceneArt accent={accent} secondary={secondary} variant="portrait" />
              </div>
              <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-end gap-0.5 h-5">
                  {[40, 85, 65, 95, 50, 80, 90, 45].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-full"
                      style={{ height: `${h}%`, background: i % 2 === 0 ? accent : secondary }}
                    />
                  ))}
                </div>
                <div className="px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-black text-amber-300 text-center">
                  PHRASE CLÉ LIVE
                </div>
              </div>
            </div>
          </div>
        ) : arch === 'edu_carousel_pro' ? (
          <div className="w-[88%] h-[86%] flex items-center justify-center gap-1.5">
            {[1, 2, 3].map((card) => (
              <div
                key={card}
                className="flex-1 h-full rounded-md border border-white/25 bg-[#10183c] p-1 flex flex-col justify-between"
              >
                <span className="text-[7px] font-black text-sky-300">ÉTAPE {card}</span>
                <div className="h-5 rounded-sm overflow-hidden">
                  <MiniSceneArt accent={accent} secondary={secondary} variant="abstract" />
                </div>
                <div className="h-1 w-4/5 bg-white/70 rounded-full" />
              </div>
            ))}
          </div>
        ) : arch === 'parallax_3d_ultra' ? (
          <div className="relative w-[84%] h-[88%] rounded-lg overflow-hidden border border-sky-400/50 bg-[#0b122c] flex items-center justify-center">
            <div className="w-24 h-14 rounded border border-white/20 opacity-45 scale-105">
              <MiniSceneArt accent={secondary} secondary={accent} variant="landscape" />
            </div>
            <div className="absolute w-14 h-12 rounded-md border-2 border-sky-300 shadow-2xl translate-x-1 -translate-y-0.5 overflow-hidden">
              <MiniSceneArt accent={accent} secondary="#ffffff" variant="portrait" />
            </div>
            <span className="absolute top-1 left-1.5 text-[7px] font-mono font-bold text-sky-300">
              Z-DEPTH 3D
            </span>
          </div>
        ) : arch === 'seamless_match_ultra' ? (
          <div className="w-[86%] h-[86%] rounded-lg bg-[#0d1433] border border-white/20 p-1.5 flex items-center gap-1 relative">
            <div className="flex-1 h-full rounded overflow-hidden">
              <MiniSceneArt accent={accent} secondary={secondary} variant="landscape" />
            </div>
            <div className="w-6 h-6 rounded-full border-2 border-white bg-[#2563eb] text-white text-[8px] font-black flex items-center justify-center shrink-0 z-10 shadow-lg">
              ◎
            </div>
            <div className="flex-1 h-full rounded overflow-hidden">
              <MiniSceneArt accent={secondary} secondary={accent} variant="portrait" />
            </div>
          </div>
        ) : arch === 'editorial_doc_ultra' ? (
          <div className="w-[88%] h-[88%] rounded-lg bg-[#151828] border border-amber-300/40 p-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[7px] font-mono text-slate-300">
              <span>DOSSIER #04</span>
              <span className="text-amber-300">PREUVE</span>
            </div>
            <div className="space-y-1">
              <div className="h-2 w-4/5 bg-white/80 rounded-sm" />
              <div className="h-2.5 w-full bg-amber-300/90 rounded-sm px-1 flex items-center">
                <span className="text-[7px] font-black text-slate-950">CHIFFRE CLÉ VÉRIFIÉ</span>
              </div>
              <div className="h-1.5 w-2/3 bg-white/45 rounded-sm" />
            </div>
          </div>
        ) : arch === 'bento_motion_ultra' ? (
          <div className="w-[86%] h-[88%] grid grid-cols-3 grid-rows-2 gap-1 p-1 rounded-lg bg-[#0d1433] border border-sky-400/35">
            <div className="col-span-2 row-span-2 rounded overflow-hidden border border-white/15">
              <MiniSceneArt accent={accent} secondary={secondary} variant="landscape" />
            </div>
            <div className="rounded bg-[#172554] border border-sky-400/40 flex items-center justify-center text-[8px] font-black text-sky-300">
              +240%
            </div>
            <div
              className="rounded border border-white/20"
              style={{ background: `linear-gradient(135deg, ${secondary}, ${accent})` }}
            />
          </div>
        ) : arch === 'hyperlapse_city_ultra' ? (
          <div className="w-[88%] h-[86%] rounded-lg bg-[#090d22] border border-sky-400/40 p-1.5 flex flex-col justify-between overflow-hidden relative">
            <div className="flex justify-between text-[7px] font-mono text-amber-300">
              <span>8x HYPER</span>
              <span>TRAILS</span>
            </div>
            <div className="space-y-1">
              <div className="h-1 w-full rounded-full bg-gradient-to-r from-transparent via-sky-400 to-white" />
              <div className="h-1 w-5/6 ml-auto rounded-full bg-gradient-to-r from-transparent via-amber-400 to-white" />
              <div className="h-1 w-4/5 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-white" />
            </div>
          </div>
        ) : arch === 'neon_beat_drop_ultra' ? (
          <div className="w-[88%] h-[86%] rounded-lg bg-[#090b1f] border border-pink-500/50 p-1.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[7px] font-mono text-pink-300">
              <span>BUILD-UP</span>
              <span className="text-cyan-300 font-bold">DROP ⚡</span>
            </div>
            <div className="flex items-end gap-0.5 h-8">
              {[18, 26, 36, 48, 62, 100, 92, 74, 88, 52].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm"
                  style={{
                    height: `${h}%`,
                    background: i === 5 ? '#f43f5e' : i > 5 ? '#22d3ee' : '#ec4899',
                  }}
                />
              ))}
            </div>
          </div>
        ) : arch === 'cinema_scope_ultra' ? (
          <div className="w-[88%] h-[86%] rounded-lg bg-black border border-amber-400/40 flex flex-col justify-between overflow-hidden">
            <div className="h-2.5 bg-black flex items-center px-1.5">
              <span className="text-[6px] font-mono text-amber-300/80">2.39:1 ANAMORPHIC</span>
            </div>
            <div className="flex-1 relative">
              <MiniSceneArt accent={accent} secondary={secondary} variant="landscape" />
              <div className="absolute top-1/2 left-3 right-3 h-0.5 bg-amber-200/70 blur-[1px]" />
            </div>
            <div className="h-2.5 bg-black" />
          </div>
        ) : arch === 'liquid_morph_ultra' ? (
          <div className="w-[86%] h-[86%] rounded-lg overflow-hidden border border-indigo-400/45 relative bg-[#0c1333] flex items-center justify-center">
            <div
              className="w-16 h-12 rounded-[42%_58%_64%_36%/45%_40%_60%_55%] opacity-90 shadow-lg"
              style={{ background: `linear-gradient(135deg, ${accent}, ${secondary})` }}
            />
            <span className="absolute text-[8px] font-black text-white tracking-wide">
              FLUID MORPH
            </span>
          </div>
        ) : arch === 'product_hero_360_ultra' ? (
          <div className="w-[86%] h-[88%] rounded-lg bg-[#0b1332] border border-sky-400/45 p-1.5 flex items-center justify-between gap-2">
            <div className="flex-1 h-full flex flex-col items-center justify-center relative">
              <div
                className="w-9 h-10 rounded-lg border border-white/40 shadow-xl"
                style={{ background: `linear-gradient(145deg, ${accent}, ${secondary})` }}
              />
              <div className="w-12 h-1.5 rounded-full bg-sky-300/50 blur-[1px] mt-1" />
            </div>
            <div className="w-16 space-y-1">
              <div className="px-1 py-0.5 rounded bg-amber-300 text-[7px] font-black text-slate-950">
                360° HERO
              </div>
              <div className="h-1.5 w-full rounded bg-white/70" />
              <div className="h-1.5 w-3/4 rounded bg-sky-300/70" />
            </div>
          </div>
        ) : arch === 'hook_3sec_viral_ultra' ? (
          <div className="w-[88%] h-[86%] rounded-lg bg-[#0d1433] border border-rose-400/60 p-1.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[7px] font-black">
              <span className="px-1 py-0.5 rounded bg-rose-500 text-white">0–3s HOOK</span>
              <span className="text-sky-300">RÉTENTION MAX</span>
            </div>
            <div className="grid grid-cols-3 gap-1 flex-1 mt-1">
              <MiniSceneArt accent="#f43f5e" secondary="#facc15" variant="portrait" />
              <MiniSceneArt accent={accent} secondary={secondary} variant="landscape" />
              <MiniSceneArt accent={secondary} secondary="#ffffff" variant="abstract" />
            </div>
          </div>
        ) : arch === 'film_roll_sprocket' || arch === 'retro_grain' || arch === 'old_film_sepia' || arch === 'kodak_warm' ? (
          /* 2. Modèles existants enrichis */
          <div className="relative w-[88%] h-[86%] bg-[#13111c] border-y-2 border-dashed border-amber-400/75 rounded flex items-center justify-around px-1.5 shadow-inner">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="w-[29%] h-[78%] rounded-sm border border-white/20 overflow-hidden relative"
              >
                <MiniSceneArt
                  accent={arch === 'old_film_sepia' ? '#78716c' : accent}
                  secondary={arch === 'old_film_sepia' ? '#d6d3d1' : secondary}
                  variant={idx === 2 ? 'portrait' : 'landscape'}
                />
                <span className="absolute bottom-0.5 right-0.5 text-[7px] font-mono font-bold text-amber-300 bg-black/60 px-0.5 rounded tabular-nums">
                  0{idx}
                </span>
              </div>
            ))}
          </div>
        ) : arch === 'polaroid_stack' || arch === 'stacked_frames' || arch === 'scrapbook_tape' ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="w-14 h-16 bg-slate-200 rounded-sm p-1 shadow-md -rotate-6 -translate-x-5 flex flex-col">
              <div className="flex-1 overflow-hidden rounded-[2px]">
                <MiniSceneArt accent={accent} secondary={secondary} variant="landscape" />
              </div>
              <div className="h-2.5" />
            </div>
            <div className="w-15 h-17 bg-white rounded-sm p-1 shadow-xl rotate-6 translate-x-4 flex flex-col border border-slate-200 relative">
              {arch === 'scrapbook_tape' && (
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-1.5 bg-amber-300/85 rotate-2" />
              )}
              <div className="flex-1 overflow-hidden rounded-[2px]">
                <MiniSceneArt accent={secondary} secondary={accent} variant="portrait" />
              </div>
              <div className="h-2.5 flex items-center justify-center">
                <span className="w-6 h-0.5 bg-slate-400 rounded-full" />
              </div>
            </div>
          </div>
        ) : arch === 'camcorder_90s' || arch === 'vhs_analog' || arch === 'disposable_cam' ? (
          <div className="relative w-[88%] h-[86%] rounded-md border border-white/30 bg-[#0b1024] p-1.5 flex flex-col justify-between overflow-hidden">
            <div className="absolute inset-0 opacity-45">
              <MiniSceneArt accent={accent} secondary={secondary} variant="landscape" />
            </div>
            {arch === 'vhs_analog' && (
              <div
                className="absolute inset-0 opacity-35 pointer-events-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 1px, transparent 1px, transparent 3px)',
                }}
              />
            )}
            <div className="relative flex items-center justify-between text-[8px] font-mono">
              <span className="text-rose-400 font-bold flex items-center gap-1 bg-black/50 px-1 rounded">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500" />
                {arch === 'disposable_cam' ? 'FLASH' : 'REC'}
              </span>
              <span className="text-sky-300 tabular-nums bg-black/50 px-1 rounded">00:14:08</span>
            </div>
            <div className="relative mx-auto w-8 h-5 border border-white/50 rounded-[2px]" />
            <div className="relative flex items-center justify-between text-[7px] font-mono text-amber-300 tabular-nums">
              <span>{arch === 'disposable_cam' ? "'98 07 14" : 'PLAY ▸'}</span>
              <span>SP</span>
            </div>
          </div>
        ) : arch === 'split_screen_3' || arch === 'dual_comparison' ? (
          <div className="w-[86%] h-[86%] rounded-lg overflow-hidden border border-white/25 grid grid-cols-2 gap-1 bg-[#0b122b] p-1">
            <div className="rounded-sm relative overflow-hidden">
              <MiniSceneArt accent={accent} secondary={secondary} variant="portrait" />
              <span className="absolute bottom-0.5 left-1 text-[7px] font-black text-white bg-black/60 px-1 rounded">
                PLAN A
              </span>
            </div>
            <div className="rounded-sm relative overflow-hidden">
              <MiniSceneArt accent={secondary} secondary={accent} variant="landscape" />
              <span className="absolute bottom-0.5 left-1 text-[7px] font-black text-white bg-black/60 px-1 rounded">
                PLAN B
              </span>
            </div>
          </div>
        ) : arch === 'photo_grid_collage' || arch === 'animated_grid_3x3' || arch === 'moodboard_free' ? (
          <div className="w-[84%] h-[86%] grid grid-cols-3 grid-rows-2 gap-1 p-1 rounded-lg bg-[#0d1533] border border-white/20">
            {[0, 1, 2, 3, 4, 5].map((cell) => (
              <div key={cell} className="rounded-[3px] overflow-hidden border border-white/10">
                <MiniSceneArt
                  accent={cell % 2 === 0 ? accent : secondary}
                  secondary={cell % 2 === 0 ? secondary : accent}
                  variant={cell === 1 || cell === 4 ? 'portrait' : 'landscape'}
                />
              </div>
            ))}
          </div>
        ) : arch === 'torn_paper_edge' || arch === 'magazine_cover' ? (
          <div className="relative w-[68%] h-[90%] rounded-md overflow-hidden border border-white/30 bg-[#121a3d] flex flex-col justify-between p-1.5 shadow-md">
            <div className="text-[8px] font-black tracking-widest uppercase text-white border-b border-white/25 pb-0.5">
              {arch === 'magazine_cover' ? 'ÉDITION UNE' : 'DÉCHIRURE'}
            </div>
            <div
              className="flex-1 my-1 rounded-sm overflow-hidden"
              style={{
                clipPath:
                  arch === 'torn_paper_edge'
                    ? 'polygon(0 8%, 100% 0, 96% 92%, 4% 100%)'
                    : undefined,
              }}
            >
              <MiniSceneArt accent={accent} secondary={secondary} variant="portrait" />
            </div>
            <div className="h-1.5 w-3/4 bg-white/80 rounded-full" />
          </div>
        ) : arch === 'beat_waveform' ||
          arch === 'shot_hot_zoom' ||
          arch === 'velocity_curve' ||
          arch === 'fast_cut_bars' ||
          arch === 'shake_impact' ||
          arch === 'glitch_slice' ||
          arch === 'flash_white_cut' ? (
          <div className="w-[88%] h-[86%] rounded-lg bg-[#0b122b] border border-white/20 px-2 py-1.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[7px] font-mono text-sky-300">
              <span>
                {arch === 'flash_white_cut'
                  ? 'FLASH CUT'
                  : arch === 'glitch_slice'
                  ? 'GLITCH RGB'
                  : arch === 'velocity_curve'
                  ? 'SPEED RAMP'
                  : 'BEAT SYNC'}
              </span>
              <span className="text-amber-300">⚡ TEMPO</span>
            </div>
            <div className="flex items-end justify-between gap-1 h-9">
              {[42, 88, 56, 98, 48, 82, 95, 50, 90, 64].map((h, i) => (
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
            <div className="w-24 h-16 rounded-lg border border-white/30 overflow-hidden opacity-65">
              <MiniSceneArt accent={secondary} secondary={accent} variant="landscape" />
            </div>
            <div
              className="absolute w-16 h-11 rounded-md border-2 shadow-xl overflow-hidden"
              style={{
                borderColor: accent,
                transform:
                  arch === 'spin_vortex'
                    ? 'rotate(14deg)'
                    : arch === 'tween_3d_depth'
                    ? 'perspective(120px) rotateY(-18deg)'
                    : 'none',
              }}
            >
              <MiniSceneArt accent={accent} secondary={secondary} variant="portrait" />
            </div>
          </div>
        ) : (
          /* Diaporamas, Photo Dumps, Galerie, Calendrier, Thématiques */
          <div className="relative w-[88%] h-[88%] flex items-center justify-center gap-1.5">
            <div className="w-11 h-14 rounded-md border border-white/25 opacity-70 -rotate-3 overflow-hidden">
              <MiniSceneArt accent={secondary} secondary={accent} variant="landscape" />
            </div>
            <div className="w-14 h-16 rounded-md border-2 border-white/80 shadow-xl z-10 overflow-hidden relative">
              <MiniSceneArt accent={accent} secondary={secondary} variant="portrait" />
              <div className="absolute bottom-1 left-1 right-1 px-1 py-0.5 rounded bg-black/70 text-[6px] font-bold text-white text-center truncate">
                {template.name}
              </div>
            </div>
            <div className="w-11 h-14 rounded-md border border-white/25 opacity-70 rotate-3 overflow-hidden">
              <MiniSceneArt accent={accent} secondary={secondary} variant="abstract" />
            </div>
          </div>
        )}
      </div>

      {/* Mini barre de timeline en bas montrant cadence & transition */}
      <div className="relative flex items-center justify-between gap-1.5 pt-1 border-t border-white/10 text-[8px] font-mono text-slate-300">
        <div className="flex items-center gap-0.5 flex-1 min-w-0">
          <span className="h-1.5 flex-1 rounded-sm" style={{ background: accent }} />
          <span className="w-1 h-1.5 rounded-full bg-white/90" />
          <span className="h-1.5 flex-1 rounded-sm" style={{ background: secondary }} />
          <span className="w-1 h-1.5 rounded-full bg-white/90" />
          <span className="h-1.5 w-3 rounded-sm bg-white/40" />
        </div>
        <span className="uppercase text-[7px] text-sky-300 shrink-0">
          {primaryTransition.replace('_', ' ')} · {template.defaultDurationPerClip}s
        </span>
      </div>

      {/* Badge discret du ratio en coin supérieur droit */}
      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-mono font-bold text-slate-100 tabular-nums border border-white/15">
        {template.aspectRatio}
      </span>
    </div>
  );
};
