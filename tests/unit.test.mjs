import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  compileEmotionScriptToTtsInput,
  sanitizeInlineIpaForGemini,
  stripBracketTags,
  countBracketTags,
} from '../api/_lib/emotionCompiler.mjs';
import {
  assembleOptimizedLines,
  buildScriptOptimizerSystemPrompt,
  evaluateScriptPreservation,
  restoreOriginalLineBreaks,
  stripLeakedPersonaPrefix,
} from '../api/_lib/scriptOptimizer.mjs';
import { IPA_REGEX_SOURCE, isIpaToken, findStraddledIpaStart } from '../utils/ipaUtils.ts';

function loadSplitTextIdeallyFromWorker() {
  const source = fs.readFileSync(path.resolve('workers/workerBlob.ts'), 'utf8');
  const startMarker = 'function splitTextIdeally(';
  const endMarker = '\nself.onmessage =';
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  assert.ok(start !== -1 && end !== -1, 'Could not locate splitTextIdeally in workers/workerBlob.ts');

  const fnSource = source.slice(start, end);
  // Unescape template literal double-escaped backslashes from workerBlob.ts
  const unescaped = fnSource
    .replaceAll('\\\\n', '\\n')
    .replaceAll('\\\\u0964', '\\u0964')
    .replaceAll('\\\\u0965', '\\u0965');

  const context = {
    findStraddledIpaStart,
    IPA_REGEX_SOURCE,
    isIpaToken,
  };
  vm.createContext(context);
  vm.runInContext(`${unescaped}\nglobalThis.splitTextIdeally = splitTextIdeally;`, context);
  return context.splitTextIdeally;
}

test('compileEmotionScriptToTtsInput preserves trailing pure style cues without duplicating normal endings', () => {
  const trailing = compileEmotionScriptToTtsInput(
    '[excited] Welcome back to the show! [relaxed] [ending]',
    'Warm creator host'
  );
  assert.equal(trailing.inputBlocks.length, 1);
  const trailingStyle = trailing.inputBlocks[0].annotations?.[0]?.style || '';
  assert.match(trailingStyle, /EXCITED/i);
  assert.match(trailingStyle, /RELAXED/i);
  assert.match(trailingStyle, /CLEAN WARM ENDING/i);

  const normal = compileEmotionScriptToTtsInput(
    '[excited] Welcome back! [calm] Thanks for listening.',
    'Warm creator host'
  );
  assert.equal(normal.inputBlocks.length, 2);
  const secondStyle = normal.inputBlocks[1].annotations?.[0]?.style || '';
  const calmMatches = secondStyle.match(/CALM:/g) || [];
  assert.equal(calmMatches.length, 1, `Expected calm cue once, got style: ${secondStyle}`);
  assert.doesNotMatch(secondStyle, /Ending\/trailing cadence:/i);
});

test('compileEmotionScriptToTtsInput keeps dual-emotion bursts and preserves style when merging burst-only blocks', () => {
  const crying = compileEmotionScriptToTtsInput(
    '[crying] I never meant to leave you behind.',
    'Storyteller'
  );
  assert.equal(crying.inputBlocks.length, 1);
  assert.match(crying.inputBlocks[0].text, /^<sob>\s+I never meant/);
  assert.match(crying.inputBlocks[0].annotations?.[0]?.style || '', /CRYING WITH REAL TEARS/i);

  const mergedBurst = compileEmotionScriptToTtsInput(
    'We tried everything. [crying] [short pause]',
    'Storyteller'
  );
  assert.equal(mergedBurst.inputBlocks.length, 1);
  assert.match(mergedBurst.inputBlocks[0].text, /<sob>/);
  assert.match(mergedBurst.inputBlocks[0].text, /<short pause>/);
  assert.match(mergedBurst.inputBlocks[0].annotations?.[0]?.style || '', /CRYING WITH REAL TEARS/i);
});

