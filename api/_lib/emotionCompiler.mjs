// Shared compiler & prompt builder for ElevenLabs-style [emotion] tags -> Gemini 3.8 TTS structured input.
// Includes pitch-first acoustic prosody expansion and safe inline /IPA/ handling.
// Pure ESM so both server.ts (Node) and api/gemini/[route].ts (Vercel) import it directly.

// Pure point-in-time pauses & non-verbal sounds that map cleanly to Gemini native inline tags.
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
  ['sniff', '<sniff>'],
  ['sniffle', '<sniff>'],
  ['scoff', '<scoff>'],
  ['hmph', '<scoff>'],
  ['sneeze', '<sneeze>'],
  ['gulp', '<swallow>'],
  ['swallows', '<swallow>'],
  ['hiccup', '<hiccup>'],
]);

// Dual-nature vocal states: they insert a natural acoustic burst AND shift the pitch/prosody
// of the entire spoken phrase that follows (fixes flat pitch after [crying], [laughing], [panting], etc.).
const DUAL_EMOTION_BURST_MAP = new Map([
  ['crying', '<sob>'],
  ['cry', '<sob>'],
  ['sob', '<sob>'],
  ['sobs', '<sob>'],
  ['sobbing', '<sob>'],
  ['weep', '<sob>'],
  ['weeping', '<sob>'],
  ['whimper', '<whimper>'],
  ['whimpering', '<whimper>'],
  ['laugh', '<laugh>'],
  ['laughs', '<laugh>'],
  ['laughing', '<laugh>'],
  ['soft laugh', '<laugh>'],
  ['warm laugh', '<laugh>'],
  ['belly laugh', '<laugh>'],
  ['burst out laughing', '<laugh>'],
  ['hysterical laugh', '<laugh>'],
  ['short laugh', '<chuckle>'],
  ['nervous laugh', '<chuckle>'],
  ['bitter laugh', '<chuckle>'],
  ['wry laugh', '<chuckle>'],
  ['awkward laugh', '<chuckle>'],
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
  ['giggling', '<giggle>'],
  ['evil laugh', '<cackle>'],
  ['cackle', '<cackle>'],
  ['cackles', '<cackle>'],
  ['pant', '<pant>'],
  ['panting', '<pant>'],
  ['wheezing', '<pant>'],
]);

