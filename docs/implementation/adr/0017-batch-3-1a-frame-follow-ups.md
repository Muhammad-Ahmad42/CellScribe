# ADR 0017 · The frame's follow-ups (batch 3.1a)

- **Status:** accepted by the user on 25 Nov 2026, with the batch 3.1a report and P171 to P175 as recommended (02c §11; `reviews/3.1a/report.md`).
- **Scope:** P156, P157 (02c §10) and backlog B58. The user said "go" on 24 Nov 2026. No new package, no contract change.

## Decisions

1. **One breakpoint, in CSS.** `--breakpoint-wide` (1600) and `--container-page-wide` (1520). Main takes `wide:max-w-page-wide`. The top bar keeps spanning its column, with its hairline and glass; from 1600 its inline padding is the larger of 28 and the space main leaves, so its row starts and ends at main's inner edges. No wrapper and no script.
2. **Side columns stop growing at their 1440 width**, by a maximum width per kind of column (383, 368, 396, 381). Flexbox gives the rest to the main column. On D1 and E6, whose side card can be the only one a person may see, the limit applies only beside another card.
3. **D4's chart is drawn at its frame's own width from 1600**, as it already is below 768. Scaled to the frame, its 11 px labels grew to 18 (approved, P173).
4. **The pulse is three SVG layers inside the ground**, with the image's viewBox and `xMidYMin slice`, which is the fit of `background-size: cover` at centre top. The dots' centres were measured from the file. Only opacity changes, at rest it is 0, and the animation lives in the token source, so reduced motion turns it off with the other loops. It renders on the server and adds no script. It runs only inside the app frame: on the sign-in page nothing could stop it (WCAG 2.2.2); in the frame "Solid surfaces" hides it.
5. **The pulse is a short wave, not a constant loop** (P172). Every changed frame makes Chrome blur the glass panels again, whatever the size of the change. Measured at 1920 × 1080 on D1, as a share of one core in the graphics process: still 9 %; a 6 s loop at 60 frames a second 104 % and at 8 a second 79 % without a graphics card; the wave as built 25 % without one and 12 % with this laptop's. The main thread spends about 1 ms a second. The peak is 17.5 %: at 35 % it took text drawn on the image below 4.5:1 (design review).
6. **A cut name's tooltip** is the kit Tooltip with a controlled opening that measures the text when it is asked to open (`useCutText`), so a name that fits shows none. The frame uses the deferred form (P147), the menus the plain one. It opens on hover and on a focus the person moved, not on a focus code set. Where it repeats the control's own name it adds no description (Radix joins descriptions, so the kit drops it before the trigger's child). The kit Tooltip now wraps inside the viewport. Escape in a menu closes the menu and its tooltip at once, since the tooltip stands beside it; in the phone sheet, where the tooltip covers the row above, Escape takes the tooltip first (WCAG 1.4.13).
7. **A control is never replaced in the middle of its own press.** The deferred tooltip replaces its trigger when its code arrives. On the icon rail that lost the first mouse press when the pointer had not moved before it; found while building, present since 2.4. `lib/motion/press` holds the change until every pointer, Enter and Space is let go and the click has been delivered, and lets go itself where no end is ever seen (the window loses focus, a context menu, a pointer moving with no button). A focus it restores opens no tooltip by itself, and a tooltip opens only where focus is when its code has arrived (`useFocusThroughSwap`); before, one that focus had left could stay open.
8. **1920 joins the test widths** everywhere: the browser tests, the working rules, the skills and agents, and a "Wide" row in section 10 of all 93 web specs. The tests' titles now say "the test widths".
9. **The `longNames` and `manyLongNames` session variants** let the scenario switcher show cut names in every form of O1.
10. **E7's card actions share one width from 1600** (307), so "Why it waits" starts at one place (P173).

## Approved with the report, 25 Nov 2026

- **P171, P174:** running text keeps its 1440 width from 1600, and text drawn on the image is protected from its dots; both in batch 3.2, with P161.
- **P172, P173:** the pulse and the wide layout's values stay as built.
- **P175:** the signed-out script gate takes P169's limits: 360 KB for the routes in `scripts/checks/data-routes.json`, 300 for the others. A batch that builds a screen with data adds its route there. Applied.

## Consequences

- A later page with two columns gives its side column a `wide:max-w-…` width, and `wide:not-only:` when the column can stand alone.
- Anything that moves behind glass is measured without a graphics card first.
