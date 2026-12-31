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
  listAvailableGoogleModels,
} from '../services/geminiService';

interface ModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTtsModel: string;
  currentIntelligenceModel: string;
  currentAllowFallback: boolean;
  onSave: (ttsModel: string, intelligenceModel: string, allowFallback: boolean) => void;
  getKeyForRequest: () => string | null;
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

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isAlreadyLatest =
    ttsModel === DEFAULT_TTS_MODEL && intelligenceModel === DEFAULT_INTELLIGENCE_MODEL;

  const handleUseLatestBest = () => {
    setTtsModel(DEFAULT_TTS_MODEL);
    setIntelligenceModel(DEFAULT_INTELLIGENCE_MODEL);
    setCustomTtsInput('');
    setCustomIntelInput('');
  };

  const handleScanGoogleModels = async () => {
    const key = getKeyForRequest();
    if (!hasKeys) {
      setScanError('Connect a Google Gemini API key first to scan live models available on your account.');
      return;
    }

    setIsScanning(true);
    setScanError('');
    try {
      const models = await listAvailableGoogleModels(key || '');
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="models-modal-title"
    >
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-[#0D121C] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-cyan-950/50 text-blue-700 dark:text-cyan-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 id="models-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Google AI Models
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Choose Google Speech, Vision OCR &amp; Speaker Parsing models
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI models dialog"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6 text-sm">
          {/* Quick 1-click upgrade banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-blue-50/80 dark:bg-cyan-950/25 border border-blue-200 dark:border-cyan-900/50">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-sm">
                <Sparkles className="w-4 h-4 text-blue-700 dark:text-cyan-400" />
                <span>Recommended Latest Google Suite</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Speech: <span className="font-mono font-semibold text-slate-950 dark:text-white">{DEFAULT_TTS_MODEL}</span> · OCR &amp; Speakers:{' '}
                <span className="font-mono font-semibold text-slate-950 dark:text-white">{DEFAULT_INTELLIGENCE_MODEL}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleUseLatestBest}
              disabled={isAlreadyLatest}
              className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 shadow-sm disabled:opacity-50 whitespace-nowrap transition-colors"
            >
              {isAlreadyLatest ? 'Using Latest Best' : 'Switch to Latest Best'}
            </button>
          </div>

          {/* Speech Generation (TTS) Models */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-blue-700 dark:text-cyan-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
                Speech Generation Engine (TTS)
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Speech Generation Model">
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
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-cyan-950/30 border-blue-600 dark:border-cyan-400 shadow-sm'
                        : 'bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {model.name}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-700 dark:text-cyan-400">
                          {model.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {model.description}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {model.id}
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-blue-700 dark:text-cyan-400 shrink-0 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="custom-tts-model"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Or enter any custom Google TTS model ID
              </label>
              <input
                id="custom-tts-model"
                type="text"
                value={customTtsInput}
                onChange={(e) => setCustomTtsInput(e.target.value)}
                placeholder="e.g. gemini-3.8-flash-tts"
                className="w-full px-3 py-2 min-h-[40px] bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400"
              />
            </div>
          </section>

          {/* Vision OCR & Speaker Parsing Models */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-700 dark:text-cyan-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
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
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-cyan-950/30 border-blue-600 dark:border-cyan-400 shadow-sm'
                        : 'bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">
                          {model.name}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-700 dark:text-cyan-400">
                          {model.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                        {model.description}
                      </p>
                      <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {model.id}
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="custom-intel-model"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Or enter any custom Google Vision / Text model ID
              </label>
              <input
                id="custom-intel-model"
                type="text"
                value={customIntelInput}
                onChange={(e) => setCustomIntelInput(e.target.value)}
                placeholder="e.g. gemini-3.5-flash-lite"
                className="w-full px-3 py-2 min-h-[40px] bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400"
              />
            </div>
          </section>

          {/* Auto-fallback option */}
          <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-[#070A11] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <input
              type="checkbox"
              checked={allowFallback}
              onChange={(e) => setAllowFallback(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-700 dark:text-cyan-500 focus:ring-blue-600 dark:focus:ring-cyan-400"
            />
            <span>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Auto-fallback if a model is unavailable on my key
              </strong>{' '}
              — if Google returns 404 or access restrictions for a newer model, automatically fall back to the next compatible Google model and show which one ran.
            </span>
          </label>

          {/* Live Google Account Scanner */}
          <section className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
                  Live Google Model Discovery
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Check Google directly for newly launched models enabled on your API key.
                </p>
              </div>
              <button
                type="button"
                onClick={handleScanGoogleModels}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors disabled:opacity-50"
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
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{scanError}</span>
              </div>
            )}

            {discoveredModels.length > 0 && (
              <div className="max-h-48 overflow-y-auto custom-scrollbar border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200/70 dark:divide-slate-800">
                {discoveredModels.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#070A11] text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.id}
                      </p>
                      {item.displayName && item.displayName !== item.id && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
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
                        className="px-2.5 py-1.5 min-h-[34px] rounded bg-blue-50 dark:bg-cyan-950/50 text-blue-700 dark:text-cyan-300 font-semibold hover:bg-blue-100 dark:hover:bg-cyan-900/50"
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
                        className="px-2.5 py-1.5 min-h-[34px] rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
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
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[40px] text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApplySave}
            className="px-6 py-2.5 min-h-[40px] bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 rounded-xl font-bold text-sm shadow-sm transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Apply Models</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModelModal;
