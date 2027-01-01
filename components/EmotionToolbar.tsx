import React, { useMemo, useState } from 'react';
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
  Search,
  BookmarkPlus,
  Trash2,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ALL_EMOTION_TAG_TABS,
  EMOTION_TAGS,
  EmotionTagCategory,
  EmotionTagItem,
  EmotionTagKind,
  classifyEmotionTag,
  extractUniqueTagsFromScript,
  formatBracketTag,
  normalizeTagName,
} from '../data/emotionTags';
import {
  EmotionIntensity,
  ScriptNumberLanguage,
  ScriptOptimizeTagMode,
} from '../services/geminiService';
import { PitchExpressionLevel } from '../types';

export interface CustomEmotionTag {
  tag: string;
  hint: string;
}

interface EmotionToolbarProps {
  intensity: EmotionIntensity;
  onIntensityChange: (intensity: EmotionIntensity) => void;
  onAutoTag: () => void;
  onCancelAutoTag?: () => void;
  isTagging: boolean;
  hasText: boolean;
  scriptText: string;
  tagCount: number;
  isTagView: boolean;
  onToggleTagView: () => void;
  onStripTags: () => void;
  onInsertTag: (formattedTag: string) => void;
  customTags: CustomEmotionTag[];
  onSaveCustomTag: (tag: string, hint?: string) => void;
  onDeleteCustomTag: (tag: string) => void;
  directorNote: string;
  onDismissNote: () => void;
  onUndoDirector?: () => void;
  activeCharacterLabel: string;
  onOptimizeScript: () => void;
  onCancelOptimize?: () => void;
  isOptimizing: boolean;
  optimizeTagMode: ScriptOptimizeTagMode;
  onOptimizeTagModeChange: (mode: ScriptOptimizeTagMode) => void;
  optimizeUseIpa: boolean;
  onOptimizeUseIpaChange: (use: boolean) => void;
  optimizeNumberLanguage: ScriptNumberLanguage;
  onOptimizeNumberLanguageChange: (lang: ScriptNumberLanguage) => void;
  pitchExpression: PitchExpressionLevel;
  onPitchExpressionChange: (level: PitchExpressionLevel) => void;
  disabled?: boolean;
}

const INTENSITY_OPTIONS: { value: EmotionIntensity; label: string }[] = [
  { value: 'subtle', label: 'Subtle' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'expressive', label: 'Expressive' },
];

const PITCH_OPTIONS: { value: PitchExpressionLevel; label: string; hint: string }[] = [
  { value: 'natural', label: 'Natural', hint: 'Gentle, true-to-voice pitch shifts' },
  { value: 'expressive', label: 'Expressive', hint: 'Strong emotion-driven pitch & register changes' },
  { value: 'dramatic', label: 'Dramatic', hint: 'Maximum pitch swings for crying, anger, panic & cinema' },
];

const KIND_BUTTON_STYLES: Record<EmotionTagKind, string> = {
  emotion:
    'bg-[#5856D6]/[0.09] text-[#4338CA] border-[#5856D6]/25 hover:bg-[#5856D6]/[0.16] dark:bg-[#9D9BFF]/[0.14] dark:text-[#C4C3FF] dark:border-[#9D9BFF]/30 dark:hover:bg-[#9D9BFF]/[0.22]',
  delivery:
    'bg-[#0071E3]/[0.09] text-[#005BB5] border-[#0071E3]/25 hover:bg-[#0071E3]/[0.16] dark:bg-[#0A84FF]/[0.14] dark:text-[#7DC1FF] dark:border-[#0A84FF]/30 dark:hover:bg-[#0A84FF]/[0.22]',
  pause:
    'bg-[#B45309]/[0.09] text-[#92400E] border-[#B45309]/25 hover:bg-[#B45309]/[0.16] dark:bg-[#F5B841]/[0.14] dark:text-[#FCD37D] dark:border-[#F5B841]/30 dark:hover:bg-[#F5B841]/[0.22]',
  reaction:
    'bg-[#D93025]/[0.09] text-[#B91C1C] border-[#D93025]/25 hover:bg-[#D93025]/[0.16] dark:bg-[#FF453A]/[0.14] dark:text-[#FF8C86] dark:border-[#FF453A]/30 dark:hover:bg-[#FF453A]/[0.22]',
};

type TabFilter = 'All' | EmotionTagCategory;

