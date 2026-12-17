import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ArtworkThumb } from './ArtworkThumb';

export interface PlayableTrack {
  id: string;
  seokey: string;
  title: string;
  artists: string;
  artwork?: string;
  releaseDate?: string;
  durationSec?: number;
  duration?: string;
  streamUrl?: string;
  streamUrls?: {
    high?: string;
    medium?: string;
    auto?: string;
  };
}

interface AudioPlayerBarProps {
  track: PlayableTrack | null;
  queue: PlayableTrack[];
  loadingStream: boolean;
  streamError: string | null;
  quality: 'high' | 'medium' | 'auto';
  onQualityChange: (q: 'high' | 'medium' | 'auto') => void;
  onSelectTrack: (track: PlayableTrack) => void;
  onClose: () => void;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AudioPlayerBar({
  track,
  queue,
  loadingStream,
  streamError,
  quality,
  onQualityChange,
  onSelectTrack,
  onClose,
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const activeStreamUrl =
    (quality === 'medium'
      ? track?.streamUrls?.medium
      : quality === 'auto'
        ? track?.streamUrls?.auto
        : track?.streamUrls?.high) ||
    track?.streamUrl ||
    track?.streamUrls?.high ||
    track?.streamUrls?.medium ||
    track?.streamUrls?.auto;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeStreamUrl) return;

    setPlaybackError(null);
    setCurrentTime(0);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const startPlayback = () => {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    };

    if (activeStreamUrl.includes('.m3u8') && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
      });
      hlsRef.current = hls;
      hls.loadSource(activeStreamUrl);
      hls.attachMedia(audio);
      hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setPlaybackError('HLS stream interrupted or expired.');
            setIsPlaying(false);
          }
        }
      });
    } else {
      audio.src = activeStreamUrl;
      audio.addEventListener('loadedmetadata', startPlayback, { once: true });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeStreamUrl]);

  if (!track) return null;

  const currentIdx = queue.findIndex((t) => t.seokey && t.seokey === track.seokey);
  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx >= 0 && currentIdx < queue.length - 1;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (val: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(val)) return;
    audio.currentTime = val;
    setCurrentTime(val);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  };

  const handlePrev = () => {
    if (hasPrev) onSelectTrack(queue[currentIdx - 1]);
  };

  const handleNext = () => {
    if (hasNext) onSelectTrack(queue[currentIdx + 1]);
  };

  const totalDur = duration || track.durationSec || 0;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur border-t border-slate-800 text-slate-100">
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          setIsPlaying(false);
          if (hasNext) handleNext();
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-4">
        {/* Track Info */}
        <div className="flex items-center gap-3 min-w-0 w-full md:w-72 shrink-0">
          <ArtworkThumb src={track.artwork} alt={track.title} className="w-10 h-10 rounded-md" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">{track.title}</div>
            <div className="text-[11px] text-slate-400 truncate">
              {streamError || playbackError ? (
                <span className="text-rose-400">{streamError || playbackError}</span>
              ) : (
                track.artists
              )}
            </div>
          </div>
        </div>

        {/* Transport & Seek */}
        <div className="flex-1 flex items-center gap-3 min-w-[240px]">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={handlePrev}
              aria-label="Previous track"
              className="p-1.5 rounded-md text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              disabled={loadingStream || !activeStreamUrl}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center disabled:opacity-50 cursor-pointer transition-colors"
            >
              {loadingStream ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={handleNext}
              aria-label="Next track"
              className="p-1.5 rounded-md text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <span className="font-mono text-[11px] text-slate-400 tabular-nums w-10 text-right shrink-0">
            {formatSec(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={totalDur || 100}
            value={Math.min(currentTime, totalDur || 100)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Seek track position"
            className="flex-1 accent-rose-600 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
          <span className="font-mono text-[11px] text-slate-400 tabular-nums w-10 shrink-0">
            {formatSec(totalDur)}
          </span>
        </div>

        {/* Quality & Volume */}
        <div className="flex items-center gap-2.5 shrink-0">
          <select
            value={quality}
            onChange={(e) => onQualityChange(e.target.value as 'high' | 'medium' | 'auto')}
            aria-label="Audio stream quality"
            className="px-2 py-1 text-[11px] font-mono bg-slate-900 border border-slate-700 rounded text-slate-200 focus:outline-none"
          >
            <option value="high">128k HLS</option>
            <option value="medium">64k HLS</option>
            <option value="auto">Auto HLS</option>
          </select>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close audio player"
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
