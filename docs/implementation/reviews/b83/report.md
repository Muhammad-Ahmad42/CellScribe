# B83 report · new baselines after the redesign

Done on 27 Nov 2026, on the user's "Midnight baselines (B83)". It replaces the six designed screens' pixel references for both themes after the redesign (ADR 0023), as the user chose (P256). Nothing is committed.

## 1. What was done

- **The harness:** `scripts/reference/capture-screens.mjs` gains `--against=redesign`, which compares with `docs/design/redesign/baselines/`, each capture taken with reduced motion so the globe holds its still frame. `--record` writes those baselines from the built screens, sized by the old references. The export's frame quirks (`shell-masks.json`) do not apply to them; the Demo data badge is still left out.
- **Midnight:** 13 baselines recorded.
- **A finding:** the redesign also changed Daylight's layout, keeping only its colours, so all 13 Daylight captures failed against the export (3.7 % to 37 %; D4 and F5 grew taller). Asked, the user chose new Daylight baselines too (P256).
- **Daylight:** 13 baselines recorded.
- **Documents:** P256 (02c §19), backlog B83 closed, a "Baselines" section in `docs/design/redesign/README.md` with the two commands, the notes and this report.

## 2. Evidence

- **A fresh run against the 26 baselines:** 26 of 26 pass, 0.000 % to 0.001 %. The largest differences are a few pixels at a scrollbar edge and a 1-pixel line. Results: `reviews/b83/check/results.md`.
- **The Daylight finding:** side-by-side images of the export and the build in `reviews/b83/record/*.side-by-side.png`.
- **Looked at:** D1 in Midnight with the globe's still frame, and E7's reject dialog in Daylight. Both show the approved look.
- **Rule checks:** clean on the changed script and documents.

## 3. Decisions

P256 was chosen by the user: new Daylight baselines. Nothing else is open.

## 4. Problems found

- **ADR 0023 says Daylight's values are unchanged,** which holds for its colours only. Its frame, type, card padding and kit parts changed with Midnight's. The export's `reference/screenshots-corrected` now records the export only, not the app.
- **In Midnight, D1's disabled "Upload files" sits faint over the globe's light.** It is disabled and has its reason, but it reads weakly there. This is a look to take with the next change to the redesign, not a failure.

## 5. Next step

Batch 3.8, the V1 screens behind flags (10 §4), 3 to 4 days, on your "go", in fast mode.

## 6. Files

- `scripts/reference/capture-screens.mjs`, `scripts/reference/lib/screens-args.mjs`
- `docs/design/redesign/baselines/` (26 new images), `docs/design/redesign/README.md`
- `docs/implementation/reviews/b83/` (`notes.md`, `report.md`, `record/`, `check/`)
- `docs/implementation/02c-decisions-step-1c-emails.md` §19, `backlog.md` (B83), `PROGRESS.md`
