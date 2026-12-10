# Batch 3.3 · design review

Read-only review of the analysis flow on 26 Nov 2026 by the design reviewer, on the lead's mock build (port 3741). It took 226 screenshots at the six widths in both themes, with a runtime token scan and axe. The screenshots are in the session scratchpad (`design-review/shots/`), outside the repository. The reviewer could not write files, so the lead saved its report here. The "Status" lines record what was done.

**Verdict: 5 failures, 9 warnings, 4 notes.**

## Fail

1. **E1, every width and both themes:** the stale scenario showed no banner. The list had no stale or partial shape, no cancelled run and one page only, so the stale banner, the Cancelled pill and "Show more runs" could not be reached (E1 §6, §8). Status: fixed by the lead. The list now has stale and partial shapes and 62 runs over two pages, one of them cancelled (`mocks/run-list-seed.ts`).
2. **D7 at 768:** the page scrolled 6 px sideways because the family segments did not wrap. Status: fix run W36.
3. **D7 at 1024 and 768:** the stacked "Fired today / Last 90 days / Last fired" cell put three lines in a 60 px row, and the last row's "—" was clipped. Status: fix run W36.
4. **E1, E4 and E5 at 390:** the header's primary action was 126, 120 and 131 px of 358, where §10 asks for full width, as E6 does. Status: fix run W36.
5. **E1 at 390 in Midnight with O11 open:** three blurred layers stacked (the O11 panel, the run card and the table frame). The same card-in-frame nesting was in E1's error state and E4's cells empty and error states. Status: fix run W36.

## Warn

- E1's phone cards showed a missing figure as "data health — · —" with no reason, and a partial run lost its warning icon. Status: W36.
- DayFilter had no gallery entry, and the gallery's Filters card hand-built the same control. Status: W36.
- DayFilter's "Next day" used native `disabled`, so it could not take focus or give a reason (E1 §7). Status: W36.
- The new icons `circleSlashGlyph`, `historyGlyph` and `circleStopGlyph` were not in `docs/design/icons.md`. Status: added by the lead.
- D7 at 1440: rule names were cut to about 10 characters while "KPIs it reads" took about 440 px. Status: W36.
- E5 copy: the first two steps read "Done · 06:12" with no duration, plus a line "Loaded 18 Nov · 06:12". The failed banner adds "Start a new analysis", which the spec's copy lacks. Status: open, in the report as a choice.
- E3 showed small files as "0.0 MB", and "Clear finished" showed when the only finished row was a "Wrong type" file. Status: W36.
- E6 at 768 in Daylight was 24 px too wide, with or without O8 or O9 open; Midnight was fine. This is outside the batch's screens. Status: W36.

## Note

- Overlays in Daylight are 86 % white with blur: the kit's glass utility, as the export has it.
- O11's head is aligned to the top where the spec says centred.
- Dropzone's `inputLabel` sits on an `aria-hidden` input, so screen readers never read it.
- O8's check form is not offered on E6 at 390, by design (E6 §10).

## Checked and clean

- **Rule checks:** 448 batch files, 0 problems.
- **Runtime token scan, both themes:** every colour, font size, radius and duration is a token.
- **Axe:** no serious or critical issue in any capture.
- **Blur:** at most two layers apart from failure 5. Reduced transparency gives none, and reduced motion renders every screen.
- **Focus and keyboard:** every tab stop shows the focus ring, and keyboard order follows E1 §12 and O9 §12.
- **Layout:**
  - Main is 1,180 px wide at 1440 and 1,520 at 1920, with side padding of 28, 24 and 16.
  - Breadcrumb and title sit as on E6 and D4.
  - At 390, E2's primary sits above Cancel, and O9 and O5 follow their specs.
- **Copy:** the spec strings are present, no forbidden word appears, and all of it is in sentence case.
- **Banners and pills:** the info banner uses the board's tint; the state pills' icons and words match the specs.
