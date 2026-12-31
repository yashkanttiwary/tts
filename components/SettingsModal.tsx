import React, { useState, useEffect } from 'react';
import { Settings, X, Save, AlertTriangle, Zap } from 'lucide-react';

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

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(rpm);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="relative w-full max-w-md bg-white dark:bg-[#0D121C] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16]">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-700 dark:text-cyan-400" />
            <h2 id="settings-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label
              htmlFor="rpm-slider"
              className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-2"
            >
              <Zap className="w-4 h-4 text-blue-700 dark:text-cyan-400" />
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
                className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-700 dark:accent-cyan-400"
              />
              <span className="w-12 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 py-1 rounded">
                {rpm}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Default is 9 requests per minute. Increase this only if your Google Cloud account has higher quotas. Setting this too high on a free tier causes 429 rate-limit pauses.
            </p>
          </div>

          {rpm > 20 && (
            <div className="flex gap-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 p-3 rounded-lg text-amber-900 dark:text-amber-200 text-xs">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p>High RPM selected. Ensure your API project has pay-as-you-go billing enabled.</p>
            </div>
          )}
        </div>

        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[40px] text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 min-h-[40px] bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 rounded-xl font-bold text-sm shadow-sm transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
