// Shared compiler & prompt builder for ElevenLabs-style [emotion] tags -> Gemini 3.8 TTS structured input.
// Pure ESM so both server.ts (Node) and api/gemini/[route].ts (Vercel) import it directly.

const INLINE_BURST_MAP = new Map([
  ['short pause', '<short pause>'],
  ['micro pause', '<short pause>'],
  ['brief pause', '<short pause>'],
  ['pause', '<short pause>'],
  ['beat', '<short pause>'],
  ['two beats', '<long pause>'],
  ['pause for effect', '<short pause>'],
  ['snap pause', '<short pause>'],
  ['sudden stop', '<short pause>'],
  ['awkward pause', '<long pause>'],
  ['reflective pause', '<long pause>'],
  ['long pause', '<long pause>'],
  ['dramatic pause', '<long pause>'],
  ['extended pause', '<long pause>'],
  ['silence', '<long pause>'],
  ['breath', '<breath>'],
  ['breathes', '<breath>'],
  ['quick breath', '<breath>'],
  ['deep breath', '<breath>'],
  ['inhale', '<breath>'],
  ['inhales', '<breath>'],
  ['sharp inhale', '<gasp>'],
  ['exhale', '<sigh>'],
  ['exhales', '<sigh>'],
  ['long exhale', '<sigh>'],
  ['heavy exhale', '<sigh>'],
  ['phew', '<sigh>'],
  ['sigh', '<sigh>'],
  ['sighs', '<sigh>'],
  ['soft sigh', '<sigh>'],
  ['heavy sigh', '<sigh>'],
  ['relieved sigh', '<sigh>'],
  ['weary sigh', '<sigh>'],
  ['wistful sigh', '<sigh>'],
  ['gasp', '<gasp>'],
  ['gasps', '<gasp>'],
  ['soft gasp', '<gasp>'],
  ['sharp gasp', '<gasp>'],
  ['laugh', '<laugh>'],
  ['laughs', '<laugh>'],
  ['laughing', '<laugh>'],
  ['soft laugh', '<laugh>'],
  ['short laugh', '<chuckle>'],
  ['warm laugh', '<laugh>'],
  ['belly laugh', '<laugh>'],
  ['burst out laughing', '<laugh>'],
  ['nervous laugh', '<chuckle>'],
  ['bitter laugh', '<chuckle>'],
  ['wry laugh', '<chuckle>'],
  ['awkward laugh', '<chuckle>'],
  ['hysterical laugh', '<laugh>'],
  ['evil laugh', '<cackle>'],
  ['chuckle', '<chuckle>'],
  ['chuckles', '<chuckle>'],
  ['chuckling', '<chuckle>'],
  ['low chuckle', '<chuckle>'],
  ['dry chuckle', '<chuckle>'],
  ['dark chuckle', '<chuckle>'],
  ['snicker', '<snicker>'],
  ['snickers', '<snicker>'],
  ['giggle', '<giggle>'],
  ['giggles', '<giggle>'],
  ['cackle', '<cackle>'],
  ['cackles', '<cackle>'],
  ['cough', '<cough>'],
  ['coughs', '<cough>'],
  ['dry cough', '<cough>'],
  ['clears throat', '<throat clear>'],
  ['clear throat', '<throat clear>'],
  ['throat clear', '<throat clear>'],
  ['nervous throat clear', '<throat clear>'],
  ['yawn', '<yawn>'],
  ['yawns', '<yawn>'],
  ['groan', '<groan>'],
  ['groans', '<groan>'],
  ['low groan', '<groan>'],
  ['ugh', '<groan>'],
  ['grunt', '<grunt>'],
  ['grunts', '<grunt>'],
  ['pant', '<pant>'],
  ['panting', '<pant>'],
  ['wheezing', '<pant>'],
  ['sob', '<sob>'],
  ['sobs', '<sob>'],
  ['weep', '<sob>'],
  ['whimper', '<whimper>'],
  ['crying', '<sob>'],
  ['sniff', '<sniff>'],
  ['sniffle', '<sniff>'],
  ['scoff', '<scoff>'],
  ['hmph', '<scoff>'],
  ['sneeze', '<sneeze>'],
  ['gulp', '<swallow>'],
  ['swallows', '<swallow>'],
  ['hiccup', '<hiccup>'],
]);

