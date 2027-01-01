import React, { useEffect, useState } from 'react';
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
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<AuditTab>('summary');
  const [copiedFinal, setCopiedFinal] = useState(false);

  const sixTagPass = result.sixTagValidation.passed;
  const fidelityNeedsReviewCount = result.sourceFidelityAudit.filter(
    (item) => item.status.toUpperCase() !== 'PASS'
  ).length;

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const handleCopyFinal = async () => {
    try {
      await navigator.clipboard.writeText(result.voTtsFinal);
      setCopiedFinal(true);
      setTimeout(() => setCopiedFinal(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const renderAuditBody = () => (
    <div className="space-y-3">
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        role="tablist"
        aria-label="Optimization audit tabs"
      >
        {(
          [
            { id: 'summary', label: 'Summary', icon: ShieldCheck },
            {
              id: 'tags',
              label: `Cues (${result.sixTagValidation.total})`,
              icon: Tag,
            },
            {
              id: 'pronunciation',
              label: `IPA (${result.pronunciationMap.length})`,
              icon: Languages,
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                selected
                  ? 'bg-[var(--studio-accent)] text-white shadow-xs'
                  : 'bg-[var(--studio-well)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'summary' && (
        <div className="p-3.5 rounded-xl bg-[var(--studio-well)]/70 space-y-2.5 text-xs text-[var(--studio-ink)]">
          <p className="leading-relaxed text-[13px]">{result.summary}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--studio-ink-muted)]">
            <span className="font-semibold text-[var(--studio-ready)]">Ready to record</span>
            <span aria-hidden="true">·</span>
            <span>
              {result.tagMode === 'six-tag' ? 'Strict 6-tag mode' : 'Flexible cue mode'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{result.pronunciationMap.length} pronunciation {result.pronunciationMap.length === 1 ? 'note' : 'notes'}</span>
          </div>
          {result.tagMode === 'six-tag' && !sixTagPass && result.sixTagValidation.issues.length > 0 && (
            <ul className="list-disc list-inside text-[var(--studio-brass)] space-y-0.5 pt-1">
              {result.sixTagValidation.issues.map((issue, idx) => (
                <li key={idx}>{issue}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'pronunciation' && (
        <div className="max-h-[45vh] lg:max-h-48 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-well)]/70 divide-y divide-[var(--studio-rule)]">
          {result.pronunciationMap.length === 0 ? (
            <p className="text-xs text-[var(--studio-ink-muted)] py-1">
              No special IPA or acronym adjustments were needed for this script.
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
                  <span className="ml-auto font-mono text-[11px] text-[var(--studio-ink-muted)]">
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
        <div className="max-h-[45vh] lg:max-h-48 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-well)]/70 space-y-1">
          <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-[var(--studio-ink-muted)] pb-2 border-b border-[var(--studio-rule)]">
            <span className="font-mono tabular-nums">{result.sixTagValidation.total} total cues</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{result.sixTagValidation.bodyCount} in body</span>
            {result.tagMode === 'six-tag' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Ending pair: {result.sixTagValidation.suffixExact ? 'matched' : 'missing'}</span>
              </>
            )}
          </div>
          <div className="divide-y divide-[var(--studio-rule-soft)]">
            {result.deliveryTagAudit.length === 0 ? (
              <p className="text-xs text-[var(--studio-ink-muted)] py-2">
                No cue audit notes returned for this pass.
              </p>
            ) : (
              result.deliveryTagAudit.map((entry, idx) => (
                <div key={`${entry.tag}-${idx}`} className="flex flex-wrap items-baseline gap-2 py-2 text-xs">
                  <span className="font-mono font-semibold text-[var(--studio-accent-text)] shrink-0">
                    {entry.tag}
                  </span>
                  <span className="text-[var(--studio-ink)] min-w-0 flex-1">
                    {entry.reason}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'fidelity' && (
        <div className="max-h-[45vh] lg:max-h-48 overflow-y-auto custom-scrollbar p-3 rounded-xl bg-[var(--studio-well)]/70 divide-y divide-[var(--studio-rule)]">
          {result.sourceFidelityAudit.map((entry, idx) => {
            const ok = entry.status.toUpperCase() === 'PASS';
            return (
              <div key={`${entry.check}-${idx}`} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0 text-xs">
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
                  <span className={ok ? 'text-[var(--studio-ready)] font-semibold' : 'text-[var(--studio-brass)] font-semibold'}>
                    {ok ? 'Pass' : 'Review'}
                  </span>
                  <p className="text-[var(--studio-ink-muted)] mt-0.5">{entry.note}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'original' && (
        <pre className="max-h-[45vh] lg:max-h-48 overflow-y-auto custom-scrollbar p-3.5 rounded-xl bg-[var(--studio-well)]/70 text-[13px] text-[var(--studio-ink)] whitespace-pre-wrap break-words font-sans leading-relaxed">
          {result.voOriginal}
        </pre>
      )}
    </div>
  );

  return (
    <>
      {/* Slim 1-line status bar so the script & cues stay fully visible */}
      <div
        className="border-b border-[var(--studio-rule-soft)] bg-[var(--studio-ready-soft)] px-3 sm:px-4 py-1.5"
        aria-label="Script Optimization Audit"
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex items-center gap-1.5 min-w-0 flex-1 text-left text-xs py-1"
            aria-expanded={expanded}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--studio-ready)] shrink-0" />
            <span className="font-semibold text-[var(--studio-ink)] truncate">
              Optimized
            </span>
            <span aria-hidden="true" className="text-[var(--studio-ink-muted)] shrink-0">·</span>
            <span className="font-mono tabular-nums text-[var(--studio-ink-muted)] truncate">
              {result.tagMode === 'six-tag'
                ? sixTagPass
                  ? '6/6 pass'
                  : `${result.sixTagValidation.total}/6`
                : `${result.sixTagValidation.total} cues`}
            </span>
            {fidelityNeedsReviewCount > 0 && (
              <>
                <span aria-hidden="true" className="text-[var(--studio-ink-muted)] shrink-0">·</span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--studio-brass)] shrink-0">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{fidelityNeedsReviewCount}</span>
                </span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              aria-label={expanded ? 'Close optimization audit' : 'Open optimization audit'}
              className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors whitespace-nowrap"
            >
              <span>Audit</span>
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={handleCopyFinal}
              aria-label={copiedFinal ? 'Copied optimized script' : 'Copy optimized script'}
              title="Copy optimized script"
              className="inline-flex items-center justify-center gap-1 px-2 py-1 min-w-[30px] min-h-[30px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors"
            >
              {copiedFinal ? (
                <Check className="w-3.5 h-3.5 text-[var(--studio-ready)]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{copiedFinal ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={onRestoreOriginal}
              title="Restore original script"
              aria-label="Restore original script"
              className="inline-flex items-center justify-center gap-1 px-2 py-1 min-w-[30px] min-h-[30px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-accent)]/35 text-xs font-semibold text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent-soft)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restore</span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss optimization bar"
              className="inline-flex items-center justify-center w-[30px] h-[30px] rounded-lg text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-btn)]/70 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Desktop inline expansion */}
        {expanded && (
          <div className="hidden lg:block mt-2.5 pt-2.5 border-t border-[var(--studio-rule)]">
            {renderAuditBody()}
          </div>
        )}
      </div>

      {/* Native Mobile Bottom Sheet for Audit details */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end bg-black/55 backdrop-blur-xs"
          onClick={() => setExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Optimization Audit"
        >
          <div
            className="w-full max-h-[82dvh] flex flex-col bg-[var(--studio-paper)] rounded-t-3xl border-t border-[var(--studio-rule)] shadow-2xl overflow-hidden safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-[var(--studio-btn-border)]" />
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-[var(--studio-rule)] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[var(--studio-ready)] shrink-0" />
                <h2 className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                  Optimization Audit
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close optimization audit"
                className="w-9 h-9 rounded-xl bg-[var(--studio-well)] flex items-center justify-center text-[var(--studio-ink-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
              {renderAuditBody()}
            </div>
            <div className="px-4 pt-2.5 pb-3 border-t border-[var(--studio-rule)] flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyFinal}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)]"
              >
                {copiedFinal ? <Check className="w-4 h-4 text-[var(--studio-ready)]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedFinal ? 'Copied Script' : 'Copy Final'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onRestoreOriginal();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-[var(--studio-accent-soft)] border border-[var(--studio-accent)]/35 text-xs font-semibold text-[var(--studio-accent-text)]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore Original</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ScriptOptimizerPanel;
