import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  PenTool,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import illusStudio from '../assets/images/illus_studio_visuel_1798064135165.jpg';
import illusMontage from '../assets/images/illus_montage_video_1798064134684.jpg';
import illusAccompagnement from '../assets/images/illus_accompagnement_1798064135600.jpg';
import illusRedaction from '../assets/images/illus_redaction_1798064136312.jpg';
import { AIParameters } from '../types';
import { extractVisualSkillConfig } from '../services/andreaVisualSkills';
import { Studio3DViewer } from './Studio3DViewer';

export type ExpandedSpaceKind = 'image_studio' | 'text_tone' | 'studio_3d';

interface DedicatedSpaceModalProps {
  kind: ExpandedSpaceKind;
  initialPrompt?: string;
  initialText?: string;
  disabled?: boolean;
  aiParams?: Partial<AIParameters>;
  onClose: () => void;
  onSendPrompt: (prompt: string) => void;
}

interface VisualStyleOption {
  id: string;
  label: string;
  group: 'editorial' | 'cinema' | 'illustration';
  bg: string;
  accent: string;
  shape: 'circle' | 'bars' | 'waves' | 'frame' | 'burst' | 'grid' | 'arch' | 'prism' | 'sun' | 'layers' | 'dots' | 'line';
}

const STUDIO_STYLES: VisualStyleOption[] = [
  { id: 'minimaliste_sombre', label: 'Minimaliste sombre', group: 'editorial', bg: '#0D0F12', accent: '#7FA7E0', shape: 'circle' },
  { id: 'editorial_grain', label: 'Éditorial mat', group: 'editorial', bg: '#13161B', accent: '#C6D4E8', shape: 'layers' },
  { id: 'photo_studio', label: 'Photo studio', group: 'editorial', bg: '#15171A', accent: '#E6E9EE', shape: 'frame' },
  { id: 'architecture', label: 'Plan épuré', group: 'editorial', bg: '#0E141C', accent: '#8CB4E8', shape: 'line' },
  { id: 'affiche_cinema', label: 'Affiche cinéma', group: 'cinema', bg: '#161116', accent: '#D8B37C', shape: 'bars' },
  { id: 'clair_obscur', label: 'Clair-obscur', group: 'cinema', bg: '#0C0C0E', accent: '#E2C9A2', shape: 'sun' },
  { id: 'neon', label: 'Néon nocturne', group: 'cinema', bg: '#090E18', accent: '#5CD3F5', shape: 'grid' },
  { id: 'documentaire', label: 'Documentaire naturel', group: 'cinema', bg: '#141714', accent: '#9AB89F', shape: 'arch' },
  { id: 'illustration_epuree', label: 'Illustration épurée', group: 'illustration', bg: '#11161C', accent: '#8CC5B8', shape: 'waves' },
  { id: 'bande_dessinee', label: 'Bande dessinée', group: 'illustration', bg: '#18141E', accent: '#E58E73', shape: 'burst' },
  { id: 'papier_decoupe', label: 'Papier découpé', group: 'illustration', bg: '#13131A', accent: '#C9B8E6', shape: 'prism' },
  { id: 'aquarelle', label: 'Aquarelle douce', group: 'illustration', bg: '#121820', accent: '#94BBE0', shape: 'dots' },
];

const STUDIO_FORMATS = [
  { id: 'square', label: '1:1 Carré', w: 1024, h: 1024 },
  { id: 'story', label: '9:16 Vertical', w: 768, h: 1344 },
  { id: 'landscape', label: '16:9 Paysage', w: 1344, h: 768 },
  { id: 'portrait', label: '4:5 Portrait', w: 896, h: 1120 },
  { id: 'wide', label: '21:9 Panoramique', w: 1536, h: 672 },
] as const;

const STUDIO_LIGHTING = [
  'Lumière douce naturelle',
  'Contraste cinéma',
  'Contre-jour subtil',
  'Éclairage studio diffus',
  'Heure dorée',
] as const;

