import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  X,
  FileText,
  Languages,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import { ScriptOptimizationResult } from '../services/geminiService';

interface ScriptOptimizerPanelProps {
  result: ScriptOptimizationResult;
  onRestoreOriginal: () => void;
  onDismiss: () => void;
}

type AuditTab = 'summary' | 'pronunciation' | 'tags' | 'fidelity' | 'original';

const ScriptOptimizerPanel: React.FC<ScriptOptimizerPanelProps> = ({
  result,
  onRestoreOriginal,
  onDismiss,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<AuditTab>('summary');
  const [copiedFinal, setCopiedFinal] = useState(false);

  const sixTagPass = result.sixTagValidation.passed;
  const fidelityNeedsReviewCount = result.sourceFidelityAudit.filter(
    (item) => item.status.toUpperCase() !== 'PASS'
  ).length;

  const handleCopyFinal = async () => {
    try {
      await navigator.clipboard.writeText(result.voTtsFinal);
      setCopiedFinal(true);
      setTimeout(() => setCopiedFinal(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080C15] px-4 sm:px-5 py-3 space-y-2.5"
      aria-label="Script Optimization Audit"
    >
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-700 dark:text-cyan-400 shrink-0" />
            <span>VO Optimized</span>
          </span>

          {result.tagMode === 'six-tag' ? (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold ${
                sixTagPass
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
                  : 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70'
              }`}
            >
              {sixTagPass ? (
                <CheckCircle2 className="w-3 h-3 shrink-0" />
              ) : (
                <AlertTriangle className="w-3 h-3 shrink-0" />
              )}
              <span>
                {sixTagPass
                  ? '6-Tag PASS'
                  : `Tags ${result.sixTagValidation.total}/6`}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-mono font-medium text-slate-700 dark:text-slate-300">
              {result.sixTagValidation.total} flexible tags
            </span>
          )}

          <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D121C] text-[11px] font-mono text-slate-700 dark:text-slate-300">
            IPA: {result.ipaStatus}
          </span>

          {fidelityNeedsReviewCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-[11px] font-semibold text-amber-900 dark:text-amber-300">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>{fidelityNeedsReviewCount} review</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyFinal}
            className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D121C] text-[11px] font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400 transition-colors whitespace-nowrap"
          >
            {copiedFinal ? (
              <>
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy Final</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestoreOriginal}
            title="Restore the exact untouched VO_ORIGINAL script"
            className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D121C] text-[11px] font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Restore Original</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse optimization audit' : 'Expand optimization audit'}
            className="inline-flex items-center gap-1 px-2 py-1 min-h-[30px] rounded-md text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span>Audit</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss optimization audit"
            className="p-1 min-w-[30px] min-h-[30px] flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Audit Details */}
      {expanded && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B101B] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Optimization audit tabs">
            {(
              [
                { id: 'summary', label: 'Summary', icon: ShieldCheck },
                {
                  id: 'pronunciation',
                  label: `Pronunciation (${result.pronunciationMap.length})`,
                  icon: Languages,
                },
                {
                  id: 'tags',
                  label: `Tags (${result.sixTagValidation.total})`,
                  icon: Tag,
                },
                {
                  id: 'fidelity',
                  label: `Fidelity (${result.sourceFidelityAudit.length})`,
                  icon: CheckCircle2,
                },
                { id: 'original', label: 'VO_ORIGINAL', icon: FileText },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'summary' && (
            <div className="space-y-2 text-xs text-slate-800 dark:text-slate-200">
              <p>{result.summary}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                <span>Status: {result.scriptStatus}</span>
                <span>Audio QC: {result.audioReadiness}</span>
                <span>
                  Contract: {result.tagMode === 'six-tag' ? '4 body + [relaxed] [ending]' : 'Flexible tags'}
                </span>
              </div>
              {result.tagMode === 'six-tag' && !sixTagPass && result.sixTagValidation.issues.length > 0 && (
                <ul className="list-disc list-inside text-[11px] text-amber-900 dark:text-amber-300 space-y-0.5">
                  {result.sixTagValidation.issues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'pronunciation' && (
            <div className="max-h-44 overflow-y-auto custom-scrollbar space-y-1.5">
              {result.pronunciationMap.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  No special IPA or high-risk number/acronym changes needed ({result.ipaStatus}).
                </p>
              ) : (
                result.pronunciationMap.map((item, idx) => (
                  <div
                    key={`${item.original}-${idx}`}
                    className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] px-2.5 py-2 text-[11px] space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {item.original}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">→</span>
                      <span className="font-mono font-semibold text-violet-700 dark:text-violet-300">
                        {item.rendered}
                      </span>
                      <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        {item.confidence}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      {item.intendedReading} · {item.reason}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'tags' && (
            <div className="max-h-44 overflow-y-auto custom-scrollbar space-y-1.5">
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                <span>Body: {result.sixTagValidation.bodyCount}</span>
                <span>·</span>
                <span>Ending pair: {result.sixTagValidation.suffixExact ? '[relaxed] [ending]' : 'missing'}</span>
                <span>·</span>
                <span>Total: {result.sixTagValidation.total}</span>
              </div>
              {result.deliveryTagAudit.map((entry, idx) => (
                <div
                  key={`${entry.tag}-${idx}`}
                  className="flex flex-wrap items-baseline gap-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] px-2.5 py-1.5 text-[11px]"
                >
                  <span className="font-mono font-semibold text-blue-800 dark:text-cyan-300 shrink-0">
                    {entry.tag}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 min-w-0 flex-1">
                    {entry.reason}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'fidelity' && (
            <div className="max-h-44 overflow-y-auto custom-scrollbar space-y-1.5">
              {result.sourceFidelityAudit.map((entry, idx) => {
                const ok = entry.status.toUpperCase() === 'PASS';
                return (
                  <div
                    key={`${entry.check}-${idx}`}
                    className="flex items-start gap-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] px-2.5 py-1.5 text-[11px]"
                  >
                    {ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {entry.check}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className={ok ? 'text-emerald-700 dark:text-emerald-300 font-mono' : 'text-amber-800 dark:text-amber-300 font-mono'}>
                        {entry.status}
                      </span>
                      <p className="text-slate-600 dark:text-slate-400">{entry.note}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'original' && (
            <pre className="max-h-44 overflow-y-auto custom-scrollbar rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070A11] p-2.5 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words font-sans">
              {result.voOriginal}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

export default ScriptOptimizerPanel;
