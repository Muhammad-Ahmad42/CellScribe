---
name: reference-design
description: How to read the CellScribe design export and stay faithful to it. Use when building or reviewing any UI, when a colour, size, class or layout value is needed, or when a built screen must be compared with the reference.
---

# Reading the design reference

The export in `reference/design/` (theme "Midnight glass") is the source of truth for look and feel. It overrides any earlier palette or token list. Never read it whole and never edit anything under `reference/`.

## Where to look

| Need | File |
| --- | --- |
| A token value in either theme | `docs/design/tokens.json` |
| A component's classes, variants, sizes, states | `docs/design/components.md` |
| A screen's grid, widths, paddings, type | `docs/design/patterns.md` and `reference/extracted/measurements.json` |
| The exact CSS of a class | `reference/extracted/cs-foundation.css` |
| The exact markup of a board or a state | `reference/extracted/boards/<board>[--<state>].html` |
| What it looks like | `reference/screenshots/<board>--<midnight or daylight>[--<state>].png` |
| Values the export writes without a token | `docs/design/literal-values.md` |

To regenerate any of these, run the scripts listed in `docs/design/README.md`.

## Class to component

Every `cs-` class maps to one kit component under `apps/web/src/components/`; the table is in `docs/design/components.md`. Port each class to Tailwind utilities on its component (ADR 0008): the same properties, through the same tokens, with logical utilities in place of left and right. The `is-hover`, `is-focus` and `is-pressed` classes on the boards are demo states; in the product they are `hover:`, `focus-visible:` and `active:` variants.

## Fidelity rules

- Use the exact token values. Add no colour, radius, shadow, font size, spacing value or duration without the user's approval.
- The six designed screens (A1, D1, E6, D4, E7, F5) must match their screenshots at 1440 px in both themes.
- Status is always an icon plus a word: critical red, warning amber, healthy green. Brand green never stands in for a status.
- "V1" and "V2" tags and the background switch in the export are design notes. Releases are feature flags; the switch is the user's theme setting.
- Fonts are self-hosted; the product must work without internet.
- Midnight sits on the background image with glass panels (`.cs-on-image`). Daylight is solid white.

## Screens that were not designed

Compose them from the kit, following the closest designed pattern:

| Kind of screen | Model |
| --- | --- |
| Lists and queues | E7 Approvals |
| Detail and evidence pages | D4 Issue analysis |
| Result summaries | E6 Analysis results |
| Review and compose pages | F5 Reply review |
| Dashboards | D1 Home |
| Forms and settings | the Inputs and Cards boards |
| Sign-in and setup | A1 Sign in |
| Overlays | the Dialogs and Navigation boards |

If a screen needs a component the kit lacks, propose it first: name, purpose, variants, and the board it extends. It joins the kit gallery before any screen uses it.

## Comparing a built screen with the reference

1. Capture the built screen at 1440 px in the same theme and state as the reference screenshot.
2. Compare with `comparePng` from `scripts/reference/lib/pixels.mjs`; it returns the count of differing pixels and the box that contains them.
3. Report the share of differing pixels and what sits inside the box. Two renders of the same page can differ by about 0.01 % of pixels, so a tiny scattered difference is noise; the allowed tolerance is in the test plan.
4. A real difference is fixed in the code, never by changing the reference.
