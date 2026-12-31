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
  tag: string; // normalized lowercase without brackets
  hint: string;
}

interface EmotionToolbarProps {
  intensity: EmotionIntensity;
  onIntensityChange: (intensity: EmotionIntensity) => void;
  onAutoTag: () => void;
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
  // Script Optimization props
  onOptimizeScript: () => void;
  isOptimizing: boolean;
  optimizeTagMode: ScriptOptimizeTagMode;
  onOptimizeTagModeChange: (mode: ScriptOptimizeTagMode) => void;
  optimizeUseIpa: boolean;
  onOptimizeUseIpaChange: (use: boolean) => void;
  optimizeNumberLanguage: ScriptNumberLanguage;
  onOptimizeNumberLanguageChange: (lang: ScriptNumberLanguage) => void;
  // Pitch Expression control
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
    'bg-indigo-50/80 text-indigo-800 border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/70 dark:hover:bg-indigo-900/60 dark:hover:border-indigo-600',
  delivery:
    'bg-sky-50/80 text-sky-900 border-sky-200 hover:bg-sky-100 hover:border-sky-300 dark:bg-cyan-950/50 dark:text-cyan-200 dark:border-cyan-800/70 dark:hover:bg-cyan-900/60 dark:hover:border-cyan-600',
  pause:
    'bg-amber-50/80 text-amber-900 border-amber-200 hover:bg-amber-100 hover:border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70 dark:hover:bg-amber-900/60 dark:hover:border-amber-600',
  reaction:
    'bg-emerald-50/80 text-emerald-900 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/70 dark:hover:bg-emerald-900/60 dark:hover:border-emerald-600',
};

type TabFilter = 'All' | EmotionTagCategory;

