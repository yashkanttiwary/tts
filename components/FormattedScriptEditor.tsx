import React, { useMemo, useImperativeHandle, forwardRef, useRef } from 'react';
import { BRACKET_TAG_REGEX, classifyEmotionTag, EmotionTagKind } from '../data/emotionTags';
import { createIpaRegex, isIpaToken } from '../utils/ipaUtils';

export interface FormattedScriptEditorHandle {
  focus: () => void;
  getSelection: () => { start: number; end: number };
  setSelection: (start: number, end: number) => void;
  el: HTMLTextAreaElement | null;
}

interface FormattedScriptEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  onPasteOverflow?: (message: string) => void;
  onSelectionChange?: (start: number, end: number) => void;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  ariaLabel?: string;
}

// Keep highlighting strictly non-layout-shifting (zero horizontal padding, margin,
// border width, font-family, or font-weight changes) so the backdrop glyphs align
// pixel-for-pixel with the native textarea caret across English, Hindi, and Hinglish.
const TAG_HIGHLIGHT_BY_KIND: Record<EmotionTagKind, string> = {
  emotion:
    'text-[#4338CA] bg-[#5856D6]/[0.11] shadow-[0_0_0_1px_rgba(88,86,214,0.28)] dark:text-[#C4C3FF] dark:bg-[#9D9BFF]/[0.17] dark:shadow-[0_0_0_1px_rgba(157,155,255,0.34)]',
  delivery:
    'text-[#005BB5] bg-[#0071E3]/[0.11] shadow-[0_0_0_1px_rgba(0,113,227,0.28)] dark:text-[#7DC1FF] dark:bg-[#0A84FF]/[0.17] dark:shadow-[0_0_0_1px_rgba(10,132,255,0.34)]',
  pause:
    'text-[#92400E] bg-[#B45309]/[0.11] shadow-[0_0_0_1px_rgba(180,83,9,0.28)] dark:text-[#FCD37D] dark:bg-[#F5B841]/[0.16] dark:shadow-[0_0_0_1px_rgba(245,184,65,0.34)]',
  reaction:
    'text-[#B91C1C] bg-[#D93025]/[0.11] shadow-[0_0_0_1px_rgba(217,48,37,0.28)] dark:text-[#FF8C86] dark:bg-[#FF453A]/[0.17] dark:shadow-[0_0_0_1px_rgba(255,69,58,0.34)]',
};

const IPA_HIGHLIGHT_CLASS =
  'text-[#4338CA] bg-[#5856D6]/[0.09] shadow-[0_0_0_1px_rgba(88,86,214,0.25)] dark:text-[#C4C3FF] dark:bg-[#9D9BFF]/[0.15] dark:shadow-[0_0_0_1px_rgba(157,155,255,0.30)]';

// Shared typography & box metrics applied identically to both layers.
const SHARED_METRICS_CLASS =
  'col-start-1 row-start-1 w-full min-h-full px-4 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-8 font-sans text-[15px] sm:text-[16px] font-normal leading-[1.75] sm:leading-[1.85] tracking-normal whitespace-pre-wrap break-words [word-break:normal] [tab-size:2] [font-feature-settings:inherit] [font-variant-ligatures:normal] box-border m-0 border-0';

const HIGHLIGHT_LENGTH_LIMIT = 100000;

const renderTextWithIpa = (segment: string, keyPrefix: string): React.ReactNode[] => {
  if (!segment.includes('/')) {
    return [segment];
  }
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
        out.push(segment.slice(last, tokenStart));
      }
      out.push(
        <span
          key={`${keyPrefix}-ipa-${i++}`}
          className={`rounded-[5px] py-[0.12em] [box-decoration-break:clone] [-webkit-box-decoration-break:clone] ${IPA_HIGHLIGHT_CLASS}`}
        >
          /{inner}/
        </span>
      );
      last = tokenStart + inner.length + 2;
    }
  }

  if (last < segment.length) {
    out.push(segment.slice(last));
  }
  return out;
};

