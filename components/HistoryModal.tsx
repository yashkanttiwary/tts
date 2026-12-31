import React, { useState } from 'react';
import { History, X, Trash2, ArrowUpRight, Search, Clock } from 'lucide-react';
import { ScriptHistoryItem } from '../types';
import ModalShell from './ModalShell';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ScriptHistoryItem[];
  onLoadItem: (item: ScriptHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  items,
  onLoadItem,
  onDeleteItem,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');

  const filtered = items.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.text.toLowerCase().includes(query.toLowerCase()) ||
      item.voice.toLowerCase().includes(query.toLowerCase())
  );

  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="history-modal-title"
      maxWidthClass="max-w-lg"
      containerClassName="max-h-[85vh]"
    >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-rail)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] border border-[var(--studio-accent)]/25 flex items-center justify-center text-[var(--studio-accent-text)]">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 id="history-modal-title" className="text-base font-semibold text-[var(--studio-ink)]">
                Recent Scripts
              </h2>
              <p className="text-xs text-[var(--studio-ink-muted)]">
                Saved locally in your browser (last 15 generations)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recent scripts"
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[var(--studio-rule)] bg-[var(--studio-paper)] flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--studio-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved scripts..."
              aria-label="Search saved scripts"
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-[var(--studio-well)] border border-[var(--studio-btn-border)] rounded-xl text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
            />
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] hover:border-[var(--studio-tally)]/50 hover:bg-[var(--studio-tally)]/10 text-xs font-semibold text-[var(--studio-tally)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>

        <div className="p-4 overflow-y-auto custom-scrollbar flex-1 bg-[var(--studio-well)]/40 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--studio-btn)] border border-[var(--studio-rule)] flex items-center justify-center mx-auto mb-3">
                <Clock className="w-6 h-6 text-[var(--studio-ink-muted)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--studio-ink)]">
                {items.length === 0 ? 'No saved scripts yet' : 'No scripts match your search'}
              </p>
              <p className="text-xs text-[var(--studio-ink-muted)] mt-1">
                {items.length === 0
                  ? 'Scripts you generate are saved here automatically so you can return to them later.'
                  : 'Try a different keyword.'}
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-paper)] shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs font-mono text-[var(--studio-ink-muted)] mt-0.5 tabular-nums">
                      {item.voice} · {item.language.toUpperCase()} · {item.text.length.toLocaleString()} chars · {formatTime(item.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadItem(item);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs transition-colors cursor-pointer"
                    >
                      <span>Load</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete saved script ${item.title}`}
                      className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:border-[var(--studio-tally)]/45 hover:bg-[var(--studio-tally)]/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[var(--studio-ink-muted)] line-clamp-2">{item.text}</p>
              </div>
            ))
          )}
        </div>
    </ModalShell>
  );
};

export default HistoryModal;