const EmotionToolbar: React.FC<EmotionToolbarProps> = ({
  intensity,
  onIntensityChange,
  onAutoTag,
  onCancelAutoTag,
  isTagging,
  hasText,
  scriptText,
  tagCount,
  isTagView,
  onToggleTagView,
  onStripTags,
  onInsertTag,
  customTags,
  onSaveCustomTag,
  onDeleteCustomTag,
  directorNote,
  onDismissNote,
  onUndoDirector,
  activeCharacterLabel,
  onOptimizeScript,
  onCancelOptimize,
  isOptimizing,
  optimizeTagMode,
  onOptimizeTagModeChange,
  optimizeUseIpa,
  onOptimizeUseIpaChange,
  optimizeNumberLanguage,
  onOptimizeNumberLanguageChange,
  pitchExpression,
  onPitchExpressionChange,
  disabled = false,
}) => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabFilter>('Emotions');
  const [searchQuery, setSearchQuery] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(true);

  const densityLabel = INTENSITY_OPTIONS.find((o) => o.value === intensity)?.label || 'Expressive';
  const pitchLabel = PITCH_OPTIONS.find((o) => o.value === pitchExpression)?.label || 'Dramatic';
  const contractLabel = optimizeTagMode === 'flexible' ? 'Flexible' : '6-Tag';

  const customTagItems: EmotionTagItem[] = useMemo(
    () =>
      customTags.map((c) => ({
        tag: c.tag,
        label: c.tag,
        category: 'My Tags',
        kind: classifyEmotionTag(c.tag),
        hint: c.hint || 'Custom saved cue',
        isCustom: true,
      })),
    [customTags]
  );

  const allTags = useMemo(() => [...customTagItems, ...EMOTION_TAGS], [customTagItems]);

  const knownTagSet = useMemo(
    () => new Set(allTags.map((item) => item.tag.toLowerCase())),
    [allTags]
  );

  const newScriptTags = useMemo(() => {
    if (!isPaletteOpen) return [];
    return extractUniqueTagsFromScript(scriptText).filter((t) => !knownTagSet.has(t));
  }, [isPaletteOpen, scriptText, knownTagSet]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allTags.length, 'My Tags': customTagItems.length };
    for (const item of EMOTION_TAGS) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [allTags.length, customTagItems.length]);

  const filteredTags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base =
      q.length > 0
        ? allTags
        : activeTab === 'All'
        ? allTags
        : allTags.filter((t) => t.category === activeTab);

    if (!q) return base;
    return base.filter(
      (item) =>
        item.tag.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [allTags, activeTab, searchQuery]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeTagName(customTagInput);
    const formatted = formatBracketTag(customTagInput);
    if (!normalized || !formatted) return;
    if (saveToLibrary && !knownTagSet.has(normalized)) {
      onSaveCustomTag(normalized, 'Custom saved cue');
    }
    onInsertTag(formatted);
    setCustomTagInput('');
  };

  return (
    <div
      className="border-b border-[var(--studio-rule)] bg-[var(--studio-well)]/60 px-3 sm:px-4 py-2 space-y-2 shrink-0"
      aria-label="Emotion Direction Controls"
    >
      {/* Primary Workflow Bar: crisp 1-row app toolbar on mobile, relaxed inline row on desktop */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
        <div
          className={`grid ${
            tagCount > 0 ? 'grid-cols-5' : 'grid-cols-4'
          } sm:flex sm:flex-wrap sm:items-center gap-1 sm:gap-1.5 min-w-0 flex-1`}
        >
          <button
            type="button"
            onClick={isOptimizing && onCancelOptimize ? onCancelOptimize : onOptimizeScript}
            disabled={disabled || isTagging || (!hasText && !isOptimizing)}
            title={
              isOptimizing
                ? 'Cancel script optimization'
                : 'Clean and prepare your script for TTS (Hindi/Hinglish, selective /IPA/, and natural delivery cues)'
            }
            className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl text-[10px] sm:text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap sm:shrink-0"
          >
            {isOptimizing ? (
              <>
                <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin shrink-0" />
                <span className="sm:hidden">{onCancelOptimize ? 'Stop' : 'Wait'}</span>
                <span className="hidden sm:inline">{onCancelOptimize ? 'Cancel' : 'Optimizing...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="sm:hidden">Optimize</span>
                <span className="hidden sm:inline">Optimize VO</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={isTagging && onCancelAutoTag ? onCancelAutoTag : onAutoTag}
            disabled={disabled || isOptimizing || (!hasText && !isTagging)}
            title={
              isTagging
                ? 'Cancel emotion directing'
                : `Automatically add [emotion] cues matched to ${activeCharacterLabel}`
            }
            className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl text-[10px] sm:text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-accent)]/45 text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent-soft)] shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap sm:shrink-0"
          >
            {isTagging ? (
              <>
                <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin shrink-0" />
                <span className="sm:hidden">{onCancelAutoTag ? 'Stop' : 'Wait'}</span>
                <span className="hidden sm:inline">{onCancelAutoTag ? 'Cancel' : 'Directing...'}</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="sm:hidden">{tagCount > 0 ? 'Re-tag' : 'Auto Cues'}</span>
                <span className="hidden sm:inline">{tagCount > 0 ? 'Re-tag Cues' : 'Auto Cues'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPaletteOpen((prev) => {
                const next = !prev;
                if (next) setIsOptionsOpen(false);
                return next;
              });
            }}
            disabled={disabled}
            aria-expanded={isPaletteOpen}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl text-[10px] sm:text-xs font-semibold border shadow-xs transition-all active:scale-[0.98] whitespace-nowrap sm:shrink-0 disabled:opacity-50 ${
              isPaletteOpen
                ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]'
            }`}
          >
            <Tag className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="sm:hidden">Cue</span>
            <span className="hidden sm:inline">Insert Cue</span>
          </button>

          {tagCount > 0 && (
            <button
              type="button"
              onClick={onToggleTagView}
              disabled={disabled}
              className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl text-[10px] sm:text-xs font-semibold border shadow-xs transition-all active:scale-[0.98] whitespace-nowrap sm:shrink-0 disabled:opacity-50 ${
                isTagView
                  ? 'bg-[var(--studio-accent)] text-white border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]'
              }`}
            >
              {isTagView ? (
                <>
                  <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="sm:hidden">Edit</span>
                  <span className="hidden sm:inline">Edit Text</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="sm:hidden">Cues ({tagCount})</span>
                  <span className="hidden sm:inline">View Cues ({tagCount})</span>
                </>
              )}
            </button>
          )}

          {/* Mobile inline Options button inside the 1-row grid */}
          <button
            type="button"
            onClick={() => {
              setIsOptionsOpen((prev) => {
                const next = !prev;
                if (next) setIsPaletteOpen(false);
                return next;
              });
            }}
            disabled={disabled}
            aria-expanded={isOptionsOpen}
            aria-label="Toggle cue and optimization options"
            className={`flex sm:hidden flex-col items-center justify-center gap-0.5 px-1 py-1.5 min-h-[44px] rounded-xl text-[10px] font-semibold border shadow-xs transition-all active:scale-[0.98] whitespace-nowrap disabled:opacity-50 ${
              isOptionsOpen
                ? 'bg-[var(--studio-accent-soft)] border-[var(--studio-accent)]/50 text-[var(--studio-accent-text)]'
                : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>Options</span>
          </button>
        </div>

        {/* Desktop right-aligned Options Disclosure */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsOptionsOpen((prev) => {
                const next = !prev;
                if (next) setIsPaletteOpen(false);
                return next;
              });
            }}
            disabled={disabled}
            aria-expanded={isOptionsOpen}
            aria-label="Toggle cue and optimization options"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold border shadow-xs transition-all active:scale-[0.98] whitespace-nowrap disabled:opacity-50 ${
              isOptionsOpen
                ? 'bg-[var(--studio-accent-soft)] border-[var(--studio-accent)]/50 text-[var(--studio-accent-text)]'
                : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Options</span>
            <span className="hidden xl:inline font-mono text-[11px] font-medium text-[var(--studio-ink-muted)] pl-1 border-l border-[var(--studio-rule)]">
              {contractLabel} · {densityLabel} · {pitchLabel}
            </span>
          </button>
        </div>
      </div>

      {/* Structured 3-Column Options Drawer */}
      {isOptionsOpen && (
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] text-xs max-h-[38dvh] md:max-h-none overflow-y-auto custom-scrollbar"
          aria-label="Script optimization and cue settings"
        >
          {/* Group 1: Optimize VO */}
          <div className="space-y-2">
            <div>
              <p className="font-semibold text-[var(--studio-ink)]">Optimize VO Rules</p>
              <p className="text-[11px] text-[var(--studio-ink-muted)]">Tag mode &amp; pronunciation cleanup</p>
            </div>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--studio-well)] border border-[var(--studio-rule)]">
              <button
                type="button"
                disabled={disabled || isOptimizing}
                onClick={() => onOptimizeTagModeChange('flexible')}
                className={`px-2 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                  optimizeTagMode === 'flexible'
                    ? 'bg-[var(--studio-accent)] text-white shadow-xs'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                Flexible
              </button>
              <button
                type="button"
                disabled={disabled || isOptimizing}
                onClick={() => onOptimizeTagModeChange('six-tag')}
                className={`px-2 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                  optimizeTagMode === 'six-tag'
                    ? 'bg-[var(--studio-accent)] text-white shadow-xs'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                Strict 6-Tag
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-1.5 text-[var(--studio-ink)] font-medium cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={optimizeUseIpa}
                  onChange={(e) => onOptimizeUseIpaChange(e.target.checked)}
                  className="rounded border-[var(--studio-btn-border)] accent-[var(--studio-accent)]"
                />
                <span>Selective /IPA/</span>
              </label>
              <select
                value={optimizeNumberLanguage}
                onChange={(e) => onOptimizeNumberLanguageChange(e.target.value as ScriptNumberLanguage)}
                aria-label="Spoken number style"
                className="px-2 py-1 rounded-lg border border-[var(--studio-btn-border)] bg-[var(--studio-btn)] text-[11px] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35"
              >
                <option value="english">English numbers</option>
                <option value="natural">Natural numbers</option>
              </select>
            </div>
          </div>

          {/* Group 2: Cue Density */}
          <div className="space-y-2 md:border-l md:border-[var(--studio-rule)] md:pl-3">
            <div>
              <p className="font-semibold text-[var(--studio-ink)]">Cue Density</p>
              <p className="text-[11px] text-[var(--studio-ink-muted)]">How often Auto Cues adds marks</p>
            </div>
            <div
              className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--studio-well)] border border-[var(--studio-rule)]"
              role="radiogroup"
              aria-label="Emotion cue intensity"
            >
              {INTENSITY_OPTIONS.map((opt) => {
                const selected = intensity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={disabled || isTagging || isOptimizing}
                    onClick={() => onIntensityChange(opt.value)}
                    className={`px-2 py-1.5 rounded-md font-semibold transition-all whitespace-nowrap disabled:opacity-50 ${
                      selected
                        ? 'bg-[var(--studio-accent)] text-white shadow-xs'
                        : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {tagCount > 0 && (
              <button
                type="button"
                onClick={onStripTags}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[11px] font-semibold text-[var(--studio-tally)] hover:bg-[var(--studio-tally)]/10 hover:border-[var(--studio-tally)]/40 transition-colors"
              >
                <Eraser className="w-3 h-3" />
                <span>Strip all {tagCount} cues</span>
              </button>
            )}
          </div>

          {/* Group 3: Pitch Expression */}
          <div className="space-y-2 md:border-l md:border-[var(--studio-rule)] md:pl-3">
            <div>
              <p className="font-semibold text-[var(--studio-ink)]">Pitch Expression</p>
              <p className="text-[11px] text-[var(--studio-ink-muted)]">Strength of vocal pitch swings</p>
            </div>
            <div
              className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--studio-well)] border border-[var(--studio-rule)]"
              role="radiogroup"
              aria-label="Pitch expression level"
            >
              {PITCH_OPTIONS.map((opt) => {
                const selected = pitchExpression === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={disabled}
                    title={opt.hint}
                    onClick={() => onPitchExpressionChange(opt.value)}
                    className={`px-2 py-1.5 rounded-md font-semibold transition-all whitespace-nowrap disabled:opacity-50 ${
                      selected
                        ? 'bg-[var(--studio-accent)] text-white shadow-xs'
                        : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[var(--studio-ink-muted)] leading-snug">
              {PITCH_OPTIONS.find((o) => o.value === pitchExpression)?.hint}
            </p>
          </div>
        </div>
      )}

      {/* Director feedback line */}
      {directorNote && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] text-xs">
          <div className="text-[var(--studio-ink)] min-w-0 flex-1">
            <span className="font-semibold text-[var(--studio-accent-text)]">
              {activeCharacterLabel}
            </span>
            <span aria-hidden="true" className="mx-1.5 text-[var(--studio-ink-muted)]">
              ·
            </span>
            <span>{directorNote}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onUndoDirector && (
              <button
                type="button"
                onClick={onUndoDirector}
                className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent-soft)] whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismissNote}
              aria-label="Dismiss emotion director note"
              className="p-1.5 min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-well)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Searchable 600+ Cue Library Drawer */}
      {isPaletteOpen && (
        <div className="pt-3 mt-1 border-t border-[var(--studio-rule)] space-y-2.5 rounded-xl bg-[var(--studio-paper)] p-3 border max-h-[42dvh] sm:max-h-none overflow-y-auto custom-scrollbar">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--studio-ink-muted)] pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${allTags.length} cues (e.g. whisper, noir, laugh, pause)...`}
                aria-label="Search emotion tags"
                className="w-full pl-8 pr-3 py-1.5 min-h-[38px] rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)] text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
              {filteredTags.length} shown · click to insert
            </span>
          </div>

          {newScriptTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--studio-ink-muted)] mr-1">
                New in script:
              </span>
              {newScriptTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSaveCustomTag(tag, 'Saved from script')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] rounded-lg border border-[var(--studio-accent)]/40 text-xs font-mono text-[var(--studio-accent-text)] bg-[var(--studio-accent-soft)] hover:bg-[var(--studio-accent)]/20 transition-colors"
                  title={`Save [${tag}] to My Tags library`}
                >
                  <BookmarkPlus className="w-3 h-3" />
                  <span>[{tag}]</span>
                </button>
              ))}
            </div>
          )}

          {!searchQuery.trim() && (
            <div
              role="tablist"
              aria-label="Emotion tag categories"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible pb-0.5"
            >
              {(['All', ...ALL_EMOTION_TAG_TABS] as TabFilter[]).map((tab) => {
                const selected = activeTab === tab;
                const count = categoryCounts[tab] ?? 0;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[var(--studio-accent)] text-white'
                        : 'bg-[var(--studio-well)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-[var(--studio-rule)]'
                    }`}
                  >
                    <span>{tab}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        selected ? 'text-white/85' : 'text-[var(--studio-ink-muted)]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div
            className="flex flex-wrap gap-1.5 max-h-36 sm:max-h-44 overflow-y-auto custom-scrollbar pr-1 py-0.5"
            role="group"
            aria-label={searchQuery.trim() ? 'Search results' : `${activeTab} tags`}
          >
            {filteredTags.length === 0 ? (
              <p className="text-xs text-[var(--studio-ink-muted)] py-3">
                {activeTab === 'My Tags' && !searchQuery.trim()
                  ? 'No saved custom cues yet. Type any cue below to insert and save it.'
                  : 'No matching cues found. Type it below to insert and save it to My Tags.'}
              </p>
            ) : (
              filteredTags.map((item) => (
                <div key={`${item.category}-${item.tag}`} className="inline-flex items-center">
                  <button
                    type="button"
                    disabled={disabled}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onInsertTag(`[${item.tag}]`)}
                    title={`${item.category} · ${item.hint}`}
                    className={`px-2.5 py-1 min-h-[30px] border text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                      item.isCustom ? 'rounded-l-lg border-r-0' : 'rounded-lg'
                    } ${KIND_BUTTON_STYLES[item.kind]}`}
                  >
                    [{item.tag}]
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTag(item.tag)}
                      title={`Delete [${item.tag}] from My Tags`}
                      aria-label={`Delete custom tag ${item.tag}`}
                      className={`px-1.5 py-1 min-h-[30px] rounded-r-lg border text-xs transition-colors flex items-center ${KIND_BUTTON_STYLES[item.kind]} hover:text-[var(--studio-tally)]`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleCustomSubmit}
            className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-[var(--studio-rule)]"
          >
            <input
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              placeholder="New cue (e.g. hushed awe, heavy accent)..."
              aria-label="Custom emotion tag"
              maxLength={46}
              className="flex-1 min-w-[180px] px-3 py-1.5 min-h-[38px] rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)] text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--studio-ink-muted)] cursor-pointer whitespace-nowrap select-none">
              <input
                type="checkbox"
                checked={saveToLibrary}
                onChange={(e) => setSaveToLibrary(e.target.checked)}
                className="rounded border-[var(--studio-btn-border)] accent-[var(--studio-accent)]"
              />
              <span>Save to My Tags</span>
            </label>
            <button
              type="submit"
              disabled={disabled || !customTagInput.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-xl text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white shadow-xs transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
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
