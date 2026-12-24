import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Sun,
  Scissors,
  Music,
  Zap,
  Check,
  Wand2,
  Maximize2,
} from 'lucide-react';
import { ContextualIdeaKind } from '../services/andreaSafetyService';
import { SPACE_ILLUSTRATIONS } from './DedicatedSpaceModal';

export interface FullscreenSpaceSeed {
  prompt?: string;
  text?: string;
  attachmentName?: string;
  methodName?: string;
}

interface ContextualIdeaCardsProps {
  kind: ContextualIdeaKind;
  sourcePrompt?: string;
  sourceText?: string;
  attachmentName?: string;
  disabled?: boolean;
  onSendPrompt: (prompt: string) => void;
  onOpenCoaching: (situation: string, methodName?: string) => void;
  onOpenFullscreenSpace?: (kind: ContextualIdeaKind, seed?: FullscreenSpaceSeed) => void;
}

const IMAGE_STYLES = [
  { id: 'minimaliste_sombre', label: 'Minimaliste sombre', bg: '#0D0F12', accent: '#7FA7E0', shape: 'circle' },
  { id: 'affiche_cinema', label: 'Affiche cinéma', bg: '#161116', accent: '#D8B37C', shape: 'bars' },
  { id: 'illustration_epuree', label: 'Illustration épurée', bg: '#11161C', accent: '#8CC5B8', shape: 'waves' },
  { id: 'photo_studio', label: 'Photo studio', bg: '#15171A', accent: '#E6E9EE', shape: 'frame' },
  { id: 'bande_dessinee', label: 'Bande dessinée', bg: '#18141E', accent: '#E58E73', shape: 'burst' },
  { id: 'neon', label: 'Néon', bg: '#090E18', accent: '#5CD3F5', shape: 'grid' },
] as const;

const IMAGE_FORMATS = [
  { id: 'square', label: 'Carré', w: 1024, h: 1024 },
  { id: 'story', label: 'Vertical / Story', w: 768, h: 1344 },
  { id: 'landscape', label: 'Paysage / Miniature', w: 1344, h: 768 },
] as const;

const inputCls =
  'w-full rounded-lg bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-2.5 py-1.5 text-xs text-[var(--andrea-text)] placeholder:text-[var(--andrea-text-sec)]/70 focus:outline-none focus:border-[var(--andrea-accent)]';

const cardCls =
  'rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] p-3 space-y-2';

const primaryBtnCls =
  'andrea-cta px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap';

const secondaryBtnCls =
  'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--andrea-bg)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 whitespace-nowrap';

