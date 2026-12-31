import React from 'react';
import { HelpCircle, X, Key, Smartphone, FileText, Users, ShieldCheck } from 'lucide-react';
import ModalShell from './ModalShell';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenApiModal: () => void;
}

const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, onOpenApiModal }) => {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="help-modal-title"
      maxWidthClass="max-w-lg"
      containerClassName="max-h-[85vh]"
    >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-rail)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] border border-[var(--studio-accent)]/25 flex items-center justify-center text-[var(--studio-accent-text)]">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h2 id="help-modal-title" className="text-base font-semibold text-[var(--studio-ink)]">
              How Tiwary Voice Studio Works
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help guide"
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar space-y-3.5 text-sm text-[var(--studio-ink-muted)] bg-[var(--studio-paper)]">
          <div className="flex gap-3.5 p-3.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]/60">
            <div className="w-8 h-8 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
              <Key className="w-4 h-4" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[var(--studio-ink)]">1. API Key &amp; Smart Pool</h3>
              <p className="text-xs leading-relaxed">
                Uses your server&apos;s API key automatically when available, or your own Google Gemini API key(s). Adding 2 or more keys lets the Smart Key Pool rotate automatically if a limit is hit.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApiModal();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] shadow-xs text-xs font-semibold text-[var(--studio-accent-text)] transition-colors cursor-pointer"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Open API Configuration</span>
              </button>
            </div>
          </div>

          <div className="flex gap-3.5 p-3.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]/60">
            <div className="w-8 h-8 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-[var(--studio-ink)]">2. Live Monitoring &amp; Screen-Off Playback</h3>
              <p className="text-xs leading-relaxed">
                Turn on Monitor Live to hear each segment as it renders. When finished, background media controls keep playback running smoothly even if your screen locks.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5 p-3.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]/60">
            <div className="w-8 h-8 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-[var(--studio-ink)]">3. Importing Documents &amp; Images</h3>
              <p className="text-xs leading-relaxed">
                PDF, Word (.docx), Markdown, and text files parse locally in your browser. Photos/images use Gemini Vision OCR for crisp accuracy, or offline OCR inside your browser.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5 p-3.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]/60">
            <div className="w-8 h-8 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-[var(--studio-ink)]">4. Multi-Speaker Casting</h3>
              <p className="text-xs leading-relaxed">
                Turn on Multi-Speaker Casting, click Detect Speakers, and assign any of our 12 studio voices to each character. Re-detect after editing lines to keep cues synced.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5 p-3.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]/60">
            <div className="w-8 h-8 rounded-lg bg-[var(--studio-ready-soft)] text-[var(--studio-ready)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-[var(--studio-ink)]">5. Cached Auditions &amp; Local History</h3>
              <p className="text-xs leading-relaxed">
                Voice auditions synthesize via your connected key the first time (unless a local sample is bundled) and are cached in your browser so replays stay instant and quota-free. Recent scripts stay saved locally.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--studio-rule)] bg-[var(--studio-rail)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[40px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs rounded-xl font-semibold text-sm transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
    </ModalShell>
  );
};

export default HelpModal;