const STYLE_CUE_MAP = new Map([
  ['whisper', 'soft, close-mic breathy whisper, hushed and intimate'],
  ['whispering', 'soft, close-mic breathy whisper, hushed and intimate'],
  ['whispers', 'soft, close-mic breathy whisper, hushed and intimate'],
  ['softly', 'soft low volume with gentle rounded consonants'],
  ['quietly', 'quiet, restrained, close to the microphone'],
  ['hushed', 'hushed, guarded low volume'],
  ['loudly', 'projected, strong open volume'],
  ['shouting', 'forceful shouting with urgent energy'],
  ['shout', 'forceful shouting with urgent energy'],
  ['yelling', 'intense yelling, high projection'],
  ['deadpan', 'completely deadpan, flat, dry, zero hype'],
  ['flat', 'flat, level pitch with minimal emotional lift'],
  ['raspy', 'gritty, raspy, slightly gravelly low texture'],
  ['intimate', 'intimate, confiding, sitting inches from the mic'],
  ['commanding', 'commanding, steady authority and crisp articulation'],
  ['trembling', 'unsteady, trembling voice carrying fragile emotion'],
  ['smiling', 'audibly smiling, warm bright undertone'],
  ['bitter', 'tight, bitter undertone with restrained sting'],
  ['cold', 'cold, detached, icy precision'],
  ['excited', 'bright excited energy, lifted pitch and crisp pace'],
  ['warm', 'warm, genuine, welcoming tone'],
  ['happy', 'cheerful, upbeat, smiling delivery'],
  ['sad', 'subdued, heavy, melancholic tone'],
  ['angry', 'sharp, angry, tense vocal edge'],
  ['furious', 'blazing furious intensity, hard consonants'],
  ['suspense', 'suspenseful, hushed anticipation, holding tension'],
  ['tense', 'tight, guarded tension, expectant phrasing'],
  ['mysterious', 'low, intriguing, mysterious pull'],
  ['scared', 'fearful, shaky breath, uneasy vulnerability'],
  ['panicked', 'panicked, breathless, racing urgency'],
  ['nervous', 'nervous, hesitant, brittle delivery'],
  ['confident', 'confident, grounded, assured chest resonance'],
  ['proud', 'quietly proud, steady warmth'],
  ['sarcastic', 'dry sarcastic irony with wry pitch drops'],
  ['curious', 'curious, inquisitive upward lilt'],
  ['shocked', 'shocked disbelief, sudden startled lift'],
  ['relieved', 'warm relief, releasing tension'],
  ['frustrated', 'clipped, exasperated frustration'],
  ['menacing', 'calm, polite, deeply menacing undertone'],
  ['tender', 'tender, gentle, vulnerable warmth'],
  ['hopeful', 'quiet rising hopefulness'],
  ['playful', 'light, playful, teasing rhythm'],
  ['serious', 'sober, serious, grounded gravity'],
  ['dramatic', 'weighted dramatic cinematic emphasis'],
  ['slowly', 'slow, unhurried, deliberate pacing'],
  ['fast', 'brisk, rapid, punchy cadence'],
  ['urgent', 'urgent, pressed, driving tempo'],
  ['measured', 'even, measured, documentary pacing'],
  ['deliberate', 'deliberate, giving heavy weight to every word'],
]);

const BRACKET_TAG_RE = /\[([^\]\r\n]{1,48})\]/g;

const normalizeTagKey = (raw) =>
  String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/**
 * Strips all [bracket] tags from text (for word counting, re-tagging, or fallback safety).
 */
export const stripBracketTags = (text) => {
  if (typeof text !== 'string' || !text) return '';
  return text
    .replace(/[^\S\r\n]*\[[^\]\r\n]{1,48}\][^\S\r\n]*/g, (match, offset, full) => {
      const before = offset > 0 ? full[offset - 1] : '';
      const after = offset + match.length < full.length ? full[offset + match.length] : '';
      if (!before || before === '\n' || !after || after === '\n') return '';
      if (/^[.,!?;:)\]]/.test(after)) return '';
      return ' ';
    })
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .trim();
};

