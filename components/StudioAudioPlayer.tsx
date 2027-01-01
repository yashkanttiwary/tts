import React, { useState, useEffect } from 'react';
import { Play, Pause, Download, ChevronDown, ChevronUp, AlertCircle, ListMusic } from 'lucide-react';
import TapeDeckVisualizer from './TapeDeckVisualizer';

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
  isDarkMode?: boolean;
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
  isDarkMode = true,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackError, setPlaybackError] = useState('');

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlaybackError('');
  }, [audioUrl]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setPlaybackError('');
    if (el.paused) {
      try {
        await el.play();
      } catch {
        setPlaybackError('Playback could not start. Press Play again or download the WAV file.');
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
    <div className="w-full flex flex-col gap-3">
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
        onError={() => {
          setIsPlaying(false);
          setPlaybackError('Audio failed to decode. Try downloading the WAV file or recording again.');
        }}
        className="hidden"
      />

      {playbackError && (
        <div
          role="alert"
          className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--studio-tally)] bg-[var(--studio-tally)]/10 rounded-xl border border-[var(--studio-tally)]/25"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{playbackError}</span>
        </div>
      )}

      {/* Primary Transport Row */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="hidden sm:block shrink-0">
          <TapeDeckVisualizer
            analyser={null}
            isActive={isPlaying}
            isRecording={false}
            isDarkMode={isDarkMode}
            progress={progressPct}
            compact
          />
        </div>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause generated speech' : 'Play generated speech'}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white shadow-sm flex items-center justify-center shrink-0 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)]"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-2">
          <span className="text-[11px] sm:text-xs font-mono font-semibold tabular-nums text-[var(--studio-ink)] w-9 sm:w-10 text-right shrink-0">
            {formatSeconds(currentTime)}
          </span>

          <div className="relative flex-1 min-w-0 flex items-center h-8">
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.05}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={handleSeek}
              aria-label="Audio playback position"
              className="tape-range absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="tape-track w-full h-1.5 bg-[var(--studio-rule)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--studio-accent)] rounded-full transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <span className="text-[11px] sm:text-xs font-mono tabular-nums text-[var(--studio-ink-muted)] w-9 sm:w-10 shrink-0">
            {formatSeconds(duration)}
          </span>
        </div>
      </div>

      {/* Export, Takes & Speed Segmented Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--studio-rule)]">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-[var(--studio-ready-soft)] text-[var(--studio-ready)] border border-[var(--studio-ready)]/35 hover:bg-[var(--studio-ready)]/18 shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="sm:hidden">Save WAV</span>
            <span className="hidden sm:inline">Download Audio (.wav)</span>
          </button>

          {segmentCount > 1 && (
            <button
              type="button"
              onClick={onToggleSegments}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <ListMusic className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              <span>Takes ({segmentCount})</span>
              {showSegmentsList ? (
                <ChevronUp className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              )}
            </button>
          )}
        </div>

        <div
          className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)] max-w-full overflow-x-auto no-scrollbar"
          role="group"
          aria-label="Playback speed"
        >
          <span className="hidden sm:inline px-2 text-[11px] font-semibold text-[var(--studio-ink-muted)]">
            Speed
          </span>
          {speedOptions.map((rate) => {
            const active = playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                onClick={() => onSpeedChange(rate)}
                className={`px-2 py-1 min-h-[30px] rounded-lg text-[11px] sm:text-xs font-mono font-semibold tabular-nums transition-all shrink-0 ${
                  active
                    ? 'bg-[var(--studio-btn)] text-[var(--studio-accent-text)] shadow-xs border border-[var(--studio-rule)]'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-transparent'
                }`}
              >
                {rate}x
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StudioAudioPlayer;