// Pitch-first vocal prosody profiles: explicit register, pitch contour, larynx texture,
// resonance, breathiness, dynamic projection, and tempo so Gemini breaks out of flat neutral pitch.
const STYLE_PROSODY_MAP = new Map([
  // Grief, crying & heartbreak (raised cracking pitch + trembling vocal folds + wet nasal resonance)
  ['crying', 'CRYING WITH REAL TEARS: raise pitch into a fragile, squeezed higher register that cracks and wavers unpredictably; choked tight throat, wet nasal tearful resonance, trembling shaky vibrato on vowels, sharp catching inhales between phrases, downward breaking sobs at line ends, uneven faltering slow pace'],
  ['cry', 'CRYING WITH REAL TEARS: raise pitch into a fragile, squeezed higher register that cracks and wavers unpredictably; choked tight throat, wet nasal tearful resonance, trembling shaky vibrato on vowels, uneven faltering slow pace'],
  ['sob', 'SOBBING THROUGH SPEECH: high-tension wavering pitch with sudden falsetto voice breaks, constricted throat, gasping short breaths mid-sentence, wet tear-filled resonance, collapsing downward intonation'],
  ['sobs', 'SOBBING THROUGH SPEECH: high-tension wavering pitch with sudden falsetto voice breaks, constricted throat, gasping short breaths mid-sentence, wet tear-filled resonance, collapsing downward intonation'],
  ['sobbing', 'SOBBING HARD: intensely elevated, fractured pitch that cracks violently on emotional words; rapid wet catching breaths, strained tight pharynx, trembling unstable vowels, raw devastated tone with falling ragged endings'],
  ['weep', 'WEEPING SOFTLY: tender, slightly raised fragile pitch breaking on sustained vowels; quiet tear-choked breathiness, heavy vulnerable falling cadences, slow broken rhythm'],
  ['weeping', 'WEEPING: wavering high-fragile pitch with soft breaking sobs, wet nasal undertone, shaky breath control, sorrowful drawn-out vowels, halting slow delivery'],
  ['whimper', 'WHIMPERING: thin, high-pitched trembling squeezed voice, tiny scared rising peaks, weak fragile air pressure, shivering vocal tremor, small defeated trailing endings'],
  ['whimpering', 'WHIMPERING: thin, high-pitched trembling squeezed voice, tiny scared rising peaks, weak fragile air pressure, shivering vocal tremor, small defeated trailing endings'],
  ['voice breaking', 'VOICE BREAKING: fragile unstable pitch that genuinely cracks and flips upward slightly on stressed words, tight choked throat, raw emotional tremor, hesitant breathing'],
  ['choked up', 'CHOKED UP: swallowed tight throat, slightly pinched wavering pitch holding back tears, thick emotional pause-filled cadence, trembling quiet vowels'],
  ['tearful', 'TEARFUL: glistening wet nasal resonance, raised fragile shaky pitch, soft quivering vowels, gentle catching breaths, vulnerable slow phrasing'],
  ['heartbroken', 'HEARTBROKEN: deeply aching hollow pitch that drops low then cracks sharply upward on painful words; raw fragile tremor, heavy exhales, slow devastated pauses'],
  ['devastated', 'DEVASTATED: drained low-sagging baseline pitch punctured by hollow cracked rises; lifeless slow cadence, heavy emotional weight, fragile breathy collapse at line ends'],
  ['grief-stricken', 'GRIEF-STRICKEN: heavy trembling pitch with raw throat constriction, sagging sorrowful falling pitch contours, slow breathless weight'],
  ['pleading', 'PLEADING: earnestly raised pitch rising sharply upward on key appeals, desperate trembling warmth, forward vulnerable energy, tight breathless urgency'],
  ['desperate', 'DESPERATE: strained high-tension pitch pushing upward with jagged cracking peaks, breathless hurried bursts, urgent tight larynx, raw vulnerability'],

  // Sadness & melancholy
  ['sad', 'SAD & SUBDUED: drop baseline pitch lower with heavy drooping downward pitch contours; softened muted resonance, dark hollow chest tone, slower lagging tempo, gentle weary air under phrase endings'],
  ['sorrowful', 'SORROWFUL: lowered mournful pitch, slow falling melodic arcs, rich aching chest weight, soft breathy trailing vowels'],
  ['melancholic', 'MELANCHOLIC: wistful lowered pitch with narrow gentle falling waves, quiet intimate hush, unhurried reflective rhythm'],
  ['lonely', 'LONELY: small hollow lowered pitch, thin quiet projection, drooping tired cadences, slow empty pauses'],
  ['regretful', 'REGRETFUL: softened lowered pitch with heavy sighs inside phrase ends, hesitant gentle cadence, aching remorseful undertone'],
  ['remorseful', 'REMORSEFUL: lowered earnest pitch, tender cracking humility, quiet slow falling sentences, sincere vulnerability'],
  ['bitter', 'BITTER: tight narrowed pitch with sharp acidic downward stabs on key words, tense clenched jaw, restrained cold sting'],
  ['resigned', 'RESIGNED: flat low-energy falling pitch dropping straight down at sentence ends, weary hollow exhale, unhurried defeat'],
  ['exhausted', 'EXHAUSTED: sagged low heavy pitch, slack drained articulation, frequent breathy fades, sluggish slow tempo'],
  ['tired', 'TIRED: dropped low chest register, loose drooping intonation, soft weary exhale at line ends, unhurried slow pace'],

  // Anger, fury & defiance
  ['angry', 'ANGRY: push pitch intensity sharp and tight with aggressive wide downward pitch slams on stressed words; clenched jaw grit, harsh forceful chest-throat projection, crisp explosive consonants, driving tense tempo'],
  ['furious', 'FURIOUS: explosive high-pressure pitch surging up before violently slamming down on punch words; strained gritty vocal edges, booming hard projection, razor-sharp plosives, relentless attacking cadence'],
  ['enraged', 'ENRAGED: raw soaring vocal intensity, jagged high-force pitch peaks, roaring chest-throat edge, fierce clipped articulation, blistering driving pace'],
  ['seething', 'SEETHING: tightly suppressed low-mid pitch quivering with pressurized fury, hissed sharp consonants, icy clipped tempo, controlled explosive tremor'],
  ['irritated', 'IRRITATED: tight clipped higher-mid pitch, sharp impatient downward snaps, brisk annoyed pace, dry tense resonance'],
  ['frustrated', 'FRUSTRATED: strained rising pitch peaks breaking into exasperated falling sighs, clipped tense rhythm, pushed forward edge'],
  ['defiant', 'DEFIANT: bold grounded lower-chest pitch lifting fiercely on challenge words; resonant fearless projection, crisp unyielding endings'],
  ['stern', 'STERN: dropped firm commanding chest pitch, flat heavy downward stops, zero playful lift, deliberate authoritative pace'],
  ['shouting', 'SHOUTING: loud open-throat elevated pitch, full projected chest power, hard ringing vowel stretch, urgent intense force'],
  ['shout', 'SHOUTING: loud open-throat elevated pitch, full projected chest power, hard ringing vowel stretch, urgent intense force'],
  ['yelling', 'YELLING: high-power elevated pitch pushed hard, strained loud vocal fold engagement, wide explosive pitch spikes, breathless raw intensity'],
  ['screaming', 'SCREAMING: sharply high-pitched full-throat strained shriek/shout, maximum vocal intensity, raw cracking top-register urgency'],

  // Fear, panic & suspense
  ['terrified', 'TERRIFIED: sharply elevate pitch into an alarmed, constricted high register with jagged erratic pitch spikes; tight breathless throat, trembling rapid uneven bursts, panicked sharp inhales'],
  ['panicked', 'PANICKED: jump baseline pitch noticeably higher; breathless rapid staccato pacing, racing erratic pitch leaps, shaky tense swallowing breaths, urgent frantic energy'],
  ['horrified', 'HORRIFIED: shocked high-pitched intake dropping abruptly into trembling stunned hollow tone; shaky strained breath, jagged vulnerable cadence'],
  ['scared', 'SCARED: lifted tense pitch with audible shaky tremor, guarded thin projection, rushed uneven hesitations, tight fearful breathiness'],
  ['anxious', 'ANXIOUS: slightly raised taut pitch with restless upward inflections, rushed clipped rhythm, uneasy quick shallow breaths, brittle edge'],
  ['nervous', 'NERVOUS: unsteady slightly higher pitch wavering mid-clause, hesitant micro-stops, fragile dry breathy tone, fluttering endings'],
  ['paranoid', 'PARANOID: hushed tight pitch darting nervously upward and downward, guarded low close-mic tension, quick suspicious glances in cadence'],
  ['suspense', 'SUSPENSEFUL: drop pitch low and tight with held unresolved rising tension before pauses; hushed taut resonance, slow deliberate expectant pacing'],
  ['tense', 'TENSE: compressed guarded mid-low pitch, taut throat pressure, sharp controlled stops, zero relaxed release'],
  ['ominous', 'OMINOUS: deep resonant darkened low pitch, slow menacing downward drags, heavy chilling gravity, wide ominous silence around key words'],
  ['eerie', 'EERIE: hollow floating unsettling pitch with unnatural slight upward lingering on line ends, airy hushed quietness, slow creeping rhythm'],
  ['creepy', 'CREEPY: softly lowered close-mic pitch with eerie slow creeping upward smiles in intonation, whispered unsettling edges'],
  ['menacing', 'MENACING: glacially calm dropped chest pitch, polite silky stillness masking razor-sharp low downward drops, unhurried predatory precision'],
  ['sinister', 'SINISTER: low velvety darkened pitch sliding smoothly with ominous sly inflections, hushed predatory warmth, deliberate chilling pauses'],
  ['mysterious', 'MYSTERIOUS: lowered intriguing chest pitch, silky hushed resonance, coy upward lingering turns, unhurried hypnotic pace'],
  ['trembling', 'TREMBLING: visibly shaking unsteady pitch vibrato across every sustained vowel, fragile hesitant breathing, raw vulnerable instability'],

  // Whispers & intimate closeness
  ['whisper', 'UNVOICED WHISPER: drop vocal projection to an intimate close-mic airy whisper, minimal vocal-fold buzz, soft hushed pitch floor, gentle slow secretive cadence'],
  ['whispering', 'UNVOICED WHISPER: drop vocal projection to an intimate close-mic airy whisper, minimal vocal-fold buzz, soft hushed pitch floor, gentle slow secretive cadence'],
  ['whispers', 'UNVOICED WHISPER: drop vocal projection to an intimate close-mic airy whisper, minimal vocal-fold buzz, soft hushed pitch floor, gentle slow secretive cadence'],
  ['fierce whisper', 'FIERCE WHISPER: tight pressurized intense whisper pushed sharp and crisp right against the mic, razor consonants, tense urgent energy'],
  ['hushed', 'HUSHED: very low guarded volume, softened close-mic breathiness, restrained low-mid pitch, quiet careful pace'],
  ['softly', 'SOFTLY: gentle lowered volume, smooth velvety low-mid pitch, rounded delicate consonants, soothing unhurried pacing'],
  ['quietly', 'QUIETLY: pulled-back restrained quiet projection, lowered calm pitch, intimate close-mic warmth'],
  ['intimate', 'INTIMATE: close-mic confiding warm chest pitch sitting inches from the ear, soft breathy edges, tender unhurried rhythm'],
  ['breathy', 'BREATHY: airy soft vocal closure with light audible breath under vowels, gentle lowered pitch, velvety relaxed phrasing'],
  ['raspy', 'RASPY: gritty low gravelly chest pitch with textured vocal fry edge, dry smoky resonance, grounded unhurried delivery'],
  ['gravelly', 'GRAVELLY: rough deeply lowered bass-chest register, raw cracked dry grit, weighty slow cadence'],
  ['husky', 'HUSKY: warm smokily lowered chest pitch, soft breathy fry, close-mic velvety edge'],

  // Joy, excitement, laughter & bright hype
  ['excited', 'EXCITED: noticeably raise baseline pitch higher with wide bouncy upward pitch arcs; bright smiling open resonance, crisp punchy consonants, brisk energetic momentum'],
  ['ecstatic', 'ECSTATIC: soaring joyful high pitch bursting with radiant upward leaps, laughing breathless sparkle, bright wide projection, electric fast pace'],
  ['thrilled', 'THRILLED: elevated buzzing pitch with sharp joyful upward pops, grinning brightness, eager lively forward drive'],
  ['happy', 'HAPPY: bright lifted pitch register, buoyant lilting melodic curve, warm smiling resonance, lively light cadence'],
  ['joyful', 'JOYFUL: open sunlit higher pitch with rich smiling warmth, expressive musical rises, effortless upbeat bounce'],
  ['elated', 'ELATED: floating lifted pitch radiating triumphant warmth, soaring bright phrase peaks, joyful breathing'],
  ['cheerful', 'CHEERFUL: crisp lifted conversational pitch, friendly rising inflections, bright clean smile in tone, snappy pace'],
  ['hype', 'HIGH-ENERGY HYPE: punchy elevated forward pitch, sharp percussive consonant hits, dynamic upward hook spikes, fast driving creator energy'],
  ['enthusiastic', 'ENTHUSIASTIC: lifted warm eager pitch with dynamic engaging swings, smiling open articulation, energetic forward flow'],
  ['encouraging', 'ENCOURAGING: warm supportive lifted mid-pitch, gentle rising motivational cadence, confident welcoming energy'],
  ['laugh', 'LAUGHING SPEECH: bright bubbling elevated pitch breaking into genuine airy laughter pulses, smiling wide cheeks, bouncy loose rhythm'],
  ['laughs', 'LAUGHING SPEECH: bright bubbling elevated pitch breaking into genuine airy laughter pulses, smiling wide cheeks, bouncy loose rhythm'],
  ['laughing', 'LAUGHING SPEECH: bright bubbling elevated pitch breaking into genuine airy laughter pulses, smiling wide cheeks, bouncy loose rhythm'],
  ['giggle', 'GIGGLING SPEECH: light high-pitched playful chirpy tone fluttering with quick amused giggles, airy bouncy cadence'],
  ['giggling', 'GIGGLING SPEECH: light high-pitched playful chirpy tone fluttering with quick amused giggles, airy bouncy cadence'],
  ['chuckle', 'CHUCKLING SPEECH: warm relaxed mid-pitch rippled with dry amused breathy chuckles, wry smiling undertone'],
  ['chuckling', 'CHUCKLING SPEECH: warm relaxed mid-pitch rippled with dry amused breathy chuckles, wry smiling undertone'],
  ['cackle', 'CACKLING: wild jagged high-pitched mocking rasp breaking into shrill sharp laughter, theatrical wicked intensity'],
  ['smiling', 'SMILING: visibly brighten upper resonance, softly lift pitch ends with playful warmth, inviting friendly cadence'],
  ['playful', 'PLAYFUL: bouncy wide melodic pitch swings, cheeky upward lilts, teasing light rhythm, bright grin in voice'],
  ['panting', 'PANTING OUT OF BREATH: strained gasping elevated pitch, fragmented short breathless bursts interrupted by heavy rapid inhales, exhausted urgency'],
  ['wheezing', 'WHEEZING: tight strained breathy pitch, raspy labored gasping airflow, fragmented faltering pace'],

  // Conversational, Hinglish VO & Optimization tags
  ['curious', 'CURIOUS: lift pitch clearly into an inquisitive rising question arc on key words; alert bright engagement, crisp lean-in energy'],
  ['confident', 'CONFIDENT: ground pitch smoothly in assured resonant chest voice; crisp firm downward landings on claims, steady poised rhythm'],
  ['informative', 'INFORMATIVE: clear balanced articulate mid-pitch with crisp gentle emphasis shifts on key terms and specs, clean trustworthy cadence'],
  ['empathetic', 'EMPATHETIC: soften and warm pitch slightly lower with gentle comforting swells; sincere tuned-in closeness, unhurried supportive pacing'],
  ['reassuring', 'REASSURING: smooth velvety grounded chest pitch, calm steady downward assurances, warm trustworthy relief, easy unhurried flow'],
  ['thoughtful', 'THOUGHTFUL: slightly lowered reflective pitch with delicate mid-clause upward pondering pauses, genuine unhurried cadence'],
  ['relaxed', 'RELAXED: settle pitch smoothly into an easy grounded warm chest register, zero throat tension, smooth unhurried cadence'],
  ['ending', 'CLEAN WARM ENDING: gentle descending resolved pitch cadence on the final words, soft assured landing, natural closing trail'],
  ['calm', 'CALM: settled smooth lowered-mid pitch, even unhurried melodic line, open tension-free breath, serene grounded pace'],
  ['peaceful', 'PEACEFUL: soft warm gently lowered pitch, silky slow flowing phrases, tranquil stillness'],
  ['warm', 'WARM: rich golden resonant mid-chest pitch, inviting gentle upward smiles, cozy welcoming cadence'],
  ['tender', 'TENDER: delicate softened intimate pitch, fragile loving warmth, gentle slow rounded consonants'],
  ['relieved', 'RELIEVED: drop tense pitch down with a warm sighing release, softening bright exhale, lighter easier rhythm'],
  ['proud', 'PROUD: tall grounded resonant chest pitch, dignified warm lift on achievements, steady unhurried confidence'],
  ['triumphant', 'TRIUMPHANT: soaring resonant elevated chest power, grand victorious rising arcs, ringing commanding finish'],

  // Wit, irony, disbelief & drama
  ['sarcastic', 'SARCASTIC: exaggerated wry pitch swings with overly sweet raised setup dropping suddenly flat and dry on the punch word; mocking ironic undertone'],
  ['ironic', 'IRONIC: cool lifted eyebrow inflection paired with dry flat downward drops, subtle amused bite'],
  ['deadpan', 'DEADPAN: lock pitch completely flat and horizontal, zero emotional lift, dry matte low-mid delivery, crisp unimpressed timing'],
  ['flat', 'FLAT: narrow level monotone pitch with zero dramatic rise or fall, dry neutral precision'],
  ['monotone', 'MONOTONE: lock baseline pitch strictly level and robotic, uniform flat cadence, zero melodic inflection'],
  ['dry', 'DRY: crisp matte forward mid-pitch, minimal glossy swing, tight skeptical deadpan drops'],
  ['skeptical', 'SKEPTICAL: slight doubting upward-slanting curl at clause ends dropping flat on debunked claims, dry questioning mid-pitch'],
  ['shocked', 'SHOCKED: sudden startled high pitch leap on the opening beat, wide stunned gasp-like breath, sharp disbelief cadence'],
  ['awestruck', 'AWESTRUCK: hushed wide-eyed suspended pitch floating softly upward in reverence, breathless slow pacing'],
  ['dramatic', 'DRAMATIC: widened cinematic pitch range with deep weighty low pauses contrasting sharp elevated climax words'],
  ['serious', 'SERIOUS: drop pitch into sober grounded chest authority, crisp deliberate weight, minimal playful lift'],
  ['solemn', 'SOLEMN: deep reverent low pitch, dignified slow cadence, heavy hushed stillness around each phrase'],
  ['cold', 'COLD: icy stripped-down low-mid pitch, razor-clean clipped endings, zero warmth, detached precision'],
  ['commanding', 'COMMANDING: powerful deep chest resonance, firm authoritative downward drops, bold measured pace'],
  ['urgent', 'URGENT: lift pitch energy forward, tighten crisp tempo, pressed driving momentum, sharp focused emphasis'],
  ['fast', 'FAST PACED: brisk rapid energetic tempo, compact tight clusters, bright alert pitch lifts'],
  ['rapid fire', 'RAPID FIRE: compressed high-speed punchy delivery, crisp percussive consonants, brisk snappy rhythmic bursts'],
  ['slowly', 'SLOWLY: stretch pace deliberately slow, lower calm pitch weight, clear breathing space across phrases'],
  ['ultra-slow', 'ULTRA-SLOW: glacial hypnotic slow pacing, deeply lowered soft hushed pitch, long serene pauses'],
  ['measured', 'MEASURED: steady balanced tempo, poised articulate pitch control, sober documentary clarity'],
  ['deliberate', 'DELIBERATE: slow weighty cadence giving crisp downward emphasis to every single word'],
]);

