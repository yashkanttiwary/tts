import React, { useState, useEffect } from 'react';
import { Settings, X, Save, AlertTriangle, Zap } from 'lucide-react';
import ModalShell from './ModalShell';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRpm: number;
  onSave: (rpm: number) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, currentRpm, onSave }) => {
  const [rpm, setRpm] = useState(currentRpm);

  useEffect(() => {
    if (isOpen) {
      setRpm(currentRpm);
    }
  }, [isOpen, currentRpm]);

  const handleSave = () => {
    onSave(rpm);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="settings-modal-title"
      maxWidthClass="max-w-md"
    >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-rail)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] border border-[var(--studio-accent)]/25 flex items-center justify-center text-[var(--studio-accent-text)]">
              <Settings className="w-5 h-5" />
            </div>
            <h2 id="settings-modal-title" className="text-base font-semibold text-[var(--studio-ink)]">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 bg-[var(--studio-paper)]">
          <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)] p-4">
            <label
              htmlFor="rpm-slider"
              className="text-sm font-semibold text-[var(--studio-ink)] mb-3 flex items-center gap-2"
            >
              <Zap className="w-4 h-4 text-[var(--studio-accent-text)]" />
              <span>Request Rate Limit (RPM per key)</span>
            </label>
            <div className="flex items-center gap-4">
              <input
                id="rpm-slider"
                type="range"
                min="5"
                max="100"
                step="1"
                value={rpm}
                onChange={(e) => setRpm(Number(e.target.value))}
                className="flex-1 h-2 bg-[var(--studio-rule)] rounded-full appearance-none cursor-pointer accent-[var(--studio-accent)]"
              />
              <span className="w-12 text-center font-mono tabular-nums font-semibold text-[var(--studio-ink)] bg-[var(--studio-paper)] border border-[var(--studio-btn-border)] py-1.5 rounded-lg shadow-xs">
                {rpm}
              </span>
            </div>
            <p className="mt-3 text-xs text-[var(--studio-ink-muted)] leading-relaxed">
              Default is 9 requests per minute. Increase this only if your Google Cloud account has higher quotas. Setting this too high on a free tier causes 429 rate-limit pauses.
            </p>
          </div>

          {rpm > 20 && (
            <div className="flex gap-3 bg-[var(--studio-brass)]/10 border border-[var(--studio-brass)]/35 p-3.5 rounded-xl text-[var(--studio-brass)] text-xs font-medium">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p>High RPM selected. Ensure your API project has pay-as-you-go billing enabled.</p>
            </div>
          )}
        </div>

        <div className="p-5 border-t border-[var(--studio-rule)] bg-[var(--studio-rail)] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[40px] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-sm font-semibold text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 min-h-[40px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs rounded-xl font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
    </ModalShell>
  );
};

export default SettingsModal;
