import React, { useEffect } from 'react';
import { HelpCircle, X, Key, Smartphone, FileText, Users, ShieldCheck } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenApiModal: () => void;
}

const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, onOpenApiModal }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-[#0D121C] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16]">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-blue-700 dark:text-cyan-400" />
            <h2 id="help-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              How Tiwary Voice Studio Works
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help guide"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar space-y-5 text-sm text-slate-600 dark:text-slate-300">
          <div className="flex gap-3">
            <Key className="w-5 h-5 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white">1. API Key &amp; Smart Pool</h3>
              <p className="text-xs leading-relaxed">
                Uses your server&apos;s API key automatically when available, or your own Google Gemini API key(s). Adding 2 or more keys lets the Smart Key Pool rotate automatically if a limit is hit.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApiModal();
                }}
                className="text-xs font-bold text-blue-700 dark:text-cyan-400 hover:underline pt-0.5"
              >
                Open API Configuration →
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <Smartphone className="w-5 h-5 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white">2. Live Monitoring &amp; Screen-Off Playback</h3>
              <p className="text-xs leading-relaxed">
                Turn on Monitor Live to hear each segment as it renders. When finished, background media controls keep playback running smoothly even if your screen locks.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <FileText className="w-5 h-5 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white">3. Importing Documents &amp; Images</h3>
              <p className="text-xs leading-relaxed">
                PDF, Word (.docx), Markdown, and text files parse locally in your browser. Photos/images use Gemini Vision OCR for crisp accuracy, or offline OCR inside your browser.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Users className="w-5 h-5 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white">4. Multi-Speaker Casting</h3>
              <p className="text-xs leading-relaxed">
                Turn on Multi-Speaker Casting, click Detect Speakers, and assign any of our 12 studio voices to each character. Re-detect after editing lines to keep cues synced.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white">5. Instant Static Auditions &amp; History</h3>
              <p className="text-xs leading-relaxed">
                Pre-recorded studio voice auditions play instantaneously without consuming API quota, and your recent scripts stay saved locally in your browser.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[40px] bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 rounded-xl font-bold text-sm transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpModal;
