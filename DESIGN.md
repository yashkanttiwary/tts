# Gemini Voice Studio — Design System

## Concept
**Precision Studio Console & Script Sheet** — a focused recording-booth workspace pairing a single quiet voice/casting margin rail with an open manuscript reading sheet and docked hardware transport deck.

*(Honest disclosure: layout proportions and token rules were measured directly in the browser via DOM telemetry; final visual polish was **not checked against a photo**.)*

## Real-World References
1. **Desktop Audio Console / DAW Transport** — clear tactile transport controls (`40×40` play/pause, tabular `m:ss` timecode scrubber, segmented VU meter, speed detents, single signal-amber active CTA).
2. **Typeset Manuscript / Voiceover Script Sheet** — generous breathing room (`1.7` line-height), uncluttered reading column, style direction docked directly above the prose rather than fragmented across distant panels.

## Visual & Color Rules
Every color carries functional meaning; gradients and decorative glass blur are intentionally avoided on main studio surfaces:

| Meaning | Daylight Token | Dark Booth Token | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Backdrop | `#F7F7F5` | `#0C0D10` | App frame background |
| Elevated Module | `#FFFFFF` / `zinc-50` | `#13151A` | Margin rail, script sheet, modals |
| Hairline Dividers | `zinc-200` | `zinc-800` | `1px` borders separation |
| Signal Active / CTA | `orange-700` (`#C2410C`) | `orange-600` / `orange-500` | Active voice dot/rail, live recording tally, `Generate` CTA |
| Ready / Safe Export | `emerald-800` on `emerald-50` | `emerald-300` on `emerald-950/50` | `API Ready` indicator, WAV downloads |
| Danger / Stop | `red-700` / `red-800` | `red-400` / `red-300` | Error banners, Clear hover, Stop recording |
| Primary Carbon | `zinc-900` | `zinc-100` | Secondary modal commits & active filter pills |

## Typography Budget
- **Sans (`Plus Jakarta Sans`)**: Headings, prose script editor (`16px` / `1.7`), UI labels.
- **Mono (`JetBrains Mono`)**: Strictly for numeric telemetry (`words`, `Est. audio`, `chars`), audio timecodes (`0:00`), speed detents (`1.5x`), model IDs, and RPM counts with `tabular-nums`.
- **Measured Scale**: `11px`, `12px`, `14px`, `16px`, `20px` (weights `400`, `500`, `700`).
- **Icons**: Consistent `lucide-react` stroke family (zero flag emojis or mismatched icon sets).

## Layout Architecture
1. **Top Console Strip (`header`)**: Tally dot + wordmark (`Gemini Voice Studio`), AI Models modal trigger, `History`, `Settings`, `API Ready / Connect API`, Light/Dark theme switch, and `Help`.
2. **Left Studio Margin Rail (`aside`, 4 cols on desktop)**: `Voice Talent` hairline list with `40×40` audition buttons, `Language & Accent` 3-column segmented rail, expandable `Multi-Speaker Casting`, and single compact mono `Pool · RPM · OCR` readout.
3. **Open Script Sheet & Docked Transport (`section`, 8 cols on desktop)**:
   - Paired Style Direction input + `Import` / `Starter Script` / `Clear` + horizontal `Quick Styles` strip.
   - Clean `contentEditable` reading surface (`MAX_CHARS = 500,000`).
   - Tabular telemetry bar.
   - Docked transport deck: Canvas `AudioVisualizer` + `Monitor Live: On/Off` + custom `StudioAudioPlayer` (WAV export, takes drawer, speed detents) + `Generate` / `Regenerate`.

## Rules for Future Additions
- Add secondary settings inside existing header modals rather than adding new cards below the workspace.
- Keep touch targets at `min-h-[40px]` and contrast at `>= 4.5:1` across both light and dark themes.
- Preserve existing `gemini_voice_studio_*` storage keys and `/api/gemini/*` endpoints.
