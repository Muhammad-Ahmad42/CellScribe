# E3 upload shot · report

Built on 14 Dec 2026 at the user's request: files are shot into a basket like balls. The brief is `briefs/e3-upload-shot.md`; the decisions are P289 and P290 (02d §25); the ADR is 0039.

## Done

- Brief: the user's request, made precise.
- Success burst: our own Lottie animation (ring, disc, a check that draws itself, eight sparks). It plays on lottie-web 5.13.0's light SVG player, which loads on first use, and takes its colours from tokens. Orchestrator.
- The court on E3. Built by the `frontend-builder` (Sonnet 5.5); the orchestrator then made three changes:
  - the counter moved to the bottom end, off the backboard;
  - the court sits behind the prompt and button (`isolate`, `-z-1`);
  - the ball's seams spin with the distance flown. The builder had thought a spin needed inline styles; it is done with an SVG path driven by a MotionValue.
- The upload starts on drop or choose (P289). The browser tests' `uploadFiles` helper no longer clicks "Upload".
- Tokens: `--spacing-court`, `--spacing-court-sm`, `--spacing-court-floor`, `--spacing-court-top`.

## Evidence

- Captures on the mock data source, taken by dragging and dropping three files (one a duplicate):
  - `midnight-1440.png`
  - `daylight-1440.png`
  - `midnight-390.png`
  - `slow-1440.png` (the `slow` scenario: the balls drift with the slower progress)
  - `aim-1440.png` (the arc while dragging)
- `success-burst-frames.png`: the burst at frames 0 to 70.
- Web checks:
  - typecheck and lint clean, before the parallel field-app contract change (below);
  - full unit suite 531 files, 3402 tests pass;
  - after the three changes, 39 files and 285 tests pass in the analyses feature, the Dropzone and the burst;
  - rule checks: 30 files, 0 problems;
  - no tool directive.
- Browser flow tests were not run (light testing, 7 Dec 2026).

## Open

- The web typecheck currently fails only in `src/features/field/**` (visits). This comes from the contract change made in parallel by the field-app work, not from this change.
- A React warning, "Cannot update a component while rendering", comes from `store/uploads-presence.ts`. It predates this work (commit 4.2) and shows as the dev overlay's "1 Issue".
- At 390 wide, resting balls sit behind the note's last line. They are readable, but tight.
- Not seen in a browser: the rim bounce of a duplicate at full speed, the fall and relaunch of `uploadDropped`, and a 429's return to the floor. Each phase is covered by unit tests of the row-to-ball mapping.