const buildHighlightedNodes = (text: string): React.ReactNode[] => {
  if (!text) return [];
  if (!text.includes('[') && !text.includes('/')) {
    return [text];
  }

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
    const rawInside = match[1];
    const kind = classifyEmotionTag(rawInside);
    nodes.push(
      <span
        key={`tag-${match.index}-${keyCounter++}`}
        className={`rounded-[5px] py-[0.12em] [box-decoration-break:clone] [-webkit-box-decoration-break:clone] ${TAG_HIGHLIGHT_BY_KIND[kind]}`}
      >
        {match[0]}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(...renderTextWithIpa(text.slice(lastIndex), `seg-${keyCounter++}`));
  }

  return nodes;
};

const FormattedScriptEditor = forwardRef<FormattedScriptEditorHandle, FormattedScriptEditorProps>(
  (
    {
      value,
      onChange,
      onPasteOverflow,
      onSelectionChange,
      disabled = false,
      placeholder = 'Write or paste your script here...',
      maxLength,
      ariaLabel = 'Script text editor',
    },
    ref
  ) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => {
        textareaRef.current?.focus();
      },
      getSelection: () => {
        const el = textareaRef.current;
        if (!el) return { start: value.length, end: value.length };
        return {
          start: el.selectionStart ?? value.length,
          end: el.selectionEnd ?? value.length,
        };
      },
      setSelection: (start: number, end: number) => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(start, end);
      },
      get el() {
        return textareaRef.current;
      },
    }));

    const useHighlighting = value.length <= HIGHLIGHT_LENGTH_LIMIT;

    const highlightedNodes = useMemo(() => {
      if (!useHighlighting) return null;
      return buildHighlightedNodes(value);
    }, [value, useHighlighting]);

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const normalized = e.target.value.replace(/\r\n?/g, '\n');
      if (maxLength && normalized.length > maxLength) {
        onChange(normalized.slice(0, maxLength));
        onPasteOverflow?.(`Maximum script length is ${maxLength.toLocaleString()} characters.`);
      } else {
        onChange(normalized);
      }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      if (!maxLength || !onPasteOverflow) return;
      const plain = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
      if (!plain) return;
      const el = e.currentTarget;
      const selLen = (el.selectionEnd ?? 0) - (el.selectionStart ?? 0);
      const projected = value.length - selLen + plain.length;
      if (value.length - selLen >= maxLength) {
        onPasteOverflow(`Maximum script length of ${maxLength.toLocaleString()} characters reached.`);
      } else if (projected > maxLength) {
        onPasteOverflow(`Script trimmed to the maximum ${maxLength.toLocaleString()} characters.`);
      }
    };

    const reportSelection = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
      if (!onSelectionChange) return;
      const el = e.currentTarget;
      onSelectionChange(el.selectionStart ?? value.length, el.selectionEnd ?? value.length);
    };

    return (
      <div className="relative grid w-full min-h-full max-w-[820px] mx-auto">
        {useHighlighting && (
          <div
            aria-hidden="true"
            className={`${SHARED_METRICS_CLASS} text-[var(--studio-ink)] pointer-events-none select-none`}
          >
            {value ? (
              <>
                {highlightedNodes}
                {/* Preserve trailing blank line height identically to textarea */}
                {value.endsWith('\n') ? '\u200b' : null}
              </>
            ) : (
              <span className="text-[var(--studio-ink-muted)]">{placeholder}</span>
            )}
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onPaste={handlePaste}
          onSelect={reportSelection}
          onBlur={reportSelection}
          onKeyUp={reportSelection}
          onMouseUp={reportSelection}
          disabled={disabled}
          maxLength={maxLength}
          spellCheck={false}
          aria-label={ariaLabel}
          placeholder={useHighlighting ? undefined : placeholder}
          className={`${SHARED_METRICS_CLASS} h-full resize-none overflow-hidden bg-transparent focus:outline-none disabled:cursor-not-allowed ${
            useHighlighting
              ? 'text-transparent caret-[var(--studio-ink)] selection:bg-[#0A6CFF]/25 dark:selection:bg-[#2E8BFF]/35 selection:text-transparent'
              : 'text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]'
          }`}
        />
      </div>
    );
  }
);

FormattedScriptEditor.displayName = 'FormattedScriptEditor';

export default FormattedScriptEditor;
