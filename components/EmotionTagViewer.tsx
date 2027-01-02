import React from 'react';
import { X } from 'lucide-react';
import { BRACKET_TAG_REGEX, classifyEmotionTag, EmotionTagKind } from '../data/emotionTags';
import { createIpaRegex, isIpaToken } from '../utils/ipaUtils';

interface EmotionTagViewerProps {
  text: string;
  onRemoveTagAt: (start: number, end: number) => void;
  onSwitchToEdit: () => void;
}

const TAG_STYLE_BY_KIND: Record<EmotionTagKind, string> = {
  emotion:
    'text-[#4338CA] bg-[#5856D6]/[0.09] border-[#5856D6]/25 hover:bg-[#5856D6]/[0.16] dark:text-[#C4C3FF] dark:bg-[#9D9BFF]/[0.14] dark:border-[#9D9BFF]/30 dark:hover:bg-[#9D9BFF]/[0.22]',
  delivery:
    'text-[#005BB5] bg-[#0071E3]/[0.09] border-[#0071E3]/25 hover:bg-[#0071E3]/[0.16] dark:text-[#7DC1FF] dark:bg-[#0A84FF]/[0.14] dark:border-[#0A84FF]/30 dark:hover:bg-[#0A84FF]/[0.22]',
  pause:
    'text-[#92400E] bg-[#B45309]/[0.09] border-[#B45309]/25 hover:bg-[#B45309]/[0.16] dark:text-[#FCD37D] dark:bg-[#F5B841]/[0.14] dark:border-[#F5B841]/30 dark:hover:bg-[#F5B841]/[0.22]',
  reaction:
    'text-[#B91C1C] bg-[#D93025]/[0.09] border-[#D93025]/25 hover:bg-[#D93025]/[0.16] dark:text-[#FF8C86] dark:bg-[#FF453A]/[0.14] dark:border-[#FF453A]/30 dark:hover:bg-[#FF453A]/[0.22]',
};

const renderTextWithIpa = (segment: string, keyPrefix: string): React.ReactNode[] => {
  if (!segment.includes('/')) return [<span key={keyPrefix}>{segment}</span>];
  const out: React.ReactNode[] = [];
  const re = createIpaRegex();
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
          className="inline-block mx-0.5 px-1.5 py-0.5 rounded-md border border-[#5856D6]/25 bg-[#5856D6]/[0.08] text-[#4338CA] dark:border-[#9D9BFF]/30 dark:bg-[#9D9BFF]/[0.14] dark:text-[#C4C3FF] font-mono text-[0.82em] align-baseline"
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
      className="w-full min-h-full px-4 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-8 text-[15px] sm:text-[16px] leading-[1.75] sm:leading-[1.85] text-[var(--studio-ink)] whitespace-pre-wrap break-words cursor-text"
      onClick={onSwitchToEdit}
      aria-label="Emotion tag preview"
    >
      {nodes.length > 0 ? (
        <>
          <p className="text-[11px] text-[var(--studio-ink-muted)] mb-2.5 select-none">
            Tap any cue to remove · Tap script to edit
          </p>
          <div>{nodes}</div>
        </>
      ) : (
        <span className="text-[var(--studio-ink-muted)]">
          Write or paste your script here...
        </span>
      )}
    </div>
  );
};

export default EmotionTagViewer;
