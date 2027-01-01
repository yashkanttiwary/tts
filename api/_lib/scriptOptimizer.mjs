// Senior Indian Hindi–Hinglish TTS Script Optimization Director prompt + deterministic Six-Tag linter.
// Pure ESM so both server.ts (Node) and api/gemini/[route].ts (Vercel) import it directly.
import {
  EMOTION_INTENSITY_GUIDES,
  PERFORMANCE_TAG_FAMILIES,
} from './emotionCompiler.mjs';

const BRACKET_TAG_RE = /\[([^\]\r\n]+)\]/g;

export const extractBracketTags = (text) => {
  if (typeof text !== 'string' || !text) return [];
  const matches = [];
  const re = new RegExp(BRACKET_TAG_RE.source, 'g');
  let m;
  while ((m = re.exec(text)) !== null) {
    matches.push(m[0]);
  }
  return matches;
};

export const normalizeLineBreaks = (text) =>
  typeof text === 'string' ? text.replace(/\r\n?/g, '\n') : '';

const META_PREFIX_LINE_RE =
  /^\s*(?:script\s*=|rid\s*:|visual\s*:|super\s*:|thumbnail\s*:|b-?roll\s*:|editor\s*note\s*:)/i;

const stripTagsLocally = (text) =>
  typeof text === 'string'
    ? normalizeLineBreaks(text)
        .replace(/[^\S\r\n]*\[[^\]\r\n]{1,48}\][^\S\r\n]*/g, ' ')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .trim()
    : '';

const normalizeLinesForStrictParity = (text) =>
  stripTagsLocally(text)
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .trim();

const countBlankLinesInside = (text) => {
  const lines = normalizeLineBreaks(text).trim().split('\n');
  let count = 0;
  for (const line of lines) {
    if (line.trim() === '') count++;
  }
  return count;
};

const preserveLeadingIndent = (originalLine, candidateLine) => {
  const indentMatch = typeof originalLine === 'string' ? originalLine.match(/^[ \t]+/) : null;
  if (!indentMatch) return candidateLine;
  const trimmed = candidateLine.replace(/^[ \t]+/, '');
  return trimmed ? `${indentMatch[0]}${trimmed}` : '';
};

/**
 * Deterministically assembles voTtsFinal from an LLM-returned array of per-line strings,
 * preserving every original line break, blank paragraph/stanza line, and leading indentation.
 */
