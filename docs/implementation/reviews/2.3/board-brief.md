# Batch 2.3 · the brief for gallery board builders

Read `docs/implementation/reviews/2.3/kit-brief.md` first; everything in it applies. This brief adds how a foundation board is redrawn in the gallery and proven against its screenshots. The Type board (`apps/web/src/dev/gallery/boards/type.tsx` and `src/dev/gallery/type/`) is the worked example: it passes both themes within 0.1 %. Copy its patterns.

## What you have

- **The board:** the export's markup is `reference/extracted/boards/<slug>.html`, and its captures are `reference/screenshots/<slug>--midnight.png` and `--daylight.png`.
  - Read the markup with Python (`open(...).read()`). The settings refuse `sed`, `awk` and editors on `reference/`, even for reading.
  - The board's inline `style` attributes carry its layout values.
- **The frame:** `DocFrame` (padding, gap, eyebrow, title, lead) and `DocSection` (an h2 then the content, 16 apart) are in `src/dev/gallery/`. `doc-styles.ts` holds the classes of doc-h3, doc-note, doc-spec, doc-rule, doc-stage and doc-swatch.
- **Your files:**
  - the board's stub, `src/dev/gallery/boards/<slug>.tsx` (already wired into the route);
  - its message file, `apps/web/messages/en/gallery/<slug>.json` (keep `eyebrow`, `title` and `lead`);
  - its gallery tokens, `packages/tokens/src/gallery/<slug>.json` (create it).

## How to redraw it

1. **Compose from the kit.** Use the kit's components exactly as a screen would; never restyle a kit part inside the board. The only board-made markup is the board's own layout and its doc text.
2. **Layout values become gallery tokens.** Each value in the board's inline styles becomes a gallery token, named `--doc-<slug>-<meaning>`; Type's are `--doc-type-col-style` and `--doc-type-row-block`. Use it as `p-(--doc-…)` or `grid-cols-[var(--doc-…)_minmax(0,1fr)]`. Rebuild the tokens after each change: `cd packages/tokens && pnpm run build`.
   - A value that equals a spacing step (4, 8, 12, 16, 24, 32, 48) uses the step (`gap-4`).
   - A type style that equals a text token uses the token.
3. **Copy goes in the message file.** Inline marks use next-intl's rich text (`t.rich(key, { muted: (chunks) => <span …>{chunks}</span> })`), as Type does. A forced line break is `<br></br>` in the message, rendered by a `br` tag.
4. **Pinned states:** pass `data-demo="hover"`, `"focus"` or `"pressed"` to the kit part. The `disabled` attribute and `aria-*` attributes are real.
5. **Line heights.** The export often sets only a font size on an inline span, which keeps the parent's line height. Use the size-only form, `text-(length:--text-meta)`, not `text-meta`, which also sets a line height and moves the row. This was Type's largest difference.
6. **Files:** split the board into section components under `src/dev/gallery/<slug>/`, each under 150 lines.

## How to prove it

From `apps/web`, with your own build folder and port. Pick a port from 3410 to 3490 by board order: colour 3410, type 3420, spacing 3430, glass 3440, buttons 3450, inputs 3460, cards 3470, tables 3480, dialogs 3490, navigation 3500.

1. Build: `CELLSCRIBE_DIST_DIR=.next-agents/<slug> NEXT_TELEMETRY_DISABLED=1 node node_modules/next/dist/bin/next build`.
2. Start, as a background command: `CELLSCRIBE_DIST_DIR=.next-agents/<slug> node node_modules/next/dist/bin/next start --port <port>`.
3. Capture: `node ../../scripts/reference/capture-gallery.mjs <slug> --origin=http://localhost:<port>`.
   - It prints the share of differing pixels per theme.
   - It writes the captures to `docs/implementation/reviews/2.3/gallery/<slug>--<theme>.png` and red-marked diffs to `.../gallery/diff/`.
   - To compare a region closely, crop both images with Python's PIL into a file in the scratch folder your task names, and read it.
4. Iterate until both themes are at 0.1 % or less. Rebuild after each code change; the server serves the build it started with, so restart it too.
5. Stop your server when done: find its process by its port and kill that process only.

## Reporting

In your final report (under 500 words), give:

- **Results:** the files you wrote, and the final share for each theme.
- **What remains:** each difference you could not close, with its place and cause.
- **Kit changes:** each kit part that needs a change for the board to match. Name the property and the export's rule; do not edit kit parts you were not given.
- **Missing values:** each value with no token.
- **Decisions:** each one you need.
