import React from 'react';
import { X } from 'lucide-react';
import { BRACKET_TAG_REGEX, classifyEmotionTag, EmotionTagKind } from '../data/emotionTags';

interface EmotionTagViewerProps {
  text: string;
  onRemoveTagAt: (start: number, end: number) => void;
  onSwitchToEdit: () => void;
}

const TAG_STYLE_BY_KIND: Record<EmotionTagKind, string> = {
  emotion:
    'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700/70 dark:hover:bg-indigo-900/70',
  delivery:
    'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-700/70 dark:hover:bg-cyan-900/70',
  pause:
    'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/70',
  reaction:
    'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/70',
};

const IPA_REGEX = /(^|[\s([{"'“‘—–-])\/([^\s/\r\n][^/\r\n]{0,58}?)\/(?=$|[\s.,!?;:)\]}"'”’—–-])/g;
const isIpaToken = (inner: string) => {
  const s = inner.trim();
  if (!s || /[:;!?]/.test(s) || /^\d+$/.test(s)) return false;
  if (/^(?:and|or|yes|no|am|pm|w|h|kg|gb|tb|km|hr|min|sec)$/i.test(s)) return false;
  return /[ːˈˌəɪʊɛɔæɑɒʌɜɾʃʒθðŋɲʈɖɳɽɡ͡ʔɦβɸχɣʁʕħ̃]/.test(s) || /^[a-z]+(?:\.[a-z]+)+$/i.test(s);
};

const renderTextWithIpa = (segment: string, keyPrefix: string): React.ReactNode[] => {
  if (!segment.includes('/')) return [<span key={keyPrefix}>{segment}</span>];
  const out: React.ReactNode[] = [];
  const re = new RegExp(IPA_REGEX.source, 'g');
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;

  while ((m = re.exec(segment)) !== null) {
    const prefix = m[1] || '';
    const inner = m[2] || '';
    if (isIpaToken(inner)) {
      const tokenStart = m.index + prefix.length;
      if (tokenStart > last) {
        out.push(<span key={`${keyPrefix}-t-${i++}`}>{segment.slice(last, tokenStart)}</span>);
      }
      out.push(
        <span
          key={`${keyPrefix}-ipa-${i++}`}
          title="Inline IPA pronunciation guide (kept for copy/export; converted cleanly for Gemini TTS)"
          className="inline-block mx-0.5 px-1.5 py-0.5 rounded-md border border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-200 font-mono text-[0.82em] align-baseline"
        >
          /{inner}/
        </span>
      );
      last = tokenStart + inner.length + 2;
    }
  }

  if (last < segment.length) {
    out.push(<span key={`${keyPrefix}-end`}>{segment.slice(last)}</span>);
  }
  return out;
};

const EmotionTagViewer: React.FC<EmotionTagViewerProps> = ({
  text,
  onRemoveTagAt,
  onSwitchToEdit,
}) => {
  const nodes: React.ReactNode[] = [];
  const regex = new RegExp(BRACKET_TAG_REGEX.source, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        ...renderTextWithIpa(text.slice(lastIndex, match.index), `seg-${keyCounter++}`)
      );
    }
    const start = match.index;
    const end = match.index + match[0].length;
    const rawInside = match[1];
    const kind = classifyEmotionTag(rawInside);

    nodes.push(
      <button
        key={`tag-${start}-${keyCounter++}`}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemoveTagAt(start, end);
        }}
        title={`Remove [${rawInside}] cue`}
        aria-label={`Remove emotion tag ${rawInside}`}
        className={`inline-flex items-center gap-1 mx-0.5 px-1.5 py-0.5 rounded-md border font-mono text-[0.78em] font-semibold align-baseline transition-colors group ${TAG_STYLE_BY_KIND[kind]}`}
      >
        <span>[{rawInside}]</span>
        <X className="w-3 h-3 opacity-70 group-hover:opacity-100 shrink-0" />
      </button>
    );

    lastIndex = end;
  }

  if (lastIndex < text.length) {
    nodes.push(...renderTextWithIpa(text.slice(lastIndex), `seg-${keyCounter++}`));
  }

  return (
    <div
      className="w-full h-full min-h-[260px] max-h-[460px] lg:max-h-[500px] overflow-y-auto p-5 sm:p-7 text-base leading-[1.85] text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words custom-scrollbar cursor-text"
      onClick={onSwitchToEdit}
      aria-label="Emotion tag preview"
    >
      {nodes.length > 0 ? (
        nodes
      ) : (
        <span className="text-slate-500 dark:text-slate-400">
          Write or paste your script here...
        </span>
      )}
    </div>
  );
};

export default EmotionTagViewer;
