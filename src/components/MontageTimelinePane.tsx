import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  X,
  Upload,
  Volume2,
  VolumeX,
  Music,
  Send,
  Trash2,
  Zap,
  Sparkles,
  Film,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { OrderedChatMediaItem } from '../services/chatMontageDirector';
import { MontageTimelineMarker } from '../services/projectStorageService';
import { formatMarkerTime } from '../services/montageRequestParser';
import {
  BUILTIN_MUSIC_TRACKS,
  BUILTIN_SFX_TRACKS,
  OnlineMusicTrack,
  createSynthesizedSfxUrl,
} from '../services/musicSearchService';

interface MontageTimelinePaneProps {
  files: OrderedChatMediaItem[];
  markers: MontageTimelineMarker[];
  backgroundAudio: OnlineMusicTrack | null;
  audioVolume: number;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onChangeAudioVolume: (vol: number) => void;
  onSelectBackgroundAudio: (track: OnlineMusicTrack) => void;
  onUploadAudioFile: (file: File) => void;
  onRemoveBackgroundAudio: () => void;
  onRemoveMarker: (id: string) => void;
  onRemoveFile: (id: string) => void;
  onAddMediaFiles: (files: FileList | File[]) => void;
  onSubmitModification: (text: string) => void;
  onClose: () => void;
  isBusy?: boolean;
}

