# ADR 0013 · The kit and its gallery (batch 2.3)

- **Status:** accepted by the user on 21 Nov 2026, with the batch 2.3 report and P138 to P143 as recommended (02c §6).
- **Scope:** the kit of 05 §10 and §10.1, the gallery that redraws the ten foundation boards, and what both rest on [10 §3, batch 2.3]. The user approved the installs, the capture browser, the gallery's place and one report at the end on 21 Nov 2026.
- **Checked against current documentation** (Context7, 21 Nov 2026): next-intl 4 (`getRequestConfig`, `createNextIntlPlugin`, `getTranslations`); Tailwind CSS 4 (`@custom-variant` with `@slot`, functional `@utility` with `--value()`); tailwind-variants 4 and tailwind-merge 3 (read from their type declarations).

## Decisions

1. **The styling helpers** (06 §2.1) live in `lib/styling/variants.ts`:
   - `tv` is tailwind-variants with a merge built by `extendTailwindMerge` from the token names, which the token package now exports as `tokens.classNames`.
   - Without them, tailwind-merge cannot tell `text-label` (a size) from `text-text-muted` (a colour) and drops one. A test covers ten merges.
2. **Pinned states for the gallery.**
   - `hover:`, `active:` and `focus-visible:` are redefined in the Tailwind entry to also match `data-demo="hover"`, `"pressed"` and `"focus"`.
   - The gallery pins a state without demo code in components; the export's `is-hover`, `is-pressed` and `is-focus` map to them as 05 §10 says.
   - Product code never sets `data-demo`.
3. **Icons.**
   - `components/ui/icons/` holds the 58 board icons under names read from their shapes. The 21 that lucide-react draws exactly use lucide (05 §9); the other 37 keep the export's own shapes, as backlog B1's method requires.
   - One `Icon` component draws them all at the board's stroke (1.75) and the four sizes.
   - Path data has a space before each command letter, so the rule check does not read `12s3` as a duration; the shapes are unchanged.
4. **Copy.**
   - next-intl reads every file under `apps/web/messages/<locale>/` into one tree; a file's path is its namespace (`gallery/buttons.json` is `gallery.buttons`). So parallel builders never share a message file.
   - One locale, `en` (06 §12). The rule against literal copy in JSX does not apply to test files.
5. **The gallery** (approved, the gallery question):
   - **Route:** `app/(dev)/gallery/[board]`, one page per foundation board, and `app/(dev)/gallery/additions` for kit parts on no board. The `(dev)` layout answers 404 unless the build set `NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=mock`, or `next dev` runs with nothing set (`DEV_PAGES_OPEN` in `config/data-source.ts`). The gate fails closed after the security review: a production build with the setting missing or misspelt hides the gallery, so the e2e and capture builds set it.
   - **Code:** the boards' code lives in `src/dev/gallery/`, which only that route may import. Their layout values are gallery tokens (`--doc-*`, DS7), one file per board in `packages/tokens/src/gallery/`, emitted into `generated/gallery.css`, outside the Tailwind theme.
   - **Ground:** no board sits on the image ground. The proxy therefore marks gallery requests (`x-cellscribe-ground: none`, always set by the proxy itself), and the root layout leaves out `data-ground` and the ground image for them.
6. **The visual diff** (approved, the capture browser):
   - `scripts/reference/capture-gallery.mjs` captures each board in both themes with the Playwright build that made the reference screenshots (1.64.1, Chromium 1248), at the board's own size and a device scale of 1.
   - It compares the capture with `comparePng` and writes the capture, a diff image (red where a pixel differs) and the results to `reviews/2.3/gallery/`. The tolerance is 0.1 % (P13).
   - P116's pinned container re-renders both sides once Docker works. A trial run showed the board head identical to the pixel.
7. **Parallel builds.**
   - `CELLSCRIBE_DIST_DIR` sets Next's build folder, so builders can run their own servers under `apps/web/.next-agents/`, which Git and the rule checks ignore.
   - Next's development indicator is off, since it would show in captures.
8. **Recipes.** `grid-fit-<name>` reads a `--container-*-grid` token; `focus-ring`, `glass` and `panel-backdrop` are from batch 2.2; the figure recipes join with FigureLink. `glass` now sets the border's width, style and colour separately, so a caller can drop one edge.
9. **Words in client parts.** next-intl is read only in server components (`getTranslations`). A client part, such as a board section with handlers, takes its words as props from a server parent. There is no `NextIntlClientProvider`, so no message tree is sent to the browser.
10. **Runtime style elements and the nonce.** Radix's scroll lock adds a `<style>` element at run time, which the policy's `style-src` nonce would block. `lib/security/style-nonce.tsx` copies the request's nonce into `globalThis.__webpack_nonce__` on the client, where Radix's `get-nonce` reads it. A production browser test opens a dialog and finds no violation.
11. **A subtree in the other theme.** The Glass board shows Daylight stages inside the Midnight board. The token generator has no nested `[data-theme]` scope, so the board redeclares the roles it uses on the stage (`dev/gallery/glass/theme-scopes.ts`). Text colour must be set on the scope itself (`doc.stage` has `text-text`): `color` is inherited as a computed value from the body, so redeclaring `--color-text` below it changes nothing. The export has this fault (P138).
12. **Kit parts beyond 05's list** (approved as P140; the boards needed them):
    - `data-viz/chart-geometry.ts`, `chart-table.tsx` and `chart-legend.tsx`: the scales, the table view and the legend that Sparkline, TrendChart and Heatmap share;
    - `overlays/menu-choice-item.tsx`: a labelled `group` of `menuitemradio` items drawn as the SegmentedControl, for the theme choice in the user menu (Glass board). Plain buttons inside a `menu` break its required children;
    - helpers that are not components: `overlays/use-open-state.ts`, `overlay-motion.ts`, `inverse-action.ts`, `use-search-menu.ts`, `overlay-test-kit.tsx` (tests only), `ui/icons/*`.
