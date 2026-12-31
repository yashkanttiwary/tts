import React, { useState, useRef, useEffect } from 'react';
import { VoiceOption } from '../types';
import { Check, User, Play, Square, Loader2, AlertCircle } from 'lucide-react';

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
      setPreviewError('Could not play voice preview audio.');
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
      setPreviewError(err?.message || 'Voice preview failed.');
      setPlayingVoice(null);
    } finally {
      setLoadingVoice(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700/60">
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-indigo-500" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Voice Persona
          </span>
        </div>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">Tap play to preview</span>
      </div>

      {previewError && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-800 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{previewError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Voice Persona">
        {voices.map((voice) => {
          const isSelected = selectedVoice === voice.name;
          const isPlaying = playingVoice === voice.name;
          const isLoading = loadingVoice === voice.name;

          return (
            <div
              key={voice.name}
              className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-all duration-150 ${
                isSelected
                  ? 'bg-indigo-50/90 dark:bg-indigo-900/25 border-indigo-500 shadow-sm'
                  : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 hover:border-indigo-300 dark:hover:border-slate-600'
              } ${disabled ? 'opacity-60' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onSelect(voice.name)}
                className="flex-1 min-w-0 flex items-center gap-3 text-left rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed"
              >
                <div
                  aria-hidden="true"
                  className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-sm font-bold transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {voice.name[0]}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-semibold text-sm truncate ${
                        isSelected
                          ? 'text-indigo-800 dark:text-indigo-200'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {voice.name}
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    <span>{voice.gender}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{voice.style}</span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => handlePlayToggle(e, voice.name)}
                disabled={disabled || (loadingVoice !== null && !isLoading)}
                aria-label={isPlaying ? `Stop ${voice.name} preview` : `Preview ${voice.name} voice`}
                aria-pressed={isPlaying}
                title={isPlaying ? `Stop ${voice.name} preview` : `Preview ${voice.name}`}
                className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPlaying || isLoading
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-600 dark:hover:text-indigo-300'
                }`}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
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
