import React, { useState, useRef, useEffect, useMemo } from 'react';
import { VoiceOption } from '../types';
import { Play, Square, Loader2, AlertCircle } from 'lucide-react';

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
      setPreviewError('Could not play voice sample.');
    };
    return () => {
      audio.pause();
      if (activeObjectUrlRef.current && activeObjectUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      audioRef.current = null;
    };
  }, []);

  // External stop trigger (e.g., when generation or finished playback starts)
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
      setPreviewError(err?.message || 'Voice sample failed.');
      setPlayingVoice(null);
    } finally {
      setLoadingVoice(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
          Voice Talent ({voices.length})
        </span>

        <div
          className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-800"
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
                className={`px-2 py-1 min-h-[32px] sm:min-h-[28px] rounded-md text-[11px] font-bold transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-cyan-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All' : tab}
              </button>
            );
          })}
        </div>
      </div>

      {previewError && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-800 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{previewError}</span>
        </div>
      )}

      <div
        className="max-h-[296px] overflow-y-auto custom-scrollbar divide-y divide-slate-200/80 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#090D16]"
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
              className={`relative flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                isSelected
                  ? 'bg-blue-50/80 dark:bg-cyan-950/30'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              } ${disabled ? 'opacity-60' : ''}`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-blue-600 dark:bg-cyan-400"
                />
              )}

              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onSelect(voice.name)}
                className="flex-1 min-w-0 min-h-[40px] flex items-center gap-2.5 text-left py-1 pl-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed"
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 transition-all ${
                    isSelected
                      ? 'bg-blue-600 dark:bg-cyan-400 dark:shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-bold truncate ${
                        isSelected
                          ? 'text-slate-950 dark:text-white'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {voice.name}
                    </span>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 shrink-0">
                      {voice.gender}
                    </span>
                    {voice.sampleUrl && (
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wide text-blue-700 dark:text-cyan-400 shrink-0">
                        Instant
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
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
                title={
                  isPlaying
                    ? `Stop ${voice.name} sample`
                    : voice.sampleUrl
                    ? `Instant studio sample (${voice.name})`
                    : `Audition ${voice.name}`
                }
                className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPlaying || isLoading
                    ? 'bg-blue-700 dark:bg-cyan-500 border-blue-700 dark:border-cyan-500 text-white dark:text-slate-950'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300'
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
