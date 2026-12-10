# ADR 0023 · The CellScribe redesign and the network globe (step 3.6a)

- **Status:** accepted on 27 Nov 2026 ("Approve all"). The direction is the user's instruction of 27 Nov 2026 (P243); the way it is built, P244 to P249, was approved as recommended the same day.
- **Scope:** Midnight's tokens, the frame (rail, top bar), the kit parts every screen shares, D1 Home, and the ground behind every page. Daylight's values, routes, data, permissions and the API are unchanged.
- **Sources:** `docs/design/redesign/home-reference.webp` (the target) and `globe-look.webp` (the globe's look, not shipped). Summary in `docs/design/redesign/README.md`.

## Decisions

1. **The reference wins for Midnight's look.** For appearance it ranks above the export in `reference/`; the specs still own layout, content and behaviour. `docs/design/tokens.json` records the revised Midnight values, so the token tests check them; Daylight keeps the export's.
2. **The user's palette is used as given,** not the reference's sampled pixels, which run slightly blue (`#020D11` against `#03100E`). Secondary text is `#C1D0CA`, as the reference's meta lines measure; `#91A69D` becomes `text-subtle`.
3. **The type scale follows the reference's measured cap heights,** within or just above the user's table: card heading 17, KPI figure 30, Home greeting 28 (the user's table says 20 to 24; the reference measures 28 to 30, and the reference is the stated source of truth). Every other page title is 24.
4. **The globe turns on one canvas; everything else moves in CSS and SVG** (P244). A true turn of 17,000 dots cannot be done with CSS transforms without thousands of layers. The canvas draws at most 30 frames a second, only while visible, from a model built once; the links' signals and hubs' pulses are drawn in the same pass because they turn with it. The halo, orbits, orbit signals, mesh pulses, particles and the rail's ribbon are CSS and SVG animations on token durations, which reduced motion switches off through the token file.
5. **Cards stop blurring the ground** (`--panel-backdrop: none` on the image ground) and are 94 % opaque instead. A blur over an animated layer is re-rendered every frame; the reference's cards read as near-solid anyway.
6. **Colour keeps its meaning.** The KPI card's start edge shows the KPI's own severity (none: emerald, Critical, Major, Minor), not the reference's decorative colours. The reference's change badges (+0.3 %, -1.2 %) are not built: they are not in the data the card receives, and a fall in call drops is good, so a badge needs each KPI's direction (P247).
7. **The export's ground image, its 16-dot pulse and the top bar's line are retired.** `ground-pulse.tsx`, `ground-dots.ts`, their tokens and the `ground-image` utility are deleted (P245). `assets/ground-app.jpg` stays only because the dev gallery's Colour board draws it.

## Consequences

- Every screen on the image ground takes the new ground, palette, type, rail and card treatment without being touched. Bespoke parts of other screens (their own heads, charts and cards) are brought over screen by screen (backlog B82).
- The pixel comparisons of the six designed screens against `reference/screenshots-corrected` no longer hold for Midnight; Daylight's still do (B83).
- The ground adds a lazy chunk of under 9 KB gzip (8.2 KB measured on the unminified source of the land outlines and drawing code); the first paint does not wait for it. The JavaScript budget gate has not been re-run yet.