const EmotionToolbar: React.FC<EmotionToolbarProps> = ({
  intensity,
  onIntensityChange,
  onAutoTag,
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
  const [isOptSettingsOpen, setIsOptSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabFilter>('Emotions');
  const [searchQuery, setSearchQuery] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(true);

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

  // Detect any brand-new [tags] currently typed/AI-inserted in the script that aren't in the library yet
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
      className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#090D16]/80 px-4 sm:px-5 py-2.5 space-y-2.5"
      aria-label="Emotion Direction Controls"
    >
      {/* Main control strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex items-center rounded-lg overflow-hidden border border-slate-900 dark:border-slate-200/20 shrink-0">
            <button
              type="button"
              onClick={onOptimizeScript}
              disabled={disabled || isOptimizing || isTagging || !hasText}
              title="Optimize Hindi–Hinglish script: Devanagari Hindi + Latin English + selective /IPA/ + exact 6 delivery tags (or flexible mode)"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isOptimizing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Optimizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Optimize VO</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsOptSettingsOpen((prev) => !prev)}
              disabled={disabled || isOptimizing}
              aria-expanded={isOptSettingsOpen}
              aria-label="Script optimization options"
              title="Optimization options (6-Tag contract, /IPA/, number style)"
              className={`inline-flex items-center justify-center px-2 py-2 min-h-[38px] border-l border-slate-700 dark:border-slate-300 transition-colors disabled:opacity-50 ${
                isOptSettingsOpen
                  ? 'bg-slate-700 text-white dark:bg-slate-300 dark:text-slate-950'
                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAutoTag}
            disabled={disabled || isTagging || isOptimizing || !hasText}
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
                  disabled={disabled || isTagging || isOptimizing}
                  onClick={() => onIntensityChange(opt.value)}
                  className={`px-2 py-1.5 min-h-[32px] rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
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
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
              {allTags.length}
            </span>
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

      {/* Pitch & Vocal Expression strip (makes emotions like crying, anger, panic genuinely shift pitch) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            Pitch Expression:
          </span>
          <div
            role="radiogroup"
            aria-label="Pitch expression level"
            className="inline-flex items-center rounded-lg p-0.5 bg-slate-200/75 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800"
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
                  className={`px-2.5 py-1 min-h-[28px] rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${
                    selected
                      ? 'bg-blue-700 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <span className="text-[11px] text-slate-600 dark:text-slate-400">
          {pitchExpression === 'dramatic'
            ? 'Full pitch, crack & breath immersion'
            : pitchExpression === 'expressive'
            ? 'Strong emotion-matched pitch shifts'
            : 'Subtle true-to-voice pitch range'}
        </span>
      </div>

      {/* Expandable Script Optimizer Settings */}
      {isOptSettingsOpen && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] px-3 py-2 text-[11px]"
          aria-label="Script optimization configuration"
        >
          <div className="inline-flex items-center gap-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Tags:</span>
            <div className="inline-flex rounded-md p-0.5 bg-slate-100 dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onOptimizeTagModeChange('six-tag')}
                className={`px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                  optimizeTagMode === 'six-tag'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                Strict 6-Tag
              </button>
              <button
                type="button"
                onClick={() => onOptimizeTagModeChange('flexible')}
                className={`px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                  optimizeTagMode === 'flexible'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                Flexible
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={optimizeUseIpa}
              onChange={(e) => onOptimizeUseIpaChange(e.target.checked)}
              className="rounded border-slate-300 text-blue-700 dark:text-cyan-500 focus:ring-blue-600 dark:focus:ring-cyan-400"
            />
            <span>Selective /IPA/</span>
          </label>

          <div className="inline-flex items-center gap-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Numbers:</span>
            <select
              value={optimizeNumberLanguage}
              onChange={(e) => onOptimizeNumberLanguageChange(e.target.value as ScriptNumberLanguage)}
              aria-label="Spoken number style"
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D121C] text-[11px] font-medium text-slate-800 dark:text-slate-200"
            >
              <option value="english">English words (4K, 1.5 lakh+)</option>
              <option value="natural">Natural context</option>
            </select>
          </div>
        </div>
      )}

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

      {/* Searchable 600+ Tag Library Palette */}
      {isPaletteOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] p-3 space-y-2.5">
          {/* Search + count header */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${allTags.length} tags (e.g. whisper, noir, laugh, hype)...`}
                aria-label="Search emotion tags"
                className="w-full pl-8 pr-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D121C] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-cyan-400/30 focus:border-blue-600 dark:focus:border-cyan-400"
              />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
              {filteredTags.length} shown · click to insert
            </span>
          </div>

          {/* Newly detected tags in script that aren't saved yet */}
          {newScriptTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mr-1">
                New in script:
              </span>
              {newScriptTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSaveCustomTag(tag, 'Saved from script')}
                  className="inline-flex items-center gap-1 px-2 py-1 min-h-[28px] rounded-md border border-blue-300 dark:border-cyan-700/70 bg-blue-50 dark:bg-cyan-950/50 text-[11px] font-mono text-blue-800 dark:text-cyan-200 hover:bg-blue-100 dark:hover:bg-cyan-900/60 transition-colors"
                  title={`Save [${tag}] to My Tags library`}
                >
                  <BookmarkPlus className="w-3 h-3" />
                  <span>[{tag}]</span>
                </button>
              ))}
            </div>
          )}

          {/* Category Tabs */}
          {!searchQuery.trim() && (
            <div
              role="tablist"
              aria-label="Emotion tag categories"
              className="flex flex-wrap items-center gap-1"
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
                    className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{tab}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        selected ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Scrollable Tag Grid */}
          <div
            className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-1 py-0.5"
            role="group"
            aria-label={searchQuery.trim() ? 'Search results' : `${activeTab} tags`}
          >
            {filteredTags.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 py-3 px-1">
                {activeTab === 'My Tags' && !searchQuery.trim()
                  ? 'No saved custom tags yet. Add one below (or type any [tag] in your script) to grow your library.'
                  : 'No matching tags found. Type it below to insert and save it to My Tags.'}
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
                    className={`px-2 py-1 min-h-[30px] border text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                      item.isCustom ? 'rounded-l-md border-r-0' : 'rounded-md'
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
                      className={`px-1.5 py-1 min-h-[30px] rounded-r-md border text-[11px] transition-colors flex items-center ${KIND_BUTTON_STYLES[item.kind]} hover:text-red-700 dark:hover:text-red-300`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Add & Save Custom Tag form */}
          <form
            onSubmit={handleCustomSubmit}
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <input
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              placeholder="New tag (e.g. hushed awe, heavy accent)..."
              aria-label="Custom emotion tag"
              maxLength={46}
              className="flex-1 min-w-[180px] px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D121C] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-cyan-400/30 focus:border-blue-600 dark:focus:border-cyan-400"
            />
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap select-none">
              <input
                type="checkbox"
                checked={saveToLibrary}
                onChange={(e) => setSaveToLibrary(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 dark:text-cyan-500 focus:ring-blue-600 dark:focus:ring-cyan-400"
              />
              <span>Save to My Tags</span>
            </label>
            <button
              type="submit"
              disabled={disabled || !customTagInput.trim()}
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
