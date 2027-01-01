import React, { useEffect, useMemo, useState } from 'react';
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
  desktopLeadingSlot?: React.ReactNode;
  desktopTrailingSlot?: React.ReactNode;
  closeDrawersSignal?: number;
  onDrawerOpen?: () => void;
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
  desktopLeadingSlot,
  desktopTrailingSlot,
  closeDrawersSignal = 0,
  onDrawerOpen,
}) => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabFilter>('Emotions');
  const [searchQuery, setSearchQuery] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(true);

  useEffect(() => {
    if (closeDrawersSignal > 0) {
      setIsPaletteOpen(false);
      setIsOptionsOpen(false);
    }
  }, [closeDrawersSignal]);

  useEffect(() => {
    if (!isPaletteOpen && !isOptionsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPaletteOpen(false);
        setIsOptionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaletteOpen, isOptionsOpen]);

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

  const renderOptionsContent = () => (
    <div
      className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-3 text-xs"
      aria-label="Script optimization and cue settings"
    >
      {/* Group 1: Optimize VO */}
      <div className="space-y-2">
        <div>
          <p className="font-semibold text-[var(--studio-ink)]">Optimize VO Rules</p>
          <p className="text-[11px] text-[var(--studio-ink-muted)]">Tag mode &amp; pronunciation cleanup</p>
        </div>
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)]">
          <button
            type="button"
            disabled={disabled || isOptimizing}
            onClick={() => onOptimizeTagModeChange('flexible')}
            className={`px-2 py-2 sm:py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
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
            className={`px-2 py-2 sm:py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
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
            className="px-2.5 py-1.5 rounded-lg border border-[var(--studio-btn-border)] bg-[var(--studio-btn)] text-[11px] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35"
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
          className="grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)]"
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
                className={`px-2 py-2 sm:py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap disabled:opacity-50 ${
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[11px] font-semibold text-[var(--studio-tally)] hover:bg-[var(--studio-tally)]/10 hover:border-[var(--studio-tally)]/40 transition-colors"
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
          className="grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)]"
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
                className={`px-2 py-2 sm:py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap disabled:opacity-50 ${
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
  );

  const renderPaletteContent = (isMobileSheet: boolean) => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--studio-ink-muted)] pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${allTags.length} cues (whisper, laugh, pause)...`}
            aria-label="Search emotion tags"
            className="w-full pl-8 pr-3 py-1.5 min-h-[38px] rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)] text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
          />
        </div>
        <span className="text-[11px] font-mono tabular-nums text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
          {filteredTags.length} shown · tap to insert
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
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-[var(--studio-accent)] text-white'
                    : 'bg-[var(--studio-well)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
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
        className={`flex flex-wrap gap-1.5 overflow-y-auto custom-scrollbar pr-1 py-0.5 ${
          isMobileSheet ? 'max-h-[42dvh]' : 'max-h-44'
        }`}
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
                onClick={() => {
                  onInsertTag(`[${item.tag}]`);
                  if (isMobileSheet) setIsPaletteOpen(false);
                }}
                title={`${item.category} · ${item.hint}`}
                className={`px-2.5 py-1.5 min-h-[34px] sm:min-h-[30px] border text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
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
                  className={`px-1.5 py-1.5 min-h-[34px] sm:min-h-[30px] rounded-r-lg border text-xs transition-colors flex items-center ${KIND_BUTTON_STYLES[item.kind]} hover:text-[var(--studio-tally)]`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          handleCustomSubmit(e);
          if (isMobileSheet) setIsPaletteOpen(false);
        }}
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
  );

  return (
    <div
      className="border-b border-[var(--studio-rule)] bg-[var(--studio-paper)] px-2.5 sm:px-4 lg:px-5 py-1.5 sm:py-2 space-y-2 shrink-0"
      aria-label="Emotion Direction Controls"
    >
      {/* Primary Workflow Bar: crisp 1-row app toolbar on mobile, single unified calm bar on desktop */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0">
        <div
          className={`grid ${
            tagCount > 0 ? 'grid-cols-5' : 'grid-cols-4'
          } sm:flex sm:items-center gap-1 sm:gap-1 min-w-0 flex-1`}
        >
          {desktopLeadingSlot && (
            <div className="hidden lg:flex items-center gap-1.5 shrink-0 pr-2 mr-1 border-r border-[var(--studio-rule)]">
              {desktopLeadingSlot}
            </div>
          )}

          <button
            type="button"
            onClick={isOptimizing && onCancelOptimize ? onCancelOptimize : onOptimizeScript}
            disabled={disabled || isTagging || (!hasText && !isOptimizing)}
            title={
              isOptimizing
                ? 'Cancel script optimization'
                : 'Clean and prepare your script for TTS (Hindi/Hinglish, selective /IPA/, and natural delivery cues)'
            }
            className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-[32px] rounded-xl lg:rounded-lg text-[10px] sm:text-xs font-semibold bg-[var(--studio-accent)] lg:bg-[var(--studio-accent-soft)] hover:bg-[var(--studio-accent-hover)] lg:hover:bg-[var(--studio-accent)]/15 text-[var(--studio-accent-ink)] lg:text-[var(--studio-accent-text)] shadow-xs lg:shadow-none transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap sm:shrink-0"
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
            className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-[32px] rounded-xl lg:rounded-lg text-[10px] sm:text-xs font-semibold lg:font-medium bg-[var(--studio-btn)] lg:bg-transparent border border-[var(--studio-accent)]/45 lg:border-transparent text-[var(--studio-accent-text)] lg:text-[var(--studio-ink)] hover:bg-[var(--studio-accent-soft)] lg:hover:bg-[var(--studio-well)] shadow-xs lg:shadow-none transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap sm:shrink-0"
          >
            {isTagging ? (
              <>
                <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin shrink-0" />
                <span className="sm:hidden">{onCancelAutoTag ? 'Stop' : 'Wait'}</span>
                <span className="hidden sm:inline">{onCancelAutoTag ? 'Cancel' : 'Directing...'}</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0 lg:text-[var(--studio-ink-muted)]" />
                <span className="sm:hidden">{tagCount > 0 ? 'Re-tag' : 'Auto Cues'}</span>
                <span className="hidden sm:inline">{tagCount > 0 ? 'Re-tag' : 'Auto Cues'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPaletteOpen((prev) => {
                const next = !prev;
                if (next) {
                  setIsOptionsOpen(false);
                  onDrawerOpen?.();
                }
                return next;
              });
            }}
            disabled={disabled}
            aria-expanded={isPaletteOpen}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-[32px] rounded-xl lg:rounded-lg text-[10px] sm:text-xs font-semibold lg:font-medium border lg:border-transparent shadow-xs lg:shadow-none transition-all active:scale-[0.98] whitespace-nowrap sm:shrink-0 disabled:opacity-50 ${
              isPaletteOpen
                ? 'bg-[var(--studio-accent)] lg:bg-[var(--studio-accent-soft)] border-[var(--studio-accent)] lg:border-transparent text-white lg:text-[var(--studio-accent-text)]'
                : 'bg-[var(--studio-btn)] lg:bg-transparent border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] lg:hover:bg-[var(--studio-well)]'
            }`}
          >
            <Tag className={`w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0 ${isPaletteOpen ? '' : 'lg:text-[var(--studio-ink-muted)]'}`} />
            <span className="sm:hidden">Cue</span>
            <span className="hidden sm:inline">Insert Cue</span>
          </button>

          {tagCount > 0 && (
            <button
              type="button"
              onClick={onToggleTagView}
              disabled={disabled}
              className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-[32px] rounded-xl lg:rounded-lg text-[10px] sm:text-xs font-semibold lg:font-medium border lg:border-transparent shadow-xs lg:shadow-none transition-all active:scale-[0.98] whitespace-nowrap sm:shrink-0 disabled:opacity-50 ${
                isTagView
                  ? 'bg-[var(--studio-accent)] lg:bg-[var(--studio-accent-soft)] text-white lg:text-[var(--studio-accent-text)] border-[var(--studio-accent)] lg:border-transparent'
                  : 'bg-[var(--studio-btn)] lg:bg-transparent border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] lg:hover:bg-[var(--studio-well)]'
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
                  <span className="hidden sm:inline">Cues ({tagCount})</span>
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

        {/* Desktop right-aligned Quiet Utility Controls */}
        <div className="hidden sm:flex items-center gap-1 shrink-0">
          {desktopTrailingSlot}
          <button
            type="button"
            onClick={() => {
              setIsOptionsOpen((prev) => {
                const next = !prev;
                if (next) {
                  setIsPaletteOpen(false);
                  onDrawerOpen?.();
                }
                return next;
              });
            }}
            disabled={disabled}
            aria-expanded={isOptionsOpen}
            aria-label="Toggle cue and optimization options"
            title={`Options: ${optimizeTagMode === 'flexible' ? 'Flexible' : '6-Tag'} · ${intensity} · ${pitchExpression} pitch`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs font-medium transition-all active:scale-[0.98] whitespace-nowrap disabled:opacity-50 ${
              isOptionsOpen
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-well)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Options</span>
          </button>
        </div>
      </div>

      {/* Desktop Inline Options Drawer */}
      {isOptionsOpen && (
        <div className="hidden sm:block p-3.5 rounded-xl bg-[var(--studio-well)]/60">
          {renderOptionsContent()}
        </div>
      )}

      {/* Mobile Native Bottom Sheet for Options */}
      {isOptionsOpen && (
        <div
          className="fixed inset-0 z-50 sm:hidden flex items-end bg-black/55 backdrop-blur-xs"
          onClick={() => setIsOptionsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Director Options"
        >
          <div
            className="w-full max-h-[82dvh] flex flex-col bg-[var(--studio-paper)] rounded-t-3xl border-t border-[var(--studio-rule)] shadow-2xl overflow-hidden safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-[var(--studio-btn-border)]" />
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-[var(--studio-rule)] shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--studio-accent-text)]" />
                <h2 className="text-sm font-semibold text-[var(--studio-ink)]">Cue &amp; VO Options</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOptionsOpen(false)}
                aria-label="Close options"
                className="w-9 h-9 rounded-xl bg-[var(--studio-well)] flex items-center justify-center text-[var(--studio-ink-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
              {renderOptionsContent()}
            </div>
            <div className="px-4 pt-2.5 pb-3 border-t border-[var(--studio-rule)] shrink-0">
              <button
                type="button"
                onClick={() => setIsOptionsOpen(false)}
                className="w-full min-h-[42px] rounded-xl bg-[var(--studio-accent)] text-white text-sm font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slim Director feedback line */}
      {directorNote && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--studio-accent-soft)] text-xs">
          <div className="text-[var(--studio-ink)] min-w-0 flex-1 truncate">
            <span className="font-semibold text-[var(--studio-accent-text)]">
              {activeCharacterLabel}
            </span>
            <span aria-hidden="true" className="mx-1.5 text-[var(--studio-ink-muted)]">·</span>
            <span>{directorNote}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onUndoDirector && (
              <button
                type="button"
                onClick={onUndoDirector}
                className="inline-flex items-center gap-1 px-2 py-1 min-h-[28px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-accent-text)] whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismissNote}
              aria-label="Dismiss emotion director note"
              className="p-1 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Desktop Inline Cue Library Drawer */}
      {isPaletteOpen && (
        <div className="hidden sm:block rounded-xl bg-[var(--studio-well)]/60 p-3.5">
          {renderPaletteContent(false)}
        </div>
      )}

      {/* Mobile Native Bottom Sheet for Cue Library */}
      {isPaletteOpen && (
        <div
          className="fixed inset-0 z-50 sm:hidden flex items-end bg-black/55 backdrop-blur-xs"
          onClick={() => setIsPaletteOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Insert Cue Library"
        >
          <div
            className="w-full max-h-[85dvh] flex flex-col bg-[var(--studio-paper)] rounded-t-3xl border-t border-[var(--studio-rule)] shadow-2xl overflow-hidden safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-[var(--studio-btn-border)]" />
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-[var(--studio-rule)] shrink-0">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[var(--studio-accent-text)]" />
                <h2 className="text-sm font-semibold text-[var(--studio-ink)]">Insert Performance Cue</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPaletteOpen(false)}
                aria-label="Close cue library"
                className="w-9 h-9 rounded-xl bg-[var(--studio-well)] flex items-center justify-center text-[var(--studio-ink-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
              {renderPaletteContent(true)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmotionToolbar;
