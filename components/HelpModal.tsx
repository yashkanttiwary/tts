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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-indigo-500" />
            <h2 id="help-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              How Gemini Voice Studio Works
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help guide"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar space-y-5 text-sm text-slate-600 dark:text-slate-300">
          <div className="flex gap-3">
            <Key className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-900 dark:text-white">1. Connect a Google Gemini API Key</h3>
              <p className="text-xs leading-relaxed">
                This studio is a direct browser tool powered by your own Google Gemini API key (free tier or paid). Adding 2 or more keys lets the Smart Key Pool rotate automatically if one key hits a rate limit.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApiModal();
                }}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline pt-0.5"
              >
                Open API Configuration →
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <Smartphone className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-900 dark:text-white">2. Background &amp; Screen-Off Playback</h3>
              <p className="text-xs leading-relaxed">
                During long generations with Live Preview enabled, and while playing finished audio, the app keeps a live media session active with lock-screen play/pause/stop controls so listening continues even if your phone screen turns off.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <FileText className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-900 dark:text-white">3. Importing Documents &amp; Images</h3>
              <p className="text-xs leading-relaxed">
                PDF, Word (.docx), Markdown, and text files are read locally in your browser. Photos/images use Gemini Vision AI when a key is connected (for exact accuracy), or local offline OCR if you prefer keeping images on your device.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Users className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-900 dark:text-white">4. Multi-Speaker Casting</h3>
              <p className="text-xs leading-relaxed">
                Turn on Multi-Speaker Casting, click Detect Speakers, and assign different voices to each character. If you edit the script afterward, detect speakers again so the new lines are read.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-900 dark:text-white">5. Privacy &amp; Local Drafts</h3>
              <p className="text-xs leading-relaxed">
                Your drafts, settings, and recent script history are saved locally in your browser. Nothing is stored on any app server — requests go strictly from your browser to Google&apos;s Gemini API.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpModal;