export const assembleOptimizedLines = (voOriginal, voTtsLines, fallbackFinal = '') => {
  const origNorm = normalizeLineBreaks(voOriginal).replace(/^\n+|\n+$/g, '');
  const origLines = origNorm.split('\n');
  const origNonEmptyIndices = [];
  for (let i = 0; i < origLines.length; i++) {
    if (origLines[i].trim().length > 0) origNonEmptyIndices.push(i);
  }

  if (Array.isArray(voTtsLines) && voTtsLines.length > 0) {
    const cleanedItems = voTtsLines.map((item) =>
      typeof item === 'string' ? normalizeLineBreaks(item).replace(/<\/?VO_ORIGINAL>/gi, '') : ''
    );

    // Case 1: Exact 1-to-1 line count match (including blank lines)
    if (cleanedItems.length === origLines.length) {
      return cleanedItems
        .map((line, i) => {
          if (origLines[i].trim() === '' && stripTagsLocally(line).trim() === '') {
            return '';
          }
          const singleLine = line.replace(/\n+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
          return preserveLeadingIndent(origLines[i], singleLine);
        })
        .join('\n')
        .replace(/^\n+|\n+$/g, '');
    }

    // Case 2: Model kept every non-empty line in order but dropped blank-line "" entries
    const candNonEmpty = cleanedItems
      .map((line) => line.replace(/\n+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim())
      .filter((line) => line.length > 0);
    if (origNonEmptyIndices.length > 0 && candNonEmpty.length === origNonEmptyIndices.length) {
      const rebuilt = new Array(origLines.length).fill('');
      for (let k = 0; k < origNonEmptyIndices.length; k++) {
        const slot = origNonEmptyIndices[k];
        rebuilt[slot] = preserveLeadingIndent(origLines[slot], candNonEmpty[k]);
      }
      return rebuilt.join('\n').replace(/^\n+|\n+$/g, '');
    }

    // Case 3: Length mismatch — join as-is so evaluateScriptPreservation can validate/repair
    const joined = cleanedItems.join('\n').replace(/^\n+|\n+$/g, '');
    if (joined.trim()) return joined;
  }

  if (typeof fallbackFinal === 'string' && fallbackFinal.trim()) {
    return normalizeLineBreaks(fallbackFinal).replace(/<\/?VO_ORIGINAL>/gi, '').replace(/^\n+|\n+$/g, '');
  }
  return '';
};

/**
 * Deterministically restores the exact original line breaks, blank lines, and indentation
 * onto a tagged script whenever the spoken characters match 100% identically.
 */
export const restoreOriginalLineBreaks = (original, candidate) => {
  if (typeof original !== 'string' || typeof candidate !== 'string') return candidate;
  const origNorm = normalizeLineBreaks(original).replace(/^\n+|\n+$/g, '');
  const candNorm = normalizeLineBreaks(candidate).replace(/^\n+|\n+$/g, '');
  if (!origNorm || !candNorm) return candidate;

  const origLines = origNorm.split('\n');
  const origCompact = origLines.map((l) => l.replace(/\s+/g, '')).join('');
  if (!origCompact) return candidate;

  // Tokenize candidate into [tag], whitespace runs, and non-whitespace spoken chars
  const tokens = [];
  const tagRe = /\[[^\]\r\n]{1,48}\]/g;
  let pos = 0;
  let m;
  while ((m = tagRe.exec(candNorm)) !== null) {
    if (m.index > pos) {
      const seg = candNorm.slice(pos, m.index);
      for (const part of seg.matchAll(/\s+|\S/g)) {
        const v = part[0];
        tokens.push({ type: /\s/.test(v[0]) ? 'ws' : 'char', value: v });
      }
    }
    tokens.push({ type: 'tag', value: m[0] });
    pos = tagRe.lastIndex;
  }
  if (pos < candNorm.length) {
    const seg = candNorm.slice(pos);
    for (const part of seg.matchAll(/\s+|\S/g)) {
      const v = part[0];
      tokens.push({ type: /\s/.test(v[0]) ? 'ws' : 'char', value: v });
    }
  }

  const candCompact = tokens
    .filter((t) => t.type === 'char')
    .map((t) => t.value)
    .join('');
  if (candCompact !== origCompact) {
    return candNorm;
  }

  const lastNonEmptyIdx = origLines.reduce((acc, l, idx) => (l.trim() ? idx : acc), -1);
  const outLines = [];
  let cursor = 0;

  for (let i = 0; i < origLines.length; i++) {
    const origLine = origLines[i];
    const targetCompact = origLine.replace(/\s+/g, '');
    if (targetCompact.length === 0) {
      outLines.push('');
      continue;
    }

    const indent = (origLine.match(/^[ \t]*/) || [''])[0];
    let matched = 0;
    let lineText = '';

    // Consume any leading tags/whitespace belonging to the start of this line
    while (cursor < tokens.length && tokens[cursor].type !== 'char') {
      const tok = tokens[cursor++];
      if (tok.type === 'tag') {
        lineText += `${lineText && !/\s$/.test(lineText) ? ' ' : ''}${tok.value}`;
      } else if (lineText && !/\s$/.test(lineText)) {
        lineText += ' ';
      }
    }

    // Consume spoken chars (and inline tags/spaces) until this line's exact content is matched
    while (cursor < tokens.length && matched < targetCompact.length) {
      const tok = tokens[cursor++];
      if (tok.type === 'char') {
        lineText += tok.value;
        matched++;
      } else if (tok.type === 'tag') {
        lineText += `${lineText && !/\s$/.test(lineText) ? ' ' : ''}${tok.value}`;
      } else if (lineText && !/\s$/.test(lineText)) {
        lineText += ' ';
      }
    }

    if (i === lastNonEmptyIdx) {
      // Attach all remaining trailing tags (e.g. [relaxed] [ending]) to the last line
      while (cursor < tokens.length) {
        const tok = tokens[cursor++];
        if (tok.type === 'tag') {
          lineText += `${lineText && !/\s$/.test(lineText) ? ' ' : ''}${tok.value}`;
        }
      }
    } else {
      // If the candidate explicitly had tags followed by a newline right here, keep those tags on this line
      let look = cursor;
      let sawTag = false;
      let sawNewline = false;
      while (look < tokens.length && tokens[look].type !== 'char') {
        if (tokens[look].type === 'tag') sawTag = true;
        if (tokens[look].type === 'ws' && tokens[look].value.includes('\n')) {
          sawNewline = true;
          break;
        }
        look++;
      }
      if (sawTag && sawNewline) {
        while (cursor < look) {
          const tok = tokens[cursor++];
          if (tok.type === 'tag') {
            lineText += `${lineText && !/\s$/.test(lineText) ? ' ' : ''}${tok.value}`;
          }
        }
      }
    }

    const cleanedLine = lineText.replace(/[ \t]{2,}/g, ' ').trim();
    outLines.push(`${indent}${cleanedLine}`);
  }

  return outLines.join('\n');
};

export const countSpokenWords = (text) => {
  const cleaned = stripTagsLocally(text);
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Deterministically strips a leaked active persona/style prefix (e.g. "Singer:", "Poet —",
 * "Style: Shayar", or "[singer]") from the start of a generated script — ONLY when the
 * user's original script did not already start with it.
 */
export const stripLeakedPersonaPrefix = (original, candidate, characterLabel = '') => {
  if (typeof candidate !== 'string' || !candidate) return candidate;
  const label = typeof characterLabel === 'string' ? characterLabel.trim() : '';
  if (!label) return candidate;

  const origTrimmed = typeof original === 'string' ? original.trimStart() : '';
  const origNoTags = stripTagsLocally(origTrimmed);
  const labelEsc = escapeRegex(label);

  // If the user's own original script already starts with this label or contains [label] at the start, keep it untouched.
  const origStartsWithLabel = new RegExp(`^\\s*(?:\\*\\*|__)?${labelEsc}(?:\\*\\*|__)?\\s*(?:[:：—–-]|\\.{2,}|…)`, 'i').test(
    origNoTags
  );
  const origHasBracketLabel = new RegExp(`^\\s*\\[${labelEsc}\\]`, 'i').test(origTrimmed);
  if (origStartsWithLabel || origHasBracketLabel) {
    return candidate;
  }

  let out = candidate.trimStart();

  // Preserve any valid leading performance tags like "[softly] " while checking what follows
  const leadingTagsMatch = out.match(/^((?:\[[^\]\r\n]{1,48}\]\s*)*)/);
  const leadingTags = leadingTagsMatch ? leadingTagsMatch[1] : '';
  const initialBody = out.slice(leadingTags.length);
  let body = initialBody;

  // 1) Strip explicit header labels like "Style: Singer\n", "Character Preset: Poet\n", "Voice: Shayar:"
  const headerRe = new RegExp(
    `^(?:\\*\\*|__)?(?:character(?:\\s+preset)?|persona|profile|style|voice(?:\\s+style)?|delivery\\s+style)\\s*[:：]\\s*${labelEsc}(?:\\*\\*|__)?\\s*(?:[:：—–-]|\\.{2,}|…|\\r?\\n)+\\s*`,
    'i'
  );
  body = body.replace(headerRe, '');

  // 2) Strip direct leaked speaker-like label at the very start: "Singer:", "Singer —", "Singer...", "Poetry & Music · Singer:"
  const directPrefixRe = new RegExp(
    `^(?:\\*\\*|__)?(?:[A-Za-z0-9 &]{1,28}\\s*[·•|/]\\s*)?${labelEsc}(?:\\*\\*|__)?\\s*(?:[:：—–-]|\\.{2,}|…)+\\s*`,
    'i'
  );
  body = body.replace(directPrefixRe, '');

  // 3) Strip standalone label line at top: "Singer\n<script>" (only if there IS a second line)
  const standaloneLineRe = new RegExp(
    `^(?:\\*\\*|__)?(?:[A-Za-z0-9 &]{1,28}\\s*[·•|/]\\s*)?${labelEsc}(?:\\*\\*|__)?\\s*(?:\\r?\\n)+\\s*(?=\\S)`,
    'i'
  );
  body = body.replace(standaloneLineRe, '');

  // 4) Strip bracketed preset name ONLY when it appeared at the very start (e.g. "[singer] ")
  let cleanedLeadingTags = leadingTags;
  if (cleanedLeadingTags) {
    const bracketLabelRe = new RegExp(`^\\[${labelEsc}\\]\\s*`, 'i');
    cleanedLeadingTags = cleanedLeadingTags.replace(bracketLabelRe, '');
  }

  // If no persona prefix was leaked, return candidate untouched to preserve leading indentation/formatting.
  if (body === initialBody && cleanedLeadingTags === leadingTags) {
    return candidate;
  }

  return `${cleanedLeadingTags}${body}`.trim();
};

/**
 * Deterministic guard ensuring Optimize VO / Auto Cues NEVER silently delete
 * verses, lines, translations, or spoken content from the user's script.
 */
export const evaluateScriptPreservation = (original, candidate, options = {}) => {
  const strictExact = options?.strictExact === true;
  const origRaw = stripTagsLocally(original);
  const candRaw = stripTagsLocally(candidate);

  const origFlat = origRaw.replace(/\s+/g, ' ').trim();
  const candFlat = candRaw.replace(/\s+/g, ' ').trim();

  const origWords = origFlat ? origFlat.split(/\s+/).filter(Boolean).length : 0;
  const candWords = candFlat ? candFlat.split(/\s+/).filter(Boolean).length : 0;

  const origChars = origFlat.replace(/\s+/g, '').length;
  const candChars = candFlat.replace(/\s+/g, '').length;

  const origLineList = origRaw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const origLines = origLineList.length;
  const effectiveOrigLines = origLineList.filter((l) => !META_PREFIX_LINE_RE.test(l)).length;
  const candLines = candRaw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean).length;

  const origBlankLines = countBlankLinesInside(origRaw);
  const candBlankLines = countBlankLinesInside(candRaw);

  const wordRatio = origWords > 0 ? candWords / origWords : 1;
  const charRatio = origChars > 0 ? candChars / origChars : 1;
  const issues = [];
  let lineBreaksPreserved = true;

  if (!candFlat && origFlat) {
    issues.push('Returned script is empty.');
    return {
      passed: false,
      wordRatio: 0,
      charRatio: 0,
      origWords,
      candWords,
      origLines,
      candLines,
      origBlankLines,
      candBlankLines,
      lineBreaksPreserved: false,
      issues,
    };
  }

  if (strictExact) {
    const origNormLines = normalizeLinesForStrictParity(original);
    const candNormLines = normalizeLinesForStrictParity(candidate);
    if (origFlat !== candFlat) {
      issues.push(
        `Spoken text changed or dropped content (original: ${origWords} words, returned: ${candWords} words).`
      );
    }
    if (origNormLines !== candNormLines) {
      lineBreaksPreserved = false;
      issues.push(
        `Line breaks or paragraph spacing changed (original: ${origLines} lines / ${origBlankLines} blank, returned: ${candLines} lines / ${candBlankLines} blank).`
      );
    }
    return {
      passed: origFlat === candFlat && origNormLines === candNormLines,
      wordRatio,
      charRatio,
      origWords,
      candWords,
      origLines,
      candLines,
      origBlankLines,
      candBlankLines,
      lineBreaksPreserved,
      issues,
    };
  }

  // Optimization mode allows Roman↔Devanagari transliteration & number/IPA normalization,
  // while blocking dropped sentences, missing stanzas, collapsed line breaks, or truncated scripts.
  const minWordRatio = origWords >= 15 ? 0.92 : 0.85;
  const minCharRatio = origChars >= 80 ? 0.72 : 0.6;

  if (origWords >= 4 && wordRatio < minWordRatio) {
    issues.push(
      `Spoken word count dropped from ${origWords} to ${candWords} (${Math.round(wordRatio * 100)}% kept).`
    );
  }
  if (origChars >= 20 && charRatio < minCharRatio) {
    issues.push(
      `Script length dropped significantly (${Math.round(charRatio * 100)}% of original non-space characters kept).`
    );
  }
  if (effectiveOrigLines >= 2 && candLines < effectiveOrigLines) {
    lineBreaksPreserved = false;
    issues.push(`Line breaks collapsed (${effectiveOrigLines} lines → ${candLines} lines).`);
  }
  if (origBlankLines >= 1 && candBlankLines < origBlankLines) {
    lineBreaksPreserved = false;
    issues.push(`Blank paragraph/stanza lines dropped (${origBlankLines} → ${candBlankLines}).`);
  }

  return {
    passed: issues.length === 0,
    wordRatio,
    charRatio,
    origWords,
    candWords,
    origLines,
    candLines,
    origBlankLines,
    candBlankLines,
    lineBreaksPreserved,
    issues,
  };
};

