---
name: visual-qa
description: Capturing CellScribe screens with Playwright at the test widths, comparing the designed screens with the reference pixel by pixel, running accessibility checks and writing the review. Use after a screen or kit component is built, or when a visual regression is suspected.
---

# Visual QA

Evidence goes in `docs/implementation/reviews/<batch>/`: captures, diff results and the review table.

## 1. Capture

For every screen in the batch, in Midnight and in Daylight:

| Width | Name |
| --- | --- |
| 1920 | wide (P156) |
| 1440 | desktop |
| 1280 | desktop, narrow |
| 1024 | laptop (icon rail) |
| 768 | tablet (menu sheet) |
| 390 | phone (bottom bar) |

Capture every state in the spec through the scenario switcher. For stable captures use the same settings as the reference:

- device scale factor 1;
- animations disabled and the caret hidden;
- wait for `document.fonts.ready` and for the network to be idle;
- set the viewport height to the page height, then take a plain screenshot (no stitched full-page capture).

`scripts/reference/capture-screenshots.mjs` and `scripts/reference/lib/page-tools.mjs` show the pattern.

## 2. Pixel-diff for the six designed screens

A1, D1, E6, D4, E7 and F5 must match `reference/screenshots/<board>--<theme>[--<state>].png` at 1440 px in both themes.

1. Capture the built screen in the same theme and state, as 11-test-plan §1.4 sets it (approved, P119): release V1 with `field` and `manager_pages` off, so the rail matches; on E7, `change_proposals` on, so its V2 rows show; the fixture clock held at 18 Nov 2026 08:40; the Demo data badge's box masked and the toolbar hidden. Capture inside the one pinned Playwright container (P116).
2. Compare with `comparePng` from `scripts/reference/lib/pixels.mjs`. It returns the count of differing pixels and the box that holds them.
3. Record the share of differing pixels and name the element inside the box.
4. Two renders of the same page can differ by about 0.01 % of pixels. The allowed tolerance is in `docs/implementation/11-test-plan.md`; anything above it is a failure.
5. Compare against backlog B3's reference set: the boards without their "V1" and "V2" tags, with the corrections of P58, P69 and P100. Until that set exists, list the tagged and corrected areas as expected differences instead of failing them.

Kit components are compared the same way against their foundation board, section by section.

## 3. Checks beyond pixels

- Computed colours, radii, spacing, type sizes and durations are token values (`docs/design/tokens.json`).
- Layout matches `docs/design/patterns.md`: rail 240, top bar 64, content up to 1180, or 1520 from 1600 (P156).
- Glass appears on the image ground only; Daylight is solid; no more than two stacked blurred layers.
- Long values truncate with a tooltip. Tables keep a sticky header.
- Reduced motion and reduced transparency each give a working, readable screen.

## 4. Accessibility

- Run @axe-core/playwright on every screen and state: no serious or critical violations.
- Walk the page with the keyboard: order, visible focus ring, no trap, Escape closes overlays.
- Check labels, roles and live regions for progress and toasts.
- Contrast: 4.5:1 for text, 3:1 for interface parts and chart marks, in both themes.

## 5. The review

One table per batch:

| Screen | Check | Result | Evidence | Fix needed |
| --- | --- | --- | --- | --- |

End with the verdict and the count of open failures. A failure is fixed in the code, never by changing the reference or loosening a check.
