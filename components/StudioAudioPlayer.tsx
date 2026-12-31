import React, { useState, useEffect } from 'react';
import { Play, Pause, Download, Gauge, ChevronDown, ChevronUp } from 'lucide-react';

interface StudioAudioPlayerProps {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  audioUrl: string;
  playbackRate: number;
  speedOptions: number[];
  onSpeedChange: (rate: number) => void;
  onDownload: () => void;
  segmentCount: number;
  showSegmentsList: boolean;
  onToggleSegments: () => void;
  onMediaPlay: () => void;
  onMediaPause: () => void;
  onMediaEnded: () => void;
}

const formatSeconds = (sec: number): string => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const StudioAudioPlayer: React.FC<StudioAudioPlayerProps> = ({
  audioRef,
  audioUrl,
  playbackRate,
  speedOptions,
  onSpeedChange,
  onDownload,
  segmentCount,
  showSegmentsList,
  onToggleSegments,
  onMediaPlay,
  onMediaPause,
  onMediaEnded,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [audioUrl]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
      } catch {
        // Play blocked or interrupted
      }
    } else {
      el.pause();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="w-full flex flex-col">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={() => {
          if (audioRef.current) {
            audioRef.current.playbackRate = playbackRate;
            if (Number.isFinite(audioRef.current.duration)) {
              setDuration(audioRef.current.duration);
            }
          }
        }}
        onDurationChange={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDuration(audioRef.current.duration);
          }
        }}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          if (audioRef.current) audioRef.current.playbackRate = playbackRate;
          onMediaPlay();
        }}
        onPause={() => {
          setIsPlaying(false);
          onMediaPause();
        }}
        onEnded={() => {
          setIsPlaying(false);
          onMediaEnded();
        }}
        className="hidden"
      />

      {/* Primary Transport & Scrubber Row */}
      <div className="flex items-center gap-3 px-3 py-2.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause generated speech' : 'Play generated speech'}
          className="w-10 h-10 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-white flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-2.5">
          <span className="text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300 w-10 text-right shrink-0">
            {formatSeconds(currentTime)}
          </span>

          <div className="relative flex-1 flex items-center h-6">
            <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-orange-600 dark:bg-orange-500 transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.05}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={handleSeek}
              aria-label="Audio playback position"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 w-10 shrink-0">
            {formatSeconds(duration)}
          </span>
        </div>
      </div>

      {/* Export, Segments & Speed Detents */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Full Audio (.wav)</span>
          </button>

          {segmentCount > 1 && (
            <button
              type="button"
              onClick={onToggleSegments}
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors"
            >
              <span>Takes ({segmentCount})</span>
              {showSegmentsList ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Playback speed">
          <Gauge className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 mr-1" />
          {speedOptions.map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => onSpeedChange(rate)}
              className={`px-2.5 py-1.5 min-h-[40px] rounded-md text-xs font-mono tabular-nums font-bold transition-colors ${
                playbackRate === rate
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudioAudioPlayer;