const AMBIENT_PRIORITY_IDS = ['snd_13', 'snd_11', 'snd_14', 'snd_15', 'snd_16'];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MontageTimelinePane: React.FC<MontageTimelinePaneProps> = ({
  files,
  markers,
  backgroundAudio,
  audioVolume,
  isFullscreen = false,
  onToggleFullscreen,
  onChangeAudioVolume,
  onSelectBackgroundAudio,
  onUploadAudioFile,
  onRemoveBackgroundAudio,
  onRemoveMarker,
  onRemoveFile,
  onAddMediaFiles,
  onSubmitModification,
  onClose,
  isBusy = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [detectedVideoDuration, setDetectedVideoDuration] = useState<number>(0);
  const [modInput, setModInput] = useState('');
  const [showSoundPicker, setShowSoundPicker] = useState(false);
  const [previewingTrackId, setPreviewingTrackId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const synthCacheRef = useRef<Record<string, string>>({});

  const primaryMedia = files[0] || null;
  const maxMarkerEnd = useMemo(
    () => markers.reduce((acc, m) => Math.max(acc, m.endSec ?? m.atSec + 3), 0),
    [markers]
  );

  const computedFilesDuration = useMemo(
    () => files.reduce((acc, f) => acc + Math.max(1, f.duration || 3), 0),
    [files]
  );

  const totalDuration = useMemo(() => {
    const base =
      primaryMedia?.kind === 'video' && detectedVideoDuration > 0
        ? detectedVideoDuration
        : computedFilesDuration > 0
        ? computedFilesDuration
        : 45;
    return Math.max(base, maxMarkerEnd > 0 ? maxMarkerEnd + 2 : 0, 12);
  }, [primaryMedia?.kind, detectedVideoDuration, computedFilesDuration, maxMarkerEnd]);

  const sortedMarkers = useMemo(
    () => [...markers].sort((a, b) => a.atSec - b.atSec),
    [markers]
  );

  // Détermine quel fichier image afficher si plusieurs images sont fournies sans vidéo
  const activeImageSlide = useMemo(() => {
    if (!files.length) return null;
    if (primaryMedia?.kind === 'video') return null;
    let cursor = 0;
    for (const f of files) {
      const d = Math.max(1, f.duration || 3);
      if (currentTime >= cursor && currentTime < cursor + d) return f;
      cursor += d;
    }
    return files[files.length - 1];
  }, [files, primaryMedia?.kind, currentTime]);

  // Effets visuels actifs à la seconde courante
  const activeEffects = useMemo(() => {
    const set = new Set<MontageTimelineMarker['effectKind']>();
    for (const m of markers) {
      if (m.effectKind === 'audio') continue;
      if (m.effectKind === 'fade' && m.atSec === 0) {
        // Transition douce entre les plans : brève atténuation aux changements de seconde 0 ou multiples de 4
        if (currentTime % 4 < 0.7 || currentTime < 0.8) set.add('fade');
        continue;
      }
      const end = m.endSec ?? m.atSec + 3;
      if (currentTime >= m.atSec && currentTime <= end) {
        set.add(m.effectKind);
      }
    }
    return set;
  }, [markers, currentTime]);

  // Synthèse / URL audio pour le son de fond sélectionné
  const resolvedBgAudioUrl = useMemo(() => {
    if (!backgroundAudio) return undefined;
    if (backgroundAudio.previewUrl) return backgroundAudio.previewUrl;
    if (synthCacheRef.current[backgroundAudio.id]) return synthCacheRef.current[backgroundAudio.id];
    const url = createSynthesizedSfxUrl(
      backgroundAudio.sfxKind || 'noise',
      backgroundAudio.freq || 320,
      backgroundAudio.category === 'Ambiance' ? 5.5 : 4.0
    );
    if (url) synthCacheRef.current[backgroundAudio.id] = url;
    return url;
  }, [backgroundAudio]);

  // Liste des sons classés : sons naturels (dont Chant d'oiseau) puis musiques
  const ambientSounds = useMemo(() => {
    const prioritized = AMBIENT_PRIORITY_IDS.map((id) =>
      BUILTIN_SFX_TRACKS.find((t) => t.id === id)
    ).filter(Boolean) as OnlineMusicTrack[];
    const others = BUILTIN_SFX_TRACKS.filter(
      (t) => !AMBIENT_PRIORITY_IDS.includes(t.id) && t.category === 'Ambiance'
    );
    return [...prioritized, ...others];
  }, []);

  // Boucle d'horloge de lecture (utilisée pour les diaporamas ou quand aucune vidéo n'est chargée)
  useEffect(() => {
    if (!isPlaying) return;
    if (primaryMedia?.kind === 'video' && videoRef.current) {
      videoRef.current.play().catch(() => {});
      return;
    }
    const tick = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 0.1 >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 0.1;
      });
    }, 100);
    return () => window.clearInterval(tick);
  }, [isPlaying, primaryMedia?.kind, totalDuration]);

  // Synchronisation lecture/pause du son de fond avec la vidéo
  useEffect(() => {
    const el = bgAudioRef.current;
    if (!el) return;
    el.volume = isMuted ? 0 : Math.max(0, Math.min(1, audioVolume));
    if (isPlaying && resolvedBgAudioUrl) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isPlaying, resolvedBgAudioUrl, audioVolume, isMuted]);

  useEffect(() => {
    return () => {
      previewAudioRef.current?.pause();
    };
  }, []);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      videoRef.current?.pause();
      bgAudioRef.current?.pause();
    } else {
      if (currentTime >= totalDuration - 0.2) {
        setCurrentTime(0);
        if (videoRef.current) videoRef.current.currentTime = 0;
      }
      setIsPlaying(true);
    }
  };

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, sec));
    setCurrentTime(clamped);
    if (videoRef.current && primaryMedia?.kind === 'video') {
      try {
        videoRef.current.currentTime = clamped;
      } catch {}
    }
  };

  const handleTogglePreviewSound = (track: OnlineMusicTrack) => {
    if (previewingTrackId === track.id) {
      previewAudioRef.current?.pause();
      setPreviewingTrackId(null);
      return;
    }
    const url =
      track.previewUrl ||
      synthCacheRef.current[track.id] ||
      createSynthesizedSfxUrl(
        track.sfxKind || 'noise',
        track.freq || 320,
        track.category === 'Ambiance' ? 4.5 : 3.0
      );
    if (!url) return;
    synthCacheRef.current[track.id] = url;
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
    }
    previewAudioRef.current.src = url;
    previewAudioRef.current.volume = Math.max(0.2, audioVolume);
    previewAudioRef.current.onended = () => setPreviewingTrackId(null);
    previewAudioRef.current.play().catch(() => setPreviewingTrackId(null));
    setPreviewingTrackId(track.id);
  };

  const handleSubmitMod = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = modInput.trim();
    if (!cleaned || isBusy) return;
    onSubmitModification(cleaned);
    setModInput('');
  };

  const hasShake = activeEffects.has('shake') || activeEffects.has('lightning');
  const hasLightning = activeEffects.has('lightning');
  const hasFade = activeEffects.has('fade');
  const hasZoom = activeEffects.has('zoom');
  const hasFlash = activeEffects.has('flash');
  const hasBw = activeEffects.has('bw');
  const hasSubtitles = activeEffects.has('subtitles');

  const mediaVisualStyle: React.CSSProperties = {
    transform: hasShake
      ? `translate(${Math.sin(currentTime * 55) * 6}px, ${Math.cos(currentTime * 68) * 4}px) scale(${hasZoom ? 1.12 : 1.04})`
      : hasZoom
      ? 'scale(1.14)'
      : 'scale(1)',
    filter: hasBw ? 'grayscale(1) contrast(1.08)' : undefined,
    opacity: hasFade ? 0.55 : 1,
    transition: hasShake ? 'none' : 'transform 280ms ease, opacity 320ms ease, filter 240ms ease',
  };

  const activeMarkerLabels = markers.filter((m) => {
    if (m.effectKind === 'audio') return false;
    const end = m.endSec ?? m.atSec + 3;
    return currentTime >= m.atSec && currentTime <= end;
  });

  return (
    <aside
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.length) {
          onAddMediaFiles(e.dataTransfer.files);
        }
      }}
      className={`h-full min-h-0 flex flex-col rounded-2xl border bg-[var(--andrea-bg)] overflow-hidden transition-colors ${
        isDragOver ? 'border-[var(--andrea-accent)]' : 'border-[var(--andrea-border)]'
      }`}
    >
      {/* Hidden background audio synced with preview playback */}
      {resolvedBgAudioUrl && (
        <audio ref={bgAudioRef} src={resolvedBgAudioUrl} loop preload="auto" className="hidden" />
      )}

      {/* Minimal Header */}
      <header className="shrink-0 px-4 py-3 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[var(--andrea-text)] truncate">
              Montage guidé
            </h2>
            <p className="text-[11px] text-[var(--andrea-text-sec)] truncate">
              {files.length > 0
                ? `${files.length} média(s) · ${markers.length} repère(s)`
                : 'Décrivez vos envies, Andrea place chaque effet sur la piste'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <input
            ref={mediaInputRef}
            type="file"
            multiple
            accept="video/*,image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                onAddMediaFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => mediaInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] font-medium text-[var(--andrea-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
            <span className="hidden sm:inline">Ajouter</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Réduire' : 'Agrandir'}
              className="p-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de montage"
            className="p-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Scrollable Body: Video Preview ABOVE Single Unified Track + Sound Selector */}
      <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-3.5 sm:p-4 space-y-4">
        {/* 1. APERÇU VIDÉO AU-DESSUS DE LA PISTE */}
        <div className="space-y-2.5">
          <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--andrea-border)] bg-black flex items-center justify-center">
            {primaryMedia?.kind === 'video' ? (
              <video
                ref={videoRef}
                src={primaryMedia.mediaUrl}
                muted={isMuted}
                playsInline
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) setDetectedVideoDuration(d);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setIsPlaying(false)}
                style={mediaVisualStyle}
                className="w-full h-full object-contain"
              />
            ) : activeImageSlide ? (
              <img
                src={activeImageSlide.mediaUrl}
                alt={activeImageSlide.name}
                style={mediaVisualStyle}
                className="w-full h-full object-contain"
              />
            ) : (
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 p-6 text-center cursor-pointer text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] flex items-center justify-center text-[var(--andrea-accent)]">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-xs font-semibold text-[var(--andrea-text)]">
                  Glissez vos vidéos ou images ici
                </div>
                <div className="text-[11px] text-[var(--andrea-text-sec)] max-w-xs">
                  Vous pourrez ensuite indiquer chaque modification en français directement à Andrea.
                </div>
              </button>
            )}

            {/* Éclairs SVG en surimpression à l'instant exact */}
            {hasLightning && (
              <div className="pointer-events-none absolute inset-0 bg-[var(--andrea-accent)]/20 flex items-center justify-center animate-pulse">
                <Zap className="w-24 h-24 text-white drop-shadow-[0_0_24px_rgba(127,167,224,0.95)]" strokeWidth={1.8} />
              </div>
            )}

            {/* Flash lumineux */}
            {hasFlash && (
              <div className="pointer-events-none absolute inset-0 bg-white/60 transition-opacity" />
            )}

            {/* Indication de sous-titres synchronisés */}
            {hasSubtitles && (
              <div className="pointer-events-none absolute bottom-10 inset-x-6 flex justify-center">
                <span className="px-3 py-1 rounded-md bg-black/80 border border-white/20 text-white text-xs font-semibold">
                  Sous-titres actifs
                </span>
              </div>
            )}

            {/* Badge discret des repères actifs à l'instant courant */}
            {activeMarkerLabels.length > 0 && (
              <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap gap-1.5">
                {activeMarkerLabels.map((mk) => (
                  <span
                    key={mk.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/80 border border-[var(--andrea-accent)]/70 text-[11px] text-white font-medium"
                  >
                    <Sparkles className="w-3 h-3 text-[var(--andrea-accent)]" />
                    <span>{mk.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Contrôles de lecture épurés */}
          <div className="flex items-center gap-2.5 px-1">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
              className="andrea-cta w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            <span className="text-[11px] font-mono tabular-nums text-[var(--andrea-text)] shrink-0">
              {formatClock(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={Math.min(currentTime, totalDuration)}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Position de lecture"
              className="flex-1 accent-[var(--andrea-accent)] cursor-pointer h-1.5"
            />

            <span className="text-[11px] font-mono tabular-nums text-[var(--andrea-text-sec)] shrink-0">
              {formatClock(totalDuration)}
            </span>

            <button
              type="button"
              onClick={() => setIsMuted((v) => !v)}
              aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              className="p-1.5 rounded-lg bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />}
            </button>
          </div>
        </div>

        {/* 2. PISTE UNIQUE RÉSUMANT LES EMPLACEMENTS DEMANDÉS */}
        <section className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--andrea-text)]">
              Piste des demandes
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[var(--andrea-text-sec)]">
              {markers.length === 0 ? 'En attente de consigne' : `${markers.length} emplacement(s)`}
            </span>
          </div>

          {/* Barre de piste unique avec curseur et repères cliquables */}
          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              seekTo(ratio * totalDuration);
            }}
            className="relative h-10 rounded-lg bg-[var(--andrea-bg)] border border-[var(--andrea-border)] cursor-pointer overflow-hidden"
            title="Cliquez pour déplacer la lecture"
          >
            {/* Graduations discrètes */}
            <div className="absolute inset-x-0 bottom-0.5 flex justify-between px-2 text-[9px] font-mono tabular-nums text-[var(--andrea-text-sec)] pointer-events-none select-none">
              <span>0s</span>
              <span>{Math.round(totalDuration * 0.25)}s</span>
              <span>{Math.round(totalDuration * 0.5)}s</span>
              <span>{Math.round(totalDuration * 0.75)}s</span>
              <span>{Math.round(totalDuration)}s</span>
            </div>

            {/* Segments des marqueurs */}
            {sortedMarkers.map((mk) => {
              const leftPct = Math.max(0, Math.min(97, (mk.atSec / totalDuration) * 100));
              const end = mk.endSec ?? mk.atSec + 3;
              const widthPct =
                mk.effectKind === 'audio'
                  ? 100
                  : Math.max(3.5, Math.min(100 - leftPct, ((end - mk.atSec) / totalDuration) * 100));
              return (
                <button
                  key={mk.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    seekTo(mk.atSec);
                  }}
                  style={{ left: `${mk.effectKind === 'audio' ? 0 : leftPct}%`, width: `${widthPct}%` }}
                  title={`${formatMarkerTime(mk.atSec)} · ${mk.label}`}
                  className={`absolute rounded cursor-pointer transition-opacity hover:opacity-100 ${
                    mk.effectKind === 'audio'
                      ? 'bottom-4 h-1.5 bg-[var(--andrea-accent)]/25'
                      : 'top-1.5 h-3.5 bg-[var(--andrea-accent)]/85 opacity-90'
                  }`}
                />
              );
            })}

            {/* Tête de lecture */}
            <div
              style={{ left: `${Math.max(0, Math.min(100, (currentTime / totalDuration) * 100))}%` }}
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            />
          </div>

          {/* Liste chronologique des demandes résumées */}
          {sortedMarkers.length === 0 ? (
            <p className="text-[11px] text-[var(--andrea-text-sec)] leading-relaxed">
              Écrivez par exemple ci-dessous : « à 30s agiter la vidéo et mettre des éclairs » ou « mets des transitions douces ». Andrea résumera chaque demande à son moment exact.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sortedMarkers.map((mk) => (
                <div
                  key={mk.id}
                  onClick={() => seekTo(mk.atSec)}
                  className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--andrea-accent)] shrink-0 min-w-[38px]">
                      {formatMarkerTime(mk.atSec)}
                    </span>
                    <span className="text-xs text-[var(--andrea-text)] truncate">{mk.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveMarker(mk.id);
                    }}
                    aria-label="Retirer ce repère"
                    className="p-1 rounded text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] opacity-70 group-hover:opacity-100 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. SON DE FOND (musique ou son naturel comme un chant d'oiseau) */}
        <section className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
              <span className="text-xs font-bold text-[var(--andrea-text)] truncate">
                {backgroundAudio ? backgroundAudio.title : 'Son de fond'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    onUploadAudioFile(e.target.files[0]);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="px-2 py-1 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
              >
                Importer
              </button>
              <button
                type="button"
                onClick={() => setShowSoundPicker((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[11px] font-medium text-[var(--andrea-accent)] cursor-pointer"
              >
                {showSoundPicker ? 'Masquer' : backgroundAudio ? 'Changer' : 'Choisir'}
              </button>
              {backgroundAudio && (
                <button
                  type="button"
                  onClick={onRemoveBackgroundAudio}
                  aria-label="Retirer le son de fond"
                  className="p-1 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {backgroundAudio && (
            <div className="flex items-center gap-2.5 text-[11px] text-[var(--andrea-text-sec)]">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioVolume}
                onChange={(e) => onChangeAudioVolume(Number(e.target.value))}
                aria-label="Volume du son de fond"
                className="flex-1 accent-[var(--andrea-accent)] cursor-pointer h-1.5"
              />
              <span className="font-mono tabular-nums text-[var(--andrea-text)] w-8 text-right">
                {Math.round(audioVolume * 100)}%
              </span>
            </div>
          )}

          {showSoundPicker && (
            <div className="pt-2 border-t border-[var(--andrea-border)] space-y-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
                  Sons naturels &amp; ambiances
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {ambientSounds.map((tr) => {
                    const selected = backgroundAudio?.id === tr.id;
                    return (
                      <div
                        key={tr.id}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                          selected
                            ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-accent)]'
                            : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] hover:border-[var(--andrea-accent)]/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTogglePreviewSound(tr)}
                          aria-label="Écouter"
                          className="p-1 rounded bg-[var(--andrea-bg)] text-[var(--andrea-accent)] cursor-pointer shrink-0"
                        >
                          {previewingTrackId === tr.id ? (
                            <Pause className="w-3 h-3" />
                          ) : (
                            <Play className="w-3 h-3 ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectBackgroundAudio(tr);
                            setShowSoundPicker(false);
                          }}
                          className="flex-1 text-left truncate text-[var(--andrea-text)] font-medium cursor-pointer"
                        >
                          {tr.title}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
                  Musiques de fond
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {BUILTIN_MUSIC_TRACKS.map((tr) => {
                    const selected = backgroundAudio?.id === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          onSelectBackgroundAudio(tr);
                          setShowSoundPicker(false);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--andrea-accent-soft)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                            : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                        }`}
                      >
                        <Music className="w-3 h-3 text-[var(--andrea-accent)] shrink-0" />
                        <span className="truncate">{tr.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Fichiers importés (compact, juste pour retirer un fichier si besoin) */}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {files.map((f, idx) => (
              <div
                key={f.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-[11px] text-[var(--andrea-text)]"
              >
                <span className="font-mono text-[var(--andrea-accent)] font-bold">#{idx + 1}</span>
                <span className="truncate max-w-[140px]">{f.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveFile(f.id)}
                  aria-label="Retirer ce média"
                  className="text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Champ direct pour demander une modification à Andrea depuis la fenêtre */}
      <form
        onSubmit={handleSubmitMod}
        className="shrink-0 p-3 border-t border-[var(--andrea-border)] bg-[var(--andrea-surface)] flex items-center gap-2"
      >
        <input
          type="text"
          value={modInput}
          onChange={(e) => setModInput(e.target.value)}
          placeholder="Demandez une modification (ex : à 30s des éclairs, mets un chant d’oiseau)…"
          className="andrea-input flex-1 px-3 py-2 rounded-xl text-xs"
        />
        <button
          type="submit"
          disabled={!modInput.trim() || isBusy}
          aria-label="Appliquer la modification"
          className="andrea-cta w-9 h-9 rounded-xl disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </aside>
  );
};
