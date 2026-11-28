import React, { useEffect, useRef, useState } from 'react';

interface GradientColorGaugePickerProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  compact?: boolean;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = clamp(s, 0, 100) / 100;
  const lNorm = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h >= 0 && h < 60) {
    r = c; g = x; b = 0;
  } else if (h >= 60 && h < 120) {
    r = x; g = c; b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0; g = c; b = x;
  } else if (h >= 180 && h < 240) {
    r = 0; g = x; b = c;
  } else if (h >= 240 && h < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { h: 225, s: 82, l: 52 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/**
 * Sélecteur de couleur avec carré dégradé + barre de jauge juste en dessous :
 * faire avancer ou reculer la jauge rend le dégradé du carré plus ou moins foncé en direct.
 */
export const GradientColorGaugePicker: React.FC<GradientColorGaugePickerProps> = ({
  label,
  value,
  onChange,
  compact = false,
}) => {
  const initial = hexToHsl(value && value.startsWith('#') ? value : '#2563eb');
  const [hue, setHue] = useState(initial.h);
  const [sat, setSat] = useState(Math.max(25, initial.s));
  // darknessGauge: 0 = très clair (92% L), 100 = très foncé (8% L)
  const [darknessGauge, setDarknessGauge] = useState(() => clamp(Math.round(100 - initial.l), 8, 92));
  const [isDraggingSquare, setIsDraggingSquare] = useState(false);
  const squareRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (value && value.startsWith('#') && !isDraggingSquare) {
      const parsed = hexToHsl(value);
      setHue(parsed.h);
      if (parsed.s > 4) setSat(parsed.s);
      setDarknessGauge(clamp(100 - parsed.l, 8, 92));
    }
  }, [value, isDraggingSquare]);

  const emitColor = (nextHue: number, nextSat: number, nextDarkness: number) => {
    const lightness = clamp(100 - nextDarkness, 6, 94);
    onChange(hslToHex(nextHue, nextSat, lightness));
  };

  const pickFromSquarePointer = (clientX: number, clientY: number) => {
    if (!squareRef.current) return;
    const rect = squareRef.current.getBoundingClientRect();
    const xPct = clamp((clientX - rect.left) / rect.width, 0, 1);
    const yPct = clamp((clientY - rect.top) / rect.height, 0, 1);
    const nextHue = Math.round(xPct * 359);
    const nextSat = Math.round((1 - yPct) * 100);
    setHue(nextHue);
    setSat(nextSat);
    emitColor(nextHue, nextSat, darknessGauge);
  };

  const currentHex = hslToHex(hue, sat, clamp(100 - darknessGauge, 6, 94));
  // Teinte visible du voile du carré selon la position de la jauge :
  // jauge basse (<50) => voile blanc éclaircissant ; jauge haute (>50) => voile noir assombrissant
  const shadeOverlay =
    darknessGauge < 50
      ? `rgba(255, 255, 255, ${((50 - darknessGauge) / 55).toFixed(2)})`
      : `rgba(3, 6, 18, ${((darknessGauge - 50) / 52).toFixed(2)})`;

  const gaugeTrackGradient = `linear-gradient(90deg, ${hslToHex(hue, sat, 92)} 0%, ${hslToHex(
    hue,
    sat,
    50
  )} 50%, ${hslToHex(hue, sat, 8)} 100%)`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-200">{label}</span>
        <div className="flex items-center gap-1.5">
          <span
            className="w-4 h-4 rounded border border-white/30 shrink-0"
            style={{ backgroundColor: currentHex }}
          />
          <span className="text-[10px] font-mono text-sky-300 uppercase tabular-nums">
            {currentHex}
          </span>
        </div>
      </div>

      {/* Carré de dégradé dont l'intensité claire/foncée varie en temps réel avec la jauge */}
      <div
        ref={squareRef}
        onPointerDown={(e) => {
          setIsDraggingSquare(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          pickFromSquarePointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (isDraggingSquare) pickFromSquarePointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setIsDraggingSquare(false)}
        className={`w-full ${compact ? 'h-20' : 'h-28'} rounded-lg relative cursor-crosshair overflow-hidden border border-[#2e3c82]`}
        style={{
          backgroundImage:
            'linear-gradient(to top, #7a7a8c 0%, rgba(122,122,140,0) 100%), linear-gradient(to right, #ff3b30 0%, #ffcc00 17%, #34c759 34%, #00c7be 50%, #2563eb 68%, #af52de 85%, #ff2d55 100%)',
        }}
      >
        {/* Voile clair/foncé piloté directement par la barre de jauge ci-dessous */}
        <div
          className="absolute inset-0 pointer-events-none transition-colors duration-75"
          style={{ backgroundColor: shadeOverlay }}
        />
        {/* Curseur de position sur le carré */}
        <div
          className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_4px_rgba(0,0,0,0.8)] pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${(hue / 360) * 100}%`,
            top: `${100 - sat}%`,
            backgroundColor: currentHex,
          }}
        />
      </div>

      {/* Barre de jauge juste en dessous du carré */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>Plus clair</span>
          <span className="font-mono text-slate-300 tabular-nums">Intensité {darknessGauge}%</span>
          <span>Plus foncé</span>
        </div>
        <div className="relative h-4 flex items-center">
          <div
            className="w-full h-2.5 rounded-full border border-white/20"
            style={{ background: gaugeTrackGradient }}
          />
          <input
            type="range"
            min={6}
            max={94}
            value={darknessGauge}
            onChange={(e) => {
              const nextDark = Number(e.target.value);
              setDarknessGauge(nextDark);
              emitColor(hue, sat, nextDark);
            }}
            aria-label={`Jauge clair-foncé pour ${label}`}
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
          <div
            className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[#2563eb] shadow pointer-events-none absolute -translate-x-1/2"
            style={{ left: `${((darknessGauge - 6) / (94 - 6)) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};
