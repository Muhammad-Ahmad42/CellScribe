# Batch 3.1a · the brief: the frame's follow-ups

Started on 24 Nov 2026, on the user's "go". Scope: P156, P157 (02c §10) and backlog B58. No new screen, no contract change, no new package.

## P156 · wide screens, from 1600

Measured on the 3.1 build at 1440: main 1180 at x 250 (inner 1124 at x 278), the workspace button at x 268, the account button ending at 1412, and the side columns below.

| Part | Below 1600 | From 1600 |
| --- | --- | --- |
| Main | `max-w-page` (1180) | `wide:max-w-page-wide` (1520), padding unchanged |
| The top bar's row | padded 28, so its button sits 10 before the title | its start and end meet main's inner edges; the bar itself, its hairline and its glass still span the column |
| D1 and E6 side card | 383 (382.67) | at most 383 |
| E7 side card | 368 | at most 368 |
| D4 side column | 396 | at most 396 |
| F5 side column | 381 (381.33) | at most 381 |
| Everything else | — | grows with main: the main columns, tables, stat, KPI and episode grids |

- Tokens: `--breakpoint-wide` 1600, `--container-page-wide` 1520, and one width per kind of side column.
- The skeletons take the same widths, so nothing shifts when data arrives.
- Nothing outside the frame changes: sign-in, the overlays, emails.
- 1920 joins the test widths; the 1440 captures must not change.

## P157 · the pulse on the ground's dots

- The ground image (2880 × 1800) holds 16 dots. Their centres were measured from the image file, not guessed.
- `GroundPulse` draws a soft glow at each, in SVG with the image's viewBox and `xMidYMin slice`, which is the same fit as the ground's cover at centre top.
- Three layers of dots take turns. Only opacity changes; at rest it is 0, so a capture with animations off shows the plain ground.
- The glass panels blur what is behind them, so every changed frame costs a new blur. The pulse therefore moves in steps of 200 ms, aligned across the layers, not at 60 frames a second, and rests between waves (the first plan, steps of 125 ms without a rest, cost too much; ADR 0017 §5). The cost is measured.
- Off where the image ground is off (Daylight, solid surfaces, reduced transparency) and under reduced motion; browsers stop it in hidden tabs. No JavaScript.
- Contrast: the glow must not lower any text's contrast below AA where it passes today.

## B58 · cut names

- A kit part shows the kit Tooltip with the full name on hover and on keyboard focus, only while the name is cut.
- Where: the workspace button, O1's menu, search and sheet rows, the phone's area label, O2's name and its role line (now one line).

## Done when

- The 26 captures, the shell and the gallery do not change (F5's recorded exception aside).
- The frame and the five app screens behave at 1920 and at 1600, and at the five other widths as before.
- The budget, the rule checks, types, lint, unit, browser and accessibility tests pass.
- C1, 05, 05b, 06, 11, every web spec's section 10 and the working rules say the same.
- A design review has no open failure.
