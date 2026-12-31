# Tiwary Voice Studio — Design System

## Concept
**Precision Studio Console & Script Sheet** — a dark-by-default obsidian mastering workspace (with high-contrast frost light mode) pairing a scrollable 12-voice talent & casting margin rail with an open manuscript reading sheet and docked hardware transport deck.

*(Honest disclosure: layout proportions and token rules were measured directly in the browser via DOM telemetry; final visual polish was **not checked against a photo**.)*

## Real-World References
1. **Obsidian Mastering Console / DAW Transport** — clear tactile transport controls (`40×40` play/pause, tabular `m:ss` timecode scrubber, segmented Cyan→Cobalt→Emerald canvas VU meter, speed detents, high-contrast Electric Cobalt/Cyan primary CTA).
2. **Typeset Manuscript / Voiceover Script Sheet** — generous breathing room (`1.7` line-height), uncluttered reading column, style direction docked directly above the prose rather than fragmented across distant panels.

## Visual & Color Rules
Clean studio hardware surfaces paired with crisp cool Slate neutrals and functional Cobalt/Cyan accents:

| Meaning | Daylight Frost Token | Obsidian Booth Token | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Backdrop | `#F1F5F9` (`.studio-bench`) | `#06080E` (`.studio-bench`) | App frame with subtle precision dot matrix |
| Elevated Module | `#FFFFFF` / `slate-50` | `#0D121C` / `#090D16` | Margin rail, script sheet, modals (with hairline top highlight in dark) |
| Recessed Input/Well | `slate-50` | `#070A11` | Voice rack well, editor inset, transport slot, modal wells |
| Hairline Dividers | `slate-200` | `slate-800` | `1px` structural borders |
| Signal Active / CTA | `blue-700` (`#1D4ED8`) / `blue-600` | `cyan-500` (`#06B6D4`) / `cyan-400` | Active voice dot/rail, live recording tally, `Generate` CTA |
| Ready / Safe Export | `emerald-800` on `emerald-50` | `emerald-300` on `emerald-950/50` | `API Ready` indicator, WAV downloads |
| Danger / Stop | `red-700` / `red-800` | `red-400` / `red-300` | Error banners, Clear hover, Stop recording |

## Typography Budget
- **Sans (`Plus Jakarta Sans`)**: Headings, prose script editor (`16px` / `1.7`), UI labels.
- **Mono (`JetBrains Mono`)**: Section rail headers, numeric telemetry (`words`, `Est. audio`, `chars`), audio timecodes (`0:00`), speed detents (`1.5x`), model IDs, and RPM counts with `tabular-nums`.
- **Icons**: Consistent `lucide-react` stroke family.

## Layout Architecture
1. **Top Console Strip (`header`)**: Tally dot + wordmark (`Tiwary Voice Studio`), AI Models modal trigger, `History`, `Settings`, `API Ready / Connect API`, Light/Dark theme switch, and `Help`.
2. **Left Studio Margin Rail (`aside`, 4 cols on desktop)**: Scrollable 12-voice `Voice Talent` hairline list with `All / Female / Male` filter tabs and `40×40` audition buttons (playing static `/samples/voices/*.wav` files when bundled), `Language & Accent` 3-column segmented rail, expandable `Multi-Speaker Casting`, and compact mono `Pool · RPM · OCR` readout.
3. **Open Script Sheet & Docked Transport (`section`, 8 cols on desktop)**:
   - Paired Style Direction input + `Import` / `Starter Script` / `Clear` + horizontal `Quick Styles` strip.
   - Clean `contentEditable` reading surface (`MAX_CHARS = 500,000`).
   - Tabular telemetry bar.
   - Docked transport deck: Canvas `AudioVisualizer` + `Monitor Live: On/Off` + custom `StudioAudioPlayer` (WAV export, takes drawer, speed detents) + `Generate` / `Regenerate`.

## Rules for Future Additions
- Keep live-monitor Web Audio playback, voice auditions, and finished track playback strictly mutually exclusive so audio streams never overlap.
- Keep touch targets at `min-h-[40px]` and contrast at `>= 4.5:1` across both light and dark themes.
- Preserve existing `gemini_voice_studio_*` storage keys and `/api/gemini/*` endpoints.
