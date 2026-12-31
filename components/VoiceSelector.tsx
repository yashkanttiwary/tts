import React, { useState, useRef, useEffect, useMemo } from 'react';
import { VoiceOption } from '../types';
import { Play, Square, Loader2, AlertCircle, Mic, Check } from 'lucide-react';

interface VoiceSelectorProps {
  voices: VoiceOption[];
  selectedVoice: string;
  onSelect: (voiceName: string) => void;
  disabled?: boolean;
  onPlayPreview: (voiceName: string) => Promise<string>;
  onAuditionStart?: () => void;
  stopSignal?: number;
}

const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  voices,
  selectedVoice,
  onSelect,
  disabled,
  onPlayPreview,
  onAuditionStart,
  stopSignal = 0,
}) => {
  const [genderFilter, setGenderFilter] = useState<'all' | 'Female' | 'Male'>('all');
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [loadingVoice, setLoadingVoice] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    audio.onended = () => setPlayingVoice(null);
    audio.onerror = () => {
      setPlayingVoice(null);
      setLoadingVoice(null);
      setPreviewError('Could not play voice sample. Try again or check your API key.');
    };
    return () => {
      audio.pause();
      if (activeObjectUrlRef.current && activeObjectUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (stopSignal > 0 && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setPlayingVoice(null);
      setLoadingVoice(null);
    }
  }, [stopSignal]);

  const filteredVoices = useMemo(() => {
    if (genderFilter === 'all') return voices;
    return voices.filter((v) => v.gender === genderFilter);
  }, [voices, genderFilter]);

  const handlePlayToggle = async (e: React.MouseEvent, voiceName: string) => {
    e.stopPropagation();
    setPreviewError('');

    if (playingVoice === voiceName) {
      audioRef.current?.pause();
      setPlayingVoice(null);
      return;
    }

    try {
      onAuditionStart?.();
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlayingVoice(null);
      setLoadingVoice(voiceName);

      const url = await onPlayPreview(voiceName);
      if (
        activeObjectUrlRef.current &&
        activeObjectUrlRef.current !== url &&
        activeObjectUrlRef.current.startsWith('blob:')
      ) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      activeObjectUrlRef.current = url;

      if (audioRef.current) {
        audioRef.current.src = url;
        await audioRef.current.play();
        setPlayingVoice(voiceName);
      }
    } catch (err: any) {
      setPreviewError(err?.message || 'Voice sample could not load.');
      setPlayingVoice(null);
    } finally {
      setLoadingVoice(null);
    }
  };

  return (
    <div className="flex flex-col lg:flex-1 lg:min-h-0 space-y-2.5">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
            <Mic className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono truncate">
            1 · Voice Cast
          </h2>
          <span className="text-xs font-mono text-[var(--studio-ink-muted)] tabular-nums">
            ({voices.length})
          </span>
        </div>
      </div>

      {/* Apple Segmented Gender Filter */}
      <div
        className="grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)] shrink-0"
        role="group"
        aria-label="Filter voices by gender"
      >
        {(['all', 'Female', 'Male'] as const).map((tab) => {
          const active = genderFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setGenderFilter(tab)}
              className={`py-1 min-h-[28px] rounded-lg text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] ${
                active
                  ? 'bg-[var(--studio-btn)] text-[var(--studio-ink)] shadow-xs border border-[var(--studio-rule)]'
                  : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-transparent'
              }`}
            >
              {tab === 'all' ? 'All' : tab}
            </button>
          );
        })}
      </div>

      {previewError && (
        <div
          role="alert"
          className="flex items-start gap-2 py-2 px-2.5 rounded-xl bg-[var(--studio-tally)]/10 border border-[var(--studio-tally)]/25 text-xs text-[var(--studio-tally)] shrink-0"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="flex-1">{previewError}</span>
        </div>
      )}

      <div
        className="max-h-[260px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto custom-scrollbar space-y-1 pr-0.5"
        role="radiogroup"
        aria-label="Voice Persona"
      >
        {filteredVoices.map((voice) => {
          const isSelected = selectedVoice === voice.name;
          const isPlaying = playingVoice === voice.name;
          const isLoading = loadingVoice === voice.name;

          return (
            <div
              key={voice.name}
              className={`flex items-center justify-between gap-2 p-1.5 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-[var(--studio-accent-soft)] border-[var(--studio-accent)]/60'
                  : 'bg-[var(--studio-well)]/45 border-[var(--studio-rule)] hover:border-[var(--studio-btn-border)] hover:bg-[var(--studio-well)]'
              } ${disabled ? 'opacity-60' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onSelect(voice.name)}
                className="flex-1 min-w-0 min-h-[42px] flex flex-col justify-center text-left pl-2 pr-1 py-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-sm font-semibold truncate ${
                      isSelected ? 'text-[var(--studio-accent-text)]' : 'text-[var(--studio-ink)]'
                    }`}
                  >
                    {voice.name}
                  </span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-[var(--studio-accent-text)] shrink-0" />
                  )}
                  <span className="ml-auto text-[11px] font-mono text-[var(--studio-ink-muted)] shrink-0">
                    {voice.gender}
                  </span>
                </div>
                <p className="text-xs text-[var(--studio-ink-muted)] truncate leading-snug">
                  {voice.style}
                </p>
              </button>

              <button
                type="button"
                onClick={(e) => handlePlayToggle(e, voice.name)}
                disabled={disabled || (loadingVoice !== null && !isLoading)}
                aria-label={isPlaying ? `Stop ${voice.name} preview` : `Preview ${voice.name} voice`}
                aria-pressed={isPlaying}
                title={isPlaying ? `Stop ${voice.name} preview` : `Play ${voice.name} preview`}
                className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center border shadow-xs transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPlaying || isLoading
                    ? 'bg-[var(--studio-tally-bg)] border-[var(--studio-tally-bg)] text-white'
                    : isSelected
                    ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white hover:bg-[var(--studio-accent-hover)]'
                    : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent-text)]'
                }`}
              >
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : isPlaying ? (
                  <Square className="w-3 h-3 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VoiceSelector;
