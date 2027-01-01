import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ChevronDown,
  Check,
  Search,
  X,
  RotateCcw,
  BookmarkPlus,
  Pencil,
  Trash2,
  AlertCircle,
  Sparkles,
  Megaphone,
  Clapperboard,
  BookOpen,
  Bot,
  Music,
  Bookmark,
  LayoutGrid,
} from 'lucide-react';
import { PresetCategory, PresetOption } from '../types';

export interface SaveUserPromptInput {
  id?: string;
  label: string;
  tooltip: string;
  prompt: string;
}

interface StylePresetsProps {
  categories: PresetCategory[];
  presets: PresetOption[];
  userPresets: PresetOption[];
  selectedInstruction: string;
  onSelect: (prompt: string) => void;
  onSaveUserPreset: (input: SaveUserPromptInput) => void;
  onDeleteUserPreset: (id: string) => void;
  disabled?: boolean;
}

const CATEGORY_ICON: Record<PresetCategory, React.ComponentType<{ className?: string }>> = {
  Essentials: Sparkles,
  'Ads & Creators': Megaphone,
  'Cinema & Drama': Clapperboard,
  'Books & Docs': BookOpen,
  'Robots & Calm': Bot,
  'Poetry & Music': Music,
  'User Prompts': Bookmark,
};

