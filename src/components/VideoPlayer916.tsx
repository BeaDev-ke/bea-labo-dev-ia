import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Download, Subtitles, RotateCcw, Video } from 'lucide-react';
import { SubtitleCue, VideoGenerationResult } from '../types';

interface VideoPlayer916Props {
  video: VideoGenerationResult;
  autoPlay?: boolean;
}

export const VideoPlayer916: React.FC<VideoPlayer916Props> = ({ video, autoPlay = false }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const timedAudioElsRef = useRef<Record<string, HTMLAudioElement>>({});
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.duration || 4);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [currentSubtitle, setCurrentSubtitle] = useState<string>('');

  // Cleanup timed audio elements on unmount or video change
  useEffect(() => {
    const map = timedAudioElsRef.current;
    return () => {
      Object.values(map).forEach((el) => {
        el.pause();
      });
    };
  }, [video.id]);

  // Synchronize timedAudioTracks with playhead
  useEffect(() => {
    const tracks = video.timedAudioTracks || [];
    tracks.forEach((clip) => {
      if (!clip.audioUrl) return;
      let el = timedAudioElsRef.current[clip.id];
      if (!el) {
        el = new Audio(clip.audioUrl);
        timedAudioElsRef.current[clip.id] = el;
      } else if (el.src !== clip.audioUrl) {
        el.src = clip.audioUrl;
      }
      el.muted = isMuted || clip.muted;
      el.volume = Math.max(0, Math.min(1, (clip.volume ?? 80) / 100));

      const inWindow = currentTime >= clip.startTime && currentTime <= clip.endTime;
      if (isPlaying && inWindow && !el.muted) {
        const offset = Math.max(0, currentTime - clip.startTime);
        const mod = el.duration && Number.isFinite(el.duration) && el.duration > 0 ? offset % el.duration : offset;
        if (Math.abs(el.currentTime - mod) > 0.45) {
          try {
            el.currentTime = mod;
          } catch {}
        }
        if (el.paused) {
          el.play().catch(() => {});
        }
      } else if (!el.paused) {
        el.pause();
      }
    });
  }, [isPlaying, currentTime, isMuted, video.timedAudioTracks]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      if (audioRef.current) audioRef.current.pause();
      Object.values(timedAudioElsRef.current).forEach((el) => el.pause());
      setIsPlaying(false);
    } else {
      videoRef.current.play().catch(() => {});
      if (audioRef.current) {
        audioRef.current.currentTime = videoRef.current.currentTime;
        audioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const time = videoRef.current.currentTime;
    setCurrentTime(time);

    // Sync active subtitle from Whisper cues
    if (video.subtitles && video.subtitles.length > 0) {
      const activeCue = video.subtitles.find(
        (cue: SubtitleCue) => time >= cue.startTime && time <= cue.endTime
      );
      setCurrentSubtitle(activeCue ? activeCue.text : '');
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
      if (audioRef.current) audioRef.current.currentTime = time;
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
    setIsMuted(!isMuted);
  };

  const restart = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      setCurrentTime(0);
      videoRef.current.play().catch(() => {});
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    }
  };

  const downloadVideo = () => {
    const a = document.createElement('a');
    a.href = video.videoUrl;
    a.download = `andrea-montage-${video.id}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadSrt = () => {
    if (!video.srtContent) return;
    const blob = new Blob([video.srtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `andrea-subtitles-${video.id}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const ratioClass =
    video.aspectRatio === '16:9'
      ? 'max-w-[440px] aspect-video'
      : video.aspectRatio === '1:1'
      ? 'max-w-[320px] aspect-square'
      : video.aspectRatio === '4:5'
      ? 'max-w-[290px] aspect-[4/5]'
      : 'max-w-[260px] sm:max-w-[300px] aspect-[9/16]';

  return (
    <div className="flex flex-col items-center w-full">
      {/* Dynamic Ratio Container */}
      <div className={`relative w-full ${ratioClass} rounded-2xl overflow-hidden bg-[#0B0E12] border border-[var(--andrea-border-strong)] shadow-2xl group select-none`}>
        {/* Video Element */}
        <video
          ref={videoRef}
          src={video.videoUrl}
          className="w-full h-full object-cover cursor-pointer"
          loop
          playsInline
          muted={isMuted}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={() => {
            if (videoRef.current) setDuration(videoRef.current.duration || video.duration || 4);
          }}
          onClick={togglePlay}
        />

        {/* Separate Audio Track if present */}
        {video.audioUrl && (
          <audio ref={audioRef} src={video.audioUrl} loop muted={isMuted} />
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-black/65 backdrop-blur-md rounded-md text-[11px] font-semibold text-[#F5F5F0] border border-white/15">
            <Video className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Andrea Studio · {video.aspectRatio || '9:16'}</span>
          </div>

          {video.cameraMovement && (
            <div className="px-2 py-1 bg-[#12161C]/90 border border-[#60A5FA]/40 backdrop-blur-md rounded-md text-[10px] font-mono text-[#60A5FA]">
              {video.cameraMovement.name}
            </div>
          )}
        </div>

        {/* Live Subtitle Overlay (SRT formatted for 9:16 shorts) */}
        {showSubtitles && currentSubtitle && (
          <div className="absolute bottom-20 left-4 right-4 flex justify-center text-center pointer-events-none z-20 animate-in fade-in zoom-in-95 duration-150">
            <span className="px-3.5 py-1.5 bg-black/85 backdrop-blur-sm rounded-lg text-[#60A5FA] font-extrabold text-sm sm:text-base tracking-wide uppercase border border-[#60A5FA]/45 shadow-lg">
              {currentSubtitle}
            </span>
          </div>
        )}

        {/* Play/Pause Center Indicator on Hover or Paused */}
        {!isPlaying && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-[#0B0E12]/70 backdrop-blur-md border border-[#F5F5F0]/40 flex items-center justify-center text-[#F5F5F0] hover:scale-110 transition-all z-20 cursor-pointer shadow-xl"
            aria-label="Lire la vidéo"
          >
            <Play className="w-6 h-6 ml-1 fill-current" />
          </button>
        )}

        {/* Bottom Control Bar on Hover / Focus */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-3 pt-6 flex flex-col gap-2 z-20 opacity-90 group-hover:opacity-100 transition-opacity">
          {/* Progress Slider */}
          <input
            type="range"
            min="0"
            max={duration || 4}
            step="0.05"
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-[#60A5FA]"
          />

          {/* Buttons row */}
          <div className="flex items-center justify-between text-[#F5F5F0] text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="p-1 hover:text-[#60A5FA] transition-colors cursor-pointer"
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              </button>

              <button
                type="button"
                onClick={restart}
                className="p-1 hover:text-[#60A5FA] transition-colors cursor-pointer"
                title="Recommencer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="p-1 hover:text-[#60A5FA] transition-colors cursor-pointer"
                aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-[var(--andrea-text)]" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                {currentTime.toFixed(1)}s / {(duration || 4).toFixed(1)}s
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowSubtitles(!showSubtitles)}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  showSubtitles ? 'text-[#60A5FA] bg-[#60A5FA]/20' : 'text-[#A1A1AA] hover:text-[#F5F5F0]'
                }`}
                title={showSubtitles ? 'Masquer sous-titres' : 'Afficher sous-titres'}
              >
                <Subtitles className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Export & Download Bar */}
      <div className="w-[270px] sm:w-[300px] mt-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={downloadVideo}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 andrea-cta rounded-lg text-xs font-bold transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export {video.aspectRatio || '9:16'}</span>
        </button>

        {video.srtContent && (
          <button
            type="button"
            onClick={downloadSrt}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] text-[var(--andrea-text)] border border-[var(--andrea-border)] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            title="Télécharger fichier de sous-titres (.srt)"
          >
            <Subtitles className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
            <span>.SRT</span>
          </button>
        )}
      </div>

      {/* Model Provider & Audio Tracks Info */}
      <div className="mt-1.5 text-[11px] text-[var(--andrea-text-sec)] text-center flex flex-wrap items-center justify-center gap-2">
        <span>Rendu Vidéo {video.aspectRatio || '9:16'} Andrea</span>
        {video.isCached && <span className="text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)] font-mono text-[10px]">(Cache rapide)</span>}
        {video.timedAudioTracks && video.timedAudioTracks.length > 0 && (
          <span className="text-[var(--andrea-accent)] font-mono text-[10px]">
            · {video.timedAudioTracks.length} piste(s) audio synchronisée(s)
          </span>
        )}
      </div>
    </div>
  );
};