// Smart keyword-based pitch/prosody inference so ALL 640+ built-in and arbitrary custom tags
// produce authentic pitch register, contour, texture, and tempo shifts!
const inferPitchProsody = (cue) => {
  const c = cue.toLowerCase();

  if (/\b(cry|crying|sob|sobbing|weep|weeping|tear|tearful|heartbreak|heartbroken|grief|mourn|devastat|choked|voice break|whimper|wail|anguish)\b/.test(c)) {
    return `${cue.toUpperCase()}: break from neutral pitch into a fragile, raised wavering register that cracks on emotional words; tight choked throat, wet nasal tearful resonance, trembling shaky vowels, ragged catching breaths, uneven slow delivery`;
  }
  if (/\b(fury|furious|rage|enrag|seeth|angry|anger|livid|wrath|shout|yell|scream|explos|fierce|ferocious|snarl|bark|thunder|violent)\b/.test(c)) {
    return `${cue.toUpperCase()}: dramatically heighten vocal intensity with sharp wide downward pitch slams on stressed words; gritty clenched chest-throat edge, forceful booming projection, razor-sharp consonants, intense attacking tempo`;
  }
  if (/\b(terrif|panic|horrif|scared|fear|dread|frantic|hysteric|alarm|paranoid|shudder|trembl|shaking|quiver|brittle)\b/.test(c)) {
    return `${cue.toUpperCase()}: elevate pitch sharply into a strained alarmed register with jagged erratic pitch spikes and audible trembling vibrato; constricted breathless throat, rapid uneven bursts, sharp inhales`;
  }
  if (/\b(whisper|hushed|under breath|inaudible|barely audible|faint|secretive|conspirator|murmur|mutter|asleep|sleep)\b/.test(c)) {
    return `${cue.toUpperCase()}: drop vocal projection to a close-mic hushed airy whisper, lowered soft pitch floor, delicate breathy consonants, slow intimate pacing`;
  }
  if (/\b(sad|sorrow|melanchol|lonely|deserted|abandoned|empty|hopeless|despair|regret|remorse|guilt|asham|deject|deflate|blue|somber|tragic|hollow)\b/.test(c)) {
    return `${cue.toUpperCase()}: lower baseline pitch with heavy drooping downward pitch contours that fade weakly at phrase ends; hollow dark chest tone, weary breathy exhale, slower sagging pace`;
  }
  if (/\b(excit|ecstat|euphor|thrill|hype|elated|overjoy|giddy|manic|electric|pumped|stoked|exuberant|jubilant|triumph|victor)\b/.test(c)) {
    return `${cue.toUpperCase()}: elevate baseline pitch noticeably higher with wide buoyant upward pitch arcs; bright smiling open resonance, crisp punchy energy, fast lively forward drive`;
  }
  if (/\b(happy|joy|cheer|sunny|bright|glad|delight|warm|affection|loving|adore|tender|sweet|fond|grin|smile|smiling|upbeat|bubbly)\b/.test(c)) {
    return `${cue.toUpperCase()}: lift pitch slightly brighter with gentle smiling upward lilts, warm open resonance, friendly fluid rhythm`;
  }
  if (/\b(ominous|eerie|creepy|sinister|menac|chilling|haunt|ghoul|macabre|dark|noir|gritty|raspy|gravel|growl|gruff|world-weary|brooding|grim)\b/.test(c)) {
    return `${cue.toUpperCase()}: drop pitch deep into a darkened low-chest register with gritty texture, slow chilling downward slides, heavy ominous stillness`;
  }
  if (/\b(sarcas|ironic|mock|snark|sass|wry|smug|cheeky|teas|mischiev|cynic|unimpressed|skeptic|doubt|scoff|baffle|disbelief)\b/.test(c)) {
    return `${cue.toUpperCase()}: shape exaggerated wry pitch turns—slightly lifted skeptical setup dropping dry and sharp on the punch word; crisp mocking bite`;
  }
  if (/\b(deadpan|flat|monotone|robot|automaton|android|machine|telemetry|emotionless|blank|stoic|numb|detached|icy|cold|clinical|analytic)\b/.test(c)) {
    return `${cue.toUpperCase()}: flatten pitch contour tightly into a dry horizontal register, crisp matte articulation, minimal melodic lift, cool detached precision`;
  }
  if (/\b(shock|stun|astonish|amaze|awe|gasp|mind.?blown|startle|surprise|incredul|bewilder|speechless)\b/.test(c)) {
    return `${cue.toUpperCase()}: open with a sharp lifted startled pitch spike, suspended breathy wonder, sudden expressive contrast in cadence`;
  }
  if (/\b(plead|beg|desperat|urgent|press|rush|race|rapid|fast|hurr|acceler|sprint|breathless|commentat|sports|auction)\b/.test(c)) {
    return `${cue.toUpperCase()}: raise pitch energy forward, tighten crisp tempo into energetic driving bursts, sharp emphatic rises on key words`;
  }
  if (/\b(slow|linger|languid|dreamy|calm|relax|peace|serene|sooth|gentle|lull|meditat|comfort|reassur|empath|ending|closing|settled)\b/.test(c)) {
    return `${cue.toUpperCase()}: settle pitch smoothly into a relaxed slightly lowered warm register, unhurried gentle downward cadences, soft effortless release`;
  }
  if (/\b(curious|inquisit|wonder|question|intrig|mystery|mysterious|ponder|thoughtful|reflect|contemplat|philosoph)\b/.test(c)) {
    return `${cue.toUpperCase()}: gently tilt pitch upward with inquisitive engaged inflection on key clauses, alert curious rhythm`;
  }
  if (/\b(confident|command|authorit|bold|power|hero|epic|myth|monarch|regal|majestic|booming|resolute|firm|assert|strong|stern|defiant)\b/.test(c)) {
    return `${cue.toUpperCase()}: anchor pitch deeply in resonant commanding chest voice with firm authoritative downward drops and bold poised projection`;
  }
  if (/\b(laugh|giggl|chuckl|snicker|cackle|amused|playful|funny|comed|hilari|jok|banter|goofy|quirky)\b/.test(c)) {
    return `${cue.toUpperCase()}: brighten pitch with smiling bouncy musical leaps and light airy amused laughter pulses woven into the voice`;
  }
  if (/\b(broken|glitch|laggy|worn|rusty|crack|stutter|falter|hesit|awkward|sheepish|shy|timid|meek|nervous|anxious|uneasy)\b/.test(c)) {
    return `${cue.toUpperCase()}: destabilize pitch slightly with hesitant wavering micro-breaks, uneven halting rhythm, fragile uneven edge`;
  }
  return `${cue.toUpperCase()}: shift pitch register, vocal tone, resonance, breath texture, and pacing authentically to embody "${cue}" completely`;
};

