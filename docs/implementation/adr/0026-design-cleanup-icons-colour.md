# ADR 0026 · Design cleanup: Phosphor icons, a neutral colour base, fainter decoration

- **Status:** accepted. The four choices were made by the user on 7 Dec 2026, and the details below were accepted with "next" on 8 Dec 2026.
- **Amends:** ADR 0023 (the redesign of Midnight) and 05 §9 (icons).
- **Versions:** `@phosphor-icons/core` 2.1.1 (MIT, no dependencies), exact, a development dependency of `apps/web`. `lucide-react` is removed.

## Decisions

1. **The globe, rail lines and card edges stay, fainter.** The globe is at 32 % (`--globe-fade`), the rail lines at 30 % (`--rail-waves-fade`).
2. **Icons are Phosphor.** Navigation is duotone, states are filled, small controls are bold, everything else regular. Three marks stay the app's own: the logo, the Minor dot and "not enough data".
3. **The registry files are generated.** `scripts/icons/glyph-map.mjs` names each icon; `node scripts/icons/generate-glyphs.mjs` writes the paths, so a page carries only the icons it uses and no icon library ships.
4. **A neutral base.** Surfaces, borders and secondary text are cool greys in both themes. Green marks the main action and healthy states; blue marks links, focus, selection tints and chart lines; red and amber mark problems only.
5. **Reject is red everywhere** (`danger-quiet`).
6. **Extras removed,** each listed in `reviews/design-cleanup/report.md`.

## Readability over layout (second pass, 8 Dec 2026)

Where a table could not show what it is for at 1440 or 1280, the table wins. This amends the layout lines of the specs named.

| Screen | Now |
| --- | --- |
| D1 Home, H1 Manager overview | Under 1600 the side card sits below Top issues, so Severity shows. H1's five health cards share one row from 1280 |
| D9 Changes, processing queue | Under 1600 the side card sits below the list |
| D8 Capacity forecast | The row trend line shows from 1600; the chart beside the list stays |
| D10 Change verification | Under 1600 the sample counts sit under the test, not in their own column |
| F2 Emails | The Files column shows from 1600 |
| D7, D9, D10, F2, F6, J14, J15, J21 | Long names and details wrap to two lines or more instead of being cut off |
| Trend charts | A chart narrower than 480 (`trend.scaleFrom`) draws at its own width, so its labels keep their size |

## Shared parts and heights (third pass, 8 Dec 2026)

- A table with a sticky header scrolls within `--spacing-list-view` from tablet width up; long card lists use the kit's `ScrollList`. The scroller is `relative`, so hidden labels cannot stretch the page.
- The settings menu column is sticky, with its own scroll (`--spacing-side-view`).
- A segmented control is as high as a dropdown (`--spacing-seg-item` 34).
- The widest table minimum (`--container-issues-table`) is 960, not 1000, so list pages fit at 1280.
- Text-like buttons use `TextButton`, row checkboxes use `SelectBox`. A secondary action beside "Edit" or "Test" is secondary, not tertiary.

## Fitting 1280, and row buttons under "View only" (fourth pass, 8 Dec 2026)

- Table cells stay on one line by default; a column that would push its table sideways opts into wrapping. Nothing scrolls sideways at 1280.
- A column is hidden by the table's own width, not the window's: D2's "14 days" trend goes under `--container-trend-column` (1040), where the likely cause also stacks.
- A stat card's figure follows its label.
- Under a "View only" line, rows leave out the buttons the role may not use (`HideWithheld` around the list). Page-level controls stay greyed with their reason. This ranks above the screen specs and 06 §8 for those rows only.

## Skills added

- `.claude/skills/frontend-design`: Anthropic's skill, copied from the local plugin cache, one sentence reworded for the copy check.
- `.claude/skills/design-cleanup`: guidance files from `pbakaus/impeccable` 4.13.1 (Apache 2.0). Its launcher (which downloads a program), scripts and hooks are not installed.
