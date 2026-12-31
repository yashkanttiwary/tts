/**
 * Shared inline IPA detection helpers used by the UI tag viewer and chunking worker
 * so ratios like "24/7" or "and/or" are never misclassified as IPA spans.
 */
export const IPA_REGEX_SOURCE =
  '(^|[\\s([{"\'“‘—–-])\\/([^\\s/\\r\\n][^/\\r\\n]{0,58}?)\\/(?=$|[\\s.,!?;:)\\]}"\'”’—–-])';

export const createIpaRegex = (): RegExp => new RegExp(IPA_REGEX_SOURCE, 'g');

export const isIpaToken = (inner: string): boolean => {
  const s = inner.trim();
  if (!s || /[:;!?]/.test(s) || /^\d+$/.test(s)) return false;
  if (/^(?:and|or|yes|no|am|pm|w|h|kg|gb|tb|km|hr|min|sec)$/i.test(s)) return false;
  return (
    /[ːˈˌəɪʊɛɔæɑɒʌɜɾʃʒθðŋɲʈɖɳɽɡ͡ʔɦβɸχɣʁʕħ̃]/.test(s) ||
    /^[a-z]+(?:\.[a-z]+)+$/i.test(s)
  );
};

/**
 * Finds the start index of an inline /IPA/ token that straddles splitIndex so the
 * chunker never splits an IPA pronunciation span in half, while ignoring ratios like 24/7.
 */
export const findStraddledIpaStart = (text: string, splitIndex: number): number => {
  const re = new RegExp(IPA_REGEX_SOURCE, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const prefixLen = (m[1] || '').length;
    const inner = m[2] || '';
    if (!isIpaToken(inner)) continue;
    const start = m.index + prefixLen;
    const end = m.index + m[0].length;
    if (start < splitIndex && splitIndex < end && start > 0) {
      return start;
    }
  }
  return -1;
};
