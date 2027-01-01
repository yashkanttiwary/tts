import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Check,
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
  FileEdit,
  ArrowLeft,
} from 'lucide-react';
import { PresetCategory, PresetOption } from '../types';
import type { SaveUserPromptInput } from './StylePresets';

interface DesktopStyleModalProps {
  isOpen: boolean;
  onClose: () => void;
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

// Clear, accessible category accents so each family is instantly scannable in both light and dark modes
const CATEGORY_ACCENT: Record<
  PresetCategory,
  { badge: string; icon: string; activeRow: string; dot: string }
> = {
  Essentials: {
    badge: 'bg-[#0A6CFF]/12 text-[#0052CC] dark:bg-[#2E8BFF]/18 dark:text-[#7BB8FF]',
    icon: 'text-[#0052CC] dark:text-[#7BB8FF]',
    activeRow: 'bg-[#0A6CFF]/10 text-[#0047B3] dark:bg-[#2E8BFF]/18 dark:text-[#9BCAFF]',
    dot: 'bg-[#0A6CFF] dark:bg-[#2E8BFF]',
  },
  'Ads & Creators': {
    badge: 'bg-[#C2410C]/12 text-[#9A3412] dark:bg-[#FB923C]/18 dark:text-[#FDBA74]',
    icon: 'text-[#C2410C] dark:text-[#FB923C]',
    activeRow: 'bg-[#C2410C]/10 text-[#9A3412] dark:bg-[#FB923C]/16 dark:text-[#FED7AA]',
    dot: 'bg-[#EA580C] dark:bg-[#FB923C]',
  },
  'Cinema & Drama': {
    badge: 'bg-[#BE123C]/12 text-[#9F1239] dark:bg-[#FB7185]/18 dark:text-[#FDA4AF]',
    icon: 'text-[#BE123C] dark:text-[#FB7185]',
    activeRow: 'bg-[#BE123C]/10 text-[#9F1239] dark:bg-[#FB7185]/16 dark:text-[#FECDD3]',
    dot: 'bg-[#E11D48] dark:bg-[#FB7185]',
  },
  'Books & Docs': {
    badge: 'bg-[#047857]/12 text-[#065F46] dark:bg-[#34D399]/18 dark:text-[#6EE7B7]',
    icon: 'text-[#047857] dark:text-[#34D399]',
    activeRow: 'bg-[#047857]/10 text-[#065F46] dark:bg-[#34D399]/16 dark:text-[#A7F3D0]',
    dot: 'bg-[#059669] dark:bg-[#34D399]',
  },
  'Robots & Calm': {
    badge: 'bg-[#0E7490]/12 text-[#155E75] dark:bg-[#22D3EE]/18 dark:text-[#67E8F9]',
    icon: 'text-[#0E7490] dark:text-[#22D3EE]',
    activeRow: 'bg-[#0E7490]/10 text-[#155E75] dark:bg-[#22D3EE]/16 dark:text-[#A5F3FC]',
    dot: 'bg-[#0891B2] dark:bg-[#22D3EE]',
  },
  'Poetry & Music': {
    badge: 'bg-[#6D28D9]/12 text-[#5B21B6] dark:bg-[#A78BFA]/18 dark:text-[#C4B5FD]',
    icon: 'text-[#6D28D9] dark:text-[#A78BFA]',
    activeRow: 'bg-[#6D28D9]/10 text-[#5B21B6] dark:bg-[#A78BFA]/16 dark:text-[#DDD6FE]',
    dot: 'bg-[#7C3AED] dark:bg-[#A78BFA]',
  },
  'User Prompts': {
    badge: 'bg-[#B45309]/12 text-[#92400E] dark:bg-[#FBBF24]/18 dark:text-[#FDE68A]',
    icon: 'text-[#B45309] dark:text-[#FBBF24]',
    activeRow: 'bg-[#B45309]/10 text-[#92400E] dark:bg-[#FBBF24]/16 dark:text-[#FEF3C7]',
    dot: 'bg-[#D97706] dark:bg-[#FBBF24]',
  },
};

type ModalView = 'library' | 'prompt' | 'save';

const DesktopStyleModal: React.FC<DesktopStyleModalProps> = ({
  isOpen,
  onClose,
  categories,
  presets,
  userPresets,
  selectedInstruction,
  onSelect,
  onSaveUserPreset,
  onDeleteUserPreset,
  disabled = false,
}) => {
  const allPresets = useMemo(() => [...presets, ...userPresets], [presets, userPresets]);

  const activePreset = useMemo(
    () => allPresets.find((p) => p.prompt.trim() === selectedInstruction.trim()) || null,
    [allPresets, selectedInstruction]
  );

  const [view, setView] = useState<ModalView>('library');
  const [selectedCategory, setSelectedCategory] = useState<'all' | PresetCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftTooltip, setDraftTooltip] = useState('');
  const [draftPrompt, setDraftPrompt] = useState('');
  const [saveError, setSaveError] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);

  // Sync initial category to active preset whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setView('library');
      setSearchQuery('');
      setConfirmDeleteId(null);
      setSaveError('');
      setSelectedCategory(activePreset ? activePreset.category : 'all');
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (view === 'save') {
          setView('library');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, view, onClose]);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = window.setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmDeleteId]);

  useEffect(() => {
    if (!isOpen) return;
    if (view === 'save') {
      const t = window.setTimeout(() => nameInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
    if (view === 'prompt') {
      const t = window.setTimeout(() => promptInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [isOpen, view]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: allPresets.length };
    for (const cat of categories) {
      map[cat] = allPresets.filter((p) => p.category === cat).length;
    }
    return map;
  }, [allPresets, categories]);

  const visibleGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const targetCats = q
      ? categories
      : selectedCategory === 'all'
      ? categories
      : categories.filter((c) => c === selectedCategory);

    return targetCats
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
      .filter((g) => g.items.length > 0);
  }, [allPresets, categories, selectedCategory, searchQuery]);

  const totalMatches = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.items.length, 0),
    [visibleGroups]
  );

  if (!isOpen) return null;

  const openSaveModal = (preset?: PresetOption) => {
    if (preset) {
      setEditingId(preset.id);
      setDraftLabel(preset.label);
      setDraftTooltip(preset.tooltip === 'Custom saved prompt' ? '' : preset.tooltip);
      setDraftPrompt(preset.prompt);
    } else {
      setEditingId(undefined);
      setDraftLabel('');
      setDraftTooltip('');
      setDraftPrompt(selectedInstruction);
    }
    setSaveError('');
    setView('save');
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = draftLabel.trim();
    const cleanPrompt = draftPrompt.trim();
    if (!cleanLabel) {
      setSaveError('Please give this style a short name.');
      return;
    }
    if (!cleanPrompt) {
      setSaveError('Please write the voice direction prompt.');
      return;
    }
    onSaveUserPreset({
      id: editingId,
      label: cleanLabel,
      tooltip: draftTooltip.trim() || 'Custom saved prompt',
      prompt: cleanPrompt,
    });
    setSelectedCategory('User Prompts');
    setSaveError('');
    setView('library');
  };

  const handleDeleteClick = (id: string) => {
    if (confirmDeleteId === id) {
      onDeleteUserPreset(id);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(id);
    }
  };

  const hasCustom = selectedInstruction.trim().length > 0;
  const activeAccent = activePreset ? CATEGORY_ACCENT[activePreset.category] : null;

  return (
    <div
      className="hidden lg:flex fixed inset-0 z-50 items-center justify-center p-6 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-style-modal-title"
    >
      <div
        className="w-full max-w-[960px] h-[min(700px,86vh)] bg-[var(--studio-paper)] border border-[var(--studio-btn-border)] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.22)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Crisp Modal Header with Mode Switch */}
        <header className="px-5 py-3.5 border-b border-[var(--studio-rule)] bg-[var(--studio-paper)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2
              id="desktop-style-modal-title"
              className="text-[16px] font-semibold tracking-tight text-[var(--studio-ink)] whitespace-nowrap"
            >
              Delivery Style
            </h2>

            {view !== 'save' && (
              <div
                role="tablist"
                aria-label="Delivery style view"
                className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--studio-well)] border border-[var(--studio-rule)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'library'}
                  onClick={() => setView('library')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                    view === 'library'
                      ? 'bg-[var(--studio-paper)] text-[var(--studio-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Browse Styles ({allPresets.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'prompt'}
                  onClick={() => setView('prompt')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                    view === 'prompt'
                      ? 'bg-[var(--studio-paper)] text-[var(--studio-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Direction Prompt</span>
                </button>
              </div>
            )}

            {view === 'save' && (
              <button
                type="button"
                onClick={() => setView('library')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-well)] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to styles</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasCustom && view !== 'save' && (
              <button
                type="button"
                onClick={() => onSelect('')}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:bg-[var(--studio-tally)]/10 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to default</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close delivery style picker"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-well)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* BODY — 3 Clean Unclipped Views */}
        {view === 'library' && (
          <div className="flex-1 min-h-0 grid grid-cols-[224px_minmax(0,1fr)]">
            {/* Left Vertical Category Rail — ALL 7 categories visible at once, zero clipping */}
            <aside className="border-r border-[var(--studio-rule)] bg-[var(--studio-rail)] p-3 flex flex-col gap-1 overflow-y-auto custom-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors text-left ${
                  selectedCategory === 'all' && !searchQuery.trim()
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-paper)] font-semibold shadow-xs'
                    : 'text-[var(--studio-ink)] hover:bg-[var(--studio-well)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <LayoutGrid className="w-4 h-4 shrink-0 opacity-85" />
                  <span className="truncate">All Styles</span>
                </span>
                <span className="text-[11px] font-mono tabular-nums opacity-75">
                  {categoryCounts.all}
                </span>
              </button>

              <div className="my-1.5 h-px bg-[var(--studio-rule)]" aria-hidden="true" />

              {categories.map((cat) => {
                const Icon = CATEGORY_ICON[cat] || Sparkles;
                const accent = CATEGORY_ACCENT[cat];
                const isSelected = selectedCategory === cat && !searchQuery.trim();
                const count = categoryCounts[cat] ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSearchQuery('');
                      setConfirmDeleteId(null);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors text-left ${
                      isSelected
                        ? `${accent.activeRow} font-semibold`
                        : 'text-[var(--studio-ink)] font-medium hover:bg-[var(--studio-well)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${accent.icon}`} />
                      <span className="truncate">{cat}</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--studio-ink-muted)]">
                      {count}
                    </span>
                  </button>
                );
              })}

              <div className="mt-auto pt-3 border-t border-[var(--studio-rule)]">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => openSaveModal()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--studio-paper)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent-text)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save Custom Style</span>
                </button>
              </div>
            </aside>

            {/* Right Crisp High-Contrast Preset Grid */}
            <div className="flex flex-col min-h-0 bg-[var(--studio-paper)]">
              {/* Search Bar */}
              <div className="px-5 py-3 border-b border-[var(--studio-rule)] shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--studio-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search styles, moods, or personas (e.g. Dry Comedy, Shayar, Noir, Documentary)..."
                    aria-label="Search voice styles"
                    className="w-full h-10 pl-10 pr-9 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:bg-[var(--studio-paper)] focus:border-[var(--studio-accent)] focus:ring-2 focus:ring-[var(--studio-accent)]/20 transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-well)]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Profile Cards */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-5 py-4 space-y-5">
                {totalMatches === 0 ? (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center gap-2 py-8">
                    <p className="text-sm font-semibold text-[var(--studio-ink)]">
                      {selectedCategory === 'User Prompts' && userPresets.length === 0
                        ? 'No saved custom styles yet'
                        : 'No matching styles found'}
                    </p>
                    <p className="text-xs text-[var(--studio-ink-muted)] max-w-sm">
                      {selectedCategory === 'User Prompts' && userPresets.length === 0
                        ? 'Write your own voice direction and save it here to reuse anytime.'
                        : 'Try another keyword or clear your search to view all styles.'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        selectedCategory === 'User Prompts' && userPresets.length === 0
                          ? openSaveModal()
                          : setSearchQuery('')
                      }
                      className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--studio-accent)] text-white hover:bg-[var(--studio-accent-hover)] transition-colors"
                    >
                      {selectedCategory === 'User Prompts' && userPresets.length === 0 ? (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>Create Custom Style</span>
                        </>
                      ) : (
                        <span>Clear Search</span>
                      )}
                    </button>
                  </div>
                ) : (
                  visibleGroups.map((group) => {
                    const GroupIcon = CATEGORY_ICON[group.category] || Sparkles;
                    const accent = CATEGORY_ACCENT[group.category];
                    return (
                      <section key={group.category} aria-label={group.category} className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--studio-ink)]">
                            <span className={`w-6 h-6 rounded-md inline-flex items-center justify-center ${accent.badge}`}>
                              <GroupIcon className="w-3.5 h-3.5" />
                            </span>
                            <span>{group.category}</span>
                          </h3>
                          <span className="text-[11px] font-mono tabular-nums text-[var(--studio-ink-muted)]">
                            {group.items.length} {group.items.length === 1 ? 'profile' : 'profiles'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {group.items.map((preset) => {
                            const isActive = selectedInstruction.trim() === preset.prompt.trim();
                            const rowKey = preset.id || `${preset.category}-${preset.label}`;
                            const isConfirming = Boolean(preset.id && confirmDeleteId === preset.id);

                            return (
                              <div
                                key={rowKey}
                                className={`group rounded-xl border transition-all flex items-stretch overflow-hidden ${
                                  isActive
                                    ? 'bg-[var(--studio-accent-soft)] border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]/30 shadow-[0_2px_10px_rgba(10,108,255,0.12)]'
                                    : 'bg-[var(--studio-paper)] border-[var(--studio-rule)] hover:border-[var(--studio-btn-border)] hover:bg-[var(--studio-rail)] shadow-[0_1px_2px_rgba(17,19,24,0.03)]'
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => onSelect(preset.prompt)}
                                  className="flex-1 min-w-0 px-3.5 py-3 text-left flex flex-col justify-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--studio-accent)] disabled:opacity-50"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className={`text-[13.5px] font-semibold truncate ${
                                        isActive ? 'text-[var(--studio-accent-text)]' : 'text-[var(--studio-ink)]'
                                      }`}
                                    >
                                      {preset.label}
                                    </span>
                                    {isActive && (
                                      <span className="w-5 h-5 rounded-full bg-[var(--studio-accent)] text-white inline-flex items-center justify-center shrink-0">
                                        <Check className="w-3 h-3 stroke-[2.5]" />
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[var(--studio-ink-muted)] leading-snug line-clamp-2">
                                    {preset.tooltip}
                                  </p>
                                </button>

                                {preset.isUser && preset.id && (
                                  <div className="flex flex-col border-l border-[var(--studio-rule)] shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => openSaveModal(preset)}
                                      title={`Edit ${preset.label}`}
                                      aria-label={`Edit ${preset.label}`}
                                      className="flex-1 px-2.5 flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-well)] transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteClick(preset.id!)}
                                      title={isConfirming ? 'Click again to delete' : `Delete ${preset.label}`}
                                      aria-label={isConfirming ? `Confirm delete ${preset.label}` : `Delete ${preset.label}`}
                                      className={`flex-1 px-2.5 border-t border-[var(--studio-rule)] flex items-center justify-center text-[11px] font-semibold transition-colors ${
                                        isConfirming
                                          ? 'bg-[var(--studio-tally-bg)] text-white'
                                          : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:bg-[var(--studio-tally)]/10'
                                      }`}
                                    >
                                      {isConfirming ? 'Del?' : <Trash2 className="w-3.5 h-3.5" />}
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
            </div>
          </div>
        )}

        {view === 'prompt' && (
          <div className="flex-1 min-h-0 flex flex-col p-6 gap-4 bg-[var(--studio-paper)]">
            <div className="flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
                  {activePreset ? `Editing based on ${activePreset.label}` : 'Custom Voice Direction'}
                </h3>
                <p className="text-xs text-[var(--studio-ink-muted)]">
                  Read or refine the exact persona, vocal tone, pacing, and emotional instructions sent to the narrator.
                </p>
              </div>
              <button
                type="button"
                disabled={disabled || !selectedInstruction.trim()}
                onClick={() => openSaveModal()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent)]/18 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save as Preset</span>
              </button>
            </div>

            <textarea
              ref={promptInputRef}
              value={selectedInstruction}
              onChange={(e) => onSelect(e.target.value)}
              disabled={disabled}
              placeholder="Write custom voice direction (e.g. 'Warm late-night radio host, unhurried pauses, intimate close-mic tone...')"
              className="flex-1 min-h-[260px] w-full rounded-xl bg-[var(--studio-rail)] border border-[var(--studio-btn-border)] px-4 py-3.5 text-[14px] leading-[1.7] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:bg-[var(--studio-paper)] focus:border-[var(--studio-accent)] focus:ring-2 focus:ring-[var(--studio-accent)]/20 resize-none custom-scrollbar"
            />
          </div>
        )}

        {view === 'save' && (
          <form onSubmit={handleSaveSubmit} className="flex-1 min-h-0 flex flex-col p-6 gap-4 overflow-y-auto custom-scrollbar bg-[var(--studio-paper)]">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[var(--studio-ink)]">
                {editingId ? 'Edit Saved Style' : 'Save Custom Style'}
              </h3>
              <p className="text-xs text-[var(--studio-ink-muted)]">
                Saved locally under User Prompts so you can reuse it across scripts.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="desktop-user-style-name" className="block text-xs font-semibold text-[var(--studio-ink)]">
                  Style Name
                </label>
                <input
                  ref={nameInputRef}
                  id="desktop-user-style-name"
                  type="text"
                  maxLength={40}
                  value={draftLabel}
                  onChange={(e) => {
                    setDraftLabel(e.target.value);
                    setSaveError('');
                  }}
                  placeholder="e.g. Late-Night Host"
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--studio-rail)] border border-[var(--studio-btn-border)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:bg-[var(--studio-paper)] focus:border-[var(--studio-accent)] focus:ring-2 focus:ring-[var(--studio-accent)]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="desktop-user-style-tip" className="block text-xs font-semibold text-[var(--studio-ink)]">
                  Short Summary <span className="font-normal text-[var(--studio-ink-muted)]">(optional)</span>
                </label>
                <input
                  id="desktop-user-style-tip"
                  type="text"
                  maxLength={80}
                  value={draftTooltip}
                  onChange={(e) => setDraftTooltip(e.target.value)}
                  placeholder="e.g. Warm, unhurried opener"
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--studio-rail)] border border-[var(--studio-btn-border)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:bg-[var(--studio-paper)] focus:border-[var(--studio-accent)] focus:ring-2 focus:ring-[var(--studio-accent)]/20"
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col space-y-1.5">
              <label htmlFor="desktop-user-style-prompt" className="block text-xs font-semibold text-[var(--studio-ink)]">
                Direction Prompt
              </label>
              <textarea
                id="desktop-user-style-prompt"
                value={draftPrompt}
                onChange={(e) => {
                  setDraftPrompt(e.target.value);
                  setSaveError('');
                }}
                placeholder="Describe persona, vocal tone, pacing, and emotion..."
                className="flex-1 min-h-[180px] w-full rounded-xl bg-[var(--studio-rail)] border border-[var(--studio-btn-border)] px-4 py-3 text-sm leading-relaxed text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:bg-[var(--studio-paper)] focus:border-[var(--studio-accent)] focus:ring-2 focus:ring-[var(--studio-accent)]/20 resize-none custom-scrollbar"
              />
            </div>

            {saveError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--studio-tally)]/10 text-xs font-semibold text-[var(--studio-tally)]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--studio-rule)]">
              <button
                type="button"
                onClick={() => setView('library')}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--studio-ink)] bg-[var(--studio-well)] hover:bg-[var(--studio-btn-hover)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white shadow-xs transition-colors"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Update Style' : 'Save Style'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Clear Active Status Footer (always tells you EXACTLY what is currently active!) */}
        {view !== 'save' && (
          <footer className="px-5 py-3 border-t border-[var(--studio-rule)] bg-[var(--studio-rail)] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span
                aria-hidden="true"
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  activeAccent ? activeAccent.dot : hasCustom ? 'bg-[var(--studio-accent)]' : 'bg-[var(--studio-btn-border)]'
                }`}
              />
              <p className="text-xs text-[var(--studio-ink)] truncate">
                <span className="text-[var(--studio-ink-muted)] mr-1.5">Active:</span>
                <strong className="font-semibold">
                  {activePreset
                    ? `${activePreset.category} · ${activePreset.label}`
                    : hasCustom
                    ? 'Custom Direction'
                    : 'Default Natural'}
                </strong>
                {activePreset && (
                  <span className="text-[var(--studio-ink-muted)] ml-1.5">
                    — {activePreset.tooltip}
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {view === 'library' && hasCustom && (
                <button
                  type="button"
                  onClick={() => setView('prompt')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--studio-ink)] bg-[var(--studio-paper)] border border-[var(--studio-btn-border)] hover:bg-[var(--studio-btn-hover)] transition-colors"
                >
                  <FileEdit className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
                  <span>Edit Prompt</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white shadow-xs transition-colors"
              >
                Done
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
};

export default DesktopStyleModal;