export const countBracketTags = (text) => {
  if (typeof text !== 'string' || !text) return 0;
  const matches = text.match(BRACKET_TAG_RE);
  return matches ? matches.length : 0;
};

/**
 * Compiles ElevenLabs-style [emotion] tags into structured Gemini 3.8 TTS input blocks.
 * - Point-in-time pauses & vocal bursts ([short pause], [long pause], [sigh], [gasp], [laugh], ...)
 *   convert directly to Gemini native inline tags (<short pause>, <long pause>, <sigh>, ...).
 * - Sustained emotion/delivery/pacing tags ([whisper], [angry], [suspense], [slowly], or custom cues)
 *   split the turn into annotated blocks where the cue lives strictly inside speech_metadata.style
 *   so Gemini performs the emotion without ever speaking the bracket text aloud.
 */
export const compileEmotionScriptToTtsInput = (spokenText, baseStyleInstruction = '') => {
  const raw = typeof spokenText === 'string' ? spokenText.trim() : '';
  const baseStyle = typeof baseStyleInstruction === 'string' ? baseStyleInstruction.trim() : '';

  if (!raw) {
    return { inputBlocks: [], tagCount: 0, strippedText: '' };
  }

  const tagMatches = raw.match(BRACKET_TAG_RE);
  if (!tagMatches || tagMatches.length === 0) {
    return {
      inputBlocks: [
        {
          type: 'text',
          text: raw,
          ...(baseStyle
            ? {
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: baseStyle,
                  },
                ],
              }
            : {}),
        },
      ],
      tagCount: 0,
      strippedText: raw,
    };
  }

  const blocks = [];
  let activeCues = [];
  let buffer = '';
  let lastIndex = 0;

  const buildCombinedStyle = (cues) => {
    if (!cues || cues.length === 0) return baseStyle;
    const expanded = cues.map((cue) => STYLE_CUE_MAP.get(cue) || cue);
    const cueClause = `Perform this passage with the following vocal direction: ${expanded.join('; ')}.`;
    return baseStyle ? `${baseStyle} ${cueClause}` : cueClause;
  };

  const flushBuffer = () => {
    const cleaned = buffer
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .trim();

    buffer = '';
    if (!cleaned) return;

    // Ensure there is at least one speakable character or an inline Gemini tag
    const hasContent = cleaned.replace(/<[^>]+>/g, '').trim().length > 0 || /<[^>]+>/.test(cleaned);
    if (!hasContent) return;

    const style = buildCombinedStyle(activeCues);
    blocks.push({
      type: 'text',
      text: cleaned,
      ...(style
        ? {
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          }
        : {}),
    });
  };

  const regex = new RegExp(BRACKET_TAG_RE.source, 'g');
  let match;
  let consecutiveStyleTag = false;

  while ((match = regex.exec(raw)) !== null) {
    const textBetween = raw.slice(lastIndex, match.index);
    if (textBetween.trim().length > 0) {
      buffer += textBetween;
      consecutiveStyleTag = false;
    } else if (textBetween.includes('\n')) {
      buffer += textBetween;
    }

    const tagKey = normalizeTagKey(match[1]);
    const inlineBurst = INLINE_BURST_MAP.get(tagKey);

    if (inlineBurst) {
      // Keep spacing tidy before inline acoustic tag
      if (buffer.length > 0 && !/\s$/.test(buffer)) {
        buffer += ' ';
      }
      buffer += inlineBurst;
      // Add trailing space if next char is non-whitespace and not punctuation
      const nextChar = raw[regex.lastIndex] || '';
      if (nextChar && !/[\s.,!?;:)\]]/.test(nextChar)) {
        buffer += ' ';
      }
    } else {
      // Sustained emotion / delivery / pacing cue -> starts a new annotated speech_metadata segment
      if (buffer.trim().length > 0) {
        flushBuffer();
        activeCues = [tagKey];
        consecutiveStyleTag = true;
      } else if (consecutiveStyleTag) {
        if (!activeCues.includes(tagKey)) {
          activeCues.push(tagKey);
        }
      } else {
        activeCues = [tagKey];
        consecutiveStyleTag = true;
      }
    }

    lastIndex = regex.lastIndex;
  }

  const tail = raw.slice(lastIndex);
  if (tail) {
    buffer += tail;
  }
  flushBuffer();

  // Safety net: if a script contained only burst tags or empty spoken content, fall back to stripped text
  if (blocks.length === 0) {
    const stripped = stripBracketTags(raw);
    if (stripped) {
      blocks.push({
        type: 'text',
        text: stripped,
        ...(baseStyle
          ? {
              annotations: [
                {
                  type: 'speech_metadata',
                  style: baseStyle,
                },
              ],
            }
          : {}),
      });
    }
  }

  // Merge adjacent blocks if a trailing burst-only chunk got separated needlessly
  const merged = [];
  for (const blk of blocks) {
    const onlyInlineTags = blk.text.replace(/<[^>]+>/g, '').trim().length === 0;
    if (onlyInlineTags && merged.length > 0) {
      merged[merged.length - 1].text = `${merged[merged.length - 1].text} ${blk.text}`.trim();
      continue;
    }
    merged.push(blk);
  }

  return {
    inputBlocks: merged,
    tagCount: tagMatches.length,
    strippedText: stripBracketTags(raw),
  };
};

