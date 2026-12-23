import React, { useState } from 'react';
import { Sparkles, Play, Pause, Download, MousePointerClick, Layers, Eye } from 'lucide-react';
import { AnimatedVisualProject } from '../types';
import { createSynthesizedSfxUrl } from '../services/musicSearchService';

interface AnimatedVisualCardProps {
  visual: AnimatedVisualProject;
  onAskAndreaToRefine?: (instruction: string) => void;
}

export const AnimatedVisualCard: React.FC<AnimatedVisualCardProps> = ({
  visual,
  onAskAndreaToRefine,
}) => {
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>(visual.hotspots[0]?.id || '');
  const [isAnimating, setIsAnimating] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({
    [visual.hotspots[0]?.id || '']: true,
  });

  const activeHotspot =
    visual.hotspots.find((h) => h.id === selectedHotspotId) || visual.hotspots[0] || null;

  const handleSelectHotspot = (id: string) => {
    setSelectedHotspotId(id);
    setRevealedIds((prev) => ({ ...prev, [id]: true }));
    const popUrl = createSynthesizedSfxUrl('pop', 660, 0.4);
    if (popUrl) {
      const a = new Audio(popUrl);
      a.volume = 0.25;
      a.play().catch(() => {});
    }
  };

  const handleExportInteractiveHtml = () => {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${esc(visual.title)}</title>
<style>
  body{margin:0;background:#0B0E12;color:#F5F5F0;font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px;}
  .stage{position:relative;width:100%;max-width:860px;aspect-ratio:16/9;border-radius:20px;overflow:hidden;border:1px solid rgba(37, 99, 235,0.28);background:#12161C;box-shadow:0 24px 60px rgba(0,0,0,0.55);}
  .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(0.68);}
  .overlay{position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,18,20,0.55),rgba(18,18,20,0.88));padding:28px;display:flex;flex-direction:column;justify-content:space-between;}
  .pin{position:absolute;transform:translate(-50%,-50%);padding:8px 14px;border-radius:999px;background:#60A5FA;color:#0B0E12;font-weight:700;font-size:13px;border:2px solid #93C5FD;cursor:pointer;animation:pulse 2.2s infinite;}
  @keyframes pulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.08)}}
  .card{background:rgba(28,28,32,0.94);border:1px solid #60A5FA;border-radius:14px;padding:16px 18px;max-width:520px;}
</style>
</head>
<body>
  <div class="stage">
    ${visual.backdropUrl ? `<img class="bg" src="${esc(visual.backdropUrl)}" alt="" />` : ''}
    <div class="overlay">
      <div>
        <div style="font-size:12px;color:#60A5FA;font-weight:700;">${esc(visual.biasUsed)}</div>
        <h1 style="margin:6px 0 0;font-size:26px;">${esc(visual.hook)}</h1>
      </div>
      <div class="card">
        <div id="hs-title" style="font-weight:800;color:#F5F5F0;margin-bottom:6px;">${esc(visual.hotspots[0]?.label || '')}</div>
        <div id="hs-body" style="font-size:14px;color:#A1A1AA;line-height:1.5;">${esc(visual.hotspots[0]?.detail || '')}</div>
      </div>
    </div>
    ${visual.hotspots
      .map(
        (h, idx) =>
          `<button class="pin" style="left:${h.x}%;top:${h.y}%" onclick="showHs(${idx})">${esc(h.label)}</button>`
      )
      .join('')}
  </div>
  <script>
    const hs = ${JSON.stringify(visual.hotspots.map((h) => ({ label: h.label, detail: h.detail })))};
    function showHs(i){document.getElementById('hs-title').textContent=hs[i].label;document.getElementById('hs-body').textContent=hs[i].detail;}
  </script>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visuel-interactif-${visual.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const revealedCount = Object.values(revealedIds).filter(Boolean).length;

  return (
    <div className="w-full rounded-2xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface)] overflow-hidden shadow-xl">
      {/* Header métadonnées sobre sans surcharge */}
      <div className="px-4 py-2.5 border-b border-[var(--andrea-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--andrea-surface-soft)]">
        <div className="flex items-center gap-2 text-xs min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
          <span className="font-bold text-[var(--andrea-text)] truncate">{visual.title}</span>
          <span className="text-[var(--andrea-text-sec)]">·</span>
          <span className="text-[var(--andrea-accent)] font-medium truncate">{visual.biasUsed}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsAnimating((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] font-semibold text-[var(--andrea-text)] flex items-center gap-1 cursor-pointer"
          >
            {isAnimating ? (
              <Pause className="w-3 h-3 text-[var(--andrea-accent)]" />
            ) : (
              <Play className="w-3 h-3 text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]" />
            )}
            <span>{isAnimating ? 'Pause anim.' : 'Animer'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportInteractiveHtml}
            className="px-2.5 py-1 rounded-lg andrea-cta text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Exporter HTML interactif</span>
          </button>
        </div>
      </div>

      {/* Scène visuelle interactive animée (scrim sombre permanent : texte clair dédié) */}
      <div className="relative w-full aspect-video min-h-[240px] bg-[#0B0E12] overflow-hidden select-none">
        {visual.backdropUrl ? (
          <img
            src={visual.backdropUrl}
            alt={visual.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-[4500ms] ease-out ${
              isAnimating ? 'scale-105' : 'scale-100'
            }`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#12161C] via-[#0B0E12] to-[#0D0D0F]" />
        )}

        {/* Scrim de lisibilité WCAG AA */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E12]/92 via-[#0B0E12]/50 to-[#0B0E12]/75" />

        {/* Accroche haute cinétique */}
        <div className="absolute top-3 left-4 right-4 flex items-start justify-between gap-3 pointer-events-none">
          <div className="max-w-lg">
            <div className="text-[11px] font-mono text-[#60A5FA] tabular-nums">
              Découvert : {revealedCount}/{visual.hotspots.length} repères
            </div>
            <h4 className="text-sm sm:text-base font-extrabold text-[#F5F5F0] leading-snug mt-0.5 drop-shadow">
              {visual.hook}
            </h4>
          </div>
        </div>

        {/* Points interactifs cliquables animés */}
        {visual.hotspots.map((hs) => {
          const isSelected = hs.id === activeHotspot?.id;
          const isSeen = Boolean(revealedIds[hs.id]);
          return (
            <button
              key={hs.id}
              type="button"
              onClick={() => handleSelectHotspot(hs.id)}
              style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border shadow-lg transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'andrea-cta border-[#F5F5F0] scale-105 z-20'
                  : isSeen
                  ? 'bg-[#12161C]/95 text-[#F5F5F0] border-[#60A5FA]/70 z-10'
                  : 'bg-[#0B0E12]/92 text-[#F5F5F0] border-[#60A5FA]/85 hover:scale-105 z-10'
              } ${isAnimating && !isSelected ? 'animate-bounce' : ''}`}
            >
              <MousePointerClick className="w-3 h-3 shrink-0" />
              <span>{hs.label}</span>
            </button>
          );
        })}

        {/* Panneau de révélation du point sélectionné */}
        {activeHotspot && (
          <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-[#0B0E12]/92 backdrop-blur-md border border-[#60A5FA]/45 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 z-20">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[#60A5FA] flex items-center gap-2">
                <span>{activeHotspot.label}</span>
                <span className="text-[#A1A1AA]">·</span>
                <span className="text-[#93C5FD] font-semibold">{activeHotspot.biasTag}</span>
              </div>
              <p className="text-xs text-[#F5F5F0] leading-relaxed mt-0.5">{activeHotspot.detail}</p>
            </div>
            {onAskAndreaToRefine && (
              <button
                type="button"
                onClick={() =>
                  onAskAndreaToRefine(
                    `Transforme ce visuel animé "${visual.title}" en vidéo 9:16 dynamique avec musique`
                  )
                }
                className="shrink-0 px-3 py-1.5 rounded-lg andrea-cta text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Convertir en vidéo</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Footer discret d'action */}
      <div className="px-4 py-2 bg-[var(--andrea-surface-soft)] border-t border-[var(--andrea-border)] flex items-center justify-between text-[11px] text-[var(--andrea-text-sec)]">
        <span className="flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
          <span>Cliquez sur les repères animés pour révéler chaque levier d’attention</span>
        </span>
        <span className="font-mono tabular-nums text-[var(--andrea-text)]">{visual.aspectRatio}</span>
      </div>
    </div>
  );
};
