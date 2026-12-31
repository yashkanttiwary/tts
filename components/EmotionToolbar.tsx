import React, { useState } from 'react';
import {
  Wand2,
  Loader2,
  Tag,
  Eye,
  Pencil,
  Eraser,
  Plus,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  EMOTION_TAGS,
  EMOTION_TAG_CATEGORIES,
  EmotionTagCategory,
  EmotionTagKind,
  formatBracketTag,
} from '../data/emotionTags';
import { EmotionIntensity } from '../services/geminiService';

interface EmotionToolbarProps {
  intensity: EmotionIntensity;
  onIntensityChange: (intensity: EmotionIntensity) => void;
  onAutoTag: () => void;
  isTagging: boolean;
  hasText: boolean;
  tagCount: number;
  isTagView: boolean;
  onToggleTagView: () => void;
  onStripTags: () => void;
  onInsertTag: (formattedTag: string) => void;
  directorNote: string;
  onDismissNote: () => void;
  onUndoDirector?: () => void;
  activeCharacterLabel: string;
  disabled?: boolean;
}

const INTENSITY_OPTIONS: { value: EmotionIntensity; label: string }[] = [
  { value: 'subtle', label: 'Subtle' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'expressive', label: 'Expressive' },
];

const KIND_BUTTON_STYLES: Record<EmotionTagKind, string> = {
  emotion:
    'bg-indigo-50/80 text-indigo-800 border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/70 dark:hover:bg-indigo-900/60 dark:hover:border-indigo-600',
  delivery:
    'bg-sky-50/80 text-sky-900 border-sky-200 hover:bg-sky-100 hover:border-sky-300 dark:bg-cyan-950/50 dark:text-cyan-200 dark:border-cyan-800/70 dark:hover:bg-cyan-900/60 dark:hover:border-cyan-600',
  pause:
    'bg-amber-50/80 text-amber-900 border-amber-200 hover:bg-amber-100 hover:border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70 dark:hover:bg-amber-900/60 dark:hover:border-amber-600',
  reaction:
    'bg-emerald-50/80 text-emerald-900 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/70 dark:hover:bg-emerald-900/60 dark:hover:border-emerald-600',
};

const EmotionToolbar: React.FC<EmotionToolbarProps> = ({
  intensity,
  onIntensityChange,
  onAutoTag,
  isTagging,
  hasText,
  tagCount,
  isTagView,
  onToggleTagView,
  onStripTags,
  onInsertTag,
  directorNote,
  onDismissNote,
  onUndoDirector,
  activeCharacterLabel,
  disabled = false,
}) => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<EmotionTagCategory>('Emotions');
  const [customTag, setCustomTag] = useState('');

  const categoryTags = EMOTION_TAGS.filter((t) => t.category === activeCategory);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatBracketTag(customTag);
    if (!formatted) return;
    onInsertTag(formatted);
    setCustomTag('');
  };

  return (
    <div
      className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#090D16]/80 px-4 sm:px-5 py-2.5 space-y-2.5"
      aria-label="Emotion Direction Controls"
    >
      {/* Main single-row control strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onAutoTag}
            disabled={disabled || isTagging || !hasText}
            title={`Analyze script and insert character-matched [emotion] tags for ${activeCharacterLabel}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-bold bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {isTagging ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Directing...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5" />
                <span>{tagCount > 0 ? 'Re-tag Emotions' : 'Auto Emotions'}</span>
              </>
            )}
          </button>

          <div
            role="radiogroup"
            aria-label="Emotion intensity"
            className="inline-flex items-center rounded-lg p-0.5 bg-slate-200/75 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 shrink-0"
          >
            {INTENSITY_OPTIONS.map((opt) => {
              const selected = intensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled || isTagging}
                  onClick={() => onIntensityChange(opt.value)}
                  className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                    selected
                      ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaletteOpen((prev) => !prev)}
            disabled={disabled}
            aria-expanded={isPaletteOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
              isPaletteOpen
                ? 'bg-blue-50 dark:bg-cyan-950/50 border-blue-400 dark:border-cyan-500/70 text-blue-800 dark:text-cyan-200'
                : 'bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400/70'
            }`}
          >
            <Tag className="w-3.5 h-3.5 text-blue-700 dark:text-cyan-400" />
            <span>Insert Tag</span>
          </button>

          {tagCount > 0 && (
            <>
              <button
                type="button"
                onClick={onToggleTagView}
                disabled={disabled}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  isTagView
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                {isTagView ? (
                  <>
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Script</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Tags ({tagCount})</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onStripTags}
                disabled={disabled}
                title="Remove all [emotion] tags from the script"
                aria-label="Remove all emotion tags"
                className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[38px] rounded-lg text-xs font-medium border bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-red-700 hover:border-red-300 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Strip Tags</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Director feedback line */}
      {directorNote && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-blue-50/80 dark:bg-cyan-950/30 border border-blue-200 dark:border-cyan-900/50 text-xs">
          <div className="text-slate-800 dark:text-cyan-100 min-w-0 flex-1">
            <span className="font-bold text-blue-800 dark:text-cyan-300">
              {activeCharacterLabel}
            </span>
            <span aria-hidden="true" className="mx-1.5 text-slate-500 dark:text-slate-400">
              ·
            </span>
            <span>{directorNote}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onUndoDirector && (
              <button
                type="button"
                onClick={onUndoDirector}
                className="inline-flex items-center gap-1 px-2 py-1 min-h-[32px] rounded-md text-[11px] font-bold text-blue-800 dark:text-cyan-300 hover:bg-blue-100 dark:hover:bg-cyan-900/40 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismissNote}
              aria-label="Dismiss emotion director note"
              className="p-1 min-w-[30px] min-h-[30px] flex items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Manual Emotion Tag Palette */}
      {isPaletteOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Emotion tag categories"
              className="flex flex-wrap items-center gap-1"
            >
              {EMOTION_TAG_CATEGORIES.map((category) => {
                const selected = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCategory(category)}
                    className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              Click a tag to insert at cursor
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${activeCategory} tags`}>
            {categoryTags.map((item) => (
              <button
                key={item.tag}
                type="button"
                disabled={disabled}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onInsertTag(`[${item.tag}]`)}
                title={item.hint}
                className={`px-2.5 py-1.5 min-h-[32px] rounded-md border text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${KIND_BUTTON_STYLES[item.kind]}`}
              >
                [{item.tag}]
              </button>
            ))}
          </div>

          <form
            onSubmit={handleCustomSubmit}
            className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              placeholder="Custom cue (e.g. hushed awe, dry laugh)..."
              aria-label="Custom emotion tag"
              maxLength={46}
              className="flex-1 min-w-[180px] px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D121C] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-cyan-400/30 focus:border-blue-600 dark:focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={disabled || !customTag.trim()}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Insert</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default EmotionToolbar;