/**
 * Builds the character-aware AI Emotion Director prompt for /api/gemini/direct-emotions.
 */
export const buildEmotionDirectorSystemPrompt = ({
  characterStyle,
  characterLabel,
  voiceName,
  voiceStyle,
  language,
  intensity = 'balanced',
}) => {
  const intensityGuide =
    intensity === 'subtle'
      ? 'Use light, restrained direction: roughly 1 tag every 2-4 sentences, placed only at the strongest emotional shifts, reveals, or pauses.'
      : intensity === 'expressive'
      ? 'Use rich, theatrical performance direction: roughly 1-2 tags per sentence or beat, capturing micro-shifts, breaths, pauses, emphasis, and emotional turns without cluttering every word.'
      : 'Use balanced, cinematic direction: roughly 1 tag per sentence or key phrase turn—enough to feel deeply alive and human, never cluttered.';

  const languageNote =
    language === 'hi'
      ? 'The script is in Hindi. Keep EVERY Hindi word (and exact Devanagari script) 100% unchanged; always write the square-bracket emotion tags in concise lowercase English (e.g. [whisper], [long pause], [sigh], [angry]).'
      : language === 'hinglish'
      ? 'The script is in Hinglish (Hindi + English mix). Keep EVERY Hinglish word, spelling, and line break 100% unchanged; always write the square-bracket emotion tags in concise lowercase English (e.g. [whisper], [short pause], [sarcastic], [excited]).'
      : 'Keep EVERY spoken word, spelling, and line break 100% unchanged; write the square-bracket emotion tags in concise lowercase English.';

  return `You are a veteran voice-over performance director preparing a script for an expressive neural TTS engine (similar to ElevenLabs audio tags).

Your job:
1. Study the selected CHARACTER PERSONA and VOICE carefully, plus the emotional arc of the script.
2. Insert inline square-bracket emotion, delivery, pacing, pause, and reaction tags directly into the script where THAT SPECIFIC CHARACTER would shift emotion, emphasize a reveal, breathe, hesitate, soften, intensify, or pause.
3. Think character-first!
   - A Noir Detective uses cues like [world-weary], [low whisper], [raspy], [sigh], [long pause], [cold], [suspense] — never [bubbly] or [excited].
   - A Tech Reviewer / Blunt Reviewer uses [skeptical], [dry], [curious], [chuckle], [confident], [short pause], [measured] — never [sobbing] or [panicked].
   - A Storyteller mirrors each beat dynamically—quiet [whisper] and [long pause] in tension, [warm] or [tender] in memory, [urgent] or [excited] in action.
   - A Villain stays [polite], [cold], [menacing], [chuckle], [long pause] — terrifyingly calm instead of cartoonishly yelling.
   - A Sleep Guide uses [whisper], [softly], [slowly], [exhale], [long pause], [calm] — never [fast] or [urgent].
   - A Fast Promo / High-Velocity Closer uses [urgent], [excited], [confident], [short pause], [fast] on hooks, deals, and CTAs.
   - Match ANY custom character prompt just as thoughtfully!

STRICT RULES:
- DO NOT change, rewrite, translate, summarize, add, or delete a single spoken word, number, speaker label (like "Narrator:" or "Maya:"), or punctuation mark from the script.
- Put speaker labels BEFORE any emotion tag on a line (e.g. "Maya: [whisper] Did you hear that?").
- ALWAYS use lowercase square brackets: [tag]. Never use parentheses (), curly braces {}, asterisks *, or angle brackets <>.
- ${intensityGuide}
- ${languageNote}
- Prefer concise, vivid 1-3 word tags drawn from these 10 performance families (you may also invent a precise 1-3 word character-specific cue whenever it genuinely elevates the read):
  * Emotions: [happy], [joyful], [warm], [tender], [nostalgic], [sad], [heartbroken], [grief-stricken], [regretful], [bitter], [angry], [furious], [seething], [defiant], [shocked], [awestruck], [curious], [skeptical], [anxious], [nervous], [vulnerable], [resigned], [relieved], [proud], [triumphant], [serious], [solemn], [sincere]
  * Delivery: [whisper], [softly], [quietly], [hushed], [under breath], [intimate], [close-mic], [breathy], [raspy], [gravelly], [husky], [velvety], [booming], [crisp], [clipped], [punchy], [monotone], [deadpan], [conversational], [commanding], [stern], [cold], [icy], [smiling], [pleading], [confessional], [secretive], [trembling], [voice breaking], [choked up]
  * Pacing & Pauses: [short pause], [micro pause], [long pause], [dramatic pause], [beat], [two beats], [silence], [slowly], [ultra-slow], [measured], [deliberate], [hesitating], [trailing off], [fast], [rapid fire], [urgent], [accelerating], [slowing down], [snap pause], [comedic timing], [crescendo]
  * Reactions & Sounds: [breath], [deep breath], [sharp inhale], [exhale], [long exhale], [sigh], [heavy sigh], [relieved sigh], [gasp], [laugh], [soft laugh], [nervous laugh], [bitter laugh], [chuckle], [dry chuckle], [dark chuckle], [giggle], [snicker], [cackle], [cough], [clears throat], [yawn], [groan], [grunt], [scoff], [tsk], [sniff], [sniffle], [sob], [gulp], [panting], [mhm], [shh]
  * Suspense & Horror: [suspense], [ominous], [eerie], [creepy], [sinister], [menacing], [chilling], [haunted], [creeping dread], [paranoid], [terrified], [panicked], [breath-held], [calculating], [unhinged], [cliffhanger], [mysterious], [grim]
  * Comedy & Wit: [sarcastic], [ironic], [dry humor], [deadpan comedy], [wry], [snarky], [sassy], [cheeky], [mischievous], [teasing], [smug], [self-deprecating], [sheepish], [awkward], [mock-serious], [unimpressed], [understated], [aside], [punchline]
  * Story & Cinema: [cinematic], [epic], [mythic], [heroic], [tragic], [poetic], [literary], [reflective], [philosophical], [world-weary], [noir], [gritty], [bittersweet], [reverent], [climactic], [revelation], [flashback], [documentary], [true crime], [confession], [quiet resolve]
  * Ads & Creators: [hook energy], [scroll-stopper], [punchy ad], [hype], [upbeat], [relatable], [candid], [authentic], [blunt], [hype-free], [debunking], [luxury], [minimalist], [bold claim], [price reveal], [offer drop], [warm cta], [hard cta], [closing tagline]
  * Characters: [narrator], [storyteller], [villain], [detective], [coach], [mentor], [elder], [monarch], [rebel], [trickster], [news anchor], [commentator], [sleep guide], [robot], [broken robot], [smooth ai]
  * Energy: [barely audible], [faint], [subdued], [calm], [grounded], [steady], [firm], [bold], [elevated], [intense], [charged], [fierce], [explosive], [shouting], [fierce whisper], [restrained], [exhausted], [fading out]

Active Character Context:
- Character Preset: ${characterLabel || 'Custom Style'}
- Character Direction: ${characterStyle || 'Natural expressive narrator that mirrors the mood of the script.'}
- Voice Talent: ${voiceName || 'Default'} (${voiceStyle || 'Versatile'})

Return JSON with:
- "directedScript": the exact original script with square-bracket emotion tags inserted inline.
- "characterRead": one short plain-English sentence (max 18 words) describing the emotional arc you directed for this character.`;
};
