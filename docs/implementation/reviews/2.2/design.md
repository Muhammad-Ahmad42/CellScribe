# Design review of batch 2.2

Run by the `design-reviewer` agent on Opus 5.5, 20 Nov 2026, read-only, on the foundation as first built. Its verdict was **fail**: 1 blocking finding and 6 to fix.

**What it checked:**

- All 168 theme tokens equal `docs/design/tokens.json`.
- 321 rows of 05b match the source, except the sign error below.
- The Inter and Noto Sans Arabic files are byte for byte the export's.
- The ground image is the export's file.
- It also read the compiled CSS.

The outcomes below were written by the main thread after the fixes.

## Findings and outcomes

| # | Finding | Outcome |
| --- | --- | --- |
| B1 (blocking) | Four spacing tokens were stored as negatives (`-6px`, `-1px`) from 05b's negative-margin rows. `-me-…` then pushed outwards, `h-hairline` was invalid, and dividers and the glass hairline vanished | Fixed: `6px` and `1px` in the source, and a test refuses any negative spacing |
| S1 | Inter's metric fallback (Arial, no range) took every Arabic character before Noto Sans Arabic | Fixed: Noto Sans Arabic leads `--font-sans`, and Noto Sans Arabic and JetBrains Mono have no metric fallback |
| S2 | Under reduced motion, menus still faded and the chart reveal still drew, against 05 §8 | Fixed: reduced presets, picked by `useMotionPreset`; unit tests |
| S3 | next/image re-encodes the ground, so 3.1's exact diffs would fail | For the user: P135, recommended (a), the original file while it is the export's placeholder |
| S4 | 05 §10 and 05b still named `shadow-card` and the other named shadows | Fixed: 16 lines in 05 and 9 in 05b now read `shadow-(--shadow-…)` |
| S5 | The base type style sat on `html`, making 1rem 14 px and overriding the reader's font size | Fixed: colour, family, size and line height are on `body`; `html` keeps the ground colour |
| S6 | The icon script ignored `fill` and `stroke-dasharray`, so the filled dot and the dashed circle looked like outline circles | Fixed: both are in the shape key and now listed as local components |
| Note | `--shadow-panel-flat: none` broke Tailwind's combined shadow list | Fixed: `0 0 #0000` |
| Note | JetBrains Mono's Arial fallback was scaled 131 % | Fixed: no metric fallback |
| Note | The unicode ranges were Fontsource's, not the export's | Fixed: the export's ranges; JetBrains Mono's Latin Extended file added, as the export has it |
| Note | The ground is fixed, while the export's scrolls with the page | For the user: P136, recommended (a), fixed; recorded in 05 §7 as proposed |
| Note | A hidden tab removed the video, so it restarted and downloaded again | Fixed: it pauses and resumes; unit test |
| Note | `grid-fit` and the `figure-*` recipes are not built | Batch 2.3, with the kit |
| Note | `icons.md` counts 58 icons, 05 §9 said 60 | 58 is the count by shape on the 24 grid; the boards' other SVGs are charts and rings. 05 §9 now says 58 |
| Note | Leaving 37 icons for 2.3 is acceptable only if each is rendered beside its lucide candidate and compared with `comparePng`, keeping the export's path where they differ | Recorded as the method in backlog B1 |
| Note | JetBrains Mono's Latin file differs from the export's (40,404 against 31,432 bytes) | Checked in the 2.3 diff (ADR 0012) |

Nothing else differs: shadows, glass, every image swap, the type styles with tracking, the colour mixes, the durations and loops, and the reduced-motion values match by hand. The image ground reproduces `.cs-on-image` in full, and solid surfaces and reduced transparency undo every swap.