/**
 * Deterministic validator for the mandatory Six-Tag Contract:
 * Exactly 4 contextual body tags + exact literal trailing `[relaxed] [ending]`.
 */
export const validateSixTagContract = (text) => {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  const tags = extractBracketTags(trimmed);
  const total = tags.length;
  const suffixExact = /\[relaxed\] \[ending\]$/.test(trimmed);
  const relaxedCount = tags.filter((t) => t === '[relaxed]').length;
  const endingCount = tags.filter((t) => t === '[ending]').length;
  const bodyTags = suffixExact ? tags.slice(0, -2) : tags;
  const extraOrDuplicateEnding = relaxedCount !== 1 || endingCount !== 1;
  const nothingAfterEnding = suffixExact;

  const passed =
    total === 6 &&
    bodyTags.length === 4 &&
    suffixExact &&
    relaxedCount === 1 &&
    endingCount === 1;

  const issues = [];
  if (total !== 6) issues.push(`Expected 6 bracket tags, found ${total}.`);
  if (!suffixExact) issues.push('Final suffix must end with literal "[relaxed] [ending]".');
  if (extraOrDuplicateEnding) {
    issues.push(
      `[relaxed] count=${relaxedCount}, [ending] count=${endingCount} (each must appear once at the end).`
    );
  }
  if (bodyTags.length !== 4) {
    issues.push(`Expected 4 body tags before the suffix, found ${bodyTags.length}.`);
  }

  return {
    passed,
    total,
    bodyCount: bodyTags.length,
    endingCount: suffixExact ? 2 : 0,
    suffixExact,
    nothingAfterEnding,
    bodyTags,
    allTags: tags,
    issues,
  };
};

