import React, { useState, useRef, useEffect, useMemo } from 'react';
import { VoiceOption } from '../types';
import { Play, Square, Loader2, AlertCircle, Check } from 'lucide-react';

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
    <div className="flex flex-col flex-1 min-h-0 space-y-2.5">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 px-1 shrink-0">
        <h2 className="text-[13px] font-semibold text-[var(--studio-ink)] tracking-tight">
          Voice
        </h2>
        <span className="text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
          {filteredVoices.length} of {voices.length}
        </span>
      </div>

      {/* Clean Segmented Gender Filter */}
      <div
        className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[var(--studio-well)] shrink-0"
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
              className={`py-1 min-h-[28px] rounded-md text-xs font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] ${
                active
                  ? 'bg-[var(--studio-paper)] text-[var(--studio-ink)] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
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
          className="flex items-start gap-2 py-2 px-2.5 rounded-lg bg-[var(--studio-tally)]/10 text-xs text-[var(--studio-tally)] shrink-0"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="flex-1">{previewError}</span>
        </div>
      )}

      <div
        className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-0.5 -mx-1 px-1"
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
              className={`group flex items-center justify-between gap-2 px-2 py-1 rounded-lg transition-colors ${
                isSelected
                  ? 'bg-[var(--studio-accent-soft)]'
                  : 'hover:bg-[var(--studio-well)]/75'
              } ${disabled ? 'opacity-60' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onSelect(voice.name)}
                className="flex-1 min-w-0 min-h-[40px] flex flex-col justify-center text-left py-0.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-[13px] font-semibold truncate ${
                      isSelected ? 'text-[var(--studio-accent-text)]' : 'text-[var(--studio-ink)]'
                    }`}
                  >
                    {voice.name}
                  </span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-[var(--studio-accent-text)] shrink-0" />
                  )}
                  <span className="ml-auto text-[11px] text-[var(--studio-ink-muted)] shrink-0">
                    {voice.gender === 'Female' ? 'F' : 'M'}
                  </span>
                </div>
                <p className="text-[11.5px] text-[var(--studio-ink-muted)] truncate leading-snug">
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
                className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPlaying || isLoading
                    ? 'bg-[var(--studio-tally-bg)] text-white shadow-xs'
                    : isSelected
                    ? 'bg-[var(--studio-accent)]/15 text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent)] hover:text-white'
                    : 'text-[var(--studio-ink-muted)] hover:bg-[var(--studio-paper)] hover:text-[var(--studio-ink)] hover:shadow-xs lg:opacity-65 lg:group-hover:opacity-100 lg:focus-visible:opacity-100'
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
