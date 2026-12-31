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
      className="border-b border-[var(--studio-rule)] bg-[var(--studio-well)]/50 px-4 sm:px-5 py-3 space-y-2.5"
      aria-label="Script Optimization Audit"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs min-w-0">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--studio-ink)]">
            <ShieldCheck className="w-4 h-4 text-[var(--studio-ready)] shrink-0" />
            <span>VO Optimized</span>
          </span>

          <span aria-hidden="true" className="text-[var(--studio-btn-border)]">·</span>

          {result.tagMode === 'six-tag' ? (
            <span
              className={`inline-flex items-center gap-1 font-mono font-semibold ${
                sixTagPass ? 'text-[var(--studio-ready)]' : 'text-[var(--studio-brass)]'
              }`}
            >
              {sixTagPass ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{sixTagPass ? '6-Tag PASS' : `Tags ${result.sixTagValidation.total}/6`}</span>
            </span>
          ) : (
            <span className="font-mono text-[var(--studio-ink-muted)]">
              {result.sixTagValidation.total} flexible cues
            </span>
          )}

          <span aria-hidden="true" className="text-[var(--studio-btn-border)]">·</span>

          <span className="font-mono text-[var(--studio-ink-muted)]">
            IPA: {result.ipaStatus}
          </span>

          {fidelityNeedsReviewCount > 0 && (
            <>
              <span aria-hidden="true" className="text-[var(--studio-btn-border)]">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--studio-brass)]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{fidelityNeedsReviewCount} review</span>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyFinal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors whitespace-nowrap"
          >
            {copiedFinal ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--studio-ready)]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Final</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestoreOriginal}
            title="Restore the exact untouched VO_ORIGINAL script"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-accent)]/40 text-xs font-semibold text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent-soft)] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Original</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse optimization audit' : 'Expand optimization audit'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors"
          >
            <span>Audit</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss optimization audit"
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-2.5 border-t border-[var(--studio-rule)] space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Optimization audit tabs">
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
                  label: `Cues (${result.sixTagValidation.total})`,
                  icon: Tag,
                },
                {
                  id: 'fidelity',
                  label: `Fidelity (${result.sourceFidelityAudit.length})`,
                  icon: CheckCircle2,
                },
                { id: 'original', label: 'Original', icon: FileText },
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
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    selected
                      ? 'bg-[var(--studio-accent)] text-white shadow-xs'
                      : 'bg-[var(--studio-paper)] border border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'summary' && (
            <div className="p-3 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] space-y-1.5 text-xs text-[var(--studio-ink)]">
              <p className="leading-relaxed">{result.summary}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[var(--studio-ink-muted)]">
                <span>Status: {result.scriptStatus}</span>
                <span>Audio QC: {result.audioReadiness}</span>
                <span>
                  Contract: {result.tagMode === 'six-tag' ? '4 body + [relaxed] [ending]' : 'Flexible tags'}
                </span>
              </div>
              {result.tagMode === 'six-tag' && !sixTagPass && result.sixTagValidation.issues.length > 0 && (
                <ul className="list-disc list-inside text-[var(--studio-brass)] space-y-0.5">
                  {result.sixTagValidation.issues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'pronunciation' && (
            <div className="max-h-44 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] divide-y divide-[var(--studio-rule-soft)]">
              {result.pronunciationMap.length === 0 ? (
                <p className="text-xs text-[var(--studio-ink-muted)] py-1">
                  No special IPA or high-risk number/acronym changes needed ({result.ipaStatus}).
                </p>
              ) : (
                result.pronunciationMap.map((item, idx) => (
                  <div key={`${item.original}-${idx}`} className="py-2 first:pt-0 last:pb-0 text-xs space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-mono font-semibold text-[var(--studio-ink)]">
                        {item.original}
                      </span>
                      <span aria-hidden="true" className="text-[var(--studio-ink-muted)]">→</span>
                      <span className="font-mono font-semibold text-[var(--studio-indigo)]">
                        {item.rendered}
                      </span>
                      <span className="ml-auto font-mono text-[var(--studio-ink-muted)]">
                        {item.confidence}
                      </span>
                    </div>
                    <p className="text-[var(--studio-ink-muted)]">
                      {item.intendedReading} · {item.reason}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'tags' && (
            <div className="max-h-44 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] space-y-1">
              <div className="flex flex-wrap gap-2 font-mono text-xs text-[var(--studio-ink-muted)] pb-1">
                <span>Body: {result.sixTagValidation.bodyCount}</span>
                <span>·</span>
                <span>Ending pair: {result.sixTagValidation.suffixExact ? '[relaxed] [ending]' : 'missing'}</span>
                <span>·</span>
                <span>Total: {result.sixTagValidation.total}</span>
              </div>
              <div className="divide-y divide-[var(--studio-rule-soft)]">
                {result.deliveryTagAudit.map((entry, idx) => (
                  <div key={`${entry.tag}-${idx}`} className="flex flex-wrap items-baseline gap-2 py-1.5 text-xs">
                    <span className="font-mono font-semibold text-[var(--studio-accent-text)] shrink-0">
                      {entry.tag}
                    </span>
                    <span className="text-[var(--studio-ink)] min-w-0 flex-1">
                      {entry.reason}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'fidelity' && (
            <div className="max-h-44 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] divide-y divide-[var(--studio-rule-soft)]">
              {result.sourceFidelityAudit.map((entry, idx) => {
                const ok = entry.status.toUpperCase() === 'PASS';
                return (
                  <div key={`${entry.check}-${idx}`} className="flex items-start gap-2 py-2 first:pt-0 last:pb-0 text-xs">
                    {ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-ready)] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-brass)] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-[var(--studio-ink)]">
                        {entry.check}
                      </span>
                      <span className="mx-1.5 text-[var(--studio-ink-muted)]">·</span>
                      <span className={ok ? 'text-[var(--studio-ready)] font-mono' : 'text-[var(--studio-brass)] font-mono'}>
                        {entry.status}
                      </span>
                      <p className="text-[var(--studio-ink-muted)]">{entry.note}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'original' && (
            <pre className="max-h-44 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-paper)] border border-[var(--studio-rule)] text-xs text-[var(--studio-ink)] whitespace-pre-wrap break-words font-sans leading-relaxed">
              {result.voOriginal}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

export default ScriptOptimizerPanel;
