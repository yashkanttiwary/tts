export type EmotionTagCategory = 'Emotions' | 'Delivery' | 'Pacing' | 'Reactions';

export type EmotionTagKind = 'emotion' | 'delivery' | 'pause' | 'reaction';

export interface EmotionTagItem {
  tag: string; // e.g. "whisper" (rendered/inserted as [whisper])
  label: string;
  category: EmotionTagCategory;
  kind: EmotionTagKind;
  hint: string;
}

export const EMOTION_TAG_CATEGORIES: EmotionTagCategory[] = [
  'Emotions',
  'Delivery',
  'Pacing',
  'Reactions',
];

export const EMOTION_TAGS: EmotionTagItem[] = [
  // Emotions
  { tag: 'excited', label: 'Excited', category: 'Emotions', kind: 'emotion', hint: 'Bright energy, lifted pitch' },
  { tag: 'warm', label: 'Warm', category: 'Emotions', kind: 'emotion', hint: 'Friendly, inviting tone' },
  { tag: 'happy', label: 'Happy', category: 'Emotions', kind: 'emotion', hint: 'Cheerful, smiling delivery' },
  { tag: 'sad', label: 'Sad', category: 'Emotions', kind: 'emotion', hint: 'Subdued, heavy weight' },
  { tag: 'angry', label: 'Angry', category: 'Emotions', kind: 'emotion', hint: 'Sharp, forceful edge' },
  { tag: 'furious', label: 'Furious', category: 'Emotions', kind: 'emotion', hint: 'Blazing intensity' },
  { tag: 'suspense', label: 'Suspense', category: 'Emotions', kind: 'emotion', hint: 'Hushed, held tension' },
  { tag: 'tense', label: 'Tense', category: 'Emotions', kind: 'emotion', hint: 'Tight, guarded urgency' },
  { tag: 'mysterious', label: 'Mysterious', category: 'Emotions', kind: 'emotion', hint: 'Low, intriguing pull' },
  { tag: 'scared', label: 'Scared', category: 'Emotions', kind: 'emotion', hint: 'Shaky, uneasy breath' },
  { tag: 'panicked', label: 'Panicked', category: 'Emotions', kind: 'emotion', hint: 'Breathless, racing fear' },
  { tag: 'nervous', label: 'Nervous', category: 'Emotions', kind: 'emotion', hint: 'Hesitant, brittle voice' },
  { tag: 'confident', label: 'Confident', category: 'Emotions', kind: 'emotion', hint: 'Steady, assured chest tone' },
  { tag: 'proud', label: 'Proud', category: 'Emotions', kind: 'emotion', hint: 'Grounded satisfaction' },
  { tag: 'sarcastic', label: 'Sarcastic', category: 'Emotions', kind: 'emotion', hint: 'Dry, biting irony' },
  { tag: 'curious', label: 'Curious', category: 'Emotions', kind: 'emotion', hint: 'Inquisitive upward lilt' },
  { tag: 'shocked', label: 'Shocked', category: 'Emotions', kind: 'emotion', hint: 'Sudden disbelief' },
  { tag: 'relieved', label: 'Relieved', category: 'Emotions', kind: 'emotion', hint: 'Released tension, warm exhale' },
  { tag: 'frustrated', label: 'Frustrated', category: 'Emotions', kind: 'emotion', hint: 'Clipped, exasperated' },
  { tag: 'menacing', label: 'Menacing', category: 'Emotions', kind: 'emotion', hint: 'Calm, cold threat' },
  { tag: 'tender', label: 'Tender', category: 'Emotions', kind: 'emotion', hint: 'Gentle, vulnerable care' },
  { tag: 'hopeful', label: 'Hopeful', category: 'Emotions', kind: 'emotion', hint: 'Quiet rising optimism' },
  { tag: 'playful', label: 'Playful', category: 'Emotions', kind: 'emotion', hint: 'Light, teasing rhythm' },
  { tag: 'serious', label: 'Serious', category: 'Emotions', kind: 'emotion', hint: 'Sober, measured gravity' },
  { tag: 'dramatic', label: 'Dramatic', category: 'Emotions', kind: 'emotion', hint: 'Weighted cinematic emphasis' },

  // Delivery
  { tag: 'whisper', label: 'Whisper', category: 'Delivery', kind: 'delivery', hint: 'Close, breathy whisper' },
  { tag: 'softly', label: 'Softly', category: 'Delivery', kind: 'delivery', hint: 'Low volume, gentle edges' },
  { tag: 'quietly', label: 'Quietly', category: 'Delivery', kind: 'delivery', hint: 'Hushed, close to mic' },
  { tag: 'loudly', label: 'Loudly', category: 'Delivery', kind: 'delivery', hint: 'Projected, high volume' },
  { tag: 'shouting', label: 'Shouting', category: 'Delivery', kind: 'delivery', hint: 'Called out forcefully' },
  { tag: 'deadpan', label: 'Deadpan', category: 'Delivery', kind: 'delivery', hint: 'Flat, zero hype' },
  { tag: 'flat', label: 'Flat', category: 'Delivery', kind: 'delivery', hint: 'Minimal pitch movement' },
  { tag: 'raspy', label: 'Raspy', category: 'Delivery', kind: 'delivery', hint: 'Gritty, gravelly texture' },
  { tag: 'intimate', label: 'Intimate', category: 'Delivery', kind: 'delivery', hint: 'Confiding, 3-inch mic feel' },
  { tag: 'commanding', label: 'Commanding', category: 'Delivery', kind: 'delivery', hint: 'Firm authority' },
  { tag: 'trembling', label: 'Trembling', category: 'Delivery', kind: 'delivery', hint: 'Unsteady emotional shake' },
  { tag: 'smiling', label: 'Smiling', category: 'Delivery', kind: 'delivery', hint: 'Warm smile heard in voice' },
  { tag: 'bitter', label: 'Bitter', category: 'Delivery', kind: 'delivery', hint: 'Tight, resentful undertone' },
  { tag: 'cold', label: 'Cold', category: 'Delivery', kind: 'delivery', hint: 'Detached, icy precision' },

  // Pacing & Pauses
  { tag: 'short pause', label: 'Short Pause', category: 'Pacing', kind: 'pause', hint: 'Brief ~0.4s pause' },
  { tag: 'long pause', label: 'Long Pause', category: 'Pacing', kind: 'pause', hint: 'Dramatic ~1.2s silence' },
  { tag: 'beat', label: 'Beat', category: 'Pacing', kind: 'pause', hint: 'Quick comedic/dramatic beat' },
  { tag: 'slowly', label: 'Slowly', category: 'Pacing', kind: 'pause', hint: 'Unhurried, deliberate pace' },
  { tag: 'fast', label: 'Fast', category: 'Pacing', kind: 'pause', hint: 'Brisk, rapid cadence' },
  { tag: 'urgent', label: 'Urgent', category: 'Pacing', kind: 'pause', hint: 'Pressed, driving tempo' },
  { tag: 'measured', label: 'Measured', category: 'Pacing', kind: 'pause', hint: 'Even, documentary pacing' },
  { tag: 'deliberate', label: 'Deliberate', category: 'Pacing', kind: 'pause', hint: 'Careful weight on each word' },

  // Reactions & Vocal Bursts
  { tag: 'breath', label: 'Breath', category: 'Reactions', kind: 'reaction', hint: 'Natural mic breath' },
  { tag: 'deep breath', label: 'Deep Breath', category: 'Reactions', kind: 'reaction', hint: 'Full preparatory inhale' },
  { tag: 'inhale', label: 'Inhale', category: 'Reactions', kind: 'reaction', hint: 'Sharp intake before confession' },
  { tag: 'exhale', label: 'Exhale', category: 'Reactions', kind: 'reaction', hint: 'Soft released breath' },
  { tag: 'sigh', label: 'Sigh', category: 'Reactions', kind: 'reaction', hint: 'Tired or wistful sigh' },
  { tag: 'gasp', label: 'Gasp', category: 'Reactions', kind: 'reaction', hint: 'Sudden shocked gasp' },
  { tag: 'laugh', label: 'Laugh', category: 'Reactions', kind: 'reaction', hint: 'Natural laugh' },
  { tag: 'chuckle', label: 'Chuckle', category: 'Reactions', kind: 'reaction', hint: 'Subtle amused chuckle' },
  { tag: 'snicker', label: 'Snicker', category: 'Reactions', kind: 'reaction', hint: 'Dry, quiet snicker' },
  { tag: 'cough', label: 'Cough', category: 'Reactions', kind: 'reaction', hint: 'Light cough' },
  { tag: 'clears throat', label: 'Clears Throat', category: 'Reactions', kind: 'reaction', hint: 'Brief throat clear' },
  { tag: 'groan', label: 'Groan', category: 'Reactions', kind: 'reaction', hint: 'Weary groan' },
];

