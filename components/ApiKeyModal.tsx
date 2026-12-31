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
  const [checkStatuses, setCheckStatuses] = useState<Record<number, KeyCheckStatus>>({});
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

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleKeyChange = (index: number, value: string) => {
    const newKeys = [...keys];
    newKeys[index] = value;
    setKeys(newKeys);
    setCheckStatuses((prev) => ({ ...prev, [index]: { state: 'idle' } }));
    setError('');
  };

  const addKeyField = () => {
    setKeys([...keys, '']);
  };

  const removeKeyField = (index: number) => {
    const newKeys = keys.filter((_, i) => i !== index);
    setKeys(newKeys.length === 0 ? [''] : newKeys);
    setCheckStatuses({});
  };

  const handleTestKeys = async () => {
    const trimmed = keys.map((k) => k.trim());
    if (trimmed.every((k) => !k)) {
      setError('Enter at least one Gemini API key before testing.');
      return;
    }

    setIsTestingAll(true);
    setError('');

    const nextStatuses: Record<number, KeyCheckStatus> = {};
    trimmed.forEach((k, i) => {
      if (k) nextStatuses[i] = { state: 'checking' };
    });
    setCheckStatuses(nextStatuses);

    await Promise.all(
      trimmed.map(async (k, i) => {
        if (!k) return;
        const result = await validateApiKey(k);
        setCheckStatuses((prev) => ({
          ...prev,
          [i]: {
            state: result.valid ? 'valid' : 'invalid',
            message: result.valid ? result.reason || 'Verified with Gemini' : result.reason,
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
        `Key ${malformedIndex + 1} does not look like a valid Google Gemini API key (keys start with "AIza" and are at least 24 characters).`
      );
      return;
    }

    onSave(validKeys, rememberInBrowser);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-config-title"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-lg ${
                hasKey
                  ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                  : 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {hasKey ? <ShieldCheck className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="api-config-title" className="text-lg font-bold text-slate-900 dark:text-white">
                API Configuration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect your Google Gemini API key(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API configuration"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              How keys work &amp; privacy
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This studio runs directly in your browser. Your keys stay on your device and are sent only to Google&apos;s Gemini API when you generate speech, preview voices, detect speakers, or scan images.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Google offers a free tier with rate limits, plus paid pay-as-you-go tiers.
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                <span>Get a free Gemini key</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Your API Keys (Smart Pool rotation)
              </label>
              <button
                type="button"
                onClick={handleTestKeys}
                disabled={isTestingAll}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
              >
                {isTestingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{isTestingAll ? 'Checking...' : 'Verify Keys'}</span>
              </button>
            </div>

            {keys.map((keyVal, index) => {
              const status = checkStatuses[index];
              const isVisible = !!showKey[index];
              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Key className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type={isVisible ? 'text' : 'password'}
                        value={keyVal}
                        onChange={(e) => handleKeyChange(index, e.target.value)}
                        placeholder="AIzaSy..."
                        aria-label={`Gemini API key ${index + 1}`}
                        autoComplete="off"
                        spellCheck={false}
                        className="block w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => ({ ...prev, [index]: !prev[index] }))}
                        aria-label={isVisible ? `Hide key ${index + 1}` : `Show key ${index + 1}`}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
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
                      className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {status && status.state !== 'idle' && (
                    <p
                      className={`text-xs pl-1 ${
                        status.state === 'valid'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : status.state === 'invalid'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-500'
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
              className="mt-1 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Key</span>
            </button>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-700/70">
            <input
              type="checkbox"
              checked={rememberInBrowser}
              onChange={(e) => setRememberInBrowser(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              <strong className="font-semibold text-slate-800 dark:text-slate-100">
                Remember keys on this browser
              </strong>{' '}
              (uncheck on shared or public computers so keys clear when you close this tab)
            </span>
          </label>

          {error && (
            <div className="flex items-start gap-2 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 p-3 rounded-xl text-xs font-medium border border-red-200 dark:border-red-900/40">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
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
              className="w-full py-2.5 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-900/15 hover:border-red-200 dark:hover:border-red-900/40 text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 rounded-xl font-medium text-xs transition-all"
            >
              Disconnect All Keys
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;