13. **The SegmentedControl's chosen look** is a variant (`chosen`), not `aria-pressed:` utilities, so the same look serves `aria-pressed` buttons in the control and `aria-checked` items in a menu.
14. **Tables that the export clips** take `scroll={false}`; scrolling tables are focusable regions with a name (`role="region"`, `tabIndex={0}`).

15. **The proxy runs on every page request.** The batch 2.1 matcher skipped requests carrying `next-router-prefetch`, so a client could send that header with its own `x-nonce` and get a full page without a policy (security review 2.3, finding 1). The exemption is gone; a browser test sends a forged prefetch and gets the proxy's nonce and policy.
16. **The message loader takes only listed locales** (`LOCALES` in `i18n/messages.ts`), so a locale can never steer the files it reads.
17. **The parts 05 names that no board draws** are built from their specs: NoPermission, PartialData (the data-health strip item), SessionEnding, the full-page EmptyPage, PasswordRules, ChoiceRow, BrandMark, Section and ResponsiveImage. AppShell is batch 2.4's (C1); SafeEmailBody waits for F5 (P131).

18. **Fixes from the design review.**
    - Every kit part spreads its remaining props onto its root and merges a caller's `className`; tests check it for each part.
    - One module, `overlays/menu-panel.ts`, holds the menu panel's classes and the menu item recipe for the Menu, the Popover, the Select and the gallery's drawn menus. It is not a client module, so server parts can call the recipe; a recipe exported from a `"use client"` file cannot be called on the server.
    - The menu switch item draws the Switch's own styles.
    - A menu drawn in place (`Menu inline`, the gallery's `StaticMenu`) is one tab stop: arrow keys, Home and End move between its items, and Enter or Space activates one (`overlays/inline-menu-keys.ts`).
    - The Tooltip takes a logical side (`start`, `end`), and the toast swipe follows the reading direction, through Radix's `Direction`.
    - A Chip's remove button must have a label; LoadingState's label is inside its status region; FigureLink says `aria-expanded="false"` when closed; SessionEnding no longer claims `aria-modal`, which its mount in 2.4 provides.
    - The variants 05 names are built: Button `touch`, Input `touch` and `reveal` (show password, with lucide's `eye-off`, inferred), Dropzone drag-over, TimelineStep `stopped`, Card `clickable` (P42), the TrendChart's period switch, and the Checkbox's target token.
    - The rule check now reads a pixel size or a duration after an underscore inside an arbitrary value (`_1px`), which it had missed.
19. **Kit forms the specs leave open** (inferred):
    - `EmptyPage` is its own part: EmptyState draws it when given an icon, and NoPermission reuses it.
    - `PartialData` is the data-health strip item of 05 §11; D1 and D4 also draw partial data as a warning Banner with a bold lead-in, which they compose from `Banner`.
    - The TrendChart's period switch is optional; D4 puts it in the card head, so D4 can pass a SegmentedControl there instead.

## Findings while matching the boards

- **Chromium drops LCD antialiasing inside a scrolling element.** Text in an `overflow: auto` box is drawn in greyscale, so a table frame that scrolls differs from the export's clipped one on every glyph. The Colour board went from 0.34 % to 0.006 % with `scroll={false}`.
- **Inline spans keep the parent's line height.** The export often sets only a font size on a span. The kit's `text-meta` also sets a line height and moves the row; the size-only form `text-(length:--text-meta)` matches.
- **An Arabic sample with Latin spaces.** The Type board's Arabic line takes its spaces from a Latin face; the gallery adds a Latin-only subset font after Noto Sans Arabic (`dev/gallery/type/arabic-sample-font.ts`).
- **The export keeps the browser's button padding.** Its stylesheet never resets a button's inline padding (6 px), so in a button narrower than that padding plus its icon (the 20 px chip remove, the 24 px small icon button) the icon sits 3 px toward the end. The kit centres it; the boards differ there by a few pixels, inside the tolerance.
- **The export's laptop rail overflows its stage** by about 2 px, so Chromium shrinks each of its items by a fraction of a pixel. The kit's rail lets only the logo shrink, which lifts the icons by 1.75 px on that stage; a full-height rail does not shrink.
- **The export's own faults** (P138, P139, report §4): a Daylight stage in the Midnight Glass board inherits Midnight's pale text (1.13:1); the Critical pill on a selected Midnight table row reaches 4.31:1.

## Consequences

- The kit is built in two phases: components by family in parallel, then the boards composed and tuned against their screenshots.
- Every foundation board is redrawn from kit parts and gallery tokens, and its capture is compared with the export's in both themes on each change.
- The gallery route carries all ten boards, so it loads 280 KB of JavaScript (gzip). It is development-only and answers 404 in a live build; product routes keep the 200 KB budget (`/` loads 181 KB).
- Tailwind scans `src/dev/`, so the product stylesheet also carries the gallery's classes. `/` now loads 20 KB of CSS (gzip), against 7 KB in batch 2.2. Compiled without `src/dev/`, the stylesheet is 14.2 KB instead of 19.0 KB (gzip), so the gallery adds about 5 KB (backlog).