const STUDIO_FRAMING = [
  'Plan moyen équilibré',
  'Gros plan détaillé',
  'Plan large respirant',
  'Vue plongeante épurée',
  'Symétrie centrale',
] as const;

const WRITING_TONES = [
  'Plus court',
  'Plus direct',
  'Plus chaleureux',
  'Version accroche',
  'Pédagogique',
  'Storytelling',
  'Professionnel',
  'Humain & naturel',
] as const;

const WRITING_FORMATS = [
  { id: 'hook', label: 'Accroche vidéo', defaultWords: 25 },
  { id: 'script', label: 'Script 30–60 s', defaultWords: 120 },
  { id: 'post', label: 'Post réseau', defaultWords: 90 },
  { id: 'email', label: 'Email clair', defaultWords: 140 },
  { id: 'carousel', label: 'Carrousel 5 slides', defaultWords: 160 },
  { id: 'bio', label: 'Bio courte', defaultWords: 40 },
] as const;

const STYLE_GROUP_TABS = [
  { id: 'all', label: 'Tous (12)' },
  { id: 'editorial', label: 'Éditorial' },
  { id: 'cinema', label: 'Cinéma' },
  { id: 'illustration', label: 'Illustration' },
] as const;

const StylePreviewSvg: React.FC<{ style: VisualStyleOption }> = ({ style }) => {
  const { bg, accent, shape } = style;
  return (
    <svg viewBox="0 0 160 88" className="w-full h-[76px] rounded-lg border border-[var(--andrea-border)]" aria-hidden="true">
      <rect width="160" height="88" fill={bg} />
      {shape === 'circle' && (
        <>
          <circle cx="80" cy="44" r="24" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.88" />
          <circle cx="80" cy="44" r="9" fill={accent} opacity="0.45" />
        </>
      )}
      {shape === 'layers' && (
        <>
          <rect x="28" y="18" width="76" height="44" rx="4" fill={accent} opacity="0.2" />
          <rect x="44" y="26" width="76" height="44" rx="4" fill="none" stroke={accent} strokeWidth="2" opacity="0.78" />
          <rect x="58" y="34" width="60" height="32" rx="3" fill={accent} opacity="0.32" />
        </>
      )}
      {shape === 'frame' && (
        <>
          <rect x="36" y="16" width="88" height="56" rx="6" fill="none" stroke={accent} strokeWidth="2" opacity="0.82" />
          <circle cx="80" cy="44" r="13" fill={accent} opacity="0.35" />
        </>
      )}
      {shape === 'line' && (
        <>
          <path d="M22 64 L58 26 L94 56 L138 22" fill="none" stroke={accent} strokeWidth="2" opacity="0.85" />
          <line x1="22" y1="68" x2="138" y2="68" stroke={accent} strokeWidth="1" opacity="0.45" />
          <circle cx="58" cy="26" r="4" fill={accent} />
          <circle cx="138" cy="22" r="4" fill={accent} />
        </>
      )}
      {shape === 'bars' && (
        <>
          <rect x="0" y="0" width="160" height="11" fill="#050607" />
          <rect x="0" y="77" width="160" height="11" fill="#050607" />
          <circle cx="114" cy="36" r="16" fill={accent} opacity="0.35" />
          <path d="M16 68 L62 32 L100 58 L146 28 L146 68 Z" fill={accent} opacity="0.58" />
        </>
      )}
      {shape === 'sun' && (
        <>
          <circle cx="80" cy="54" r="22" fill={accent} opacity="0.35" />
          <rect x="0" y="54" width="160" height="34" fill={bg} opacity="0.88" />
          <line x1="24" y1="54" x2="136" y2="54" stroke={accent} strokeWidth="2" opacity="0.82" />
        </>
      )}
      {shape === 'grid' && (
        <>
          <path d="M0 58 L160 58 M0 70 L160 70 M32 48 L8 88 M80 48 L80 88 M128 48 L152 88" stroke={accent} strokeWidth="1.4" opacity="0.65" />
          <circle cx="80" cy="34" r="14" fill="none" stroke={accent} strokeWidth="2.2" />
        </>
      )}
      {shape === 'arch' && (
        <>
          <path d="M46 72 L46 42 A34 34 0 0 1 114 42 L114 72" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.85" />
          <circle cx="80" cy="48" r="9" fill={accent} opacity="0.45" />
        </>
      )}
      {shape === 'waves' && (
        <>
          <path d="M0 56 Q40 24 80 50 T160 40 L160 88 L0 88 Z" fill={accent} opacity="0.35" />
          <path d="M0 68 Q45 48 92 64 T160 56 L160 88 L0 88 Z" fill={accent} opacity="0.6" />
          <circle cx="118" cy="26" r="8" fill={accent} opacity="0.72" />
        </>
      )}
      {shape === 'burst' && (
        <polygon points="80,10 92,33 118,30 98,47 109,72 80,58 51,72 62,47 42,30 68,33" fill="none" stroke={accent} strokeWidth="2.2" />
      )}
      {shape === 'prism' && (
        <>
          <polygon points="80,16 126,68 34,68" fill={accent} opacity="0.22" stroke={accent} strokeWidth="2" />
          <polygon points="80,16 104,68 56,68" fill={accent} opacity="0.28" />
        </>
      )}
      {shape === 'dots' && (
        <>
          <circle cx="52" cy="44" r="18" fill={accent} opacity="0.28" />
          <circle cx="88" cy="38" r="22" fill={accent} opacity="0.22" />
          <circle cx="106" cy="56" r="14" fill={accent} opacity="0.4" />
        </>
      )}
    </svg>
  );
};