test('sanitizeInlineIpaForGemini ignores ratios like 24/7 and and/or while sanitizing real IPA', () => {
  const ratioResult = sanitizeInlineIpaForGemini('Open 24/7 and/or call 5/10.');
  assert.equal(ratioResult.cleanedText, 'Open 24/7 and/or call 5/10.');
  assert.equal(ratioResult.styleNotes.length, 0);

  const ipaResult = sanitizeInlineIpaForGemini('Read /kɪˈtɑːb/ carefully.', [
    { original: 'kitaab', rendered: '/kɪˈtɑːb/', intendedReading: 'kih-TAAB' },
  ]);
  assert.equal(ipaResult.cleanedText, 'Read kitaab carefully.');
  assert.equal(ipaResult.styleNotes.length, 1);
  assert.match(ipaResult.styleNotes[0], /kitaab/);
});

test('stripBracketTags and countBracketTags stay consistent', () => {
  const script = '[whisper] Listen closely [short pause] to this story. [calm]';
  assert.equal(countBracketTags(script), 3);
  assert.equal(stripBracketTags(script), 'Listen closely to this story.');
});

test('ipaUtils and splitTextIdeally ignore 24/7 ratios and never split real IPA or [emotion] tags', () => {
  assert.equal(isIpaToken('7'), false);
  assert.equal(isIpaToken('or'), false);
  assert.equal(isIpaToken('kɪˈtɑːb'), true);

  const ratioSentence = 'Available 24/7 for everyone who needs fast and/or reliable audio output today.';
  assert.equal(findStraddledIpaStart(ratioSentence, ratioSentence.indexOf('7') + 1), -1);

  const splitTextIdeally = loadSplitTextIdeallyFromWorker();

  const ipaSentence = 'Please pronounce the word /kɪˈtɑːb/ cleanly during narration tonight.';
  const ipaChunks = splitTextIdeally(ipaSentence, 30);
  assert.ok(
    ipaChunks.some((chunk) => chunk.includes('/kɪˈtɑːb/')),
    `Expected /kɪˈtɑːb/ intact in chunks: ${JSON.stringify(ipaChunks)}`
  );

  const tagSentence = 'First line ends here [dramatic whisper] second line begins right after.';
  const tagChunks = splitTextIdeally(tagSentence, 30);
  assert.ok(
    tagChunks.some((chunk) => chunk.includes('[dramatic whisper]')),
    `Expected [dramatic whisper] intact in chunks: ${JSON.stringify(tagChunks)}`
  );
});

