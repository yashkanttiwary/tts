import React, { useState, useEffect } from 'react';
import {
  Key,
  X,
  Trash2,
  Plus,
  ShieldCheck,
  Layers,
  AlertCircle,
  Eye,
  EyeOff,
  ExternalLink,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { isValidGeminiKeyFormat, validateApiKey } from '../services/geminiService';
import ModalShell from './ModalShell';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (keys: string[], rememberInBrowser: boolean) => void;
  onDisconnect: () => void;
  hasKey: boolean;
  currentKeys: string[];
  rememberKeys: boolean;
}

type KeyCheckStatus = { state: 'idle' | 'checking' | 'valid' | 'invalid'; message?: string };

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDisconnect,
  hasKey,
  currentKeys,
  rememberKeys: initialRemember,
}) => {
  const [keys, setKeys] = useState<string[]>(['']);
  const [showKey, setShowKey] = useState<Record<number, boolean>>({});
  const [checkStatuses, setCheckStatuses] = useState<Record<string, KeyCheckStatus>>({});
  const [rememberInBrowser, setRememberInBrowser] = useState<boolean>(initialRemember);
  const [isTestingAll, setIsTestingAll] = useState<boolean>(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setKeys(currentKeys.length > 0 ? currentKeys : ['']);
      setShowKey({});
      setCheckStatuses({});
      setRememberInBrowser(initialRemember);
      setError('');
    }
  }, [isOpen, currentKeys, initialRemember]);

  const handleKeyChange = (index: number, value: string) => {
    const newKeys = [...keys];
    newKeys[index] = value;
    setKeys(newKeys);
    setError('');
  };

  const addKeyField = () => {
    setKeys([...keys, '']);
  };

  const removeKeyField = (index: number) => {
    const newKeys = keys.filter((_, i) => i !== index);
    setKeys(newKeys.length === 0 ? [''] : newKeys);
    setShowKey({});
  };

  const handleTestKeys = async () => {
    const trimmed = keys.map((k) => k.trim());
    const uniqueKeys: string[] = Array.from(new Set<string>(trimmed.filter(Boolean)));
    if (uniqueKeys.length === 0) {
      setError('Enter at least one Gemini API key before testing.');
      return;
    }

    setIsTestingAll(true);
    setError('');

    const nextStatuses: Record<string, KeyCheckStatus> = {};
    uniqueKeys.forEach((k) => {
      nextStatuses[k] = { state: 'checking' };
    });
    setCheckStatuses((prev) => ({ ...prev, ...nextStatuses }));

    await Promise.all(
      uniqueKeys.map(async (k) => {
        const result = await validateApiKey(k);
        setCheckStatuses((prev) => ({
          ...prev,
          [k]: {
            state: result.valid ? 'valid' : 'invalid',
            message: result.valid
              ? result.reason || 'Key accepted (TTS quota & model access checked on generation)'
              : result.reason,
          },
        }));
      })
    );

    setIsTestingAll(false);
  };

  const handleSave = () => {
    const validKeys: string[] = Array.from(
      new Set<string>(keys.map((k) => k.trim()).filter((k) => k.length > 0))
    );

    if (validKeys.length === 0) {
      setError('Please enter at least one Google Gemini API key.');
      return;
    }

    const malformedIndex = validKeys.findIndex((k) => !isValidGeminiKeyFormat(k));
    if (malformedIndex !== -1) {
      setError(
        `Key ${malformedIndex + 1} does not look like a valid Google Gemini API key (keys start with "AIza" or "AQ." and are at least 24 characters).`
      );
      return;
    }

    onSave(validKeys, rememberInBrowser);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="api-config-title"
      maxWidthClass="max-w-lg"
    >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-rail)] shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                hasKey
                  ? 'border-[var(--studio-ready)]/35 bg-[var(--studio-ready-soft)] text-[var(--studio-ready)]'
                  : 'border-[var(--studio-accent)]/25 bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
              }`}
            >
              {hasKey ? <ShieldCheck className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="api-config-title" className="text-base font-semibold text-[var(--studio-ink)]">
                API Configuration
              </h2>
              <p className="text-xs text-[var(--studio-ink-muted)]">
                Connect your Google Gemini API key(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API configuration"
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-5 bg-[var(--studio-paper)]">
          <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)] p-4 space-y-2">
            <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
              How keys work &amp; privacy
            </h3>
            <p className="text-xs text-[var(--studio-ink-muted)] leading-relaxed">
              Your optional personal keys stay in your browser and are sent only when generating speech, auditioning live voices, detecting speakers, or scanning images.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-[var(--studio-ink-muted)]">
                Google offers a free tier with rate limits, plus pay-as-you-go tiers.
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-accent-text)] whitespace-nowrap transition-colors"
              >
                <span>Get a free Gemini key</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-semibold text-[var(--studio-ink)]">
                Your API Keys (Smart Pool rotation)
              </label>
              <button
                type="button"
                onClick={handleTestKeys}
                disabled={isTestingAll}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] shadow-xs text-xs font-semibold text-[var(--studio-accent-text)] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isTestingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{isTestingAll ? 'Checking...' : 'Verify Keys'}</span>
              </button>
            </div>

            {keys.map((keyVal, index) => {
              const trimmedKey = keyVal.trim();
              const status = trimmedKey ? checkStatuses[trimmedKey] : undefined;
              const isVisible = !!showKey[index];
              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Key className="h-4 w-4 text-[var(--studio-ink-muted)]" />
                      </div>
                      <input
                        type={isVisible ? 'text' : 'password'}
                        value={keyVal}
                        onChange={(e) => handleKeyChange(index, e.target.value)}
                        placeholder="AIzaSy... or AQ...."
                        aria-label={`Gemini API key ${index + 1}`}
                        autoComplete="off"
                        spellCheck={false}
                        className="block w-full pl-10 pr-10 py-2.5 min-h-[42px] bg-[var(--studio-well)] border border-[var(--studio-btn-border)] rounded-xl text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)] transition-colors font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => ({ ...prev, [index]: !prev[index] }))}
                        aria-label={isVisible ? `Hide key ${index + 1}` : `Show key ${index + 1}`}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer"
                      >
                        {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeKeyField(index)}
                      disabled={keys.length <= 1 && keyVal === ''}
                      aria-label={`Remove key ${index + 1}`}
                      title="Remove key"
                      className="p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:border-[var(--studio-tally)]/45 hover:bg-[var(--studio-tally)]/10 rounded-xl transition-colors disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {status && status.state !== 'idle' && (
                    <p
                      className={`text-xs pl-1 font-medium ${
                        status.state === 'valid'
                          ? 'text-[var(--studio-ready)]'
                          : status.state === 'invalid'
                          ? 'text-[var(--studio-tally)]'
                          : 'text-[var(--studio-ink-muted)]'
                      }`}
                    >
                      {status.state === 'checking' ? 'Verifying with Google Gemini...' : status.message}
                    </p>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={addKeyField}
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] shadow-xs text-xs font-semibold text-[var(--studio-accent-text)] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Key</span>
            </button>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[var(--studio-ink-muted)] cursor-pointer bg-[var(--studio-well)] p-3.5 rounded-xl border border-[var(--studio-rule)]">
            <input
              type="checkbox"
              checked={rememberInBrowser}
              onChange={(e) => setRememberInBrowser(e.target.checked)}
              className="mt-0.5 rounded border-[var(--studio-btn-border)] accent-[var(--studio-accent)] focus:ring-[var(--studio-accent)]"
            />
            <span>
              <strong className="font-semibold text-[var(--studio-ink)]">
                Remember keys on this browser
              </strong>{' '}
              (uncheck on shared or public computers so keys clear when you close this tab)
            </span>
          </label>

          {error && (
            <div className="flex items-start gap-2 text-[var(--studio-tally)] bg-[var(--studio-tally)]/10 p-3.5 rounded-xl text-xs font-semibold border border-[var(--studio-tally)]/35">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[var(--studio-rule)] bg-[var(--studio-rail)] shrink-0 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-3 min-h-[44px] px-4 bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Save &amp; Connect Keys</span>
          </button>

          {hasKey && (
            <button
              type="button"
              onClick={() => {
                onDisconnect();
                onClose();
              }}
              className="w-full py-2.5 min-h-[40px] px-4 inline-flex items-center justify-center gap-1.5 bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] hover:border-[var(--studio-tally)]/50 hover:bg-[var(--studio-tally)]/10 text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] rounded-xl font-semibold text-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Disconnect All Keys</span>
            </button>
          )}
        </div>
    </ModalShell>
  );
};

export default ApiKeyModal;