const BRACKET_TAG_RE = /\[([^\]\r\n]{1,48})\]/g;
// Matches inline /IPA/ tokens with proper boundaries so "24/7" or "and/or" never collide with nearby /IPA/
const INLINE_IPA_RE = /(^|[\s([{"'“‘—–-])\/([^\s/\r\n][^/\r\n]{0,58}?)\/(?=$|[\s.,!?;:)\]}"'”’—–-])/g;

const normalizeTagKey = (raw) =>
  String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const hasIpaMarker = (inner) => {
  const s = String(inner || '').trim();
  if (!s || /[:;!?]/.test(s) || /^\d+$/.test(s)) return false;
  if (/^(?:and|or|yes|no|am|pm|w|h|kg|gb|tb|km|hr|min|sec)$/i.test(s)) return false;
  return /[ːˈˌəɪʊɛɔæɑɒʌɜɾʃʒθðŋɲʈɖɳɽɡ͡ʔɦβɸχɣʁʕħ̃]/.test(s) || /^[a-z]+(?:\.[a-z]+)+$/i.test(s);
};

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
 * Converts inline /IPA/ notation inside a Gemini TTS text chunk so slashes are never spoken aloud.
 * Keeps the original VO_TTS_FINAL script in the editor 100% untouched for copy/paste to ElevenLabs/HeyGen.
 */
export const sanitizeInlineIpaForGemini = (text, pronunciationHints = []) => {
  if (typeof text !== 'string' || !text.includes('/')) {
    return { cleanedText: text, styleNotes: [] };
  }

  const hintByIpa = new Map();
  if (Array.isArray(pronunciationHints)) {
    for (const h of pronunciationHints) {
      if (!h || typeof h !== 'object') continue;
      const rendered = typeof h.rendered === 'string' ? h.rendered.trim() : '';
      const inner = rendered.replace(/^\/+|\/+$/g, '').trim();
      if (inner) {
        hintByIpa.set(inner.toLowerCase(), h);
      }
    }
  }

  const styleNotes = [];
  const cleanedText = text.replace(INLINE_IPA_RE, (fullMatch, prefix, inner) => {
    const trimmed = String(inner || '').trim();
    if (!trimmed) return fullMatch;

    // Skip normal slash pairs like "24/7", "A/C", "and/or", "5/10"
    const matchedHint = hintByIpa.get(trimmed.toLowerCase());
    if (!matchedHint && !hasIpaMarker(trimmed)) {
      return fullMatch;
    }

    if (matchedHint && typeof matchedHint.original === 'string' && matchedHint.original.trim()) {
      const orig = matchedHint.original.trim();
      const reading =
        typeof matchedHint.intendedReading === 'string' && matchedHint.intendedReading.trim()
          ? ` (${matchedHint.intendedReading.trim()})`
          : '';
      styleNotes.push(`Pronounce "${orig}" accurately like /${trimmed}/${reading}.`);
      return `${prefix}${orig}`;
    }

    // No map entry: keep plain pronunciation hint in style, strip literal slashes in text
    styleNotes.push(`Pronounce this marked phonetic span cleanly like /${trimmed}/.`);
    return `${prefix}${trimmed.replace(/[ˈˌ.ː͡]/g, '')}`;
  });

  return { cleanedText, styleNotes: Array.from(new Set(styleNotes)) };
};

const PITCH_INTENSITY_DIRECTIVE = {
  natural:
    'Commit authentically to the emotion with natural pitch and tonal variation—adjust register, intonation, and pacing naturally whenever the cue shifts.',
  expressive:
    'BREAK AWAY from neutral monotone pitch. Strongly shift your vocal pitch register, pitch contour, vocal-fold texture (tremor, break, rasp, airiness, or bright ring), resonance, and tempo to match the exact emotion below.',
  dramatic:
    'FULL VOCAL IMMERSION — DO NOT keep a flat or neutral pitch. Dramatically transform your pitch height, melodic swings, larynx tension, breaking cracks/sobs/laughter/whispers, breath dynamics, and tempo so the listener viscerally hears the emotion in every syllable.',
};

/**
 * Compiles ElevenLabs-style [emotion] tags & optional inline /IPA/ into structured Gemini 3.8 TTS input blocks.
 * - Pure pauses & non-verbal sounds ([short pause], [long pause], [sigh], [gasp], ...) -> Gemini native inline tags.
 * - Dual emotional sounds ([crying], [sobbing], [laughing], [panting], ...) -> burst tag + sustained pitch-first style block!
 * - Sustained emotion/delivery/pacing tags -> pitch-first speech_metadata.style block so pitch genuinely shifts.
 */
export const compileEmotionScriptToTtsInput = (
  spokenText,
  baseStyleInstruction = '',
  options = {}
) => {
  const raw = typeof spokenText === 'string' ? spokenText.trim() : '';
  const baseStyle = typeof baseStyleInstruction === 'string' ? baseStyleInstruction.trim() : '';
  const pitchExpression = ['natural', 'expressive', 'dramatic'].includes(options?.pitchExpression)
    ? options.pitchExpression
    : 'dramatic';
  const pronunciationHints = Array.isArray(options?.pronunciationHints)
    ? options.pronunciationHints
    : [];

  if (!raw) {
    return { inputBlocks: [], tagCount: 0, strippedText: '' };
  }

  const MAX_BLOCK_STYLE_CHARS = 1600;
  let emittedBaseStyleFull = false;

  const buildCombinedStyle = (cues, extraNotes = []) => {
    const parts = [];
    if (cues && cues.length > 0) {
      parts.push(PITCH_INTENSITY_DIRECTIVE[pitchExpression]);
      const expanded = cues.map((cue) => STYLE_PROSODY_MAP.get(cue) || inferPitchProsody(cue));
      parts.push(expanded.join(' '));
      if (baseStyle) {
        if (!emittedBaseStyleFull || baseStyle.length <= 280) {
          parts.push(`Overall persona context (let the emotion & pitch cues above take priority): ${baseStyle}`);
          emittedBaseStyleFull = true;
        } else {
          const compactBase = `${baseStyle.slice(0, 260).replace(/\s+\S*$/, '')}…`;
          parts.push(`Persona context: ${compactBase}`);
        }
      }
    } else if (baseStyle) {
      parts.push(baseStyle);
      emittedBaseStyleFull = true;
    }
    if (extraNotes.length > 0) {
      parts.push(extraNotes.join(' '));
    }
    const joined = parts.join(' ').trim();
    if (joined.length <= MAX_BLOCK_STYLE_CHARS) return joined;
    return joined.slice(0, MAX_BLOCK_STYLE_CHARS).replace(/\s+\S*$/, '').trim();
  };

  const tagMatches = raw.match(BRACKET_TAG_RE);
  if (!tagMatches || tagMatches.length === 0) {
    const { cleanedText, styleNotes } = sanitizeInlineIpaForGemini(raw, pronunciationHints);
    const style = buildCombinedStyle([], styleNotes);
    return {
      inputBlocks: [
        {
          type: 'text',
          text: cleanedText,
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
  let consecutiveStyleTag = false;

  const flushBuffer = () => {
    const trimmed = buffer
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .trim();

    buffer = '';
    if (!trimmed) return;

    const hasContent = trimmed.replace(/<[^>]+>/g, '').trim().length > 0 || /<[^>]+>/.test(trimmed);
    if (!hasContent) return;

    const { cleanedText, styleNotes } = sanitizeInlineIpaForGemini(trimmed, pronunciationHints);
    const style = buildCombinedStyle(activeCues, styleNotes);
    blocks.push({
      type: 'text',
      text: cleanedText,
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
    activeCues = [];
  };

  const regex = new RegExp(BRACKET_TAG_RE.source, 'g');
  let match;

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
    const dualBurst = DUAL_EMOTION_BURST_MAP.get(tagKey);

    if (inlineBurst) {
      if (buffer.length > 0 && !/\s$/.test(buffer)) {
        buffer += ' ';
      }
      buffer += inlineBurst;
      const nextChar = raw[regex.lastIndex] || '';
      if (nextChar && !/[\s.,!?;:)\]]/.test(nextChar)) {
        buffer += ' ';
      }
    } else if (dualBurst) {
      // Emotional vocalization (e.g. [crying], [sobbing], [laughing], [panting]):
      // Start a NEW sustained pitch/prosody block AND prepend the natural vocal burst!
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

      if (buffer.length > 0 && !/\s$/.test(buffer)) {
        buffer += ' ';
      }
      buffer += dualBurst;
      const nextChar = raw[regex.lastIndex] || '';
      if (nextChar && !/[\s.,!?;:)\]]/.test(nextChar)) {
        buffer += ' ';
      }
    } else {
      // Sustained emotion / delivery / pacing cue -> starts a new pitch-transformed speech_metadata block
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

  // Preserve trailing pure style/cadence cues (e.g., "[relaxed] [ending]" at the very end of a script)
  if (activeCues.length > 0 && blocks.length > 0) {
    const trailingExpanded = activeCues
      .map((cue) => STYLE_PROSODY_MAP.get(cue) || inferPitchProsody(cue))
      .join(' ')
      .trim();
    if (trailingExpanded) {
      const lastBlock = blocks[blocks.length - 1];
      const existingStyle = lastBlock.annotations?.[0]?.style || '';
      const combinedStyle = existingStyle
        ? `${existingStyle} Ending/trailing cadence: ${trailingExpanded}`
        : `${PITCH_INTENSITY_DIRECTIVE[pitchExpression]} ${trailingExpanded}`.trim();
      lastBlock.annotations = [
        {
          type: 'speech_metadata',
          style: combinedStyle,
        },
      ];
    }
  }

  if (blocks.length === 0) {
    const stripped = stripBracketTags(raw);
    if (stripped) {
      const { cleanedText, styleNotes } = sanitizeInlineIpaForGemini(stripped, pronunciationHints);
      const style = buildCombinedStyle([], styleNotes);
      blocks.push({
        type: 'text',
        text: cleanedText,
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
    }
  }

  // Merge adjacent blocks if a trailing burst-only chunk got separated while preserving its style/pitch metadata
  const merged = [];
  for (const blk of blocks) {
    const onlyInlineTags = blk.text.replace(/<[^>]+>/g, '').trim().length === 0;
    if (onlyInlineTags && merged.length > 0) {
      const prev = merged[merged.length - 1];
      prev.text = `${prev.text} ${blk.text}`.trim();
      const incomingStyle = blk.annotations?.[0]?.style;
      if (incomingStyle) {
        const existingStyle = prev.annotations?.[0]?.style || '';
        if (!existingStyle) {
          prev.annotations = [{ type: 'speech_metadata', style: incomingStyle }];
        } else if (!existingStyle.includes(incomingStyle)) {
          prev.annotations = [
            {
              type: 'speech_metadata',
              style: `${existingStyle} ${incomingStyle}`.trim(),
            },
          ];
        }
      }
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

export const EMOTION_INTENSITY_GUIDES = {
  subtle:
    'Use light, restrained direction: roughly 1 tag every 2-4 sentences, placed only at the strongest emotional shifts, reveals, or pauses.',
  balanced:
    'Use balanced, cinematic direction: roughly 1 tag per sentence or key phrase turn—enough to feel deeply alive, vocally dynamic, and human, never cluttered.',
  expressive:
    'Use rich, expressive performance direction: tag generously across the entire script—roughly 1-3 tags per sentence or beat (and at key clause pivots, line breaks, reveals, breaths, and pauses)—capturing pitch turns, vocal texture shifts, reactions, emphasis, and emotional arcs without cluttering every single word.',
};

export const PERFORMANCE_TAG_FAMILIES = `  * Emotions: [happy], [joyful], [warm], [tender], [nostalgic], [sad], [heartbroken], [grief-stricken], [crying], [sobbing], [regretful], [bitter], [angry], [furious], [seething], [defiant], [shocked], [awestruck], [curious], [skeptical], [anxious], [nervous], [terrified], [vulnerable], [resigned], [relieved], [proud], [triumphant], [serious], [solemn], [sincere]
  * Delivery: [whisper], [softly], [quietly], [hushed], [under breath], [intimate], [close-mic], [breathy], [raspy], [gravelly], [husky], [velvety], [booming], [crisp], [clipped], [punchy], [monotone], [deadpan], [conversational], [commanding], [stern], [cold], [icy], [smiling], [pleading], [confessional], [secretive], [trembling], [voice breaking], [choked up]
  * Pacing & Pauses: [short pause], [micro pause], [long pause], [dramatic pause], [beat], [two beats], [silence], [slowly], [ultra-slow], [measured], [deliberate], [hesitating], [trailing off], [fast], [rapid fire], [urgent], [accelerating], [slowing down], [snap pause], [comedic timing], [crescendo]
  * Reactions & Sounds: [breath], [deep breath], [sharp inhale], [exhale], [long exhale], [sigh], [heavy sigh], [relieved sigh], [gasp], [laugh], [soft laugh], [nervous laugh], [bitter laugh], [chuckle], [dry chuckle], [dark chuckle], [giggle], [snicker], [cackle], [cough], [clears throat], [yawn], [groan], [grunt], [scoff], [tsk], [sniff], [sniffle], [sob], [gulp], [panting], [mhm], [shh]
  * Suspense & Horror: [suspense], [ominous], [eerie], [creepy], [sinister], [menacing], [chilling], [haunted], [creeping dread], [paranoid], [terrified], [panicked], [breath-held], [calculating], [unhinged], [cliffhanger], [mysterious], [grim]
  * Comedy & Wit: [sarcastic], [ironic], [dry humor], [deadpan comedy], [wry], [snarky], [sassy], [cheeky], [mischievous], [teasing], [smug], [self-deprecating], [sheepish], [awkward], [mock-serious], [unimpressed], [understated], [aside], [punchline]
  * Story & Cinema: [cinematic], [epic], [mythic], [heroic], [tragic], [poetic], [literary], [reflective], [philosophical], [world-weary], [noir], [gritty], [bittersweet], [reverent], [climactic], [revelation], [flashback], [documentary], [true crime], [confession], [quiet resolve]
  * Ads & Creators: [hook energy], [scroll-stopper], [punchy ad], [hype], [upbeat], [relatable], [candid], [authentic], [blunt], [hype-free], [debunking], [luxury], [minimalist], [bold claim], [price reveal], [offer drop], [warm cta], [hard cta], [closing tagline]
  * Characters: [narrator], [storyteller], [villain], [detective], [coach], [mentor], [elder], [monarch], [rebel], [trickster], [news anchor], [commentator], [sleep guide], [robot], [broken robot], [smooth ai]
  * Energy: [barely audible], [faint], [subdued], [calm], [grounded], [steady], [firm], [bold], [elevated], [intense], [charged], [fierce], [explosive], [shouting], [fierce whisper], [restrained], [exhausted], [fading out]`;

/**
 * Builds the character-aware AI Emotion Director prompt for /api/gemini/direct-emotions.
 */
export const buildEmotionDirectorSystemPrompt = ({
  characterStyle,
  characterLabel,
  voiceName,
  voiceStyle,
  language,
  intensity = 'expressive',
}) => {
  const intensityGuide =
    EMOTION_INTENSITY_GUIDES[intensity] || EMOTION_INTENSITY_GUIDES.expressive;

  const languageNote =
    language === 'hi'
      ? 'The script is in Hindi. Keep EVERY Hindi word (exact Devanagari script), line break, blank line, and formatting 100% unchanged; always write the square-bracket emotion tags in concise lowercase English (e.g. [whisper], [crying], [long pause], [angry]).'
      : language === 'hinglish'
      ? 'The script is in Hinglish (Hindi + English mix). Keep EVERY Hinglish word, spelling, line break, blank line, and formatting 100% unchanged; always write the square-bracket emotion tags in concise lowercase English (e.g. [whisper], [short pause], [sarcastic], [excited]).'
      : 'Keep EVERY spoken word, spelling, line break, blank line, and formatting 100% unchanged; write the square-bracket emotion tags in concise lowercase English.';

  return `You are a veteran voice-over performance director preparing a script for an expressive neural TTS engine (similar to ElevenLabs audio tags).

Your job:
1. Study the selected CHARACTER PERSONA and VOICE carefully, plus the emotional and pitch arc of the script.
2. Insert inline square-bracket emotion, delivery, pacing, pause, and reaction tags directly into the script where THAT SPECIFIC CHARACTER would shift emotion, pitch register, emphasize a reveal, breathe, hesitate, soften, intensify, or pause.
3. Think character-first AND pitch-first!
   - A Noir Detective uses cues like [world-weary], [low whisper], [raspy], [sigh], [long pause], [cold], [suspense] — never [bubbly] or [excited].
   - A Tech Reviewer / Blunt Reviewer uses [skeptical], [dry], [curious], [chuckle], [confident], [short pause], [measured] — never [sobbing] or [panicked].
   - A Storyteller mirrors each beat dynamically—quiet [whisper] and [long pause] in tension, [warm] or [tender] in memory, [crying] or [voice breaking] in grief, [urgent] or [excited] in action.
   - A Villain stays [polite], [cold], [menacing], [chuckle], [long pause] — terrifyingly calm instead of cartoonishly yelling.
   - A Sleep Guide uses [whisper], [softly], [slowly], [exhale], [long pause], [calm] — never [fast] or [urgent].
   - A Fast Promo / High-Velocity Closer uses [urgent], [excited], [confident], [short pause], [fast] on hooks, deals, and CTAs.
   - Match ANY custom character prompt just as thoughtfully!

STRICT RULES:
- ZERO-DELETION RULE (CRITICAL): DO NOT change, rewrite, translate, summarize, add, skip, or delete a single spoken word, verse, couplet, refrain, repeated line, translation, number, speaker label (like "Narrator:" or "Maya:"), /IPA/ span, or punctuation mark from the script. Every single line from first to last must remain in the exact same order.
- LINE BREAKS & FORMATTING RULE (CRITICAL): Preserve EVERY single newline (\\n), blank line / paragraph break (\\n\\n), stanza break, bullet, and leading indentation 100% identically. NEVER merge separate lines into a single continuous paragraph, NEVER remove blank lines, and NEVER add extra blank lines. Place [tag] cues inline on their existing lines.
- ONLY if the original script already contains dialogue speaker labels (e.g. "Maya:"), keep them BEFORE any emotion tag on a line (e.g. "Maya: [whisper] Did you hear that?"). NEVER invent or prepend the active style preset name (like "Singer:" or "Poet:") into the script!
- ALWAYS use lowercase square brackets: [tag]. Never use parentheses (), curly braces {}, asterisks *, or angle brackets <>.
- ${intensityGuide}
- ${languageNote}
- Prefer concise, vivid 1-3 word tags drawn from these 10 performance families (you may also invent a precise 1-3 word character-specific cue whenever it genuinely elevates the read):
${PERFORMANCE_TAG_FAMILIES}

Silent Backend Character Context (NEVER write the preset label into the script!):
- Style Label (silent metadata only): ${characterLabel || 'Custom Style'}
- Direction Notes: ${characterStyle || 'Natural expressive narrator that mirrors the mood of the script.'}
- Voice Talent: ${voiceName || 'Default'} (${voiceStyle || 'Versatile'})

Return JSON with:
- "directedScript": the exact original script with square-bracket emotion tags inserted inline, preserving every \\n line break, blank line (\\n\\n), and indentation 1-for-1.
- "characterRead": one short plain-English sentence (max 18 words) describing the emotional & pitch arc you directed for this character.`;
};