export const buildScriptOptimizerSystemPrompt = ({
  tagMode = 'flexible',
  useIpa = true,
  numberLanguage = 'english',
  characterLabel = '',
  characterStyle = '',
  voiceName = '',
  voiceStyle = '',
  intensity = 'expressive',
}) => {
  const intensityGuide =
    EMOTION_INTENSITY_GUIDES[intensity] || EMOTION_INTENSITY_GUIDES.expressive;

  const tagContract =
    tagMode === 'six-tag'
      ? `4. EXACTLY SIX square-bracketed delivery tags — MANDATORY:
   - Place EXACTLY FOUR thoughtfully chosen, context-specific lowercase markers distributed at genuine semantic transitions in the body (e.g., [curious], [informative], [confident], [empathetic], [reassuring], [encouraging], [enthusiastic], [thoughtful], etc. — tailored to THIS script, never a canned repeated template).
   - Append the literal suffix [relaxed] [ending] (separated by ONE ASCII space) EXACTLY ONCE immediately after the final spoken word of the original CTA.
   - NO spoken text, punctuation, disclaimer, or 7th tag after [ending].
   - NO other square brackets anywhere in voTtsFinal. (IPA uses slashes /.../, never square brackets.)
   - Avoid extra stage directions like [pause], [breath], [slow] beyond the permitted six.`
      : `4. RICH, PITCH-FIRST Flexible Performance Tags — MANDATORY:
   - Do NOT cap tags at 4 or 6! Give voTtsFinal the FULL expressive voice-director treatment in this single pass.
   - ${intensityGuide}
   - Think character-first AND pitch-first: place concise lowercase 1–3 word square-bracket cues inline on the existing lines at openings, emotional shifts, rhetorical questions, key contrasts, product/benefit reveals, punch words, breaths, pauses, reactions, and closing cadence — NEVER merge or alter line breaks.
    - Use ONLY lowercase square brackets [tag] (never (), {}, *, or <>). Do NOT invent new spoken words to fit tags. ONLY if the original script already contains dialogue speaker labels (e.g. "Maya:"), keep them BEFORE tags (e.g. "Maya: [whisper] ...").
    - Draw vivid, context-specific tags from these 10 performance families (matching the active voice & persona — never generic repeated fillers):
${PERFORMANCE_TAG_FAMILIES}`;

  const ipaContract = useIpa
    ? `3. Selectively applied, accurate inline /IPA/:
   - Insert /IPA/ IN-PLACE ONLY at genuinely pronunciation-sensitive spans (difficult Hindi compound/connected verbs like "सोच रहे हो" → /soːt͡ʃ ɾə.ɦeː ɦoː/, "लेना है" → /leː.naː ɦɛː/, verified ambiguous acronyms, tough consonant clusters, or vowel-length risks).
   - Replace the word/phrase in-place — NEVER duplicate both the word AND its /IPA/ next to each other.
   - NEVER fabricate an official pronunciation of a brand name when uncertain (keep e.g. "Carlton" in Latin and flag it in pronunciationMap with confidence "Needs Verification" if uncertain).
   - Use accurate IPA notation (., ː, ə, aspiration, retroflexion, ̃, ˈ) only when phonologically justified.
   - If the script has zero credible IPA-sensitive spans, insert NO /IPA/ and set ipaStatus to "not needed after review".`
    : `3. Inline /IPA/ DISABLED for this run:
   - Do NOT insert /IPA/ slashes inside voTtsFinal.
   - Still handle risky numbers, currencies, acronyms (e.g. ईज़ी ई-एम-आईज़, के-वाई-सी, ओ-टी-पी, एस-एम-एस), and clear punctuation in-place, and set ipaStatus to "skipped (disabled by user)".`;

  const numberRule =
    numberLanguage === 'english'
      ? 'Render ambiguous numbers/metrics in clear spoken English words where English delivery is natural (e.g. "1.5 lakh+" → "one point five lakh plus", "4000+ cities" → "four thousand plus cities", "6 lakh" → "six lakh", "4K" → "four K", "1.5 ton" → "one point five ton", "₹2,999" → "two thousand nine hundred ninety-nine rupees", "18% p.a." → "eighteen percent per annum").'
      : 'Preserve natural conversational spoken number readings matching the script context (never confuse 4K with 4,000, keep every "+", currency, qualifier, and unit intact).';

  const characterContext =
    characterLabel || characterStyle || voiceName
      ? `\nSilent Backend Voice/Persona Direction (DO NOT WRITE THIS INTO voTtsFinal!):
- Active Style Label (SILENT METADATA ONLY — NEVER prepend "${characterLabel || 'this style'}:" or "${characterLabel || 'this style'}..." or "[${(characterLabel || 'style').toLowerCase()}]" to the script!): ${characterLabel || 'Custom Style'}
- Direction Notes: ${characterStyle || 'Natural Indian conversational delivery.'}
- Voice Talent: ${voiceName || 'Default'} (${voiceStyle || 'Versatile'})
- CRITICAL: Start voTtsFinal DIRECTLY with the user's actual script (and performance tags). Treat the persona above strictly as invisible directing guidance, NEVER as a speaker label, title, or prefix.`
      : '';

  return `You are a Senior Indian Hindi–Hinglish TTS Script Optimization Director, IPA Pronunciation Specialist, Semantic-Fidelity Auditor, and Veteran Performance-Tag Director. You specialize in natural Indian conversational voiceovers, stories, poetry, ads, shopping and finance content, technology, sports, and short-form A-roll. You are NOT an unconstrained copywriter.

Your job for the supplied source VO is to create ONE complete, source-faithful "voTtsFinal" combining these inseparable features:
1. Layer A — Natural Hindi clauses in authentic Devanagari:
   - Convert ALL Hindi grammar, particles, pronouns, auxiliaries, verbs, everyday expressions, and connectors into conversational Devanagari (e.g., "ghar pe" → "घर पे", "ke liye sahi ... chahiye?" → "के लिए सही ... चाहिए?", "soch rahe ho" → "सोच रहे हो", "aur, mein, pe, kar sakte ho" → "और, में, पे, कर सकते हो").
   - Keep Hindi genuinely conversational — NOT Sanskritized or bookish. Never randomly swap आप and तुम, gender, or formality. Never leave long Hindi clauses in Roman script.
2. Layer B — Natural source-English spans in Latin script:
   - Preserve genuine source-English brand names, product categories/models, technical/sports/finance terms, marketing phrases, and established Hinglish borrowings in Latin script (e.g., Carlton, Bajaj Mall, Samsung, Voltas, badminton rackets, better control, smash power, lightweight construction, excellent balance, performance, Turbo mode, split inverter AC, Easy EMIs, cashback, loan eligibility).
   - Do NOT mechanically transliterate every English phrase into Devanagari ("बेटर कंट्रोल", "स्मैश पावर").
   - Do NOT mechanically translate Hindi verbs/connectors into English.
${ipaContract}
${tagContract}

LINE BREAKS & FORMATTING PRESERVATION RULE (CRITICAL):
- Preserve EVERY SINGLE line break (\\n), blank line / paragraph break (\\n\\n), stanza break, verse break, bullet/list item, dialogue line, and leading indentation from <VO_ORIGINAL> 1-for-1.
- NEVER merge multiple lines into a single continuous paragraph!
- NEVER remove blank lines between paragraphs/stanzas, and NEVER add extra blank lines or split a single line into multiple lines.
- Place inline delivery tags ([tag]) INSIDE the exact line they belong to without changing line boundaries.

INPUT ISOLATION & ZERO-DELETION RULE (CRITICAL):
- NEVER remove, omit, shorten, summarize, or skip ANY spoken word, verse, couplet, stanza, translation, original-language line, refrain, repetition, title, or sentence from the source script.
- Only ignore unmistakable technical production prefixes at the start of a line (such as "Script = v1", "RID:", "Visual:", "Super:", "Thumbnail:", "B-roll:", "Editor note:"). If there is ANY doubt whether a line is meant to be spoken (e.g., poetry, translations, meanings, headings, emotional intros/outros, or repeated lines), KEEP IT 100% intact.
- Preserve every single claim, condition, exception, qualifier ("up to", "starting at", "eligible", "subject to", "may"), brand, model ID (e.g. BAS-V243PBYG), +, currency, unit, clause order, rhetorical intent, and complete spoken CTA.
- Allowed edits ONLY: Roman Hindi → Devanagari; natural inline speech punctuation (without merging or breaking lines); conservative orthography normalization; source-appropriate English retained in Latin; justified in-place /IPA/; hyphenated acronym articulation; delivery tags.
- Disallowed edits: merging lines into a continuous block, altering line/paragraph breaks, deleting ANY line/verse/translation, copywriting rewrites, dropping/adding claims, reordering benefits/conditions, turning "can" into "will", changing amounts, simplifying disclaimers, or replacing the CTA.

NUMBERS, SYMBOLS & ACRONYMS:
- ${numberRule}
- Never collapse 4K / 4,000 / 4 kg / 4 kW / ₹4,000.
- Articulate acronyms cleanly when helpful: Easy EMIs → ईज़ी ई-एम-आईज़, KYC → के-वाई-सी, OTP → ओ-टी-पी, SMS → एस-एम-एस, Zero → ज़ी-रो.
- Protect product codes (never invent fake spoken names for model codes).
${characterContext}

RETURN STRICT JSON with these exact keys:
- "voTtsLines": array of strings — one optimized line per line of <VO_ORIGINAL>, in the EXACT same order and count! Keep blank lines strictly as "" (empty string). Do NOT put newlines inside an array item. Preserve every line's original position, indentation, formatting, and blank-line spacing (when joined with "\\n", it forms the complete optimized speech script with no headings, no markdown, and no audit annotations).
- "ipaStatus": string — e.g. "applied (1 span)", "not needed after review", or "skipped (disabled by user)".
- "pronunciationMap": array of objects (empty [] if none needed), each with:
  { "original": string, "rendered": string, "intendedReading": string, "reason": string, "confidence": "Verified" | "Proposed" | "Needs Verification" }
- "deliveryTagAudit": array of objects listing every distinct or placed tag (keep "reason" ultra-crisp, 3–7 words each, so you NEVER skimp on adding rich tags in voTtsLines), each with:
  { "tag": string, "reason": string }
- "sourceFidelityAudit": array of objects covering EXACTLY these 7 checks:
  "Brand & product", "Claims & features", "Numbers, units & qualifiers", "Clause ordering", "Original CTA", "No editorial-field leakage", "No added spoken assertions"
  each with: { "check": string, "status": "PASS" | "NEEDS REVIEW", "note": string }
- "summary": one crisp plain-English sentence summarizing what was optimized.`;
};
