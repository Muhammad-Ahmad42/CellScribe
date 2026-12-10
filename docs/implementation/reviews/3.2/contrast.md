# Batch 3.2 · contrast on the Midnight ground (P161, P174)

Measured with `scripts/design/ground-contrast.mjs` on the mock build: every visible text of the six designed screens, with E7 view only and F5 sent, at 1920, 1440, 768 and 390 and at several scroll positions, with the dots' pulse held at its peak. Each text's own colour is compared with the worst pixel under and beside its letters, the letters hidden. Pass is 4.5:1.

**Result: 0 texts below 4.5:1.** The count of texts is in the batch report; before the change, the same run found 3.1's drawn cases below and the new ones that came with the 1920 width.

| Where | Before (3.1) | Change |
| --- | --- | --- |
| D1's tinted card: "Open approvals", the waiting times; E6's tinted label | 3.70 to 4.48 | `--color-card-tint` on the image: `rgba(5, 60, 44, 0.82)`, which the image no longer shows through |
| D4's "Critical" header pill | 3.26 to 3.98 | The pill takes its solid ground there (05 §7, Q14) |
| E7's pressed chip "All types" | 3.74 to 4.35 | `--color-chip-active` on the image: `rgba(14, 42, 32, 0.9)` |
| O7's placeholder, in Midnight | 3.93 | The kit's placeholder, `#B2C5BD` on the image (10 : 1). Daylight keeps the drawn grey, 4.6:1 |
| Text on the ground itself: page headers, section titles, tabs, A1's footer and "Invitation only" line | 1.00 where a dot lies under a letter, 3.24 to 4.40 elsewhere | `ground-text`: five soft Night shadows of 1, 2, 3, 6 and 10 px behind the letters |

## What it means for the captures

- The references of `reference/screenshots-corrected/` carry the same changes, as P161 and P174 approve: the colours above, and the shadow on the texts the boards draw on the ground.
- **The shadow rounds differently in the two drawings.** The app's ground is a fixed layer behind the page (P136); the boards paint it on the page's root. A soft shadow blended on the page's own layer and one blended on a layer above the ground differ by up to 10 of 255 levels, over 0.8 to 2.3 % of the pixels, so all 13 Midnight captures failed although nobody can see a difference.
- With the board's ground drawn in a fixed layer too, as P136 already has it, all 26 captures pass at 0.1 % (the highest is 0.067 %), and F5's sent state, recorded as an exception at 0.109 % (P160), passes at 0.018 %. That change to the references is **P177**, for the user; nothing in the app depends on it.