const TAG_KIND_LOOKUP = new Map<string, EmotionTagKind>(
  EMOTION_TAGS.map((item) => [item.tag.toLowerCase(), item.kind])
);

export const BRACKET_TAG_REGEX = /\[([^\]\r\n]{1,48})\]/g;

export const classifyEmotionTag = (rawTagInsideBrackets: string): EmotionTagKind => {
  const norm = rawTagInsideBrackets.trim().toLowerCase().replace(/\s+/g, ' ');
  const exact = TAG_KIND_LOOKUP.get(norm);
  if (exact) return exact;

  if (/\b(pause|beat|silence|slow|fast|pace|tempo|urgent|measured|deliberate|rush)\b/.test(norm)) {
    return 'pause';
  }
  if (/\b(breath|inhale|exhale|sigh|gasp|laugh|chuckle|snicker|cough|throat|groan|sob|cry|yawn|sniff|scoff)\b/.test(norm)) {
    return 'reaction';
  }
  if (/\b(whisper|soft|quiet|loud|shout|yell|deadpan|flat|raspy|intimate|command|trembl|smil|bitter|cold|hushed|voice|tone|close|gritty|robot)\b/.test(norm)) {
    return 'delivery';
  }
  return 'emotion';
};

export const countEmotionTags = (text: string): number => {
  if (!text) return 0;
  const matches = text.match(BRACKET_TAG_REGEX);
  return matches ? matches.length : 0;
};

export const hasEmotionTags = (text: string): boolean => countEmotionTags(text) > 0;

export const stripEmotionTags = (text: string): string => {
  if (!text) return '';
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

export const formatBracketTag = (raw: string): string => {
  const cleaned = raw.replace(/[\[\]\r\n]/g, '').trim().replace(/\s+/g, ' ');
  return cleaned ? `[${cleaned}]` : '';
};