export const SPACE_ILLUSTRATIONS = {
  studio: illusStudio,
  montage: illusMontage,
  accompagnement: illusAccompagnement,
  redaction: illusRedaction,
} as const;

const fieldCls =
  'w-full rounded-xl bg-[var(--andrea-bg)] border border-[var(--andrea-border)] px-3 py-2 text-sm text-[var(--andrea-text)] placeholder:text-[var(--andrea-text-sec)]/70 focus:outline-none focus:border-[var(--andrea-accent)]';

const labelCls = 'block text-[11px] font-bold uppercase tracking-wider text-[var(--andrea-text-sec)] mb-1.5';

export const DedicatedSpaceModal: React.FC<DedicatedSpaceModalProps> = ({
  kind,
  initialPrompt = '',
  initialText = '',
  disabled = false,
  aiParams,
  onClose,
  onSendPrompt,
}) => {
  const skillCfg = useMemo(() => extractVisualSkillConfig(aiParams), [aiParams]);
  const [activeKind, setActiveKind] = useState<ExpandedSpaceKind>(kind);
  // Studio visuel
  const [styleGroup, setStyleGroup] = useState<'all' | 'editorial' | 'cinema' | 'illustration'>('all');
  const [selectedStyleId, setSelectedStyleId] = useState<string>('minimaliste_sombre');
  const [selectedFormatId, setSelectedFormatId] = useState<string>('landscape');
  const [width, setWidth] = useState<number>(1344);
  const [height, setHeight] = useState<number>(768);
  const [lighting, setLighting] = useState<string>(
    skillCfg.studioLighting === 'museum'
      ? 'Contraste cinéma'
      : skillCfg.studioLighting === 'night'
      ? 'Contre-jour subtil'
      : STUDIO_LIGHTING[0]
  );
  const [framing, setFraming] = useState<string>(STUDIO_FRAMING[0]);
  const [palette, setPalette] = useState<string>('');
  const [subject, setSubject] = useState<string>(initialPrompt);
  const [bannerBroken, setBannerBroken] = useState(false);

  // Espace rédaction
  const [selectedTone, setSelectedTone] = useState<string>('Plus direct');
  const [selectedWritingFormat, setSelectedWritingFormat] = useState<string>('script');
  const [maxWords, setMaxWords] = useState<number>(120);
  const [audience, setAudience] = useState<string>('');
  const [constraints, setConstraints] = useState<string>('');
  const [draft, setDraft] = useState<string>(initialText);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    setActiveKind(kind);
    setBannerBroken(false);
  }, [kind]);

  const filteredStyles = useMemo(
    () => (styleGroup === 'all' ? STUDIO_STYLES : STUDIO_STYLES.filter((s) => s.group === styleGroup)),
    [styleGroup]
  );

  const selectedStyle = useMemo(
    () => STUDIO_STYLES.find((s) => s.id === selectedStyleId) || STUDIO_STYLES[0],
    [selectedStyleId]
  );

  const liveWordCount = useMemo(() => {
    const clean = draft.trim();
    return clean ? clean.split(/\s+/).length : 0;
  }, [draft]);

  const composedStudioPrompt = useMemo(() => {
    const fmt = STUDIO_FORMATS.find((f) => f.id === selectedFormatId)?.label || `${width}×${height}`;
    const base = subject.trim() || 'un visuel impactant et soigné';
    const pal = palette.trim() ? `, palette ${palette.trim()}` : '';
    return `Crée une image en style ${selectedStyle.label}, format ${fmt} (${width}×${height}), ${lighting.toLowerCase()}, ${framing.toLowerCase()}${pal} : ${base}`;
  }, [selectedStyle, selectedFormatId, width, height, lighting, framing, palette, subject]);

  const handleApplyStudio = () => {
    onSendPrompt(composedStudioPrompt);
    onClose();
  };

  const handleApplyWriting = () => {
    const fmt = WRITING_FORMATS.find((f) => f.id === selectedWritingFormat)?.label || 'Texte';
    const aud = audience.trim() ? ` Public cible : ${audience.trim()}.` : '';
    const cons = constraints.trim() ? ` Consignes : ${constraints.trim()}.` : '';
    const content = draft.trim().slice(0, 2400) || initialPrompt.trim() || 'mon sujet';
    onSendPrompt(
      `Réécris ce contenu au format « ${fmt} », ton « ${selectedTone} », environ ${maxWords} mots maximum.${aud}${cons}\n${content}`
    );
    onClose();
  };

  const handleCopyDraft = () => {
    if (!draft.trim()) return;
    navigator.clipboard?.writeText(draft).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const isStudio = activeKind === 'image_studio';
  const is3D = activeKind === 'studio_3d';
  const isVisualFamily = isStudio || is3D;
  const bannerSrc = isVisualFamily ? illusStudio : illusRedaction;

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-5 ${
        is3D ? '' : 'backdrop-blur-sm'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={is3D ? 'Studio 3D' : isStudio ? 'Studio Visuel en grand' : 'Espace Rédaction en grand'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[1260px] h-[94vh] max-h-[900px] rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] flex flex-col overflow-hidden shadow-2xl">
        {/* En-tête illustré */}
        <div className="relative min-h-[108px] sm:min-h-[120px] shrink-0 overflow-hidden border-b border-[var(--andrea-border)] bg-[var(--andrea-bg)]">
          {!bannerBroken ? (
            <img
              src={bannerSrc}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBannerBroken(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-45"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F12] via-[#142030] to-[#0D0F12]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--andrea-bg)] via-[var(--andrea-bg)]/88 to-[var(--andrea-bg)]/45" />
          <div className="relative px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--andrea-accent)] mb-1">
                {is3D ? (
                  <Box className="w-3.5 h-3.5" />
                ) : isStudio ? (
                  <ImageIcon className="w-3.5 h-3.5" />
                ) : (
                  <PenTool className="w-3.5 h-3.5" />
                )}
                <span>{is3D ? 'Studio 3D' : isStudio ? 'Studio Visuel' : 'Espace Rédaction'}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[var(--andrea-text)] truncate">
                {is3D
                  ? 'Transformez une image en sculpture 3D interactive'
                  : isStudio
                  ? 'Explorez 12 styles et affinez votre visuel'
                  : 'Retravaillez le ton, le format et le rythme'}
              </h2>
              {isVisualFamily && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveKind('image_studio')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                      isStudio
                        ? 'border-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)]'
                        : 'border-[var(--andrea-border)] bg-[var(--andrea-bg)]/85 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Styles 2D (12)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveKind('studio_3d')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                      is3D
                        ? 'border-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)]'
                        : 'border-[var(--andrea-border)] bg-[var(--andrea-bg)]/85 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Relief 3D</span>
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’espace"
              className="shrink-0 w-9 h-9 rounded-xl bg-[var(--andrea-surface)]/95 hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Corps */}
        <div className={`flex-1 min-h-0 ${is3D ? 'p-3 sm:p-4 overflow-hidden' : 'overflow-y-auto p-5 sm:p-7'}`}>
          {is3D ? (
            <Studio3DViewer
              disabled={disabled}
              initialFinish={skillCfg.pbrFinish}
              initialLighting={skillCfg.studioLighting}
              initialDepth={skillCfg.reliefDepth / 100}
              initialMode={skillCfg.inspectionMode3d}
              onSendPrompt={(prompt) => {
                onSendPrompt(prompt);
                onClose();
              }}
            />
          ) : isStudio ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Galerie de 12 styles */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-[var(--andrea-text)] inline-flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[var(--andrea-accent)]" />
                    <span>Galerie de styles</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STYLE_GROUP_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStyleGroup(tab.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                          styleGroup === tab.id
                            ? 'border-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)]'
                            : 'border-[var(--andrea-border)] bg-[var(--andrea-bg)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {filteredStyles.map((st) => {
                    const active = selectedStyleId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedStyleId(st.id)}
                        className={`text-left rounded-xl p-2 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)]'
                            : 'bg-[var(--andrea-bg)] border-[var(--andrea-border)] hover:border-[var(--andrea-border-strong)]'
                        }`}
                      >
                        <StylePreviewSvg style={st} />
                        <div className="mt-2 flex items-center justify-between gap-1 px-0.5">
                          <span className="text-xs font-semibold text-[var(--andrea-text)] truncate">
                            {st.label}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Réglages détaillés */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <label className={labelCls} htmlFor="studio-subject">
                    Sujet du visuel
                  </label>
                  <textarea
                    id="studio-subject"
                    rows={3}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Décrivez précisément la scène, l’objet ou l’ambiance recherchée…"
                    className={`${fieldCls} resize-none`}
                  />
                </div>

                <div>
                  <span className={labelCls}>Format et dimensions</span>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {STUDIO_FORMATS.map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setSelectedFormatId(fmt.id);
                          setWidth(fmt.w);
                          setHeight(fmt.h);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                          selectedFormatId === fmt.id
                            ? 'border-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)]'
                            : 'border-[var(--andrea-border)] bg-[var(--andrea-bg)] text-[var(--andrea-text-sec)]'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--andrea-text-sec)]">
                    <input
                      type="number"
                      min={256}
                      max={2048}
                      step={32}
                      value={width}
                      aria-label="Largeur"
                      onChange={(e) => {
                        setSelectedFormatId('custom');
                        setWidth(Math.max(256, Math.min(2048, Number(e.target.value) || 1024)));
                      }}
                      className={`${fieldCls} max-w-[110px] tabular-nums`}
                    />
                    <span>×</span>
                    <input
                      type="number"
                      min={256}
                      max={2048}
                      step={32}
                      value={height}
                      aria-label="Hauteur"
                      onChange={(e) => {
                        setSelectedFormatId('custom');
                        setHeight(Math.max(256, Math.min(2048, Number(e.target.value) || 1024)));
                      }}
                      className={`${fieldCls} max-w-[110px] tabular-nums`}
                    />
                    <span>px</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="studio-light">
                      Lumière
                    </label>
                    <select
                      id="studio-light"
                      value={lighting}
                      onChange={(e) => setLighting(e.target.value)}
                      className={fieldCls}
                    >
                      {STUDIO_LIGHTING.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="studio-frame">
                      Cadrage
                    </label>
                    <select
                      id="studio-frame"
                      value={framing}
                      onChange={(e) => setFraming(e.target.value)}
                      className={fieldCls}
                    >
                      {STUDIO_FRAMING.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelCls} htmlFor="studio-palette">
                    Couleurs dominantes (optionnel)
                  </label>
                  <input
                    id="studio-palette"
                    type="text"
                    value={palette}
                    onChange={(e) => setPalette(e.target.value)}
                    placeholder="Ex. bleu profond, blanc cassé, touche ambre"
                    className={fieldCls}
                  />
                </div>

                <div className="rounded-xl bg-[var(--andrea-bg)] border border-[var(--andrea-border)] p-3">
                  <div className="text-[11px] font-bold text-[var(--andrea-text-sec)] mb-1">
                    Aperçu de la demande
                  </div>
                  <p className="text-xs text-[var(--andrea-text)] leading-relaxed">
                    {composedStudioPrompt}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
              {/* Paramètres de rédaction */}
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <span className={labelCls}>Format de sortie</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WRITING_FORMATS.map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setSelectedWritingFormat(fmt.id);
                          setMaxWords(fmt.defaultWords);
                        }}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold text-left border cursor-pointer transition-colors ${
                          selectedWritingFormat === fmt.id
                            ? 'border-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)]'
                            : 'border-[var(--andrea-border)] bg-[var(--andrea-bg)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className={labelCls}>Ton recherché</span>
                  <div className="flex flex-wrap gap-1.5">
                    {WRITING_TONES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTone(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                          selectedTone === t
                            ? 'border-[var(--andrea-accent)] bg-[var(--andrea-surface-hover)] text-[var(--andrea-accent)]'
                            : 'border-[var(--andrea-border)] bg-[var(--andrea-bg)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--andrea-text-sec)]" htmlFor="write-words">
                      Longueur cible
                    </label>
                    <span className="text-xs font-bold text-[var(--andrea-accent)] tabular-nums">
                      {maxWords} mots max
                    </span>
                  </div>
                  <input
                    id="write-words"
                    type="range"
                    min={15}
                    max={450}
                    step={5}
                    value={maxWords}
                    onChange={(e) => setMaxWords(Number(e.target.value))}
                    className="w-full accent-[var(--andrea-accent)]"
                  />
                </div>

                <div>
                  <label className={labelCls} htmlFor="write-audience">
                    Public cible (optionnel)
                  </label>
                  <input
                    id="write-audience"
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="Ex. débutants, clients pressés, créateurs vidéo…"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className={labelCls} htmlFor="write-constraints">
                    Consignes particulières
                  </label>
                  <input
                    id="write-constraints"
                    type="text"
                    value={constraints}
                    onChange={(e) => setConstraints(e.target.value)}
                    placeholder="Ex. tutoiement, phrases courtes, sans jargon, appel à l’action final"
                    className={fieldCls}
                  />
                </div>
              </div>

              {/* Zone de brouillon modifiable */}
              <div className="lg:col-span-7 flex flex-col min-h-[320px] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-bold text-[var(--andrea-text)]" htmlFor="write-draft">
                    Brouillon modifiable
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--andrea-text-sec)] tabular-nums">
                      {liveWordCount} mot{liveWordCount > 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyDraft}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--andrea-bg)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[var(--andrea-accent)]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                </div>
                <textarea
                  id="write-draft"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Collez ou ajustez votre texte ici avant de lancer la réécriture…"
                  className={`${fieldCls} flex-1 min-h-[260px] resize-none leading-relaxed`}
                />
              </div>
            </div>
          )}
        </div>

        {/* Pied de page (masqué sur Studio 3D pour laisser tout l'espace) */}
        {!is3D && (
          <div className="shrink-0 px-5 sm:px-7 py-4 border-t border-[var(--andrea-border)] bg-[var(--andrea-bg)]/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] cursor-pointer whitespace-nowrap"
            >
              Fermer
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={isStudio ? handleApplyStudio : handleApplyWriting}
              className="andrea-cta px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              {isStudio ? <Sparkles className="w-3.5 h-3.5" /> : <Wand2 className="w-3.5 h-3.5" />}
              <span>{isStudio ? 'Créer dans la discussion' : 'Réécrire avec Andrea'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