const IllustratedSpaceHeader: React.FC<{
  imageSrc: string;
  title: string;
  actionLabel: string;
  onOpen: () => void;
}> = ({ imageSrc, title, actionLabel, onOpen }) => {
  const [broken, setBroken] = useState(false);
  return (
    <div className="relative h-[52px] rounded-xl overflow-hidden border border-[var(--andrea-border)] bg-[var(--andrea-bg)] flex items-center justify-between gap-2 px-3">
      {!broken ? (
        <img
          src={imageSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F12] via-[#152233] to-[#0D0F12]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--andrea-bg)]/95 via-[var(--andrea-bg)]/78 to-[var(--andrea-bg)]/55" />
      <span className="relative text-[11px] font-bold text-[var(--andrea-text)] truncate">
        {title}
      </span>
      <button
        type="button"
        onClick={onOpen}
        className="relative shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--andrea-surface)]/92 hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border-strong)] text-[var(--andrea-accent)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
      >
        <Maximize2 className="w-3 h-3" />
        <span>{actionLabel}</span>
      </button>
    </div>
  );
};

const StyleThumb: React.FC<{ bg: string; accent: string; shape: string }> = ({ bg, accent, shape }) => (
  <svg viewBox="0 0 120 74" className="w-full h-[64px] rounded-lg border border-[var(--andrea-border)]" aria-hidden="true">
    <rect width="120" height="74" fill={bg} />
    {shape === 'circle' && (
      <>
        <circle cx="60" cy="37" r="21" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.85" />
        <circle cx="60" cy="37" r="8" fill={accent} opacity="0.45" />
      </>
    )}
    {shape === 'bars' && (
      <>
        <rect x="0" y="0" width="120" height="10" fill="#050607" />
        <rect x="0" y="64" width="120" height="10" fill="#050607" />
        <circle cx="84" cy="32" r="14" fill={accent} opacity="0.35" />
        <path d="M12 56 L46 28 L76 48 L108 26 L108 56 Z" fill={accent} opacity="0.55" />
      </>
    )}
    {shape === 'waves' && (
      <>
        <path d="M0 48 Q30 22 60 44 T120 34 L120 74 L0 74 Z" fill={accent} opacity="0.35" />
        <path d="M0 58 Q35 42 70 56 T120 48 L120 74 L0 74 Z" fill={accent} opacity="0.6" />
        <circle cx="90" cy="22" r="7" fill={accent} opacity="0.7" />
      </>
    )}
    {shape === 'frame' && (
      <>
        <rect x="26" y="14" width="68" height="46" rx="5" fill="none" stroke={accent} strokeWidth="2" opacity="0.8" />
        <circle cx="60" cy="37" r="11" fill={accent} opacity="0.3" />
      </>
    )}
    {shape === 'burst' && (
      <>
        <polygon points="60,8 69,28 91,26 73,40 82,61 60,49 38,61 47,40 29,26 51,28" fill="none" stroke={accent} strokeWidth="2.2" />
      </>
    )}
    {shape === 'grid' && (
      <>
        <path d="M0 50 L120 50 M0 60 L120 60 M20 40 L4 74 M60 40 L60 74 M100 40 L116 74" stroke={accent} strokeWidth="1.4" opacity="0.65" />
        <circle cx="60" cy="28" r="13" fill="none" stroke={accent} strokeWidth="2.2" />
      </>
    )}
  </svg>
);

// ----------------------------------------------------------------------------
// Idée 2 : Création d'image / miniature (styles + format & détails modifiables)
// ----------------------------------------------------------------------------
const ImageStudioCard: React.FC<{
  sourcePrompt?: string;
  disabled?: boolean;
  onSendPrompt: (p: string) => void;
  onOpenFullscreen?: (seed?: FullscreenSpaceSeed) => void;
}> = ({ sourcePrompt, disabled, onSendPrompt, onOpenFullscreen }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string>('minimaliste_sombre');
  const [selectedFormat, setSelectedFormat] = useState<string>('square');
  const [width, setWidth] = useState<number>(1024);
  const [height, setHeight] = useState<number>(1024);
  const [extraDetail, setExtraDetail] = useState<string>('');
  const [canScrollLeft, setCanScrollLeft] = useState(false);

  const slide = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 210, behavior: 'smooth' });
  };

  const handleFormat = (id: string, w: number, h: number) => {
    setSelectedFormat(id);
    setWidth(w);
    setHeight(h);
  };

  const apply = () => {
    const st = IMAGE_STYLES.find((s) => s.id === selectedStyle)?.label || 'Minimaliste sombre';
    const fmt = IMAGE_FORMATS.find((f) => f.id === selectedFormat)?.label || `${width}×${height}`;
    const base = sourcePrompt?.trim() || 'un visuel impactant';
    const detail = extraDetail.trim() ? `, ${extraDetail.trim()}` : '';
    onSendPrompt(`Crée une image en style ${st}, format ${fmt} (${width}×${height})${detail} : ${base}`);
  };

  return (
    <div className="pt-2.5 mt-1 border-t border-[var(--andrea-border)] space-y-2.5">
      {onOpenFullscreen && (
        <IllustratedSpaceHeader
          imageSrc={SPACE_ILLUSTRATIONS.studio}
          title="Varier le style et ajuster le format"
          actionLabel="Ouvrir le studio visuel en grand"
          onOpen={() =>
            onOpenFullscreen({
              prompt: extraDetail.trim()
                ? `${sourcePrompt?.trim() || ''} ${extraDetail.trim()}`.trim()
                : sourcePrompt,
            })
          }
        />
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
          {onOpenFullscreen ? 'Aperçu rapide des styles' : 'Varier le style et ajuster le format de l’image'}
        </span>
        <div className="flex items-center gap-1">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => slide(-1)}
              aria-label="Styles précédents"
              className="w-6 h-6 rounded-full bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] flex items-center justify-center text-[var(--andrea-text)] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => slide(1)}
            aria-label="Autres styles"
            className="w-6 h-6 rounded-full bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] flex items-center justify-center text-[var(--andrea-accent)] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => setCanScrollLeft(e.currentTarget.scrollLeft > 8)}
        className="flex gap-2 overflow-x-auto scroll-smooth pb-1"
      >
        {IMAGE_STYLES.map((st) => {
          const active = selectedStyle === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStyle(st.id)}
              className={`w-[128px] shrink-0 text-left rounded-xl p-1.5 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)]'
                  : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] hover:border-[var(--andrea-accent)]'
              }`}
            >
              <StyleThumb bg={st.bg} accent={st.accent} shape={st.shape} />
              <div className="mt-1.5 text-[11px] font-semibold text-[var(--andrea-text)] truncate px-0.5">
                {st.label}
              </div>
            </button>
          );
        })}
      </div>

      <div className={cardCls}>
        <div className="flex flex-wrap items-center gap-1.5">
          {IMAGE_FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => handleFormat(f.id, f.w, f.h)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                selectedFormat === f.id
                  ? 'border-[var(--andrea-accent)] text-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)]'
                  : 'border-[var(--andrea-border)] text-[var(--andrea-text-sec)] bg-[var(--andrea-bg)]'
              }`}
            >
              {f.label}
            </button>
          ))}
          <div className="flex items-center gap-1 ml-auto text-[11px] text-[var(--andrea-text-sec)]">
            <input
              type="number"
              min={256}
              max={2048}
              step={32}
              value={width}
              aria-label="Largeur en pixels"
              onChange={(e) => {
                setSelectedFormat('custom');
                setWidth(Math.max(256, Math.min(2048, Number(e.target.value) || 1024)));
              }}
              className="w-[64px] rounded-md bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-[11px] text-[var(--andrea-text)] tabular-nums"
            />
            <span>×</span>
            <input
              type="number"
              min={256}
              max={2048}
              step={32}
              value={height}
              aria-label="Hauteur en pixels"
              onChange={(e) => {
                setSelectedFormat('custom');
                setHeight(Math.max(256, Math.min(2048, Number(e.target.value) || 1024)));
              }}
              className="w-[64px] rounded-md bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-[11px] text-[var(--andrea-text)] tabular-nums"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={extraDetail}
            onChange={(e) => setExtraDetail(e.target.value)}
            placeholder="Précision à ajouter (couleur, lumière, texte à afficher…)"
            className={inputCls}
          />
          <button type="button" disabled={disabled} onClick={apply} className={primaryBtnCls}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Appliquer</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// Idée 3 : Fichier vidéo ou audio glissé (valeurs de montage modifiables)
// ----------------------------------------------------------------------------
const MediaEditCard: React.FC<{
  attachmentName?: string;
  disabled?: boolean;
  onSendPrompt: (p: string) => void;
  onOpenFullscreen?: (seed?: FullscreenSpaceSeed) => void;
}> = ({ attachmentName, disabled, onSendPrompt, onOpenFullscreen }) => {
  const [lightPct, setLightPct] = useState(25);
  const [silenceSec, setSilenceSec] = useState(0.6);
  const [soundName, setSoundName] = useState('Ambiance douce');
  const [soundVol, setSoundVol] = useState(30);
  const [introSec, setIntroSec] = useState(3);
  const [hookText, setHookText] = useState('');

  const prefix = attachmentName ? `Sur « ${attachmentName} », ` : 'Sur mon fichier, ';

  return (
    <div className="pt-2.5 mt-1 border-t border-[var(--andrea-border)] space-y-2">
      {onOpenFullscreen ? (
        <IllustratedSpaceHeader
          imageSrc={SPACE_ILLUSTRATIONS.montage}
          title="Actions rapides de montage"
          actionLabel="Ouvrir l’atelier montage en grand"
          onOpen={() => onOpenFullscreen({ attachmentName })}
        />
      ) : (
        <div className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
          Actions rapides de montage (ajustez les valeurs avant d’appliquer)
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className={cardCls}>
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--andrea-text)]">
            <span className="inline-flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              Éclaircir l’image
            </span>
            <span className="text-[var(--andrea-accent)] tabular-nums">+{lightPct}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={80}
            value={lightPct}
            onChange={(e) => setLightPct(Number(e.target.value))}
            className="w-full accent-[var(--andrea-accent)]"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSendPrompt(`${prefix}éclaircis l’image de ${lightPct}% avec un contraste propre.`)}
            className={secondaryBtnCls}
          >
            Appliquer sur la piste
          </button>
        </div>

        <div className={cardCls}>
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--andrea-text)]">
            <span className="inline-flex items-center gap-1.5">
              <Scissors className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              Couper les silences
            </span>
            <span className="text-[var(--andrea-accent)] tabular-nums">&gt; {silenceSec}s</span>
          </div>
          <input
            type="number"
            min={0.2}
            max={3}
            step={0.1}
            value={silenceSec}
            onChange={(e) => setSilenceSec(Math.max(0.2, Math.min(3, Number(e.target.value) || 0.6)))}
            className={inputCls}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSendPrompt(`${prefix}coupe les silences supérieurs à ${silenceSec} seconde(s).`)}
            className={secondaryBtnCls}
          >
            Appliquer sur la piste
          </button>
        </div>

        <div className={cardCls}>
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--andrea-text)]">
            <span className="inline-flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              Fond sonore
            </span>
            <span className="text-[var(--andrea-accent)] tabular-nums">{soundVol}%</span>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={soundName}
              onChange={(e) => setSoundName(e.target.value)}
              placeholder="Musique ou chant d’oiseaux…"
              className={inputCls}
            />
            <input
              type="number"
              min={5}
              max={90}
              value={soundVol}
              aria-label="Volume en pourcentage"
              onChange={(e) => setSoundVol(Math.max(5, Math.min(90, Number(e.target.value) || 30)))}
              className="w-[58px] rounded-lg bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-xs text-[var(--andrea-text)] tabular-nums"
            />
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onSendPrompt(`${prefix}ajoute en fond sonore « ${soundName.trim() || 'ambiance douce'} » à ${soundVol}% de volume.`)
            }
            className={secondaryBtnCls}
          >
            Ajouter à la piste
          </button>
        </div>

        <div className={cardCls}>
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--andrea-text)]">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              Dynamiser le début
            </span>
            <span className="text-[var(--andrea-accent)] tabular-nums">{introSec}s</span>
          </div>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={1}
              max={10}
              value={introSec}
              aria-label="Durée d'accroche en secondes"
              onChange={(e) => setIntroSec(Math.max(1, Math.min(10, Number(e.target.value) || 3)))}
              className="w-[58px] rounded-lg bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-xs text-[var(--andrea-text)] tabular-nums"
            />
            <input
              type="text"
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              placeholder="Texte ou effet d’ouverture…"
              className={inputCls}
            />
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onSendPrompt(
                `${prefix}dynamise les ${introSec} premières secondes${hookText.trim() ? ` avec « ${hookText.trim()} »` : ' avec un zoom léger et une transition nette'}.`
              )
            }
            className={secondaryBtnCls}
          >
            Appliquer sur la piste
          </button>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// Idée 4 : Action de 2 minutes (micro-action + minuteur en direct modifiable)
// ----------------------------------------------------------------------------
const Action2MinCard: React.FC<{
  sourcePrompt?: string;
  disabled?: boolean;
  onSendPrompt: (p: string) => void;
  onOpenCoaching: (situation: string, methodName?: string) => void;
  onOpenFullscreen?: (seed?: FullscreenSpaceSeed) => void;
}> = ({ sourcePrompt, disabled, onSendPrompt, onOpenCoaching, onOpenFullscreen }) => {
  const [microAction, setMicroAction] = useState(sourcePrompt?.slice(0, 90) || '');
  const [minutes, setMinutes] = useState(10);
  const [stepsCount, setStepsCount] = useState(3);
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const handleMinutesChange = (val: number) => {
    const clean = Math.max(1, Math.min(90, val || 10));
    setMinutes(clean);
    setRunning(false);
    setSecondsLeft(clean * 60);
  };

  return (
    <div className="pt-2.5 mt-1 border-t border-[var(--andrea-border)] space-y-2">
      {onOpenFullscreen && (
        <IllustratedSpaceHeader
          imageSrc={SPACE_ILLUSTRATIONS.accompagnement}
          title="Passage à l’action & suivi"
          actionLabel="Ouvrir l’espace Accompagnement en grand"
          onOpen={() =>
            onOpenFullscreen({
              prompt: microAction.trim() || sourcePrompt || 'Démarrer sans procrastiner',
              methodName: `Bloc de ${minutes} min`,
            })
          }
        />
      )}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[var(--andrea-accent)] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Action de démarrage (modifiable)
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-black font-mono tabular-nums text-[var(--andrea-text)]">
              {mm}:{ss}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={secondaryBtnCls}
              aria-label={running ? 'Mettre en pause' : 'Lancer le minuteur'}
            >
              {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{running ? 'Pause' : 'Lancer'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(minutes * 60);
              }}
              className={secondaryBtnCls}
              aria-label="Réinitialiser le minuteur"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <input
          type="text"
          value={microAction}
          onChange={(e) => setMicroAction(e.target.value)}
          placeholder="Écris la toute première action simple à lancer…"
          className={inputCls}
        />

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--andrea-text-sec)]">
          <label className="inline-flex items-center gap-1.5">
            <span>Minuteur (min)</span>
            <input
              type="number"
              min={1}
              max={90}
              value={minutes}
              onChange={(e) => handleMinutesChange(Number(e.target.value))}
              className="w-[58px] rounded-md bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-xs text-[var(--andrea-text)] tabular-nums"
            />
          </label>
          <label className="inline-flex items-center gap-1.5">
            <span>Micro-étapes</span>
            <input
              type="number"
              min={2}
              max={6}
              value={stepsCount}
              onChange={(e) => setStepsCount(Math.max(2, Math.min(6, Number(e.target.value) || 3)))}
              className="w-[52px] rounded-md bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-xs text-[var(--andrea-text)] tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              const target = microAction.trim() || sourcePrompt || 'mon projet en cours';
              onSendPrompt(`Découpe « ${target} » en ${stepsCount} micro-étapes faisables avec un premier bloc de ${minutes} minutes.`);
            }}
            className={secondaryBtnCls}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Découper en {stepsCount} étapes</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenCoaching(
                microAction.trim() || sourcePrompt || 'Démarrer sans procrastiner',
                `Bloc de ${minutes} min`
              )
            }
            className={primaryBtnCls}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Ouvrir mon espace</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// Idée 5 : Méthodes d'organisation / révision (valeurs remplissables)
// ----------------------------------------------------------------------------
const PlanningMethodsCard: React.FC<{
  sourcePrompt?: string;
  disabled?: boolean;
  onSendPrompt: (p: string) => void;
  onOpenCoaching: (situation: string, methodName?: string) => void;
  onOpenFullscreen?: (seed?: FullscreenSpaceSeed) => void;
}> = ({ sourcePrompt, disabled, onSendPrompt, onOpenCoaching, onOpenFullscreen }) => {
  const [siText, setSiText] = useState('il est 18h');
  const [alorsText, setAlorsText] = useState('j’ouvre mon support 2 minutes');
  const [focusMin, setFocusMin] = useState(25);
  const [pauseMin, setPauseMin] = useState(5);
  const [blocs, setBlocs] = useState(3);
  const [sujetRappel, setSujetRappel] = useState(sourcePrompt?.slice(0, 60) || '');
  const [nbQuestions, setNbQuestions] = useState(5);

  return (
    <div className="pt-2.5 mt-1 border-t border-[var(--andrea-border)] space-y-2">
      {onOpenFullscreen ? (
        <IllustratedSpaceHeader
          imageSrc={SPACE_ILLUSTRATIONS.accompagnement}
          title="Méthodes d’organisation & révision"
          actionLabel="Ouvrir l’espace Accompagnement en grand"
          onOpen={() =>
            onOpenFullscreen({
              prompt: `Si ${siText.trim() || 'je démarre'}, alors ${alorsText.trim() || 'je fais la première étape'}.`,
              methodName: 'Implémentation d’intention',
            })
          }
        />
      ) : (
        <div className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
          Choisis une méthode et ajuste tes propres valeurs
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <div className={cardCls}>
          <div className="text-[11px] font-bold text-[var(--andrea-text)]">Plan Si… alors…</div>
          <input
            type="text"
            value={siText}
            onChange={(e) => setSiText(e.target.value)}
            placeholder="Si (moment / lieu)…"
            className={inputCls}
          />
          <input
            type="text"
            value={alorsText}
            onChange={(e) => setAlorsText(e.target.value)}
            placeholder="Alors (action simple)…"
            className={inputCls}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onOpenCoaching(
                `Si ${siText.trim() || 'je démarre'}, alors ${alorsText.trim() || 'je fais la première étape'}.`,
                'Implémentation d’intention'
              )
            }
            className={secondaryBtnCls}
          >
            Créer mon espace
          </button>
        </div>

        <div className={cardCls}>
          <div className="text-[11px] font-bold text-[var(--andrea-text)]">Blocs de focus</div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] text-[var(--andrea-text-sec)]">
            <label className="space-y-0.5">
              <span>Focus</span>
              <input
                type="number"
                min={5}
                max={90}
                value={focusMin}
                onChange={(e) => setFocusMin(Math.max(5, Math.min(90, Number(e.target.value) || 25)))}
                className={inputCls}
              />
            </label>
            <label className="space-y-0.5">
              <span>Pause</span>
              <input
                type="number"
                min={2}
                max={30}
                value={pauseMin}
                onChange={(e) => setPauseMin(Math.max(2, Math.min(30, Number(e.target.value) || 5)))}
                className={inputCls}
              />
            </label>
            <label className="space-y-0.5">
              <span>Blocs</span>
              <input
                type="number"
                min={1}
                max={8}
                value={blocs}
                onChange={(e) => setBlocs(Math.max(1, Math.min(8, Number(e.target.value) || 3)))}
                className={inputCls}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onSendPrompt(
                `Organise-moi ${blocs} bloc(s) de ${focusMin} min avec ${pauseMin} min de pause pour : ${sourcePrompt || 'ma priorité du jour'}.`
              )
            }
            className={secondaryBtnCls}
          >
            Planifier
          </button>
        </div>

        <div className={cardCls}>
          <div className="text-[11px] font-bold text-[var(--andrea-text)]">Rappel actif</div>
          <input
            type="text"
            value={sujetRappel}
            onChange={(e) => setSujetRappel(e.target.value)}
            placeholder="Sujet ou chapitre à retenir…"
            className={inputCls}
          />
          <label className="flex items-center justify-between gap-2 text-[11px] text-[var(--andrea-text-sec)]">
            <span>Questions de test</span>
            <input
              type="number"
              min={3}
              max={15}
              value={nbQuestions}
              onChange={(e) => setNbQuestions(Math.max(3, Math.min(15, Number(e.target.value) || 5)))}
              className="w-[56px] rounded-md bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-xs text-[var(--andrea-text)] tabular-nums"
            />
          </label>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onSendPrompt(
                `Prépare ${nbQuestions} questions de rappel actif (sans donner les réponses tout de suite) sur : ${sujetRappel.trim() || sourcePrompt || 'mon sujet'}.`
              )
            }
            className={secondaryBtnCls}
          >
            Lancer le test
          </button>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// Idée 7 : Ajustement de ton / longueur / consigne sur un texte ou script
// ----------------------------------------------------------------------------
const TONES = ['Plus court', 'Plus direct', 'Plus chaleureux', 'Version accroche'] as const;

const TextToneCard: React.FC<{
  sourceText?: string;
  disabled?: boolean;
  onSendPrompt: (p: string) => void;
  onOpenFullscreen?: (seed?: FullscreenSpaceSeed) => void;
}> = ({ sourceText, disabled, onSendPrompt, onOpenFullscreen }) => {
  const [tone, setTone] = useState<string>('Plus direct');
  const [maxWords, setMaxWords] = useState<number>(60);
  const [constraint, setConstraint] = useState<string>('');

  const apply = () => {
    const extrait = (sourceText || '').replace(/\s+/g, ' ').trim().slice(0, 320);
    const extra = constraint.trim() ? ` Contrainte : ${constraint.trim()}.` : '';
    onSendPrompt(
      `Réécris ce texte en version « ${tone} », environ ${maxWords} mots maximum.${extra}\n${extrait}`
    );
  };

  return (
    <div className="pt-2.5 mt-1 border-t border-[var(--andrea-border)] space-y-2">
      {onOpenFullscreen && (
        <IllustratedSpaceHeader
          imageSrc={SPACE_ILLUSTRATIONS.redaction}
          title="Ajuster le ton, le format et le rythme"
          actionLabel="Ouvrir l’espace rédaction en grand"
          onOpen={() => onOpenFullscreen({ text: sourceText })}
        />
      )}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center gap-1.5">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                tone === t
                  ? 'border-[var(--andrea-accent)] text-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)]'
                  : 'border-[var(--andrea-border)] text-[var(--andrea-text-sec)] bg-[var(--andrea-bg)]'
              }`}
            >
              {t}
            </button>
          ))}
          <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-[var(--andrea-text-sec)]">
            <span>Mots max</span>
            <input
              type="number"
              min={10}
              max={400}
              step={10}
              value={maxWords}
              onChange={(e) => setMaxWords(Math.max(10, Math.min(400, Number(e.target.value) || 60)))}
              className="w-[62px] rounded-md bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-1.5 py-1 text-xs text-[var(--andrea-text)] tabular-nums"
            />
          </label>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={constraint}
            onChange={(e) => setConstraint(e.target.value)}
            placeholder="Public ou consigne (ex. tutoiement, sans jargon, pour vidéo courte…)"
            className={inputCls}
          />
          <button type="button" disabled={disabled} onClick={apply} className={primaryBtnCls}>
            <Wand2 className="w-3.5 h-3.5" />
            <span>Réécrire</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const ContextualIdeaCards: React.FC<ContextualIdeaCardsProps> = ({
  kind,
  sourcePrompt,
  sourceText,
  attachmentName,
  disabled = false,
  onSendPrompt,
  onOpenCoaching,
  onOpenFullscreenSpace,
}) => {
  switch (kind) {
    case 'image_studio':
      return (
        <ImageStudioCard
          sourcePrompt={sourcePrompt}
          disabled={disabled}
          onSendPrompt={onSendPrompt}
          onOpenFullscreen={
            onOpenFullscreenSpace
              ? (seed) => onOpenFullscreenSpace('image_studio', seed)
              : undefined
          }
        />
      );
    case 'media_edit':
      return (
        <MediaEditCard
          attachmentName={attachmentName}
          disabled={disabled}
          onSendPrompt={onSendPrompt}
          onOpenFullscreen={
            onOpenFullscreenSpace
              ? (seed) => onOpenFullscreenSpace('media_edit', seed)
              : undefined
          }
        />
      );
    case 'action_2min':
      return (
        <Action2MinCard
          sourcePrompt={sourcePrompt}
          disabled={disabled}
          onSendPrompt={onSendPrompt}
          onOpenCoaching={onOpenCoaching}
          onOpenFullscreen={
            onOpenFullscreenSpace
              ? (seed) => onOpenFullscreenSpace('action_2min', seed)
              : undefined
          }
        />
      );
    case 'planning_methods':
      return (
        <PlanningMethodsCard
          sourcePrompt={sourcePrompt}
          disabled={disabled}
          onSendPrompt={onSendPrompt}
          onOpenCoaching={onOpenCoaching}
          onOpenFullscreen={
            onOpenFullscreenSpace
              ? (seed) => onOpenFullscreenSpace('planning_methods', seed)
              : undefined
          }
        />
      );
    case 'text_tone':
      return (
        <TextToneCard
          sourceText={sourceText}
          disabled={disabled}
          onSendPrompt={onSendPrompt}
          onOpenFullscreen={
            onOpenFullscreenSpace
              ? (seed) => onOpenFullscreenSpace('text_tone', seed)
              : undefined
          }
        />
      );
    default:
      return null;
  }
};
