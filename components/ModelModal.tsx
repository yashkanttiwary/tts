import React, { useState, useEffect } from 'react';
import {
  Cpu,
  X,
  Check,
  Sparkles,
  RefreshCw,
  Loader2,
  AlertCircle,
  Volume2,
  Eye,
  Save,
} from 'lucide-react';
import { DiscoveredGoogleModel } from '../types';
import {
  DEFAULT_INTELLIGENCE_MODEL,
  DEFAULT_TTS_MODEL,
  INTELLIGENCE_MODEL_CATALOG,
  TTS_MODEL_CATALOG,
  KeyProvider,
  listAvailableGoogleModels,
} from '../services/geminiService';
import ModalShell from './ModalShell';

interface ModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTtsModel: string;
  currentIntelligenceModel: string;
  currentAllowFallback: boolean;
  onSave: (ttsModel: string, intelligenceModel: string, allowFallback: boolean) => void;
  getKeyForRequest: () => KeyProvider;
  hasKeys: boolean;
}

const ModelModal: React.FC<ModelModalProps> = ({
  isOpen,
  onClose,
  currentTtsModel,
  currentIntelligenceModel,
  currentAllowFallback,
  onSave,
  getKeyForRequest,
  hasKeys,
}) => {
  const [ttsModel, setTtsModel] = useState(currentTtsModel);
  const [intelligenceModel, setIntelligenceModel] = useState(currentIntelligenceModel);
  const [allowFallback, setAllowFallback] = useState(currentAllowFallback);
  const [customTtsInput, setCustomTtsInput] = useState('');
  const [customIntelInput, setCustomIntelInput] = useState('');

  const [isScanning, setIsScanning] = useState(false);
  const [discoveredModels, setDiscoveredModels] = useState<DiscoveredGoogleModel[]>([]);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTtsModel(currentTtsModel);
      setIntelligenceModel(currentIntelligenceModel);
      setAllowFallback(currentAllowFallback);
      setCustomTtsInput(
        TTS_MODEL_CATALOG.some((m) => m.id === currentTtsModel) ? '' : currentTtsModel
      );
      setCustomIntelInput(
        INTELLIGENCE_MODEL_CATALOG.some((m) => m.id === currentIntelligenceModel)
          ? ''
          : currentIntelligenceModel
      );
      setScanError('');
    }
  }, [isOpen, currentTtsModel, currentIntelligenceModel, currentAllowFallback]);

  const isAlreadyLatest =
    ttsModel === DEFAULT_TTS_MODEL && intelligenceModel === DEFAULT_INTELLIGENCE_MODEL;

  const handleUseLatestBest = () => {
    setTtsModel(DEFAULT_TTS_MODEL);
    setIntelligenceModel(DEFAULT_INTELLIGENCE_MODEL);
    setCustomTtsInput('');
    setCustomIntelInput('');
  };

  const handleScanGoogleModels = async () => {
    if (!hasKeys) {
      setScanError('Connect a Google Gemini API key first to scan live models available on your account.');
      return;
    }

    setIsScanning(true);
    setScanError('');
    try {
      const models = await listAvailableGoogleModels(getKeyForRequest());
      if (models.length === 0) {
        setScanError('No compatible Gemini models were returned for this API key.');
      }
      setDiscoveredModels(models);
    } catch (err: any) {
      setScanError(err?.message || 'Failed to scan Google models.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleApplySave = () => {
    const finalTts = (customTtsInput.trim() || ttsModel).trim() || DEFAULT_TTS_MODEL;
    const finalIntel =
      (customIntelInput.trim() || intelligenceModel).trim() || DEFAULT_INTELLIGENCE_MODEL;
    onSave(finalTts, finalIntel, allowFallback);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="models-modal-title"
      maxWidthClass="max-w-2xl"
      containerClassName="max-h-[90vh]"
    >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-rail)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] border border-[var(--studio-accent)]/25 flex items-center justify-center text-[var(--studio-accent-text)]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 id="models-modal-title" className="text-base font-semibold text-[var(--studio-ink)]">
                Google AI Models
              </h2>
              <p className="text-xs text-[var(--studio-ink-muted)]">
                Choose Google Speech, Vision OCR &amp; Speaker Parsing models
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI models dialog"
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6 text-sm bg-[var(--studio-paper)]">
          {/* Quick 1-click upgrade strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--studio-ink)] text-sm">
                <Sparkles className="w-4 h-4 text-[var(--studio-brass)]" />
                <span>Recommended Latest Google Suite</span>
              </div>
              <p className="text-xs text-[var(--studio-ink-muted)]">
                Speech: <span className="font-mono font-semibold text-[var(--studio-ink)]">{DEFAULT_TTS_MODEL}</span> · OCR &amp; Speakers:{' '}
                <span className="font-mono font-semibold text-[var(--studio-ink)]">{DEFAULT_INTELLIGENCE_MODEL}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleUseLatestBest}
              disabled={isAlreadyLatest}
              className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-default"
            >
              {isAlreadyLatest ? 'Using Latest Best' : 'Switch to Latest Best'}
            </button>
          </div>

          {/* Speech Generation (TTS) Models */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center">
                <Volume2 className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono">
                Speech Generation Engine (TTS)
              </h3>
            </div>

            <div className="space-y-2" role="radiogroup" aria-label="Speech Generation Model">
              {TTS_MODEL_CATALOG.map((model) => {
                const isSelected = !customTtsInput.trim() && ttsModel === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setTtsModel(model.id);
                      setCustomTtsInput('');
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] shadow-xs'
                        : 'border-[var(--studio-btn-border)] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[var(--studio-ink)]">
                          {model.name}
                        </span>
                        <span className="text-xs font-semibold text-[var(--studio-brass)]">
                          {model.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--studio-ink-muted)] leading-relaxed">
                        {model.description}
                      </p>
                      <p className="text-xs font-mono text-[var(--studio-ink-muted)]">
                        {model.id}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="custom-tts-model"
                className="block text-xs text-[var(--studio-ink-muted)] mb-1.5 font-medium"
              >
                Or enter any custom Google TTS model ID
              </label>
              <input
                id="custom-tts-model"
                type="text"
                value={customTtsInput}
                onChange={(e) => setCustomTtsInput(e.target.value)}
                placeholder="e.g. gemini-3.8-flash-tts"
                className="w-full px-3.5 py-2.5 min-h-[40px] bg-[var(--studio-well)] border border-[var(--studio-btn-border)] rounded-xl text-xs font-mono text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
              />
            </div>
          </section>

          {/* Vision OCR & Speaker Parsing Models */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center">
                <Eye className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono">
                Vision OCR &amp; Speaker Parsing Model
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Vision and Speaker Parsing Model">
              {INTELLIGENCE_MODEL_CATALOG.map((model) => {
                const isSelected = !customIntelInput.trim() && intelligenceModel === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setIntelligenceModel(model.id);
                      setCustomIntelInput('');
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] shadow-xs'
                        : 'border-[var(--studio-btn-border)] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-xs text-[var(--studio-ink)]">
                          {model.name}
                        </span>
                        <span className="text-xs font-semibold text-[var(--studio-brass)]">
                          {model.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--studio-ink-muted)] leading-snug">
                        {model.description}
                      </p>
                      <p className="text-xs font-mono text-[var(--studio-ink-muted)] truncate">
                        {model.id}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="custom-intel-model"
                className="block text-xs text-[var(--studio-ink-muted)] mb-1.5 font-medium"
              >
                Or enter any custom Google Vision / Text model ID
              </label>
              <input
                id="custom-intel-model"
                type="text"
                value={customIntelInput}
                onChange={(e) => setCustomIntelInput(e.target.value)}
                placeholder="e.g. gemini-3.5-flash-lite"
                className="w-full px-3.5 py-2.5 min-h-[40px] bg-[var(--studio-well)] border border-[var(--studio-btn-border)] rounded-xl text-xs font-mono text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
              />
            </div>
          </section>

          {/* Auto-fallback option */}
          <label className="flex items-start gap-2.5 text-xs text-[var(--studio-ink-muted)] cursor-pointer bg-[var(--studio-well)] p-3.5 rounded-xl border border-[var(--studio-rule)]">
            <input
              type="checkbox"
              checked={allowFallback}
              onChange={(e) => setAllowFallback(e.target.checked)}
              className="mt-0.5 rounded border-[var(--studio-btn-border)] accent-[var(--studio-accent)] focus:ring-[var(--studio-accent)]"
            />
            <span>
              <strong className="font-semibold text-[var(--studio-ink)]">
                Auto-fallback if a model is unavailable on my key
              </strong>{' '}
              — if Google returns 404 or access restrictions for a newer model, automatically fall back to the next compatible Google model and show which one ran.
            </span>
          </label>

          {/* Live Google Account Scanner */}
          <section className="space-y-3 pt-4 border-t border-[var(--studio-rule)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono">
                  Live Google Model Discovery
                </h3>
                <p className="text-xs text-[var(--studio-ink-muted)]">
                  Check Google directly for newly launched models enabled on your API key.
                </p>
              </div>
              <button
                type="button"
                onClick={handleScanGoogleModels}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold border border-[var(--studio-btn-border)] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] shadow-xs text-[var(--studio-ink)] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isScanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{isScanning ? 'Scanning Google...' : 'Scan Live Models'}</span>
              </button>
            </div>

            {scanError && (
              <div className="flex items-start gap-2 p-3.5 rounded-xl bg-[var(--studio-brass)]/10 border border-[var(--studio-brass)]/35 text-xs text-[var(--studio-brass)] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{scanError}</span>
              </div>
            )}

            {discoveredModels.length > 0 && (
              <div className="max-h-48 overflow-y-auto custom-scrollbar rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-well)]/60 divide-y divide-[var(--studio-rule-soft)]">
                {discoveredModels.map((item) => (
                  <div
                    key={item.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-mono font-semibold text-[var(--studio-ink)] truncate">
                        {item.id}
                      </p>
                      {item.displayName && item.displayName !== item.id && (
                        <p className="text-xs text-[var(--studio-ink-muted)] truncate">
                          {item.displayName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTtsModel(item.id);
                          setCustomTtsInput(
                            TTS_MODEL_CATALOG.some((m) => m.id === item.id) ? '' : item.id
                          );
                        }}
                        className="px-2.5 py-1.5 min-h-[32px] rounded-lg border border-[var(--studio-accent)]/35 bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] font-semibold hover:bg-[var(--studio-accent)] hover:text-[var(--studio-accent-ink)] transition-colors cursor-pointer"
                      >
                        Use Speech
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIntelligenceModel(item.id);
                          setCustomIntelInput(
                            INTELLIGENCE_MODEL_CATALOG.some((m) => m.id === item.id) ? '' : item.id
                          );
                        }}
                        className="px-2.5 py-1.5 min-h-[32px] rounded-lg border border-[var(--studio-btn-border)] bg-[var(--studio-btn)] text-[var(--studio-ink)] font-semibold hover:bg-[var(--studio-btn-hover)] transition-colors cursor-pointer"
                      >
                        Use OCR
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[var(--studio-rule)] bg-[var(--studio-rail)] flex justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[40px] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-sm font-semibold text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApplySave}
            className="px-5 py-2.5 min-h-[40px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs rounded-xl font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Apply Models</span>
          </button>
        </div>
    </ModalShell>
  );
};

export default ModelModal;
