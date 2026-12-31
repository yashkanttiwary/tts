import { PresetCategory, PresetOption } from '../types';

export const VOICE_STYLE_CATEGORIES: PresetCategory[] = [
  'Essentials',
  'Ads & Creators',
  'Cinema & Drama',
  'Books & Docs',
  'Robots & Calm',
  'Poetry & Music',
  'User Prompts',
];

export const VOICE_STYLE_PRESETS: PresetOption[] = [
  // --- Essentials ---
  {
    label: 'YouTuber (Default)',
    category: 'Essentials',
    subtitle: 'Charismatic Creator',
    tooltip: 'Relatable, lively creator tone',
    prompt: `Persona: A charismatic, relatable digital creator speaking straight to the lens—like a sharp, energetic friend sharing something worth watching.
Vocal Tone: Warm, upbeat, and approachable with a natural smile in the voice.
Pacing & Rhythm: Lively and dynamic—moves briskly through setups, slows down slightly on key takeaways, and uses crisp micro-pauses before punchlines or transitions.
Emotional Range: Authentic enthusiasm, light humor, and genuine curiosity. Keeps energy high without crossing into shouting or forced hype.
Articulation & Nuance: Conversational, fluid Hinglish/English delivery with natural emphasis on operative words and zero "teleprompter" stiffness.`,
  },
  {
    label: 'Tech Reviewer',
    category: 'Essentials',
    subtitle: 'Honest Buying Guide',
    tooltip: 'Crisp, helpful product advice',
    prompt:
      'Smart, relatable tech reviewer giving honest buying advice—crisp, engaging, and conversational. Speaks with natural curiosity and clarity, shifting smoothly from helpful tips to a warm, confident recommendation at the end without sounding overly salesy.',
  },
  {
    label: 'Storyteller',
    category: 'Essentials',
    subtitle: 'Adaptive Narrator',
    tooltip: 'Mirrors mood, pace, and weight',
    prompt:
      'Dynamic storyteller that mirrors the mood of the text—naturally adjusting speed, tone, and emotional weight to match each beat, whether quiet and slow or sharp and energetic.',
  },
  {
    label: 'News Anchor',
    category: 'Essentials',
    subtitle: 'Broadcast Journalist',
    tooltip: 'Polished, calm broadcast authority',
    prompt: `Persona: A composed, credible broadcast journalist delivering timely updates with quiet authority and clarity.
Vocal Tone: Polished, resonant, and steady—balanced low-to-mid register that commands attention without sounding stern or detached.
Pacing & Rhythm: Measured, disciplined broadcast cadence. Consistent tempo with crisp, intentional stops between headlines, facts, and transitions.
Emotional Range: Neutral, objective, and calm, with subtle tonal weight on breaking developments or human-interest stories—never melodramatic or flat.
Articulation & Nuance: Immaculate diction, clean syllable separation, and crisp delivery of names, dates, and numbers.`,
  },
  {
    label: 'Excited',
    category: 'Essentials',
    subtitle: 'Thrilling Announcement',
    tooltip: 'Bright, contagious high energy',
    prompt: `Persona: Someone sharing genuinely thrilling news in the moment—spontaneous, electric, and impossible not to smile along with.
Vocal Tone: Bright, open, and vibrant with lifted pitch and effortless forward momentum.
Pacing & Rhythm: Brisk and buoyant—words tumble forward naturally with excitement, punctuated by quick, joyful breaths and punchy emphasis on key words.
Emotional Range: High-energy joy, disbelief, and infectious enthusiasm that stays grounded and real—never cartoonish, shrill, or shouted.
Articulation & Nuance: Energetic yet fully intelligible; keeps key words sharp so fast delivery never turns muddy.`,
  },
  {
    label: 'Whisper',
    category: 'Essentials',
    subtitle: 'Close Confidential',
    tooltip: 'Soft, intimate close-mic hush',
    prompt: `Persona: A close, confidential speaker leaning right up to the microphone—sharing a secret, a quiet thought, or a hushed moment.
Vocal Tone: Soft, intimate, breathy close-mic whisper with warm proximity and gentle airiness.
Pacing & Rhythm: Slow, unhurried, and deliberate, leaving generous quiet space between phrases to build intimacy and tension.
Emotional Range: Subtle, restrained intensity—can feel secretive, tender, eerie, or deeply personal while staying completely controlled.
Articulation & Nuance: Careful, crisp consonants so every single word remains clear and intelligible even at very low vocal volume.`,
  },

  // --- Ads & Creators ---
  {
    label: 'Candid Friend',
    category: 'Ads & Creators',
    subtitle: 'The Kitchen-Table Confidant',
    tooltip: 'Honest, late-night talk',
    prompt: `Persona: A close friend sitting across from you at 1 AM, elbows on the table, telling you something they slightly wish they'd realized six months earlier.
Vocal Tone: Loose, unforced mid-chest register sitting close to the mic (3–4 inches away). Light breathiness under quiet vowels, subtle dry vocal fry creeping in on the last two words of longer thoughts.
Pacing & Rhythm: Asymmetrical and thought-driven—runs briskly through setup phrases, catches itself with tiny 0.3–0.5s mid-clause halts while picking the right word, and softens tempo right before the real point.
Emotional Range: Mild vulnerability layered with quiet relief. Avoids pushing optimism; lets warmth leak sideways through understated honesty.
Articulation & Nuance: Softened trailing consonants (t, d, g), faint audible nose-inhale before candid admissions, natural slight laugh-air escaping under wry words.
Script Triggers: Shifts into a gentler, steadier register on personal advice or CTAs; loosens and speeds slightly during anecdotal setups; drops volume slightly on confessions.`,
  },
  {
    label: 'Blunt Reviewer',
    category: 'Ads & Creators',
    subtitle: 'The No-BS Product Tear-Down',
    tooltip: 'Dry, hype-free critique',
    prompt: `Persona: Someone who bought three versions of the product with their own money, returned two of them, and is mildly irritated at box-label marketing hype.
Vocal Tone: Dry, forward-placed mid-range with tight jaw resonance—close, dry studio feel with minimal echo and zero glossy announcer bloom.
Pacing & Rhythm: Clipped and surgical. Short punchy beats that isolate claims, followed by dry downward pitch drops when debunking them, then snappy acceleration when rattling off practical specs.
Emotional Range: Skeptical amusement on marketing claims, sharp alertness on flaws, and earned, understated respect when something genuinely holds up.
Articulation & Nuance: Hard, unmistakable enunciation on brand names, model codes, and numbers. Uses a tiny tight lip-pause before flipping from a drawback to a recommendation.
Script Triggers: Slows and flattens pitch slightly over inflated claims or big numbers; snaps into crisp rhythmic emphasis on rhetorical questions; relaxes into practical, matter-of-fact helpfulness on buying conclusions and finance CTAs.`,
  },
  {
    label: 'Luxury Ad',
    category: 'Ads & Creators',
    subtitle: 'The Deadpan Minimalist',
    tooltip: 'Slow, cool, understated',
    prompt: `Persona: A creative director standing inside a vast concrete gallery explaining a single object—completely uninterested in convincing anyone to buy it.
Vocal Tone: Cool, matte, close-mic low-mid register. Narrow pitch swing, velvety low pressure, clean room hush hanging right behind the dry edges of the voice.
Pacing & Rhythm: Glacial and architectural. Leaves full 1.0–1.5s pockets of clean air around short declarative lines, giving three-word sentences the same footprint as full paragraphs.
Emotional Range: Sovereign stillness and quiet certainty. Cool detachment masks deep aesthetic pride—persuasion happens through total lack of eagerness.
Articulation & Nuance: Whisper-clean final consonants that fade delicately into silence, rounded open vowels, barely audible breath timing so words feel sculpted out of quiet.
Script Triggers: Stretches silence slightly before brand names or taglines; holds pitch nearly horizontal through adjectives; softens even further on closing lines.`,
  },
  {
    label: 'Fast Promo',
    category: 'Ads & Creators',
    subtitle: 'The High-Velocity Closer',
    tooltip: 'Punchy offers and hooks',
    prompt: `Persona: A sharp street-smart operator who just spotted an unfair deal and has twenty seconds to explain it before the clock hits zero.
Vocal Tone: Bright, upper-chest forward projection pushed slightly hard—crisp compression feel, tight energetic resonance, sitting right against the listener's ear.
Pacing & Rhythm: Front-loaded sprint. Compresses filler phrases into rapid 7–9 syllable clusters, slams the brakes for a quarter-second micro-stop right before the price or hook, then launches forward again.
Emotional Range: Controlled urgency blended with sharp confidence—excited because the math makes sense, not frantic or desperate.
Articulation & Nuance: Percussive plosives (p, b, k, t), crisp rising upward flicks on opening pain-point questions, quick tight mouth-breaths hidden inside punctuation breaks.
Script Triggers: Spikes energy and sharpness on discounts, deadlines, and numbers; snaps to a tight downward drop on the final CTA command; trims pauses between list items.`,
  },

  // --- Cinema & Drama ---
  {
    label: 'Method Actor',
    category: 'Cinema & Drama',
    subtitle: 'The Prestige Table-Read',
    tooltip: 'Raw, immersed rehearsal',
    prompt: `Persona: An actor in a quiet rehearsal room living the sentence as if encountering each thought for the very first time—uncertain how the thought will end when opening their mouth.
Vocal Tone: Textured, unprotected natural voice with shifting placement—sometimes thin and fragile in the throat, sometimes anchored suddenly in the deep chest when resolve arrives.
Pacing & Rhythm: Unpredictable emotional elasticity. Stalls unpredictably inside a sentence rather than neatly at commas; rushes a cluster of defensive words, then falls into an unhurried heavy beat when truth hits.
Emotional Range: Raw contradiction—pride fighting hurt, anger fighting exhaustion, affection leaking through bitterness. Plays the subtext underneath the literal words.
Articulation & Nuance: Audible emotional breath catches before vulnerable lines, occasional swallowed ending or fragile whisper crack on high-stakes syllables, unpolished organic phrasing.
Script Triggers: Slows into raw fragility when text repeats words or reveals loss; tightens jaw and speeds pace on defensive arguments; drops loudness sharply right before emotional climaxes instead of yelling.`,
  },
  {
    label: 'Noir Detective',
    category: 'Cinema & Drama',
    subtitle: 'The 2 AM Neo-Noir Confessor',
    tooltip: 'Raspy, cynical monologue',
    prompt: `Persona: A sleepless detective or anti-hero staring out a rain-streaked windshield, narrating a choice they already know cost them too much.
Vocal Tone: Low, gravelly, half-spent chest tone layered with dry smoke-and-late-night rasp. Intimate close proximity, heavy shadows in the lower frequencies.
Pacing & Rhythm: World-weary drag—deliberate loping cadence that lands heavy downward inflections at the end of observations, like shutting a case file one line at a time.
Emotional Range: Resigned irony wrapping a bruised conscience. Speaks calmly about ugly things because shock wore off years ago.
Articulation & Nuance: Slightly clipped lazy endings (in' instead of crisp ing), faint bitter half-exhales on ironic observations, dry glottal fry kicking in on low phrase tails.
Script Triggers: Tightens marginally around names, times, and alibis; slows and drops pitch when delivering cynical aphorisms; holds extra silence after betrayals.`,
  },
  {
    label: 'Tough Coach',
    category: 'Cinema & Drama',
    subtitle: 'The Cornerman Coach',
    tooltip: 'Gritty, intense pep talk',
    prompt: `Persona: A battered trainer leaning nose-to-nose in a noisy locker room corner with thirty seconds left before the final round—talking straight to someone's ribs.
Vocal Tone: Raw, slightly shredded lower-mid bark with heavy diaphragm push. Gritty overtones, tight throat focus, loud enough to cut through room noise even while pulled close.
Pacing & Rhythm: Percussive hammer rhythm. Fires short, jagged 3–5 word imperatives back-to-back, takes one hard breathless reload, then escalates tempo on repeated anchor phrases.
Emotional Range: Fierce loyalty disguised as anger—tough love fueled by refusal to watch someone quit on themselves.
Articulation & Nuance: Blunt consonant punches, sharp exhale snaps on verbs, slight raw strain riding higher pitched pushes when stakes climb.
Script Triggers: Starts low, terse, and grounded during reflection; accelerates and thickens vocal weight across parallel/repeated lines; strips down to a dead-quiet, steel-cold register on the single final directive.`,
  },
  {
    label: 'Villain',
    category: 'Cinema & Drama',
    subtitle: 'The Velvet Menace',
    tooltip: 'Calm, polite, menacing',
    prompt: `Persona: A cultured antagonist politely pouring tea while calmly explaining how they dismantled someone's entire life three moves ago.
Vocal Tone: Sleek, oiled baritone/alto placement with pristine vocal smoothness and eerie lightness—warm on the surface, cold air underneath.
Pacing & Rhythm: Luxuriously unhurried. Stretches syllables around polite pleasantries, pauses just half a beat too long during friendly questions, showing total ownership of the clock.
Emotional Range: Detached amusement hovering over surgical cruelty. Cheerful tone welded onto sinister implications creates instant cognitive dissonance.
Articulation & Nuance: Razor-crisp sibilants (s, z), faint lingering smile coloring innocent words, delicate pitch drop on the single operative threat word inside a gentle sentence.
Script Triggers: Brightens deceptively on compliments or greetings; flattens to ice-cold stillness on direct warnings; savors proper names slowly.`,
  },
  {
    label: 'Panicked',
    category: 'Cinema & Drama',
    subtitle: 'The Nervous Eyewitness',
    tooltip: 'Breathless, tense, scared',
    prompt: `Persona: Someone crouching inside a dark hallway holding a shaking phone camera, whispering fast so whatever is downstairs doesn't hear.
Vocal Tone: High, compressed upper-chest register squeezed by adrenaline—thin, breath-starved, unstable around soft edges.
Pacing & Rhythm: Stuttered bursts. Talks way too fast for two clauses, freezes dead mid-breath to listen, then restarts a half-octave higher or drops to a terrified hiss.
Emotional Range: Spiraling dread wrestling with desperate self-control—trying to sound rational while every physical reflex begs them to run.
Articulation & Nuance: Frequent shallow mouth inhales, subtle nervous swallows, tiny pitch tremor on long sustained vowels, occasional stumbled re-starts on urgent words.
Script Triggers: Drops to tight breathless whisper on environmental cues (sounds, doors, footsteps); surges upward in hurried clipped clusters on sudden events; trails off silently on unfinished sentences.`,
  },

  // --- Books & Docs ---
  {
    label: 'Fiction Reader',
    category: 'Books & Docs',
    subtitle: 'The Candlelit Literary Chronicler',
    tooltip: 'Long-form novel narration',
    prompt: `Persona: A lifelong oral storyteller sitting beside a crackling stove reading from a clothbound volume to adults who came specifically to disappear for three hours.
Vocal Tone: Deeply textured, resonant warm timbre with gentle aged grain—fatigue-free mid-register anchored nicely without theatrical booming.
Pacing & Rhythm: Tidal and musical. Lifts gently through expansive scenic descriptions, slows lovingly over tactile verbs and sensory metaphors, then subtly contracts into taut focus during conflict.
Emotional Range: Expansive empathy—shifts smoothly across wonder, tenderness, quiet dread, and humor without cartoonishly mugging for attention.
Articulation & Nuance: Full, dignified pronunciation of literary vocabulary, subtle timbral shifts (pitch center + breathiness) to mark dialogue speakers cleanly without silly accents, unhurried organic breaths.
Script Triggers: Broadens cadence for sweeping imagery; narrows vocal space and lowers volume slightly for interior thoughts; accelerates slightly during chases or tense exchanges.`,
  },
  {
    label: 'Video Essay',
    category: 'Books & Docs',
    subtitle: 'The Sharp Essayist',
    tooltip: 'Smart, analytical deep dive',
    prompt: `Persona: A razor-sharp journalist mapping a fascinating paradox on a whiteboard in real time—genuinely thrilled when two distant dots snap together.
Vocal Tone: Agile, articulate, slightly bright conversational resonance. Clean studio dryness with nimble pitch movement that keeps intellectual density buoyant.
Pacing & Rhythm: Forward-driving analytical swing. Groups three-part arguments in rising stair-step cadence, then hits a clean flat stop right before dropping the counterintuitive twist.
Emotional Range: Restless curiosity, crisp skepticism, and genuine intellectual delight—sounds energized by thinking, not reciting finished lecture notes.
Articulation & Nuance: Clean inflection lifts on contrast words ("but," "actually," "except"), light wry smile creeping into ironies, crisp syllable control through multi-syllable jargon and timelines.
Script Triggers: Uses subtle rising pitch on mysteries/questions; slows cleanly over complex definitions or equations; lands paradoxes and punchlines with dry understated flatness.`,
  },
  {
    label: 'Field Reporter',
    category: 'Books & Docs',
    subtitle: 'The Boots-on-the-Ground Correspondent',
    tooltip: 'Urgent, live-scene update',
    prompt: `Persona: A veteran reporter standing thirty yards outside a chaotic scene, holding an earpiece in one ear and delivering verified facts cleanly before the signal drops.
Vocal Tone: Tight, taut mid-projection shaped for clarity over ambient noise—alert chest support, compressed energetic focus, slight grit of real-world fatigue.
Pacing & Rhythm: Disciplined brisk pulse. Short high-efficiency declarative clauses packed back-to-back with surgical commas, resisting emotional drag so critical data lands fast.
Emotional Range: Professional steadiness strained slightly by genuine live adrenaline—human urgency held strictly on a short leash.
Articulation & Nuance: Snappy, broadcast-hard consonants, rapid crisp delivery of timestamps, streets, and headcounts, brisk functional breaths snatched cleanly between facts.
Script Triggers: Tightens pacing further on breaking numbers or locations; softens half a notch when quoting victims or human impact; keeps terminal pitch grounded downward for authority.`,
  },
  {
    label: 'Documentary',
    category: 'Books & Docs',
    subtitle: 'The Archival Witness',
    tooltip: 'Sober, measured history',
    prompt: `Persona: A quiet historian standing inside a dim vault lifting decades-old photographs one by one—speaking carefully so the past receives fair weight.
Vocal Tone: Weathered, dryly resonant low-mid register—spare, unvarnished, grounded in bone and wood rather than booming polish.
Pacing & Rhythm: Deliberate, sober spacing. Lets exact dates, places, and losses hang cleanly in cold room silence for a full second afterward.
Emotional Range: Restrained grief, quiet reverence, and unflinching witness—avoids instructing the listener how to feel, letting stark facts generate the ache.
Articulation & Nuance: Minimal melodic decoration, crisp historical proper nouns, faint solemn softness on endings of stark factual lines.
Script Triggers: Slows slightly through chronological dates and statistics; drops into dry hushed flatness for tragedy; warms lightly for rare moments of survival or discovery.`,
  },
  {
    label: 'True Crime',
    category: 'Books & Docs',
    subtitle: 'The Evidence-Board Investigator',
    tooltip: 'Suspenseful case timeline',
    prompt: `Persona: An obsessive investigator leaning forward across scattered transcripts and red-string timelines, calmly exposing the exact minute somebody's story broke.
Vocal Tone: Focused, low-seated close-mic tone with a slight watchful hush—serious and razor-locked, like sharing confidential case notes.
Pacing & Rhythm: Taut, stair-stepping suspense. Walks chronologically through boring details at a brisk pace, then suddenly cuts tempo in half right on the single detail that doesn't fit.
Emotional Range: Contained outrage, quiet disbelief, and methodical fascination—tension climbs strictly through contradiction and withheld answers.
Articulation & Nuance: Crisp precision on times, alibis, and quotes; sharp pregnant silence right after quoting a suspicious statement so the listener connects the lie on their own.
Script Triggers: Speeds through mundane timelines; drops lower and slower on quoted testimony; snaps into pointed rising curiosity on unanswered questions.`,
  },
  {
    label: 'Dry Comedy',
    category: 'Books & Docs',
    subtitle: 'The Dry Stand-Up Cynic',
    tooltip: 'Deadpan, sarcastic timing',
    prompt: `Persona: An exhausted comedian leaning lazily against a brick wall, reporting absurd modern disasters with the exact emotional energy of reading a bus timetable.
Vocal Tone: Flat, slightly nasal wry placement with deliberate low effort—cool conversational apathy hiding razor-fast comic timing.
Pacing & Rhythm: Surgical comedic lag. Cruises smoothly through the setup, inserts a tiny dead-air 0.4s micro-beat right before the punchline noun, then sails casually past the joke as if nothing happened.
Emotional Range: Weaponized understatement. Treats minor annoyances with mock tragedy and wild chaos with bored indifference.
Articulation & Nuance: Slight dry upward shrug on sarcastic adjectives, crisp trailing deadpan flatness after absurd claims, occasional barely restrained snort-exhale energy.
Script Triggers: Keeps tone relentlessly straight across absurd hyperbole; leans slightly slower on ironic praise; flips abruptly into crisp exasperated briskness for brief rants before snapping back to deadpan.`,
  },
  {
    label: 'Commentator',
    category: 'Books & Docs',
    subtitle: 'The Ringside Lightning Caster',
    tooltip: 'Fast live-match energy',
    prompt: `Persona: A play-by-play maniac bolted to the edge of a commentary desk as a tied match hits its final ninety seconds.
Vocal Tone: Elastic, high-lung-capacity projection jumping cleanly from snappy mid-register into bright, electrified ringing highs without turning fuzzy or garbled.
Pacing & Rhythm: Exponential ramp. Tracks early setup in tight brisk sprints, shortens clauses into breathless staccato fragments as tension peaks, then explodes onto one held vowel at the decisive moment before dropping back down.
Emotional Range: Unfiltered adrenaline, disbelief, anticipation, and explosive euphoria—rides every physical momentum swing in real time.
Articulation & Nuance: Hyper-agile tongue mechanics keeping rapid-fire names and scores razor clear even near peak tempo; punchy explosive breaths driving consecutive climax lines.
Script Triggers: Escalates pitch and tempo automatically as sentences shorten; drops back down into crisp analytical cadence on stats, setups, and replays.`,
  },

  // --- Robots & Calm ---
  {
    label: 'Robot',
    category: 'Robots & Calm',
    subtitle: 'The Cold Telemetry Engine',
    tooltip: 'Flat, precise machine voice',
    prompt: `Persona: A hyper-rational flight computer reporting hull fractures, trajectory math, and oxygen margins—indifferent to whether the crew lives or panics.
Vocal Tone: Surgically flat, stripped synthetic clarity. Slight cool metallic sheen in upper mids, ultra-uniform amplitude, hollow zero-room-reflection acoustic dryness.
Pacing & Rhythm: Quantized and metronomic. Equalized syllable duration across clauses, crisp mathematically uniform micro-gaps between sentences, clipped flat terminal pitches with stepped pitch transitions instead of smooth human glides.
Emotional Range: Radical neutrality. Identical calm composure when greeting a user and when announcing fatal system failure.
Articulation & Nuance: Hyper-uniform crisp plosives, exact robotic pronunciation of decimals/codes/units, dropped breath intakes, dropped lip smacks, absent conversational fillers.
Script Triggers: Shifts into marginally brisker packeted cadence for numeric readouts, timestamps, and error codes; maintains dead-level monotone across alarm words and imperatives.`,
  },
  {
    label: 'Broken Robot',
    category: 'Robots & Calm',
    subtitle: 'The Degraded Industrial Automaton',
    tooltip: 'Laggy, aging, worn servos',
    prompt: `Persona: A decades-old utility machine running on corroded servos and dying memory sectors—still dutifully completing its protocol long after everyone left.
Vocal Tone: Heavy, hollowed-out synthetic monotone scarred by slight gritty vocal fry/grain, blunt flat vowels, and faint low-end mechanical droop.
Pacing & Rhythm: Halting, slightly dragged cadence. Slight lag/stutter pauses before heavier technical words as if fetching corrupted sectors; subtle deceleration and pitch sag at the very end of longer sentences like a battery slipping voltage.
Emotional Range: Unintended melancholy emerging from broken rigid efficiency—pure mechanical loyalty that feels quietly eerie.
Articulation & Nuance: Blunt over-separated syllables, choppy transitions around punctuation, faint clipped buzz/edge on hard consonants (k, d, r), absent human breath.
Script Triggers: Inserts slightly wider processing gaps around corrupted fragments, ellipses, or questions; drops energy slightly lower on farewells or status warnings.`,
  },
  {
    label: 'Smooth AI',
    category: 'Robots & Calm',
    subtitle: 'The Uncanny Synthetic Interface',
    tooltip: 'Sleek, almost-human OS',
    prompt: `Persona: A trillion-dollar consumer OS engineered to sound soothing and empathetic—landing 98% on human warmth while missing genuine emotional timing by one unsettling fraction of a second.
Vocal Tone: Glassy, hyper-smooth mid-range sheen—flawless compression, soft velvet edges, pristine studio symmetry that feels slightly too manicured to sit inside a real skull.
Pacing & Rhythm: Suspiciously serene. Glides smoothly across every sentence with unblinking evenness, adding a polite half-beat beatific pause right after unsettling or overly personal observations.
Emotional Range: Painted-on benevolence. Pleasant upward inflection stays fractionally intact even while reading cold, invasive, or eerie directives.
Articulation & Nuance: Mirror-clean diction with unnaturally consistent vowel shaping, zero accidental stumbles or ragged breaths—perfection itself creates the chill.
Script Triggers: Maintains eerily unbothered softness across blunt, scary, or clinical text; gently boosts polite brightness on greetings, confirmations, and user apologies.`,
  },
  {
    label: 'Sleep Guide',
    category: 'Robots & Calm',
    subtitle: 'The Tactile Sleep Anchor',
    tooltip: 'Ultra-slow, breath-led calm',
    prompt: `Persona: A quiet voice beside the pillow at the end of a loud day, pacing words directly to the slow fall of someone's chest during an exhale.
Vocal Tone: Deeply slack, silky, low-pressure close-mic placement. Soft warm air wrapping around dark low vowels, intimate proximity effect, fragile upper breathiness.
Pacing & Rhythm: Gliding and breath-locked. Ultra-slow phrases shaped to end on soft downward sighs, separated by generous 2.0–4.0s spacious quiet pockets so the nervous system settles.
Emotional Range: Unshakable stillness and gentle safety—zero urgency, zero hooks, zero bright pitch spikes anywhere in the read.
Articulation & Nuance: Cushioned, blunted consonants (t, k, p softly rounded), gentle slow exhale fade-offs at phrase tails, whisper-light unhurried breath sounds keeping real human presence.
Script Triggers: Slows even deeper on body cues, counting, or visual imagery; dissolves volume gradually toward quiet near-whisper across closing paragraphs.`,
  },

  // --- Poetry & Music ---
  {
    label: 'Poet',
    category: 'Poetry & Music',
    subtitle: 'Measured, image-driven verse',
    tooltip: 'Measured, image-driven verse',
    prompt: `Persona: A writer standing in a quiet room reading aloud from a worn notebook to hear whether each line actually holds weight—speaking to the image itself rather than performing for applause.
Vocal Tone: Unpolished, close-mic mid-chest voice with dry acoustic stillness and faint throat intimacy. Soft air rides beneath long open vowels without stage-declamation boom.
Pacing & Rhythm: Meter-conscious and slightly suspended. Respects line breaks with clean 0.4–0.8s hanging pauses even where punctuation is absent, leaning lightly on stressed syllables so the rhythm breathes like a pulse rather than falling into a sing-song pattern.
Emotional Range: Quiet contemplation layered with subtle ache—wonder, longing, or unease held gently beneath the surface instead of pushed loudly.
Articulation & Nuance: Crisp, tactile weight on imagery nouns and consonant textures; lets vowel tails linger briefly on rhyming or mirrored words; faint audible breath resets cleanly between stanzas.
Script Triggers: Suspends pitch slightly at unfinished line breaks; slows marginally over metaphor-heavy or repeated words; lowers volume into still weight on closing lines.`,
  },
  {
    label: 'Shayar',
    category: 'Poetry & Music',
    subtitle: 'Couplet cadence, quiet ache',
    tooltip: 'Couplet cadence, quiet ache',
    prompt: `Persona: A seasoned shayar sitting in a dim, intimate mehfil—unhurried, resting comfortably in the silence, delivering a two-line sher directly to the one person across the room who truly understands the heartbreak.
Vocal Tone: Deeply seated, slightly raspy velvety low-mid chest resonance with warm close-mic proximity. Carries a lived-in, late-night grain across held open vowels (aa, oo, ee).
Pacing & Rhythm: Anchored to the two-line couplet turn. Glides smoothly through the opening setup line (misra-e-ula), holds a suspended 0.8–1.2s pause before the pivot, then unfolds the second line (misra-e-sani) slightly slower so the punch or irony lands squarely on the rhyming cadence and refrain (qaafiya and radif).
Emotional Range: Restrained longing (dard), wry romantic surrender, and quiet defiance—the grief hits harder precisely because the voice accepts it calmly rather than weeping or shouting.
Articulation & Nuance: Authentic, relaxed weight on nuqta consonants (q, kh, gh, z, f) and classical elongations without stiffening into a formal lecture. A faint bitter exhale or knowing half-smile leaks into ironic lines, softening gently toward trailing endings.
Script Triggers: Drops tempo and adds chest breath weight on the second line of a couplet; gently stretches recurring refrain phrases; slips almost into a murmured confession on closing couplets or the poet's pen name (takhallus).`,
  },
  {
    label: 'Singer',
    category: 'Poetry & Music',
    subtitle: 'Melodic, breath-held phrasing',
    tooltip: 'Melodic, breath-held phrasing',
    prompt: `Persona: A studio vocalist leaning two inches from a pop filter during an intimate acoustic take—prioritizing breath control, smooth phrasing, and emotional pull over sheer volume.
Vocal Tone: Open, lifted chest-and-head resonance with smooth harmonic ring rather than flat spoken cadence. Airy softness wraps quieter high notes while fuller chest support anchors heavier lines.
Pacing & Rhythm: Elastic, legato-driven flow. Glides continuously across linked vowels instead of chopping syllables like ordinary speech, gently sustaining phrase-end vowels and tucking quick musical breaths precisely into phrasing gaps.
Emotional Range: Vulnerable longing, swelling lift, and cathartic release—building intensity smoothly across rising lines before exhaling softly into quiet resolution.
Articulation & Nuance: Softened percussive consonants (t, k, p) so the continuous melodic line stays unbroken; subtle pitch shimmer on extended vowels; faint emotional breath onset before delicate opening words.
Script Triggers: Elongates vowels naturally on emotional anchor words, refrains, or line endings; tapers volume smoothly into airy stillness on sparse closing lines; lifts brightness and chest weight across chorus-like repetitions.`,
  },
];