const StylePresets: React.FC<StylePresetsProps> = ({
  categories,
  presets,
  userPresets,
  selectedInstruction,
  onSelect,
  onSaveUserPreset,
  onDeleteUserPreset,
  disabled,
}) => {
  const allPresets = useMemo(
    () => [...presets, ...userPresets],
    [presets, userPresets]
  );

  const activePreset = useMemo(
    () => allPresets.find((p) => p.prompt.trim() === selectedInstruction.trim()) || null,
    [allPresets, selectedInstruction]
  );

  const [activeCategory, setActiveCategory] = useState<PresetCategory>(
    () => activePreset?.category || categories[0]
  );
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryCategory, setLibraryCategory] = useState<'all' | PresetCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftTooltip, setDraftTooltip] = useState('');
  const [draftPrompt, setDraftPrompt] = useState('');
  const [saveError, setSaveError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = window.setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmDeleteId]);

  useEffect(() => {
    if (activePreset) {
      setActiveCategory(activePreset.category);
    }
  }, [activePreset]);

  useEffect(() => {
    if (!isLibraryOpen || isSaveModalOpen) return;
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLibraryOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLibraryOpen, isSaveModalOpen]);

  useEffect(() => {
    if (!isSaveModalOpen) return;
    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 30);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSaveModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSaveModalOpen]);

  const openCreatePromptModal = () => {
    setEditingId(undefined);
    setDraftLabel('');
    setDraftTooltip('');
    setDraftPrompt(selectedInstruction);
    setSaveError('');
    setIsSaveModalOpen(true);
  };

  const openEditPromptModal = (preset: PresetOption) => {
    setEditingId(preset.id);
    setDraftLabel(preset.label);
    setDraftTooltip(preset.tooltip === 'Custom saved prompt' ? '' : preset.tooltip);
    setDraftPrompt(preset.prompt);
    setSaveError('');
    setIsSaveModalOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = draftLabel.trim();
    const cleanPrompt = draftPrompt.trim();
    if (!cleanLabel) {
      setSaveError('Please enter a name for this prompt.');
      return;
    }
    if (!cleanPrompt) {
      setSaveError('Please enter the style direction prompt text.');
      return;
    }
    onSaveUserPreset({
      id: editingId,
      label: cleanLabel,
      tooltip: draftTooltip.trim() || 'Custom saved prompt',
      prompt: cleanPrompt,
    });
    setActiveCategory('User Prompts');
    setIsSaveModalOpen(false);
    setSaveError('');
  };

  const handleDeleteClick = (id: string) => {
    if (confirmDeleteId === id) {
      onDeleteUserPreset(id);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(id);
    }
  };

  const visiblePresets = useMemo(
    () => allPresets.filter((p) => p.category === activeCategory),
    [allPresets, activeCategory]
  );

  const filteredLibraryGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const targetCategories =
      libraryCategory === 'all' ? categories : categories.filter((c) => c === libraryCategory);

    return targetCategories
      .map((cat) => {
        const items = allPresets.filter((p) => {
          if (p.category !== cat) return false;
          if (!q) return true;
          return (
            p.label.toLowerCase().includes(q) ||
            (p.subtitle || '').toLowerCase().includes(q) ||
            p.tooltip.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.prompt.toLowerCase().includes(q)
          );
        });
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categories, allPresets, libraryCategory, searchQuery]);

  const totalMatches = useMemo(
    () => filteredLibraryGroups.reduce((acc, g) => acc + g.items.length, 0),
    [filteredLibraryGroups]
  );

  const hasCustom = selectedInstruction.trim().length > 0;
  const ActiveCategoryIcon = CATEGORY_ICON[activeCategory] || Sparkles;

  const handleSelectFromLibrary = (preset: PresetOption) => {
    setActiveCategory(preset.category);
    onSelect(preset.prompt);
    setIsLibraryOpen(false);
  };

  return (
    <div className="space-y-0" aria-label="Quick Voice Styles">
      {/* Unified Framed Category + Preset Container so ownership is unmistakable */}
      <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)] overflow-hidden">
        {/* Category Segmented Bar */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 px-3 py-2 border-b border-[var(--studio-rule)] bg-[var(--studio-paper)]/60">
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:custom-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0 py-0.5 max-w-full min-w-0"
            role="tablist"
            aria-label="Voice style categories"
          >
            {categories.map((cat) => {
              const Icon = CATEGORY_ICON[cat] || Sparkles;
              const isTabActive = activeCategory === cat;
              const count = allPresets.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isTabActive}
                  onClick={() => {
                    setActiveCategory(cat);
                    setConfirmDeleteId(null);
                  }}
                  disabled={disabled}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] sm:min-h-[34px] rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] disabled:opacity-50 ${
                    isTabActive
                      ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] shadow-xs border border-transparent'
                      : 'bg-[var(--studio-btn)] text-[var(--studio-ink-muted)] border border-[var(--studio-rule)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-btn-border)] hover:bg-[var(--studio-btn-hover)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{cat}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-md ${
                      isTabActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--studio-well)] text-[var(--studio-ink-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
            <button
              type="button"
              disabled={disabled}
              onClick={openCreatePromptModal}
              title="Save current direction or create a custom prompt under User Prompts"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent-soft)] hover:border-[var(--studio-accent)]/50 shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save Prompt</span>
            </button>

            <button
              type="button"
              disabled={disabled}
              aria-haspopup="dialog"
              aria-expanded={isLibraryOpen}
              onClick={() => {
                setLibraryCategory('all');
                setSearchQuery('');
                setConfirmDeleteId(null);
                setIsLibraryOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              <span>All Styles ({allPresets.length})</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
            </button>

            {hasCustom && (
              <button
                type="button"
                onClick={() => onSelect('')}
                disabled={disabled}
                title="Clear style direction"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:border-[var(--studio-tally)]/40 hover:bg-[var(--studio-tally)]/5 shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Presets Body — clearly owned by active category */}
        <div className="p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="inline-flex items-center gap-1.5 text-xs text-[var(--studio-ink-muted)]">
              <ActiveCategoryIcon className="w-3.5 h-3.5 text-[var(--studio-accent-text)]" />
              <span>
                Profiles in{' '}
                <strong className="font-semibold text-[var(--studio-ink)]">{activeCategory}</strong>
              </span>
              <span className="font-mono tabular-nums">({visiblePresets.length})</span>
            </div>

            {activePreset && (
              <div className="inline-flex items-center gap-1.5 text-xs text-[var(--studio-ink-muted)]">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--studio-accent)]" aria-hidden="true" />
                <span>Active:</span>
                <span className="font-semibold text-[var(--studio-ink)]">{activePreset.label}</span>
                <span className="hidden sm:inline">· {activePreset.tooltip}</span>
              </div>
            )}
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={`${activeCategory} style presets`}
          >
            {activeCategory === 'User Prompts' && visiblePresets.length === 0 ? (
              <div className="flex flex-wrap items-center gap-3 py-1.5 px-1 text-xs text-[var(--studio-ink-muted)]">
                <span>No saved prompts yet. Save your current direction to reuse anytime.</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={openCreatePromptModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>New Prompt</span>
                </button>
              </div>
            ) : (
              visiblePresets.map((preset) => {
                const isActive = selectedInstruction.trim() === preset.prompt.trim();
                const tooltipText = preset.subtitle
                  ? `${preset.subtitle} — ${preset.tooltip}`
                  : preset.tooltip;
                const key = preset.id || `${preset.category}-${preset.label}`;

                if (preset.isUser && preset.id) {
                  const isConfirming = confirmDeleteId === preset.id;
                  return (
                    <div
                      key={key}
                      className={`inline-flex items-stretch rounded-lg border shadow-xs overflow-hidden transition-all ${
                        isActive
                          ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isActive}
                        title={tooltipText}
                        onClick={() => onSelect(preset.prompt)}
                        disabled={disabled}
                        className="px-3 py-1.5 min-h-[40px] text-left flex flex-col justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors disabled:opacity-50"
                      >
                        <span className="text-xs font-semibold whitespace-nowrap leading-tight">
                          {preset.label}
                        </span>
                        <span
                          className={`text-[11px] truncate max-w-[160px] leading-tight mt-0.5 ${
                            isActive ? 'text-white/85' : 'text-[var(--studio-ink-muted)]'
                          }`}
                        >
                          {preset.tooltip}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={`Edit ${preset.label}`}
                        title={`Edit ${preset.label}`}
                        onClick={() => openEditPromptModal(preset)}
                        className={`px-2.5 flex items-center justify-center border-l transition-colors disabled:opacity-50 ${
                          isActive
                            ? 'border-white/25 hover:bg-white/15'
                            : 'border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]'
                        }`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={isConfirming ? `Confirm delete ${preset.label}` : `Delete ${preset.label}`}
                        title={isConfirming ? 'Click again to delete' : `Delete ${preset.label}`}
                        onClick={() => handleDeleteClick(preset.id!)}
                        className={`px-2.5 flex items-center justify-center border-l text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isConfirming
                            ? 'bg-[var(--studio-tally-bg)] text-white border-[var(--studio-tally-bg)]'
                            : isActive
                            ? 'border-white/25 hover:bg-white/15'
                            : 'border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:bg-[var(--studio-tally)]/10'
                        }`}
                      >
                        {isConfirming ? <span>Del?</span> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isActive}
                    title={tooltipText}
                    onClick={() => onSelect(preset.prompt)}
                    disabled={disabled}
                    className={`group px-3 py-1.5 min-h-[42px] rounded-lg border text-left transition-all active:scale-[0.98] shadow-xs flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] disabled:opacity-50 disabled:cursor-not-allowed ${
                      isActive
                        ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                        : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] hover:border-[var(--studio-accent)]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold whitespace-nowrap leading-tight">
                          {preset.label}
                        </span>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      <p
                        className={`text-[11px] leading-tight mt-0.5 whitespace-nowrap ${
                          isActive ? 'text-white/85' : 'text-[var(--studio-ink-muted)]'
                        }`}
                      >
                        {preset.tooltip}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Searchable Categorized Style Library Modal */}
      {isLibraryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setIsLibraryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="style-library-title"
        >
          <div
            className="w-full max-w-2xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-well)]/60 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 id="style-library-title" className="text-base font-semibold text-[var(--studio-ink)]">
                    Voice Style Library
                  </h2>
                  <p className="text-xs text-[var(--studio-ink-muted)] tabular-nums">
                    {allPresets.length} direction profiles across {categories.length} categories
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                aria-label="Close voice styles library"
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3.5 border-b border-[var(--studio-rule)] space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--studio-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search styles, moods, or personas (e.g. poet, shayar, singer, noir)..."
                  aria-label="Search voice styles"
                  className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-[var(--studio-well)] border border-[var(--studio-rule)] rounded-xl text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear style search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter library by category">
                <button
                  type="button"
                  onClick={() => setLibraryCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap tabular-nums ${
                    libraryCategory === 'all'
                      ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                      : 'bg-[var(--studio-btn)] border border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  All ({allPresets.length})
                </button>
                {categories.map((cat) => {
                  const Icon = CATEGORY_ICON[cat] || Sparkles;
                  const count = allPresets.filter((p) => p.category === cat).length;
                  const active = libraryCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLibraryCategory(cat)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'bg-[var(--studio-btn)] border border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{cat} ({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-y-auto custom-scrollbar flex-1 divide-y divide-[var(--studio-rule)]">
              {totalMatches === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-[var(--studio-ink)]">
                    {libraryCategory === 'User Prompts' && userPresets.length === 0
                      ? 'No saved user prompts yet'
                      : 'No matching styles found'}
                  </p>
                  <p className="text-xs text-[var(--studio-ink-muted)]">
                    {libraryCategory === 'User Prompts' && userPresets.length === 0
                      ? 'Save your current direction or create a reusable prompt here.'
                      : 'Try another keyword or reset the category filter.'}
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    {libraryCategory === 'User Prompts' && userPresets.length === 0 ? (
                      <button
                        type="button"
                        onClick={openCreatePromptModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save New Prompt</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setLibraryCategory('all');
                        }}
                        className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]"
                      >
                        Show All Styles
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                filteredLibraryGroups.map((group) => {
                  const GroupIcon = CATEGORY_ICON[group.category] || Sparkles;
                  return (
                    <section key={group.category} aria-label={group.category}>
                      <div className="px-6 py-2.5 bg-[var(--studio-well)] border-b border-[var(--studio-rule)] flex items-center justify-between">
                        <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--studio-ink)]">
                          <GroupIcon className="w-3.5 h-3.5 text-[var(--studio-accent-text)]" />
                          <span>{group.category}</span>
                        </h3>
                        <span className="text-xs font-mono text-[var(--studio-ink-muted)] tabular-nums">
                          {group.items.length}
                        </span>
                      </div>

                      <div className="divide-y divide-[var(--studio-rule-soft)]">
                        {group.items.map((preset) => {
                          const isSelected = selectedInstruction.trim() === preset.prompt.trim();
                          const rowKey = preset.id || `${preset.category}-${preset.label}`;
                          const isConfirming = Boolean(preset.id && confirmDeleteId === preset.id);
                          return (
                            <div
                              key={rowKey}
                              className={`flex items-center transition-colors ${
                                isSelected
                                  ? 'bg-[var(--studio-accent-soft)]'
                                  : 'hover:bg-[var(--studio-well)]/60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectFromLibrary(preset)}
                                className="flex-1 min-w-0 px-6 py-3 min-h-[54px] text-left flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--studio-accent)]"
                              >
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex flex-wrap items-baseline gap-x-2">
                                    <span
                                      className={`text-sm font-semibold ${
                                        isSelected ? 'text-[var(--studio-accent-text)]' : 'text-[var(--studio-ink)]'
                                      }`}
                                    >
                                      {preset.label}
                                    </span>
                                    {preset.subtitle && preset.subtitle !== preset.tooltip && (
                                      <span className="text-xs text-[var(--studio-ink-muted)]">
                                        · {preset.subtitle}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[var(--studio-ink-muted)] truncate">
                                    {preset.tooltip}
                                  </p>
                                </div>

                                {isSelected && (
                                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--studio-accent)] text-white shrink-0">
                                    <Check className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </button>

                              {preset.isUser && preset.id && (
                                <div className="flex items-center gap-1.5 pr-4 shrink-0">
                                  <button
                                    type="button"
                                    aria-label={`Edit ${preset.label}`}
                                    title={`Edit ${preset.label}`}
                                    onClick={() => openEditPromptModal(preset)}
                                    className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={isConfirming ? `Confirm delete ${preset.label}` : `Delete ${preset.label}`}
                                    title={isConfirming ? 'Click again to delete' : `Delete ${preset.label}`}
                                    onClick={() => handleDeleteClick(preset.id!)}
                                    className={`px-2.5 py-2 min-w-[40px] min-h-[36px] flex items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                                      isConfirming
                                        ? 'bg-[var(--studio-tally-bg)] text-white border-[var(--studio-tally-bg)]'
                                        : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)]'
                                    }`}
                                  >
                                    {isConfirming ? <span>Del?</span> : <Trash2 className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-[var(--studio-rule)] bg-[var(--studio-well)]/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openCreatePromptModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs transition-colors"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>New Prompt</span>
                </button>
                {hasCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelect('');
                      setIsLibraryOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Style</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save / Edit Custom User Prompt Modal */}
      {isSaveModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setIsSaveModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-user-prompt-title"
        >
          <form
            onSubmit={handleSaveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--studio-paper)] border border-[var(--studio-rule)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            <div className="px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-well)]/60 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                  <BookmarkPlus className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="save-user-prompt-title" className="text-base font-semibold text-[var(--studio-ink)]">
                    {editingId ? 'Edit User Prompt' : 'Save to User Prompts'}
                  </h2>
                  <p className="text-xs text-[var(--studio-ink-muted)]">
                    Stored locally in your browser under User Prompts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                aria-label="Close save prompt dialog"
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
              <div className="space-y-1.5">
                <label htmlFor="user-prompt-name" className="block text-xs font-semibold text-[var(--studio-ink)]">
                  Prompt Name
                </label>
                <input
                  ref={nameInputRef}
                  id="user-prompt-name"
                  type="text"
                  maxLength={40}
                  value={draftLabel}
                  onChange={(e) => {
                    setDraftLabel(e.target.value);
                    setSaveError('');
                  }}
                  placeholder="e.g. Late-Night Podcast Host"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[var(--studio-well)] border border-[var(--studio-rule)] rounded-xl text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="user-prompt-tooltip" className="block text-xs font-semibold text-[var(--studio-ink)]">
                  Short Description <span className="font-normal text-[var(--studio-ink-muted)]">(optional)</span>
                </label>
                <input
                  id="user-prompt-tooltip"
                  type="text"
                  maxLength={80}
                  value={draftTooltip}
                  onChange={(e) => setDraftTooltip(e.target.value)}
                  placeholder="e.g. Warm, relaxed storytelling opener"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[var(--studio-well)] border border-[var(--studio-rule)] rounded-xl text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="user-prompt-text" className="block text-xs font-semibold text-[var(--studio-ink)]">
                  Direction Prompt
                </label>
                <textarea
                  id="user-prompt-text"
                  rows={5}
                  value={draftPrompt}
                  onChange={(e) => {
                    setDraftPrompt(e.target.value);
                    setSaveError('');
                  }}
                  placeholder="Describe persona, tone, pacing, emotion, and delivery cues..."
                  className="w-full px-3.5 py-2.5 bg-[var(--studio-well)] border border-[var(--studio-rule)] rounded-xl text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)] custom-scrollbar"
                />
              </div>

              {saveError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-[var(--studio-tally)]/10 border border-[var(--studio-tally)]/30 text-xs font-semibold text-[var(--studio-tally)]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-[var(--studio-rule)] bg-[var(--studio-well)]/60 flex justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs transition-colors"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Update Prompt' : 'Save Prompt'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default StylePresets;