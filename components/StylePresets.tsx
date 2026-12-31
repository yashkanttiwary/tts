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

  // Save / Edit User Prompt Modal state
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftTooltip, setDraftTooltip] = useState('');
  const [draftPrompt, setDraftPrompt] = useState('');
  const [saveError, setSaveError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Sync quick category tab when user picks a preset from history or library
  useEffect(() => {
    if (activePreset) {
      setActiveCategory(activePreset.category);
    }
  }, [activePreset]);

  // Handle Escape and auto-focus search inside the library dialog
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

  // Handle Escape and auto-focus name inside the save prompt dialog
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

  const handleSelectFromLibrary = (preset: PresetOption) => {
    setActiveCategory(preset.category);
    onSelect(preset.prompt);
    setIsLibraryOpen(false);
  };

  return (
    <div className="space-y-2.5" aria-label="Quick Voice Styles">
      {/* Row 1: Category Tabs + Save Prompt + All Styles Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 flex-wrap"
          role="tablist"
          aria-label="Voice style categories"
        >
          {categories.map((cat) => {
            const isTabActive = activeCategory === cat;
            const userCount = cat === 'User Prompts' ? userPresets.length : 0;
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
                className={`px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400 disabled:opacity-50 ${
                  isTabActive
                    ? 'bg-white dark:bg-[#151C2C] text-blue-700 dark:text-cyan-300 shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {userCount > 0 ? `${cat} (${userCount})` : cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={openCreatePromptModal}
            title="Save current direction or create a custom prompt under User Prompts"
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold border bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-blue-700 dark:text-cyan-300 hover:border-blue-600 dark:hover:border-cyan-400/70 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400"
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
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold border bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400/70 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400"
          >
            <span>All Styles ({allPresets.length})</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          </button>

          {hasCustom && (
            <button
              type="button"
              onClick={() => onSelect('')}
              disabled={disabled}
              title="Clear style direction"
              className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] text-xs font-medium rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-blue-500/60 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Active Category Quick Buttons (or User Prompts Manager) */}
      <div
        className="flex items-center gap-1.5 flex-wrap"
        role="group"
        aria-label={`${activeCategory} style presets`}
      >
        {activeCategory === 'User Prompts' && visiblePresets.length === 0 ? (
          <div className="flex flex-wrap items-center gap-2.5 py-1 text-xs text-slate-600 dark:text-slate-400">
            <span>No saved prompts yet. Save your current direction or create one to reuse anytime.</span>
            <button
              type="button"
              disabled={disabled}
              onClick={openCreatePromptModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-bold bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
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
                  className={`inline-flex items-center rounded-lg border overflow-hidden transition-colors ${
                    isActive
                      ? 'bg-blue-700 dark:bg-cyan-500 border-blue-700 dark:border-cyan-500 text-white dark:text-slate-950'
                      : 'bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    title={tooltipText}
                    onClick={() => onSelect(preset.prompt)}
                    disabled={disabled}
                    className="px-3 py-1.5 min-h-[40px] text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400 disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Edit ${preset.label}`}
                    title={`Edit ${preset.label}`}
                    onClick={() => openEditPromptModal(preset)}
                    className={`px-2 min-w-[34px] min-h-[40px] flex items-center justify-center border-l transition-colors disabled:opacity-50 ${
                      isActive
                        ? 'border-white/25 dark:border-slate-950/25 hover:bg-blue-600 dark:hover:bg-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-cyan-300'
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
                    onBlur={() => setConfirmDeleteId(null)}
                    className={`px-2 min-w-[34px] min-h-[40px] flex items-center justify-center border-l text-[11px] font-bold transition-colors disabled:opacity-50 ${
                      isConfirming
                        ? 'bg-red-700 text-white border-red-700'
                        : isActive
                        ? 'border-white/25 dark:border-slate-950/25 hover:bg-red-700 hover:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400'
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
                className={`px-3 py-1.5 min-h-[40px] text-xs font-semibold rounded-lg transition-colors border whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-blue-700 dark:bg-cyan-500 border-blue-700 dark:border-cyan-500 text-white dark:text-slate-950 font-bold shadow-sm'
                    : 'bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-500/60 dark:hover:border-cyan-400/60'
                }`}
              >
                {preset.label}
              </button>
            );
          })
        )}
      </div>

      {/* Inline unboxed metadata summary for active style */}
      {activePreset && (
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
          <span className="font-semibold text-slate-900 dark:text-white">{activePreset.label}</span>
          {activePreset.subtitle && (
            <>
              <span className="mx-1.5 text-slate-500 dark:text-slate-400" aria-hidden="true">
                ·
              </span>
              <span>{activePreset.subtitle}</span>
            </>
          )}
          <span className="mx-1.5 text-slate-500 dark:text-slate-400" aria-hidden="true">
            —
          </span>
          <span className="text-slate-600 dark:text-slate-400">{activePreset.tooltip}</span>
        </p>
      )}

      {/* Searchable Categorized Style Library Modal */}
      {isLibraryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setIsLibraryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="style-library-title"
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2
                  id="style-library-title"
                  className="text-base font-bold text-slate-950 dark:text-white"
                >
                  Quick Voice Styles
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {allPresets.length} studio direction profiles across {categories.length} categories
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                aria-label="Close voice styles library"
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Category Filter */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D121C] space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search styles, moods, or personas (e.g. tech, storyteller, noir, custom)..."
                  aria-label="Search voice styles"
                  className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40 dark:focus:ring-cyan-400/40 focus:border-blue-600 dark:focus:border-cyan-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear style search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Filter library by category">
                <button
                  type="button"
                  onClick={() => setLibraryCategory('all')}
                  className={`px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    libraryCategory === 'all'
                      ? 'bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950 font-bold'
                      : 'bg-slate-100 dark:bg-[#070A11] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  All ({allPresets.length})
                </button>
                {categories.map((cat) => {
                  const count = allPresets.filter((p) => p.category === cat).length;
                  const active = libraryCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLibraryCategory(cat)}
                      className={`px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950 font-bold'
                          : 'bg-slate-100 dark:bg-[#070A11] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouped Style Rows */}
            <div className="overflow-y-auto custom-scrollbar flex-1 divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {totalMatches === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {libraryCategory === 'User Prompts' && userPresets.length === 0
                      ? 'No saved user prompts yet'
                      : 'No matching styles found'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {libraryCategory === 'User Prompts' && userPresets.length === 0
                      ? 'Save your current direction or create a reusable prompt here.'
                      : 'Try another keyword or reset the category filter.'}
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    {libraryCategory === 'User Prompts' && userPresets.length === 0 ? (
                      <button
                        type="button"
                        onClick={openCreatePromptModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950"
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
                        className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950"
                      >
                        Show All Styles
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                filteredLibraryGroups.map((group) => (
                  <section key={group.category} aria-label={group.category}>
                    <div className="px-5 py-2 bg-slate-50/90 dark:bg-[#090D16] border-b border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
                        {group.category}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {group.items.length}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
                      {group.items.map((preset) => {
                        const isSelected = selectedInstruction.trim() === preset.prompt.trim();
                        const rowKey = preset.id || `${preset.category}-${preset.label}`;
                        const isConfirming = Boolean(preset.id && confirmDeleteId === preset.id);
                        return (
                          <div
                            key={rowKey}
                            className={`flex items-center transition-colors ${
                              isSelected
                                ? 'bg-blue-50/80 dark:bg-cyan-950/30'
                                : 'bg-white dark:bg-[#0D121C] hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectFromLibrary(preset)}
                              className="flex-1 min-w-0 px-5 py-3 min-h-[56px] text-left flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400"
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span
                                    className={`text-sm font-bold ${
                                      isSelected
                                        ? 'text-blue-700 dark:text-cyan-300'
                                        : 'text-slate-900 dark:text-white'
                                    }`}
                                  >
                                    {preset.label}
                                  </span>
                                  {preset.subtitle && (
                                    <>
                                      <span className="text-xs text-slate-500 dark:text-slate-400" aria-hidden="true">
                                        ·
                                      </span>
                                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                        {preset.subtitle}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                                  {preset.tooltip}
                                </p>
                              </div>

                              {isSelected && (
                                <Check className="w-4 h-4 text-blue-700 dark:text-cyan-400 shrink-0" />
                              )}
                            </button>

                            {preset.isUser && preset.id && (
                              <div className="flex items-center gap-1 pr-3 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Edit ${preset.label}`}
                                  title={`Edit ${preset.label}`}
                                  onClick={() => openEditPromptModal(preset)}
                                  className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={
                                    isConfirming
                                      ? `Confirm delete ${preset.label}`
                                      : `Delete ${preset.label}`
                                  }
                                  title={isConfirming ? 'Click again to delete' : `Delete ${preset.label}`}
                                  onClick={() => handleDeleteClick(preset.id!)}
                                  onBlur={() => setConfirmDeleteId(null)}
                                  className={`px-2 py-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                                    isConfirming
                                      ? 'bg-red-700 text-white'
                                      : 'text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 dark:hover:text-red-400'
                                  }`}
                                >
                                  {isConfirming ? <span>Del?</span> : <Trash2 className="w-4 h-4" />}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openCreatePromptModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 transition-colors"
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Style</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsLibraryOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 transition-colors"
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
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setIsSaveModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-user-prompt-title"
        >
          <form
            onSubmit={handleSaveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2
                  id="save-user-prompt-title"
                  className="text-base font-bold text-slate-950 dark:text-white"
                >
                  {editingId ? 'Edit User Prompt' : 'Save to User Prompts'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Saved in your browser under the User Prompts category
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                aria-label="Close save prompt dialog"
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
              <div className="space-y-1.5">
                <label
                  htmlFor="user-prompt-name"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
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
                  className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40 dark:focus:ring-cyan-400/40 focus:border-blue-600 dark:focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="user-prompt-tooltip"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Short Description <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
                </label>
                <input
                  id="user-prompt-tooltip"
                  type="text"
                  maxLength={80}
                  value={draftTooltip}
                  onChange={(e) => setDraftTooltip(e.target.value)}
                  placeholder="e.g. Warm, relaxed storytelling opener"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40 dark:focus:ring-cyan-400/40 focus:border-blue-600 dark:focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="user-prompt-text"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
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
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/40 dark:focus:ring-cyan-400/40 focus:border-blue-600 dark:focus:border-cyan-400 custom-scrollbar"
                />
              </div>

              {saveError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs font-medium text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] flex justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 shadow-sm transition-colors"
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