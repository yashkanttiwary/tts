import React, { useState, useRef, useEffect } from 'react';
import { VoiceOption } from '../types';
import { Play, Square, Loader2, AlertCircle } from 'lucide-react';

interface VoiceSelectorProps {
  voices: VoiceOption[];
  selectedVoice: string;
  onSelect: (voiceName: string) => void;
  disabled?: boolean;
  onPlayPreview: (voiceName: string) => Promise<string>;
}

const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  voices,
  selectedVoice,
  onSelect,
  disabled,
  onPlayPreview,
}) => {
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
      setPreviewError('Could not play voice sample.');
    };
    return () => {
      audio.pause();
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      audioRef.current = null;
    };
  }, []);

  const handlePlayToggle = async (e: React.MouseEvent, voiceName: string) => {
    e.stopPropagation();
    setPreviewError('');

    if (playingVoice === voiceName) {
      audioRef.current?.pause();
      setPlayingVoice(null);
      return;
    }

    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlayingVoice(null);
      setLoadingVoice(voiceName);

      const url = await onPlayPreview(voiceName);
      if (activeObjectUrlRef.current && activeObjectUrlRef.current !== url) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      activeObjectUrlRef.current = url;

      if (audioRef.current) {
        audioRef.current.src = url;
        await audioRef.current.play();
        setPlayingVoice(voiceName);
      }
    } catch (err: any) {
      setPreviewError(err?.message || 'Voice sample failed.');
      setPlayingVoice(null);
    } finally {
      setLoadingVoice(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
          Voice Talent
        </span>
        <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Audition sample</span>
      </div>

      {previewError && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-800 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{previewError}</span>
        </div>
      )}

      <div
        className="divide-y divide-zinc-200/80 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-900/60"
        role="radiogroup"
        aria-label="Voice Persona"
      >
        {voices.map((voice) => {
          const isSelected = selectedVoice === voice.name;
          const isPlaying = playingVoice === voice.name;
          const isLoading = loadingVoice === voice.name;

          return (
            <div
              key={voice.name}
              className={`relative flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                isSelected
                  ? 'bg-orange-50/70 dark:bg-orange-950/20'
                  : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
              } ${disabled ? 'opacity-60' : ''}`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-orange-600 dark:bg-orange-500"
                />
              )}

              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onSelect(voice.name)}
                className="flex-1 min-w-0 min-h-[40px] flex items-center gap-2.5 text-left py-1 pl-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed"
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-orange-600 dark:bg-orange-500'
                      : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-sm font-bold truncate ${
                        isSelected
                          ? 'text-zinc-950 dark:text-white'
                          : 'text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {voice.name}
                    </span>
                    <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 shrink-0">
                      {voice.gender}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                    {voice.style}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => handlePlayToggle(e, voice.name)}
                disabled={disabled || (loadingVoice !== null && !isLoading)}
                aria-label={isPlaying ? `Stop ${voice.name} preview` : `Preview ${voice.name} voice`}
                aria-pressed={isPlaying}
                title={isPlaying ? `Stop ${voice.name} sample` : `Audition ${voice.name}`}
                className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPlaying || isLoading
                    ? 'bg-orange-700 border-orange-700 text-white'
                    : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-orange-600 hover:text-orange-700 dark:hover:text-orange-400'
                }`}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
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