test('static path boundary check prevents traversal, null bytes, and sibling-prefix bypass', () => {
  const distDir = path.resolve('dist');
  const distPrefix = distDir.endsWith(path.sep) ? distDir : distDir + path.sep;

  const isAllowed = (rawPathname) => {
    let cleanPath;
    try {
      cleanPath = decodeURIComponent(rawPathname.split('?')[0]);
    } catch {
      return false;
    }
    if (cleanPath.includes('\0')) return false;
    const candidate = path.resolve(
      distDir,
      '.' + (cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`)
    );
    return candidate === distDir || candidate.startsWith(distPrefix);
  };

  assert.equal(isAllowed('/assets/index.js'), true);
  assert.equal(isAllowed('/'), true);
  assert.equal(isAllowed('/../package.json'), false);
  assert.equal(isAllowed('/..%2Fpackage.json'), false);
  assert.equal(isAllowed('/assets/index.js\0.png'), false);
  assert.equal(isAllowed('/../dist-evil/secret.txt'), false);
  assert.equal(isAllowed('/%E0%A4%A'), false);
});

test('buildScriptOptimizerSystemPrompt uses rich 10-family direction in flexible mode and keeps six-tag strict', () => {
  const flexPrompt = buildScriptOptimizerSystemPrompt({
    tagMode: 'flexible',
    intensity: 'expressive',
    characterLabel: 'Poet',
    voiceName: 'Aoede',
  });
  assert.match(flexPrompt, /Do NOT cap tags at 4 or 6/i);
  assert.match(flexPrompt, /1-3 tags per sentence/i);
  assert.match(flexPrompt, /Pacing & Pauses:/);
  assert.match(flexPrompt, /Reactions & Sounds:/);
  assert.match(flexPrompt, /Aoede/);

  const sixTagPrompt = buildScriptOptimizerSystemPrompt({
    tagMode: 'six-tag',
    intensity: 'expressive',
  });
  assert.match(sixTagPrompt, /EXACTLY SIX square-bracketed delivery tags/);
  assert.match(sixTagPrompt, /\[relaxed\] \[ending\]/);
  assert.doesNotMatch(sixTagPrompt, /Do NOT cap tags at 4 or 6/i);
});

test('evaluateScriptPreservation blocks dropped verses/words and allows valid Roman-to-Devanagari transliteration', () => {
  const poem = 'Line one of the poem.\nLine two of the poem.\nLine three closes softly.';
  const taggedExact = '[softly] Line one of the poem.\n[pause] Line two of the poem.\nLine three closes softly. [calm]';
  const droppedLine = '[softly] Line one of the poem.\nLine three closes softly.';

  assert.equal(
    evaluateScriptPreservation(poem, taggedExact, { strictExact: true }).passed,
    true
  );
  assert.equal(
    evaluateScriptPreservation(poem, droppedLine, { strictExact: true }).passed,
    false
  );
  assert.equal(
    evaluateScriptPreservation(poem, droppedLine, { strictExact: false }).passed,
    false
  );

  const romanHindi = 'Aaj ghar pe sab kuch shaant hai aur dil halka lag raha hai.';
  const devanagariHindi = '[softly] आज घर पे सब कुछ शांत है [short pause] और दिल हल्का लग रहा है। [calm]';
  assert.equal(
    evaluateScriptPreservation(romanHindi, devanagariHindi, { strictExact: false }).passed,
    true
  );

  const truncatedHindi = '[softly] आज घर पे सब कुछ शांत है।';
  assert.equal(
    evaluateScriptPreservation(romanHindi, truncatedHindi, { strictExact: false }).passed,
    false
  );
});

test('stripLeakedPersonaPrefix strips leaked active style labels without altering genuine script speaker labels', () => {
  const original = 'Dil-e-be-ishq ra man dil na-goyam.';

  assert.equal(
    stripLeakedPersonaPrefix(original, 'Singer: [softly] दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।', 'Singer'),
    '[softly] दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।'
  );
  assert.equal(
    stripLeakedPersonaPrefix(original, 'Singer... दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।', 'Singer'),
    'दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।'
  );
  assert.equal(
    stripLeakedPersonaPrefix(original, '[singer] [gentle] दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।', 'Singer'),
    '[gentle] दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।'
  );
  assert.equal(
    stripLeakedPersonaPrefix(original, 'Poetry & Music · Singer:\nदिल-ए-बे-इश्क़ रा मन दिल न-गोयम।', 'Singer'),
    'दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।'
  );
  assert.equal(
    stripLeakedPersonaPrefix(original, 'Style: Singer\nदिल-ए-बे-इश्क़ रा मन दिल न-गोयम।', 'Singer'),
    'दिल-ए-बे-इश्क़ रा मन दिल न-गोयम।'
  );
  // Genuine user dialogue label must be kept intact
  assert.equal(
    stripLeakedPersonaPrefix('Singer: Hello world', 'Singer: [warm] Hello world', 'Singer'),
    'Singer: [warm] Hello world'
  );
  assert.equal(
    stripLeakedPersonaPrefix('Maya: Hello world', 'Maya: [whisper] Hello world', 'Singer'),
    'Maya: [whisper] Hello world'
  );
});

test('assembleOptimizedLines preserves exact line breaks, blank lines, and leading indentation', () => {
  const orig = 'Hook line.\n\n  • First point\n  • Second point\n\nClosing CTA.';

  // Exact 1:1 mapping
  const exact = assembleOptimizedLines(orig, [
    '[hook energy] हुक लाइन।',
    '',
    '• पहला पॉइंट',
    '[confident] • दूसरा पॉइंट',
    '',
    'क्लोज़िंग सीटीए। [relaxed] [ending]',
  ]);
  assert.equal(
    exact,
    '[hook energy] हुक लाइन।\n\n  • पहला पॉइंट\n  [confident] • दूसरा पॉइंट\n\nक्लोज़िंग सीटीए। [relaxed] [ending]'
  );

  // Model omitted blank "" entries — blank lines & indents must still be restored deterministically
  const missingBlanks = assembleOptimizedLines(orig, [
    '[hook energy] हुक लाइन।',
    '• पहला पॉइंट',
    '• दूसरा पॉइंट',
    'क्लोज़िंग सीटीए।',
  ]);
  assert.equal(
    missingBlanks,
    '[hook energy] हुक लाइन।\n\n  • पहला पॉइंट\n  • दूसरा पॉइंट\n\nक्लोज़िंग सीटीए।'
  );
});

test('restoreOriginalLineBreaks restores flattened tags onto exact original lines and blank lines', () => {
  const original = 'First line.\n\n  Second line.\nThird line.';
  const flattened = '[softly] First line. [warm] Second line. [calm] Third line. [relaxed] [ending]';
  assert.equal(
    restoreOriginalLineBreaks(original, flattened),
    '[softly] First line.\n\n  [warm] Second line.\n[calm] Third line. [relaxed] [ending]'
  );

  // Keep end-of-line tags when candidate already preserved newline after the tag
  const preservedBreak = '[softly] First line. [short pause]\n\n[warm] Second line.\nThird line.';
  assert.equal(
    restoreOriginalLineBreaks(original, preservedBreak),
    '[softly] First line. [short pause]\n\n  [warm] Second line.\nThird line.'
  );
});

test('evaluateScriptPreservation catches collapsed line breaks and dropped blank lines even with 100% word parity', () => {
  const orig = 'Line one here.\n\nLine two here.\nLine three here.';
  const collapsed = '[softly] Line one here. Line two here. Line three here.';
  const droppedBlank = '[softly] Line one here.\nLine two here.\nLine three here.';

  assert.equal(evaluateScriptPreservation(orig, collapsed, { strictExact: false }).passed, false);
  assert.equal(evaluateScriptPreservation(orig, collapsed, { strictExact: false }).lineBreaksPreserved, false);
  assert.equal(evaluateScriptPreservation(orig, droppedBlank, { strictExact: false }).passed, false);
  assert.equal(evaluateScriptPreservation(orig, collapsed, { strictExact: true }).passed, false);
  assert.equal(evaluateScriptPreservation(orig, droppedBlank, { strictExact: true }).passed, false);

  const flexPrompt = buildScriptOptimizerSystemPrompt({ tagMode: 'flexible' });
  assert.match(flexPrompt, /LINE BREAKS & FORMATTING PRESERVATION RULE/i);
  assert.match(flexPrompt, /voTtsLines/);
});

test('compileEmotionScriptToTtsInput caps per-block speech_metadata.style and avoids repeating long base styles verbatim', () => {
  const longStyle =
    'Warm cinematic Indian documentary narrator with measured pacing, crisp Hindi-English articulation, grounded chest resonance, gentle curiosity during exposition, and authentic emotional weight throughout every beat. '.repeat(
      12
    );
  const script =
    '[excited] First beat opens bright. [whisper] Second beat drops close. [urgent] Third beat pushes forward. [calm] Fourth beat lands gently.';

  const compiled = compileEmotionScriptToTtsInput(script, longStyle);
  assert.equal(compiled.inputBlocks.length, 4);

  for (const block of compiled.inputBlocks) {
    const style = block.annotations?.[0]?.style || '';
    assert.ok(style.length > 0);
    assert.ok(style.length <= 1600, `Expected style <= 1600 chars, got ${style.length}`);
  }

  const firstStyle = compiled.inputBlocks[0].annotations?.[0]?.style || '';
  const secondStyle = compiled.inputBlocks[1].annotations?.[0]?.style || '';
  assert.match(firstStyle, /Overall persona context/);
  assert.match(secondStyle, /Persona context:/);
  assert.ok(secondStyle.length < firstStyle.length);
});
