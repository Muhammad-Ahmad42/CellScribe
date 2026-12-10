# B83 · new Midnight baselines

Started on 27 Nov 2026, on the user's "Midnight baselines (B83)".

## The harness

- `scripts/reference/capture-screens.mjs` gains `--against=redesign`: Midnight captures compare with `docs/design/redesign/baselines/`, taken with reduced motion so the globe draws its one still frame; Daylight captures still compare with `reference/screenshots-corrected` (which stays read-only). The recorded frame quirks of the export (`shell-masks.json`) do not apply to the new baselines; the Demo data badge is still left out.
- `--record` writes the Midnight baselines from the built screens, each sized by its old reference height, so both themes keep the same sizes.

## Midnight

- 13 baselines recorded in `docs/design/redesign/baselines/` from the mock build (`.next-agents/screens`).
- A fresh run against them: 13 of 13 pass, 11 at 0.000 % and two at 0.001 % (e6 and f5 default, a few pixels at a scrollbar edge). Results: `reviews/b83/check/results.md`.

## Daylight

- All 13 Daylight captures now fail against the export's corrected references: A1 3.654 %, the others 16 % to 37 %, and D4 and F5 have grown in height (1776 against 1734, 1234 against 1220). Images: `reviews/b83/record/*.side-by-side.png`.
- Cause: the redesign (ADR 0023) kept Daylight's colours but changed the frame and kit for both themes: the rail is 232 wide with the bare logo, the type is larger, cards have padding 24 × 20 and status edges, card titles carry icons, the greeting's name is green. B83 assumed Daylight's export comparison still held; it no longer can.

## The user's choice (27 Nov 2026)

- Asked how Daylight should be checked, the user chose new Daylight baselines from the built screens (P256): Daylight follows the redesign's layout with its own light colours.
- `--against=redesign` now covers both themes: all 26 captures compare with `docs/design/redesign/baselines/`, each taken with reduced motion.
- Recorded 26 baselines; a fresh run passes 26 of 26, 0.000 % to 0.001 % (results: `reviews/b83/check/results.md`).
