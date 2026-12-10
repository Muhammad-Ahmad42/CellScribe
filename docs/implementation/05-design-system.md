# Design system

Step 1B · 19 Nov 2026. The look and feel of CellScribe as the Phase 2 builders use it: step 2.2 (tokens, fonts, icons, themes, the ground, motion) and step 2.3 (the kit and its gallery). Every value comes from the design export through `docs/design/` and `reference/extracted/`, so no builder opens the export itself. Tailwind CSS does all the styling (ADR 0008). [05b-component-tokens.md](05b-component-tokens.md) maps every literal value to its token. Anything the export does not draw is marked **proposed**; questions are in section 15.

## 1. Purpose and source of truth

- **Source.** The export "Midnight glass" decides the look (S1, S12). Its extraction: `docs/design/tokens.json` (both themes, 84 tokens each, and three image-ground overrides) with `components.md`, `patterns.md` and `literal-values.md` beside it; the stylesheet `reference/extracted/cs-foundation.css` (397 lines); 23 clean boards in `reference/extracted/boards/` (six screens, seven states, ten foundation boards); 46 captures at 1440 px in `reference/screenshots/`. Where the reference disagrees with itself, this spec follows what the six designed screens render, since they must match their captures; each case is in section 15.
- **Themes and ground.** Midnight (`data-theme="dark"`) is the default; Daylight (`data-theme="light"`) is full white. Midnight pages sit on the background image, where cards, tables and the rail become glass panels (S1, S12). The export's background switch is the theme setting, and its release tags are flags (S3).
- **No new value** (master prompt 3; P7). No colour, radius, shadow, font size, spacing value or duration is added. Every value the export writes without a token gets a named theme variable with the same value, never rounded. One name per meaning: a value used for two meanings gets two names. A value that already has a token uses it (8 px is `--spacing-2`, the export's `--space-2`).
- **Styling rules** (ADR 0008; rule 6.5). All styling is Tailwind utilities in `className`: no CSS Modules and no component CSS. Plain CSS lives only in `apps/web/src/styles/`: the Tailwind entry, the token theme for both themes and the image ground, and the recipes in 2.4. Utilities are logical only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`). No `!important` and no Tailwind important modifier. No inline style except computed chart geometry under `components/data-viz/`. `scripts/checks/` blocks a pixel size, colour or duration in any class string, and the physical utilities; only the token files (`styles/tokens.*`, `theme.*`, `motion.*`) hold literals.

## 2. Token layers and the Tailwind theme

### 2.1 Layers

| Layer | Holds | Names | Varies with |
| --- | --- | --- | --- |
| Primitives | The palette and the scales: space, radius, duration, blur, families, weights, tracking, and the Type board's eleven styles | The export's names under Tailwind's namespaces (`--color-night`, `--spacing-4`, `--radius-md`, `--blur-panel`, `--font-sans`); `--dur-*` as exported; `--text-*`, `--font-weight-*`, `--tracking-*` for type | nothing |
| Theme | Roles: ground, surfaces, text, borders, primary, danger, navigation, rail, data, glass, status, shadows | `--color-<export name>` (`--color-surface-2`, `--color-critical-soft`), `--shadow-card`, `-raised`, `-overlay`; one addition, `--color-on-danger` | `data-theme` |
| Image ground | The export's three overrides and the swaps that turn surfaces to glass (05b §5) | the names they swap | the ground scope, Midnight only |
| Component | Every value the export writes outside its token blocks | `--<namespace>-<component>[-<part>][-<variant>]`: `--radius-control-sm`, `--spacing-card-inline`, `--color-icon-tile`, `--text-mark`, `--shadow-panel`. Without a namespace, `--<component>-<property>`: `--focus-ring-width`, `--glass-saturation` | the ground, where 05b says so |
| Gallery | Values only the foundation boards use (`doc-*`, board stages) | `--doc-*`, kept outside the Tailwind theme, so no utility | nothing |

- **Names.** Custom properties in kebab-case. Each export token keeps its name in the token source and is emitted once, under its Tailwind namespace: `--space-4` becomes `--spacing-4` (`p-4`), `--surface-1` becomes `--color-surface-1` (`bg-surface-1`); radius, shadow, blur and font names already match. Inside a namespace the namespace stands for the property, so a component token reads `--radius-control-lg`, not `--control-radius-lg`, and utilities read naturally: `px-card-inline`, `gap-stack-tight`, `text-label`.
- **Board aliases.** `--ink`, `--sage`, `--forest`, `--deep-moss`, `--jade` and `--mint-glass` change per theme and serve the board diagrams. The gallery uses them; product code does not.
- **Where the layers live (ADR 0007, F6, settled by P31).** A `packages/tokens` package holds one JSON source: the layers, both themes and the image-ground swaps. It generates the theme file that `apps/web/src/styles/` imports; a TypeScript object for the field app, chart geometry, Motion presets and scripts that need breakpoints; and literal values for the emails, whose Tailwind support (ADR 0008) needs them because mail clients ignore custom properties. The Keycloak sign-in theme (P2) reads the same source. ADR 0007's fallback keeps the source and generator under `apps/web/src/styles/tokens/`. Generated files are never edited by hand. The package is added (P31).

### 2.2 The Tailwind theme

This is the intent. Every namespace, the way defaults are switched off, `@custom-variant` and `@utility` are confirmed against the Tailwind 4 documentation at step 2.2.

| Tokens | Namespace | Utilities | Notes |
| --- | --- | --- | --- |
| Palette, roles, status, data, glass, component colours | colour | `bg-surface-1`, `text-text-muted`, `border-border-strong`, `fill-accent`, `stroke-grid`, `bg-icon-tile` | Values change with `data-theme` and the ground |
| The spacing scale, named spacings and sizes | spacing | `p-4`, `gap-2`, `px-card-inline`, `-ms-3`, `h-control`, `size-icon` | Only the seven steps and the 05b names exist |
| Page widths, column bases, table minimums | container | `max-w-page`, `basis-detail-main`, `min-w-card-table` | — |
| Radius | radius | `rounded-md`, `rounded-control-sm`, `rounded-full` | `rounded-full` must give 999 px |
| Type styles; families, weights, tracking | text, with line height, weight and tracking; font; font weight; tracking | `text-label`, `text-figure-lg`; `font-sans`, `font-medium`, `tracking-label` | One `text-*` utility sets the whole style |
| Shadows | none (plain variables) | `shadow-(--shadow-card)`, `shadow-(--shadow-panel)`, `shadow-(--shadow-pill-outline)` | Tailwind copies a shadow's value into its utility, so the tokens sit outside its namespace and only the variable form exists (ADR 0012) |
| Blur | blur | inside the glass recipes | 16 and 24 |
| Breakpoints | breakpoint | `tablet:`, `laptop:`, `desktop:`, `wide:` | 768, 1024, 1280; 1600 (P156) |
| Easing | easing | `ease-enter`, `ease-exit` | The CSS keywords `ease-out` and `ease-in`; Tailwind's own curves differ |
| Durations; loops | none known; animation | `duration-(--dur-fast)`; `animate-spinner`, `animate-skeleton` | The default transition becomes 120 ms ease-out; the 0.9 s spin and 1.6 s pulse replace Tailwind's 1 s and 2 s |
| Line widths, underline offsets, saturation, stacking | none | `var()` in recipes; `z-(--z-dialog)` | — |

- **Themes.** Switching stays on `data-theme` (next-themes; Midnight unless the user picks Daylight). The solid-surfaces setting (P43) rides in the same attribute as a suffix (`data-theme="dark-solid"`), read with `|="dark"` and `$="-solid"`, so one stored choice sets both before first paint (ADR 0012). The token file holds Daylight's values on `:root, [data-theme="light"]` and redefines the same custom properties under `[data-theme="dark"]`, with `color-scheme` per theme, as the export does. Utilities read the variables at run time, so colour needs no `dark:` variant, and the export has no other difference between themes.
- **Only tokens.** Tailwind's default palette, every default namespace value and the bare spacing multiplier are switched off, so a class can only produce a token value: `p-5`, `bg-red-500` and `text-sm` produce nothing. Zero, `auto`, `full` and fractions stay (`p-0`, `min-w-0`, `w-full`, `w-3/5`). Utilities that take bare numbers outside the theme (durations, border and outline widths, opacity, z-index, scale) cannot be switched off, so the Tailwind lint rules chosen at step 2.1 (ADR 0008) also refuse their bare numbers and allow only the token forms (**proposed**). An arbitrary value may reference a token (`grid-cols-[var(--spacing-heatmap-label)_repeat(14,minmax(0,1fr))]`) but never holds a literal colour, size or duration.
- **Base.** The export's `.cs` base becomes the base layer: Inter at `text-body` in `--color-text`, antialiased, `border-box` sizing, no heading or paragraph margins, controls inheriting the family. Tailwind's own reset differs where the screens show it: lists lose their bullets (F5's reply list needs `list-disc`), and buttons get the default cursor where the export sets a pointer on every control.

### 2.3 The image ground

The ground scope redefines tokens and nothing else: the export's three overrides (`--color-border`, `--color-surface-2`, `--color-surface-3`) and the component swaps in 05b §5 (the panel's fill, shadow and backdrop; the rail's fill and edge; the tinted card; the top bar; table headers and row hover; the control fill, edge and hover; the dot's ring). Every on-image change in the export is a value swap, so components carry no ground rules and need no ground variant; if one ever needs a different property on the image, a custom variant for the scope is added then. How the scope is set: Q2.

### 2.4 Recipes

Utilities cover the export except these, which become `@utility` recipes that read tokens only (**proposed**):

| Recipe | Reproduces | Reads |
| --- | --- | --- |
| `focus-ring` | The focus outline of every interactive class, used as `focus-visible:focus-ring` | `--focus-ring-width`, `--color-focus-ring`, `--focus-ring-offset` |
| `glass` | `.cs-glass` for overlays | `--color-glass`; `--glass-backdrop` (blur 16, saturation 140 %); `--color-glass-line`; `--shadow-glass` |
| `panel-backdrop` | The backdrop of cards, table frames and the rail: none off the image, blur 24 and saturation 140 % on it | `--panel-backdrop` |
| `grid-fit` | The screens' `repeat(auto-fit, minmax(min(<minimum>, 100%), 1fr))` grids | a `--container-*-grid` token |
| `figure-link`, `figure-note`, `figure-ref` | The three figure underlines: `cs-fig`, `fig`, `fref` | the underline tokens in 05b §7.2 |

## 3. Colour

The token file emits each name below as `--color-<name>` (`--color-surface-1`); shadows keep their names.

### 3.1 Palette (Colour board, identical in both themes)

| Token | Value | Use |
| --- | --- | --- |
| `night` | `#070E0C` | The page ground, under the image; Pearl on it 17.1:1 |
| `graphite` | `#0E1815` | Cards, panels and tables on work pages; Mist on it 8.1:1 |
| `pearl` | `#EAF2EE` | Headings and body text |
| `mist` | `#9DB2A9` | Labels, metadata, icons and axes; 6.7:1 on the lowest surface |
| `emerald` | `#10B981` | Buttons and selection, with the dark label `#052E1F` (5.8:1) |
| `mint` | `#34D399` | The KPI in focus, links and the current area; 9.4:1 on Graphite |
| Glass | `#101E19` | At 86 % for dialogs and menus (`glass`); panels on the image use Graphite at 70 % (`glass-panel`) |

### 3.2 Roles (values from `tokens.json`)

| Role | Tokens | Midnight | Daylight | Use |
| --- | --- | --- | --- | --- |
| Ground | `bg` | Night | `#FFFFFF` | Page ground |
| Surfaces | `surface-1` · `-2` · `-3` | Graphite · `#13201C` · `#1A2A25` | `#FFFFFF` · `#F6F9F8` · `#ECF1EE` | Cards, tables, inputs · headers, hover · pressed, tracks, skeletons |
| Tint | `tint` | `#0E2A20` | `#E6F7EE` | Highlight cards, the info banner, the workspace mark |
| Borders | `border` · `-strong` · `-control` | `#1E2E28` · `#2A3D36` · `#5C7369` | `#E3EAE6` · `#CFD9D4` · `#7A8C84` | Hairlines · outlines · input borders |
| Text | `text` · `-muted` · `-disabled` | Pearl · Mist · `#566A62` | `#0B1712` · `#4E6159` · `#9BAAA3` | Body · labels, meta, axes · disabled |
| Inverse | `inverse` · `on-inverse` | Pearl · Night | `#0B1712` · `#F6F9F8` | Toasts, the bulk bar, tooltips |
| Primary | `primary` · `-hover` · `-pressed` | Emerald · Mint · `#0DAA76` | the same | Buttons, selection |
| Primary soft | `primary-soft` · `-soft-strong` | `rgba(52, 211, 153, 0.12)` · `rgba(52, 211, 153, 0.2)` | `rgba(16, 185, 129, 0.10)` · `rgba(16, 185, 129, 0.18)` | Tertiary hover and press, selected rows, menu hover |
| Primary text | `primary-text` · `on-primary` | Mint · `#052E1F` | `#047857` · `#052E1F` | Links and tertiary labels · the label on primary |
| Glass | `glass` · `glass-panel` · `glass-edge` · `glass-line` | `rgba(16, 30, 25, 0.86)` · `rgba(14, 24, 21, 0.70)` · `rgba(234, 242, 238, 0.10)` · `rgba(52, 211, 153, 0.14)` | `rgba(255, 255, 255, 0.86)` · `rgba(255, 255, 255, 0.86)` · `rgba(255, 255, 255, 0.9)` · `rgba(11, 23, 18, 0.08)` | Overlays · panels on the image · the inset top line · the hairline; blur 16 (`--blur-glass`) and 24 (`--blur-panel`) in both themes |
| Focus | `focus-ring` | `#6EE7B7` | `#047857` | The 2 px ring |
| Danger | `danger` · `-hover` · `-pressed` · `on-danger` | `#B42318` · `#9A1C13` · `#7F1710` · `#FFFFFF` | the same | The destructive button; `on-danger` is the export's literal white |
| Current area | `nav-active` · `on-nav-active` | `rgba(52, 211, 153, 0.16)` · `#6EE7B7` | Graphite · `#6EE7B7` | The navigation pill (a Graphite pill in Daylight) |
| Rail | `rail-bg` · `-border` · `-text` · `-text-strong` · `-hover` · `-count` | `#0A1311` · `#1A2A25` · Mist · Pearl · `rgba(255, 255, 255, 0.04)` · `rgba(255, 255, 255, 0.08)` | `#FFFFFF` · `#E3EAE6` · `#4E6159` · `#0B1712` · `#F2F7F4` · `#ECF1EE` | The rail and its items |
| Scrim | `scrim` | `rgba(0, 0, 0, 0.6)` | `rgba(7, 14, 12, 0.36)` | Under dialogs and sheets |

On the image ground `border` becomes `glass-line`, `surface-2` becomes `rgba(234, 242, 238, 0.05)` and `surface-3` becomes `rgba(234, 242, 238, 0.09)`; the other swaps are in 05b §5.

### 3.3 Status

Severity is Critical, Major, Minor (S11); "warning" stays the name of the amber colour. Every status carries its icon and its word, so it reads without colour. Emerald and Mint never mean good, so brand green never stands in for a status: a passed check uses the status green with its icon (Colour board; master prompt 3), except D4's number check, drawn as the info banner on the brand tint, and F5's gate checks, drawn as neutral pills, where their words carry the meaning [boards d4-issue-analysis, f5-reply-review]. The `primary` pill ("Waiting for you") and the `outline` pill are not statuses (components.md).

| Status | Pill | Colour · soft, Midnight | Colour · soft, Daylight | Icon (Colour board) |
| --- | --- | --- | --- | --- |
| Critical | `critical` | `#F97066` · `rgba(249, 112, 102, 0.14)` | `#B42318` · `#FEF1EF` | Octagon with a mark |
| Major | `warning` | `#F5B041` · `rgba(245, 176, 65, 0.14)` | `#A94A06` · `#FEF5E7` | Triangle with a mark |
| Minor | `neutral` | `#AEB9B1` · `rgba(174, 185, 177, 0.12)` | `#4B5A50` · `#EEF1EC` | Filled dot |
| Passed | `success` | `#47CD89` · `rgba(71, 205, 137, 0.14)` | `#067A50` · `#E9F7EF` | Circle with a check |
| Failed | `critical` | as Critical | as Critical | Circle with a cross |
| Not enough data | `outline` | `text-muted` in a `border-strong` ring | the same | Dashed circle |
| Waiting for approval | `neutral` | as Minor | as Minor | Clock |

### 3.4 Data on charts

| Part | Class | Token | Midnight | Daylight |
| --- | --- | --- | --- | --- |
| KPI line, dots, meters | `s-line`, `s-dot`, `cs-conf-bar`, `cs-progress` | `accent` | Mint | `#059669` |
| Area under the line | `s-area` | `accent-soft` | `rgba(52, 211, 153, 0.20)` | `rgba(16, 185, 129, 0.16)` |
| Comparison, dashed 4 3 | `s-cmp` | `series-2` | `#7C948A` | `#7F918A` |
| Normal band | `s-band` | `band` | `rgba(157, 178, 169, 0.10)` | `rgba(78, 97, 89, 0.10)` |
| Episode | `s-episode` | `episode` | `rgba(249, 112, 102, 0.10)` | `rgba(180, 35, 24, 0.07)` |
| Grid · axis labels | `s-grid` · `s-axis` | `grid` · `text-muted` | `#1A2A25` · Mist | `#EDF2EF` · `#4E6159` |

### 3.5 Contrast (Colour board, computed)

Midnight, then Daylight: text on the ground 17.1:1 and 18.3:1; muted text on the lowest surface 6.7:1 and 5.8:1; the label on a primary button 5.8:1 in both; links on cards 9.4:1 and 5.5:1; muted text on glass, worst case, 5.2:1 and 4.9:1; the data line on cards, where 3:1 is needed, 9.4:1 and 3.8:1. The board gives no figure for status colours on their soft grounds, disabled text or the image at its brightest spot; section 13 covers them.

## 4. Typography

| Family | Token | Weights | Use (Type board) |
| --- | --- | --- | --- |
| Inter | `--font-sans`: `Inter, "Noto Sans Arabic", system-ui, -apple-system, "Segoe UI", sans-serif` | 400, 500, 600 | Every label, heading and figure |
| JetBrains Mono | `--font-mono`: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` | 400, 500 | KPI codes, IDs, file hashes and SQL; cell names such as NR_0412_2 stay in Inter |
| Noto Sans Arabic | second in `--font-sans` | 400, 500, 600 | Arabic beside Inter, right to left, at the same sizes and weights |

- Self-hosted with next/font/local from the Fontsource variable packages (P15, ADR 0012), with the export's unicode ranges: Inter's and JetBrains Mono's Latin and Latin Extended subsets, each as one family, and Noto Sans Arabic's Arabic subset, each loaded only when its characters appear. Noto Sans Arabic leads `--font-sans`, since its range holds only Arabic; Inter keeps its metric fallback, the other two have none. next/font names its own family, so its variable goes first in `--font-sans` and `--font-mono`, followed by the export's fallbacks.
- Weights: `font-normal` 400, `font-medium` 500, `font-semibold` 600 (05b §7.5). No heading is larger than 20 px; only figures and live readings go bigger (Type board).

### 4.1 The scale (Type board)

Each style is a `--text-*` token carrying its line height, weight and tracking.

| Utility | Style | Tracking | Use |
| --- | --- | --- | --- |
| `text-page-title` | 600 20/28 | −0.01em | One per page |
| `text-section-heading` | 600 16/24 | — | Sections inside a page or panel |
| `text-card-heading` | 600 14/20 | — | Cards and panels (`.cs-card-title`) |
| `text-body` | 400 14/20 | — | Default text |
| `text-body-mobile` | 400 16/24 | — | Phones and the field app |
| `text-label` | 500 12/16 | 0.01em on `.cs-label` | Labels, column headers, chips, pills |
| `text-meta` | 400 12/16 | — | Timestamps and counts in Mist; help and error text |
| `text-figure-lg` | 600 24/32, tabular | −0.01em | The one headline value in a card |
| `text-figure` | 500 14/20, tabular | — | Numbers in tables, right-aligned |
| `text-reading` | 600 32/40, tabular | −0.02em | Live readings in the field app |
| `text-code` | mono 400 12/16 | — | Codes and IDs (`.cs-mono`) |

### 4.2 Off the scale

The screens and the stylesheet use 25 more styles, each named in 05b §3. Secondary text at 13/20: `text-secondary` (400; meta lines, banners, confidence, short lists), `text-secondary-strong` (500), `text-secondary-bold` (600), `text-control-sm` (500, the segmented control). Controls: `text-control` (500 14/20; a primary button adds `font-semibold`), `text-control-lg` (500 16/24), `text-sign-in-action` (600 15/24). Marks: `text-mark` (500 11/16; tags, keys, small pills), `text-count` (600 11/20), `text-badge` (600 12/16), `text-bottom-item` (500 11/14). Prose: `text-prose` (400 14/22), `text-prose-figure` (600 14/22), `text-email-subject` (600 15/22). Figures: `text-figure-xl` (600 32/40), `text-head-count` (600 20/28), `text-figure-unit` (500 14/32), `text-ring-score` (600 20/20). Others: `text-dialog-title` (600 16/24), `text-wordmark` (600 17/24), `text-meta-inline` (400 12/20), `text-axis` (400 11/14), `text-heatmap-axis` (400 11/20), `text-source-link` and `-sm` (mono 500 12/16 and 11/16).

### 4.3 Numbers

- Every figure uses tabular numerals (`tabular-nums`, the export's `.cs-num`). In tables figures are right-aligned (`text-end`) and shown against their normal: "51.5% vs 74.5%", the "vs" part in Mist at 400.
- The unit is always shown: 51.5% · 38 Mbps · −98 dBm, with a true minus sign. Inside a headline figure the unit uses `text-figure-unit` in Mist.
- A missing value is a dash with its reason, never 0: "—" with "/0 in the source" in 12 px Mist; in tables the reason shows on hover. Dates are short and times 24-hour, in the workspace's time zone with the zone named: "17 Nov 2026 · 06:12" (master prompt 7).
- Confidence is a word with its percentage and a meter: "High · 82%" (I9; the cut-offs are still to be agreed). A network-wide drop folds into one episode row (Tables board). Long values truncate with a tooltip. Western digits by default. Formatting lives in `lib/`.

## 5. Spacing, radius, elevation and sizes

| Space | Value | Use (Spacing board) | Radius | Value | Use (Spacing board) |
| --- | --- | --- | --- | --- | --- |
| `--spacing-1` | 4 | Icon to label; inside pills | `--radius-sm` | 6 | Inputs, menu items |
| `--spacing-2` | 8 | Between related controls | `--radius-md` | 10 | Buttons, menus |
| `--spacing-3` | 12 | Table cells, inputs, chip rows | `--radius-lg` | 16 | Cards, dialogs, tables |
| `--spacing-4` | 16 | Card padding; page padding on phones | `--radius-full` | 999 | Pills, chips, the current area |
| `--spacing-6` | 24 | Page padding on the web; between sections | | | |
| `--spacing-8` | 32 | Between page regions | | | |
| `--spacing-12` | 48 | Empty states; field-app targets | | | |

- **Off the scale.** The export also writes spacings of 2, 3, 6, 7, 9, 10, 14, 18, 20, 22, 28, 36, 40 and 56 px, four negative pulls, and radii of 2, 3, 4, 5, 7, 8, 9, 12, 14 and 20 px; 05b §1 and §2 name each by meaning. The main families: card padding (18 × 20 on content cards, 16 × 18 on compact cards, 16 × 20 on side cards), page padding (28 inline; 24, or 20 under breadcrumbs, at the top; 40 at the bottom), the region gap 20, stacks (2 between lines of one text block, 6 inside small groups, 10 and 14 inside cards), small controls at radius 8 and large ones at 12.
- **Elevation** (Spacing board): `shadow-(--shadow-card)` for cards and tables, `shadow-(--shadow-raised)` for sticky bars and the selected segment, `shadow-(--shadow-overlay)` for menus, dialogs and toasts; values per theme in `tokens.json`. The export writes more shadows outside its tokens: the glass panel on the image, the secondary button, the switch thumb, the sign-in logo, the outline pill's ring and others (05b §5, §7.1).
- **Sizes.** The export has no size tokens; 05b §6 names all 32 size values. Controls: `h-control-sm` 32 (small buttons and icon buttons, chips), `h-control` 40 (buttons, icon buttons, inputs, selects, tabs), `h-control-lg` 48, `h-control-touch` 44 (A1). Icons: `size-icon-sm` 14, `size-icon` 16, `size-icon-lg` 20, `size-icon-xl` 24, and 12 in the small pill. Rows: `h-table-row` 48, `h-table-row-compact` 32, `h-nav-item` and `h-menu-item` 36. Marks: `h-pill` 24, `h-pill-sm`, `h-tag`, `h-kbd` and `h-nav-count` 20, `size-dot` 8, `h-meter` 6. The Spacing board's fixed sizes: the top bar 56 (`h-topbar`), 64 in the shell (`min-h-topbar-app`, S13); the rail 240 and 64; rows 48 and 32; page padding 24, 16 on phones; dialogs 440, 560 with a preview; the drawer 480.

## 6. Layout and breakpoints

### 6.1 The shell (patterns.md, measured at 1440)

| Part | Rule | Utilities |
| --- | --- | --- |
| Page root | A flex row that wraps, at least the viewport high (`100vh`), on the ground | `flex flex-wrap min-h-screen`; the ground scope |
| Rail | `flex: 1 1 240px`, at most 240 wide, padding 16 × 12, items 2 apart, an end border | `basis-rail max-w-rail py-4 px-3 gap-rail-items` |
| Content column | `flex: 999 1 560px`, min-width 0 | `basis-shell-content min-w-0` |
| Top bar | At least 64 high, padding 12 × 28, a bottom hairline; the workspace button at the start; help, notifications (with a dot) and the 44 px account button at the end | `min-h-topbar-app py-3 px-page-inline` |
| Main | At most 1180 wide, centred; padding 24 × 28 × 40, or 20 at the top under breadcrumbs; regions 20 apart | `max-w-page mx-auto pt-6` (`pt-page-top-crumbs` under breadcrumbs) `px-page-inline pb-page-bottom gap-page-region`; from 1600 at most 1520 (`wide:max-w-page-wide`, approved, P156) |

The rail, top to bottom: the logo row (44 high, 10 below it), then three groups split by dividers (`my-rail-divider mx-3`): Home, Worklist, Network health · Analyses, Approvals with its count, Email agent, Reports, Changes · Ask CellScribe, Knowledge base; Settings sits at the bottom. A role sees only the areas it may use (Navigation board); 06's navigation config owns the list.

### 6.2 Breakpoints (P6; Spacing and Navigation boards)

| Width | Layout | Navigation | Content |
| --- | --- | --- | --- |
| 1600 and up (`wide:`) | Wide (approved, P156) | As desktop; the top bar's row starts and ends at main's inner edges | Main at most 1520. Lists, tables, charts and grids take the room; side columns keep their 1440 width (`max-w-*-side-wide`), or fill the row when they stand alone in it |
| 1280 to 1599 (`desktop:`) | Desktop | Full rail, 240 | Content and the detail panel side by side |
| 1024 to 1279 (`laptop:`) | Laptop | Icon rail, 64; each icon named in a tooltip and to screen readers | The detail opens as a drawer |
| 768 to 1023 (`tablet:`) | Tablet | The rail becomes a glass menu sheet, 240 wide with 44 px rows, closing on choice | Wide tables scroll in their frame |
| Under 768 | Phone | Bottom bar, 64 high; More opens the sheet | Table rows become cards; page padding 16 |

The prototype's 800 px flip (`home-rail`, `rail-push`) is not built. Every screen is checked at 1920, 1440, 1280, 1024, 768 and 390 (master prompt 12; 1920 since P156).

### 6.3 Page patterns (patterns.md)

- **Page header.** Plain (D1, E7): the title, a `text-secondary` Mist line 2 below it, actions at the end, the row 50 high. With breadcrumbs (E6, D4, F5): crumbs, 8 below them the title row; pills and tags sit beside the title with the meta line, 6 below the title. Actions: secondary first, the one primary last.
- **Models.** Dashboard D1: summary cards (grid minimum 300, 188 high), KPI cards (220), table and side card (bases 560 and 300). Result summary E6: stat cards (240), episodes (420), tables in frames. Detail D4: main 600, side 340, figures (180), evidence (280). List E7: main 600, side 300; item text 300, "Why it waits" 240. Review F5: main 600, side 320. Sign-in A1: a card 420 wide, padding 32, gap 22, radius 20, controls 44. Undesigned screens follow the closest model (master prompt 3); 05b §7.3 names every width.
- **Touch targets** (Spacing board): 24 minimum with a mouse (`min-h-target-pointer`), 44 on touch screens (`--spacing-target-touch`), 48 in the field app (`--spacing-target-field`).
- **Page padding.** 28 inline on the designed screens at 1440; the board gives 24 for the web and 16 on phones. Widths in between: Q8.

## 7. Glass and grounds

- **The image ground** (`.cs-on-image`) carries the Midnight app pages and sign-in; the solid ground is Daylight, and Midnight when the user prefers reduced transparency (6.11). The page root takes `bg-night` and the background image (279 KB) at cover, centre top, no repeat. Cards, table frames and the rail become glass panels: `glass-panel` fill, `panel-backdrop` (blur 24, saturation 140 %), the `glass-line` hairline and `shadow-(--shadow-panel)`; the rail keeps only its end border and no shadow. Every card variant becomes a panel, as the export's specificity makes it: the tinted card keeps its own fill (Emerald at 16 %), and flat and tinted cards gain the panel's shadow and hairline. The top bar goes transparent with a `glass-line` hairline. Table headers and row hover take a faint white. The workspace button and secondary buttons take the control fill and edge, and the secondary's hover. The notification dot's ring turns Night. All of it is the token swap in 2.3.
- **The ground stays put** while the page scrolls: `AmbientBackground` is fixed behind the content, where the export's root background scrolls with a long page and is scaled to its height (approved, P136). The captures, one viewport tall, look the same either way.
- **The dots pulse** (approved, P157): `GroundPulse` draws a soft mint glow on each of the image's 16 node dots, in SVG with the image's viewBox (2880 × 1800) and `xMidYMin slice`, the same fit as the ground's. Three layers take turns, 0.4 s apart: each rises to 17.5 % and back in 2.4 s once every 12 s, in steps of 200 ms, by opacity alone. It is there only on the image ground and inside the app frame (outside it, nothing on the page could stop it; WCAG 2.2.2), where "Solid surfaces" hides it; it is off under reduced motion, at rest in a capture, and needs no JavaScript. The short wave and its steps keep its cost down, since each changed frame blurs the glass panels again (ADR 0017 §5).
- **Overlays** use the `glass` recipe: radius 16 for dialogs and sheets, 10 for menus. Glass is for dialogs and confirmations, drawers, menus (workspace switcher, notifications, help, user menu), phone sheets, cards on the image, and the top bar once content scrolls under it (Glass board). Toasts and the bulk bar stay on `inverse` as drawn (P41).
- **Rules.**
  - Dense data stays at least 86 % opaque (master prompt 8.2): cards and tables on the image stay 70 % as drawn, the scrim is plain, and glass overlays that carry data and any new translucent surface stay at least 86 % (P41).
  - At most two stacked blurred layers on screen (6.12): the panel layer and one overlay. While a menu, the sheet or a dialog is open, the glass top bar keeps its fill without its blur, so the overlay stays glass as the Glass board draws it (approved, P56).
  - Never glass on glass. Never text or tables straight on the image: they always sit on a panel. The exceptions are what the boards draw on the ground: A1's footer and "Invitation only" line, page headers, the section titles above cards, and underlined tabs. Those take the `ground-text` utility, a soft Night edge behind the letters that lets no dot or line of the image touch them (P174); a filled button, link or pill inside takes it off (`plain-text`). Measured on every one of them at four widths, with the dots' pulse at its peak: none below 4.5:1 (`scripts/design/ground-contrast.mjs`; `reviews/3.2/contrast.md`). A status pill never sits on glass without its solid ground (Q14). No gradients or glows behind glass (Glass board).
  - Mist keeps 5.2:1 or more on glass (Colour board).
  - Reduced transparency gives solid surfaces and no blur: under the media query the token file swaps the glass fills back to their solid surfaces and the backdrops to none (6.11; Q13). A "solid surfaces" setting sits beside the theme setting, in J1 and in the user menu (O2), alongside the reduced-transparency preference (P43).

## 8. Motion

| Token | Value | For | Utility |
| --- | --- | --- | --- |
| `--dur-fast` | 120ms | Hover, press, colour (Spacing board) | `duration-(--dur-fast)`, and Tailwind's transition default |
| `--dur-menu` | 160ms | Menus, dropdowns and tooltips | `duration-(--dur-menu)` |
| `--dur-panel` | 200ms | Drawers, sheets and dialogs | `duration-(--dur-panel)` |
| `--dur-fade` | 200ms | The fades kept under reduced motion: the page change (and its CSS form before Motion loads), dialogs and toasts. The reduced-motion block leaves it alone (approved, P152) | `duration-(--dur-fade)` |

The three loops: `animate-spinner` (`--dur-spinner`, 0.9 s, linear, endless) on a button's loading icon, `animate-skeleton` (`--dur-skeleton`, 1.6 s, ease-in-out, endless, opacity 1 to 0.55), and, since the redesign, the ground's slow loops on the globe tokens (`animate-globe-glow`, `animate-orbit-signal`, `animate-mesh-pulse`, `animate-particle`, `animate-rail-waves`; P243, ADR 0023), which replace the export's dot pulse (P157, retired by P245). Easing: ease-out on the way in (`ease-enter`), ease-in on the way out (`ease-exit`) (Spacing board). The export's transitions run on background, border and colour (`transition-colors`); the switch thumb moves with `transition-transform`.

Presets (master prompt 8.1), with Motion for React under `MotionConfig reducedMotion="user"` and values from the TypeScript object:

| Preset | Motion | Duration | Reduced motion |
| --- | --- | --- | --- |
| Page change | A fade with an 8 px rise (`--page-rise`) | `--dur-panel` (approved, P42) | Fade, `--dur-fade` (P152) |
| Rail | The active pill slides between items | `--dur-panel` (approved, P42) | Instant |
| Cards | Lift on hover, only when clickable | `--dur-fast`; a clickable card lifts to `shadow-(--shadow-overlay)` (P42) | None |
| Dialogs | Scale 0.98 to 1 (`--dialog-enter-scale`) with a fade, over the scrim | `--dur-panel` | Fade, `--dur-fade` (P152) |
| Menus, tooltips | Fade | `--dur-menu` | Instant |
| Toasts | Slide in and slide out | `--dur-panel` (approved, P42) | Fade, `--dur-fade` (P152) |
| Skeletons | The export's pulse | 1.6 s | Still |
| Charts | Data transitions; one line reveal on first render | `--dur-panel` (approved, P42) | None |
| Analysis progress | The real workflow steps, never a fake spinner | — | — |
| Lists | No stagger until a step value is approved (P42) |  None |

Nothing loops except loaders, the pulse on the ground's dots (approved, P157) and the sign-in ambient background. The export ends with a rule that turns off every transition and animation under `prefers-reduced-motion`, using `!important`; here the token file sets the motion tokens to `0s` and the three loops to none under the same query (**proposed**), all but `--dur-fade`, which keeps the fades the table keeps (approved, P152).

## 9. Icons

- **Set.** lucide-react, stroke 1.75 (`icon.stroke` in the TypeScript object), round caps and joins, in `currentColor`. Sizes `size-icon-sm` 14, `size-icon` 16 (the default), `size-icon-lg` 20 (rail, top bar, tiles) and `size-icon-xl` 24; pills use 14, the small pill 12. Gaps: 8 in buttons, 4 in pills, 10 in nav and menu items, 6 for inline marks. A leading icon is 16; a chevron trails a label that moves to another page (Buttons board). An icon-only button is labelled.
- **Status icons** are in 3.3; Minor's filled dot has radius 4, and Not enough data's dashed circle radius 9 with dashes 3.5 and 3.
- **Logo.** A rounded square in `primary` with three rising bars in `on-primary`: paths `M6 18v-4`, `M12 18V9`, `M18 18V5` on a 24 grid, stroke 2.5. In the rail: 30 square, radius 9, icon 16, then the wordmark "CellScribe" in `text-wordmark` and `rail-text-strong`. On sign-in: 48 square, radius 14, icon 24, with `shadow-(--shadow-logo-lg)`. CellScribe is the only brand.
- **Mapping (step 2.2).** A script collects the 60 distinct icons from the clean boards with their path data, matches each to a lucide-react icon by its paths, and lists near matches and misses for review. An icon with no match (likely the filled dot and the dashed circle) becomes a local component on the same grid and stroke. The table (export icon, lucide name or local, where used) is a step 2.2 output: `docs/design/icons.md`, 58 icons, 21 exact matches; the rest are named by a visual check when the kit ports them (2.3).

## 10. Components

Each kit component reproduces its `cs-` class with utilities that read tokens (05b gives every token's utility). A variant helper composes variants and sizes, and a merge helper settles class conflicts; both libraries are chosen at step 2.1, and the merge helper is configured with the theme's own keys, so it knows that `text-label` is a size and `text-text-muted` a colour. Behaviour comes from Radix UI. A descendant rule in the export (`.cs-bulkbar .cs-btn--tertiary`, `.cs-rail .cs-iconbtn`, `.cs-pill .cs-ic`) becomes a prop or variant the parent passes, not a selector. Detail per class: `docs/design/components.md`. A variant marked *screens* is drawn inline on a designed screen, not in the stylesheet (Q10).

The boards' demo states become variants (spellings confirmed at step 2.2):

| Export | Variant | Export | Variant |
| --- | --- | --- | --- |
| `:hover`, `.is-hover` | `hover:` | `.is-error` | `aria-invalid:` |
| `:focus-visible`, `.is-focus` | `focus-visible:focus-ring` (inputs `focus:`) | `.is-selected`, `aria-selected` | `aria-selected:` |
| `:active`, `.is-pressed` | `active:` | `aria-current="page"` | `aria-[current=page]:`; a child uses `group-aria-[current=page]:` |
| `[disabled]`, `.is-disabled` | `disabled:`, `aria-disabled:` | `aria-checked` | `aria-checked:`, or Radix's `data-[state=checked]:` |
| `.is-loading` | `aria-busy:` | `aria-sort`, `readonly`, placeholder | `aria-[sort]:`, `read-only:`, `placeholder:` |
| `.is-active` (chip), `aria-pressed` (segment) | `aria-pressed:` | Radix open, highlighted | `data-[state=open]:`, `data-[highlighted]:` |

| Folder | Component | Class | Token utilities: base; variants and sizes | States |
| --- | --- | --- | --- | --- |
| ui | Button | `cs-btn` | `h-control px-4 gap-2 rounded-md border border-transparent text-control cursor-pointer transition-colors`; primary `bg-primary text-on-primary font-semibold hover:bg-primary-hover active:bg-primary-pressed`; secondary `bg-control-fill border-control-edge shadow-(--shadow-btn-secondary) hover:bg-control-fill-hover active:bg-surface-3`; tertiary `px-3 text-primary-text hover:bg-primary-soft active:bg-primary-soft-strong`; danger `bg-danger text-on-danger`; danger-quiet `px-3 text-critical hover:bg-critical-soft`; sm `h-control-sm px-3 rounded-control-sm`; lg `h-control-lg px-btn-lg-inline rounded-control-lg text-control-lg`; touch `h-control-touch`, and with lg the label `text-sign-in-action` (*screens*, A1); block `w-full` | focus ring; disabled `bg-surface-3 text-text-disabled` (explains itself on hover); loading `aria-busy:cursor-progress`, icon `animate-spinner` |
| ui | IconButton | `cs-iconbtn`, `cs-dot` | `size-control rounded-md text-text-muted hover:bg-surface-2 hover:text-text`; sm `size-control-sm rounded-control-sm`; outline `border-border-strong bg-surface-1`; dot `size-dot rounded-full bg-critical top-dot-offset end-dot-offset shadow-(--shadow-dot-ring)`; account `w-account-button` | hover, focus ring |
| ui | Field | `cs-field`, `cs-label`, `cs-help`, `cs-error` | `gap-field`; label `text-label tracking-label`; help `text-meta text-text-muted`; error `gap-field-error text-meta text-critical` with its icon | error |
| ui | Input, Select, Textarea | `cs-input`, `cs-inputwrap`, `cs-select`, `cs-textarea` | `h-control px-3 rounded-sm border border-border-control bg-surface-1 text-body`; leading icon at `start-3` with `ps-input-icon-start`; trailing key at `end-input-kbd-offset`; A1 `h-control-touch`, show-password at `end-input-action-offset` with `pe-12`; textarea `min-h-textarea-min py-textarea-block resize-y` | `focus:focus-ring focus:border-primary`, `aria-invalid:border-critical`, disabled and `read-only:` `bg-surface-2 border-border` |
| ui | Checkbox, Switch | `cs-check`, `cs-switch` | check `min-h-target-pointer gap-check`, box `size-check-box accent-primary`: the browser's own input tinted with the accent colour, Radix only where a mixed state is needed (P44); switch `w-switch-width h-switch-height rounded-full bg-border-control`, thumb `size-switch-thumb bg-switch-thumb shadow-(--shadow-switch-thumb) top-switch-thumb-inset start-switch-thumb-inset` | `aria-checked:bg-primary`, thumb `translate-x-switch-thumb-travel` (mirrored right to left), focus ring |
| ui | SegmentedControl | `cs-seg` | `gap-seg p-seg-track rounded-md bg-surface-3`; item `h-seg-item px-3 rounded-seg-item text-control-sm text-text-muted` | chosen, a variant shared with MenuChoiceItem (`aria-pressed` in the control, `aria-checked` in a menu): `bg-surface-1 text-text shadow-(--shadow-raised)` |
| ui | Chip | `cs-chip`, `cs-chip-x` | `h-control-sm px-3 gap-chip rounded-full border border-border-strong bg-surface-1 text-label`; remove `size-chip-remove -me-chip-remove-pull rounded-full hover:bg-primary-soft-strong` | `aria-pressed:bg-primary-soft aria-pressed:border-primary aria-pressed:text-primary-text` |
| ui | Dropzone, Progress | `cs-drop`, `cs-progress` | drop `gap-2 p-6 rounded-lg border-dashed border-border-control bg-surface-2`, width `--drop-edge`; progress `h-meter rounded-full bg-surface-3`, fill `bg-accent` (Q16) | value |
| ui | Pill | `cs-pill` | `h-pill px-2 gap-1 rounded-full text-label`, icon `size-icon-sm`; critical `bg-critical-soft text-critical`, warning, success and neutral alike, the soft colour held in `--pill-tint`, so in a selected table row the `pill-ground` recipe keeps the panel colour under it (P139), and `ground` puts it there anywhere else a pill sits on glass or the image (Q14; the frame's paused pill, 2.4); `critical`, `warning` and `success` require their icon by type (P143); primary `bg-primary-soft text-primary-text`; outline `text-text-muted shadow-(--shadow-pill-outline)`; sm `h-pill-sm px-pill-sm-pad text-mark`, icon `size-pill-icon-sm` (*screens*, D1, E7, F5) | — |
| ui | Tag, Kbd, Link | `cs-tag`, `cs-kbd`, `cs-link` | tag `h-tag px-tag-pad rounded-sm bg-surface-3 text-mark text-text-muted`; kbd `h-kbd px-kbd-pad rounded-kbd border border-border-strong bg-surface-1 text-mark` with the `--kbd-edge` bottom; link `text-primary-text` with the `figure-link` family's underline tokens; plain: the browser's own underline, no offset or thickness, in the caller's colour (*screens*, A1) | — |
| ui | Confidence | `cs-conf`, `cs-conf-bar` | `gap-2 text-secondary`; meter `w-conf-bar h-meter rounded-full bg-surface-3`, fill `bg-accent`; wide `w-conf-bar-lg` (*screens*, D4) | — |
| ui | Avatar | `cs-avatar` | `size-avatar rounded-full bg-primary text-on-primary text-badge`; neutral `bg-surface-3 text-text` (*screens*, F5) | — |
| ui | Card | `cs-card`, `cs-card-head`, `cs-card-title`, `cs-divider`, `cs-figure-lg` | `bg-panel panel-backdrop shadow-(--shadow-panel) rounded-lg border border-border p-4`; tint `bg-card-tint border-card-tint-edge shadow-(--shadow-panel-flat)`; flat `shadow-(--shadow-panel-flat)`; accent `border-card-accent` (*screens*, D4, F5); padding (*screens*) `py-card-block px-card-inline`, compact `py-4 px-card-compact-inline`, side `py-4 px-card-inline`, none `p-0`; sign-in `max-w-sign-in-card p-8 gap-sign-in-card-gap rounded-sign-in-card` (*screens*, A1); head `gap-2`; title `text-card-heading`; divider `h-hairline bg-border`; figure `text-figure-lg tabular-nums` | clickable lift (Q11) |
| ui | Banner | `cs-banner` | `gap-banner py-3 px-banner-inline rounded-md text-secondary`, icon `mt-icon-nudge`; warning `bg-warning-soft`, icon `text-warning`; critical alike; info `bg-tint`, icon `text-primary-text`; success `bg-success-soft` (*screens*, F5); compact `py-banner-compact px-3` (*screens*, D4, E7) | — |
| ui | FigureLink | `cs-fig` | `figure-link` recipe with `tabular-nums`; note and reply variants approved in 10.1 (P14) | open: `bg-accent-soft rounded-figure-link-open` (Cards board) |
| ui | Skeleton | `cs-skel` | `rounded-sm bg-surface-3 animate-skeleton`, sized like the content | — |
| ui | Table | `cs-tablewrap`, `cs-table`, `cs-sort` | frame as Card with `overflow-hidden`; `th` `bg-table-head py-table-head px-3 text-label text-text-muted border-b border-border`; `td` `h-table-row px-3 border-b border-border`; compact `h-table-row-compact`, `py-table-head-compact`; `num` `text-end tabular-nums`; `sel` `w-table-select pe-0`; sort `gap-1` | `hover:bg-table-row-hover`, `aria-selected:bg-primary-soft`, sorted header in `text-text`; sticky header |
| ui | Tabs | `cs-tabs`, `cs-tab` | list `gap-1 border-b border-border`; tab `h-control px-3 -mb-hairline text-control text-text-muted`, a transparent `--tab-indicator` underline | `aria-selected:text-text`, underline `primary` |
| ui | Logo | the screens' markup | sm `size-logo-sm rounded-logo-sm bg-primary text-on-primary`, icon `size-icon`; lg `size-logo-lg rounded-logo-lg shadow-(--shadow-logo-lg)`, icon `size-icon-xl` | — |
| ui | SafeEmailBody | the screens' markup (F3, F5) | `w-full`; sanitised HTML in a sandboxed frame, or the text part (06 §16; P131, P132) | html, text |
| data-viz | Sparkline, TrendChart | `cs-spark` | `stroke-accent`, `fill-accent-soft`, `fill-band`, `stroke-series-2`, `fill-episode`, `stroke-grid`, dots `fill-accent stroke-surface-1`, axis `text-axis fill-text-muted`; sizes and widths from the TypeScript object (80 × 24, 96 × 28, 200 × 56; 640 × 196 on D4); the trend chart adds axes, the episode label, a legend, a period switch and a table view | — |
| data-viz | HealthRing | inline SVG (D1, Cards board) | `size-health-ring`, track `stroke-ring-track`, value `stroke-accent`, stroke 8, score `text-ring-score`, labelled | — |
| layout | AppShell, Rail | `cs-rail`, `cs-nav-group`, `cs-nav-item`, `cs-nav-count` | rail `bg-rail-panel panel-backdrop border-e border-rail-edge`; group `pt-4 px-3 pb-nav-group-end text-label text-rail-text`; item `h-nav-item gap-nav-icon px-3 rounded-full text-control text-rail-text hover:bg-rail-hover hover:text-rail-text-strong`; count `h-nav-count min-w-nav-count px-nav-count-pad rounded-full bg-rail-count text-count`; icon rail `w-rail-icon`; sheet rows `h-control-touch` | `aria-[current=page]:bg-nav-active aria-[current=page]:text-on-nav-active`; count `group-aria-[current=page]:bg-nav-count-current` |
| layout | TopBar, WorkspaceButton, Breadcrumbs | `cs-topbar`, `cs-ws`, `cs-ws-mark`, `cs-crumbs` | bar `h-topbar px-6 gap-3 border-b border-border bg-topbar`, in the shell `h-auto min-h-topbar-app py-3 px-page-inline`; button `h-ws gap-2 ps-1 pe-ws-end rounded-full border border-control-edge bg-control-fill text-control`; mark `size-ws-mark rounded-full bg-tint text-primary-text text-badge`; crumbs `gap-crumbs text-body text-text-muted` | current crumb `text-text font-medium`; the bar takes `glass` once content scrolls under it |
| layout | BottomBar | `cs-bottombar`, `cs-bottom-item`, `cs-bottom-ic` | `h-bottombar py-1 px-2 border-t border-border bg-surface-1`; item `min-w-bottom-item gap-bottom-label rounded-bottom-item text-bottom-item text-text-muted`; pill `w-bottom-icon-width h-bottom-icon-height rounded-full` | current: `text-primary-text`, pill `bg-primary-soft-strong` |
| layout | PageHeader, Section | the screens' markup | 6.3 | — |
| overlays | Dialog, ConfirmDialog, Scrim | `cs-dialog`, `cs-dialog-title`, `cs-dialog-actions`, `cs-scrim` | `glass rounded-lg p-6 gap-4`; title `text-dialog-title`; actions `justify-end gap-2`; width 460 for form dialogs, 440 for short confirmations, 560 with a preview (DS2); viewport `p-dialog-viewport z-(--z-dialog)`; close button `-mt-1 -me-2`; scrim `inset-0 bg-scrim`; a destructive confirm wakes only when the name is typed | `data-[state=open]:` |
| overlays | Menu, Popover, Tooltip | `cs-menu`, `cs-menu-item`, `cs-menu-label`, `cs-menu-sep`; Navigation board | menu `glass rounded-md p-menu-pad gap-menu-stack min-w-menu-min`, notifications `w-menu-wide`; item `h-menu-item gap-menu-item-pad px-menu-item-pad rounded-sm text-body`; label `pt-2 px-menu-item-pad pb-1 text-label text-text-muted`; separator `h-hairline my-1 mx-menu-pad bg-glass-line`; tooltip `py-tooltip-block px-tooltip-inline rounded-tooltip bg-inverse text-on-inverse text-label shadow-(--shadow-raised)` | `hover:bg-primary-soft`, `data-[highlighted]:` |
| overlays | Drawer, Sheet | `cs-drawer`; Navigation and Glass boards | drawer `glass w-drawer rounded-s-lg pt-drawer-pad px-drawer-pad pb-4 gap-card-loose border-s border-glass-line`; tablet sheet `w-rail`, rows `h-control-touch`; phone sheet `rounded-t-sheet`, rows `h-sheet-item` | — |
| overlays | Toast, BulkBar | `cs-toast`, `cs-bulkbar` | `rounded-bar bg-inverse text-on-inverse shadow-(--shadow-overlay)`; toast `min-h-bar gap-3 py-2 pe-2 ps-4 text-body`; bulk bar `h-bar gap-2 ps-4 pe-2`; their tertiary buttons take an inverse variant: `text-on-inverse`, hover `bg-bar-action-hover`, underlined in a toast | toast role status or alert |
| feedback | LoadingState, EmptyState, EmptyPage, ErrorState, NoPermission, NotEnoughData, StaleBanner, PartialData, ViewOnlyBanner, SessionEnding | built from the kit | section 11; EmptyPage is the full-page form, which EmptyState draws when given an icon and NoPermission reuses, its actions 44 high (A8 §10); ErrorState takes an optional second action beside Retry, inside its card (C1's Sign out, 2.4); StaleBanner shows the clock and ViewOnlyBanner the lock, as the export does; SessionEnding (O14) is a `glass` bar `max-w-session-bar` with "Sign out" and "Stay signed in", an `alertdialog` whose mount (2.4) adds the focus trap | — |
| media | AmbientBackground, ResponsiveImage | — | section 12 | — |

The `doc-*` classes lay out the foundation boards and serve only the gallery (components.md).

### 10.1 Approved components (P14, P57)

The eleven screen-only classes need kit components before any screen uses them. Each is approved (P14); its tokens are in 05b. Group A to C added six more, approved as P57: `AuthShell`, `AuthCard` and `SkipLink` in `layout`, and a labelled `Divider`, `PasswordRules` and `ChoiceRow` in `ui`. Their specs (A1, A2, B4, C1) give their form, from existing tokens. Group D and E added two states, approved as P64: the Dropzone's drag-over state and the Timeline's failed step (E3, E5). Group F and G added the Timeline's stopped step and `BrandMark`, approved as P65 (F5, G2).

| Proposal | From | Purpose | Variants and form | Extends | Status |
| --- | --- | --- | --- | --- | --- |
| FigureLink `note` | `fig`, D4 | A checked figure inside note text; opens its source (O5) | `figure-note`: 600, a solid 1.5 px underline in `primary-text`, offset 3 | Cards board | approved (P14) |
| FigureLink `reply` | `fref`, F5 | A figure in a reply draft, as a button that opens its source rows | `bg-figure-ref hover:bg-figure-ref-hover rounded-figure-ref px-1 mx-figure-ref-margin shadow-(--shadow-figure-ref) text-prose-figure tabular-nums` | Cards board | approved (P14) |
| SourceLink | `src`, D4 and F5 | A small mono button naming a source file and row; opens the rows | md `h-source-link px-source-link-pad rounded-source-link text-source-link` (D4); sm `h-source-link-sm px-2 rounded-sm text-source-link-sm` (F5); `font-mono border border-border-strong text-primary-text hover:bg-surface-2` | Buttons board | approved (P14) |
| EvidenceRow | `ev`, D4 | One finding for or against the leading cause, ending in its SourceLinks | for, against (the group heading: a check in `success`, or Mist); `gap-2 py-3 border-t border-border`, the first row `border-t-0 pt-1` | Cards board | approved (P14) |
| FigureSourceRow | `frow`, F5 | One figure in a reply with its sources | label and figure (`text-secondary-bold`) on one line, then SourceLinks or an outline pill; `gap-stack-tight py-figure-source-row border-t border-border` | Cards board | approved (P14) |
| RankBadge | `rk`, E6 | The rank number in an issue table | `size-rank-badge rounded-rank-badge bg-surface-3 text-badge text-text-muted`; the column `w-rank-column` | Tables board | approved (P14) |
| IconTile | `ap-ic`, E7; the same tile inline on D1 and E6 | A tile naming an item's kind (components.md called it ApprovalIcon) | `size-icon-tile rounded-md bg-icon-tile text-primary-text`, a `size-icon-lg` icon | Cards board | approved (P14) |
| RuleRow | `rule`, E7 | One row of "who approves what": the item type at the start, the approver at the end in Mist | `gap-3 py-rule-row text-secondary border-t border-border`, the first without | Cards board | approved (P14) |
| Chip `choice` and `ChipChoiceGroup` | O7 | Chips that work as a single-choice radio group, for reject reasons | the drawn chip look; `radiogroup` with arrow keys | Inputs board chips; Dialogs board reasons | approved (P120) |
| SearchMenu | O1 | A search Input above a menu list, for the workspace switcher from 8 workspaces | `popover`, `sheet`; idle, filtered, no match | Navigation and Inputs boards | approved (P95) |
| Menu `switch` item | O2 | A `menuitemcheckbox` drawn like the Switch, for "Solid surfaces" | one | Navigation board | approved (P95) |
| DockedPanel | O11 | A non-modal glass panel docked in a corner that stays across pages | `expanded`, `collapsed`, a phone form above the bottom bar; existing tokens only | Dialogs and Glass boards | approved (P104) |
| Timeline | `step`, `step-dot`, F5 | The release steps of a reply: drafted, number check, waiting for the approver, sent | dot `size-timeline-dot rounded-full`, icon `size-icon-sm`; done `bg-success-soft text-success`, current `bg-primary-soft text-primary-text`, to do `shadow-(--shadow-timeline-todo)`; `gap-timeline-step`, steps `gap-timeline`, `text-secondary` | Cards board, with the Colour board's status colours | approved (P14) |
| Heatmap | `hm`, `hm0`–`hm3`, `hmc`, D1 | Cells below their own normal, by group and day | cells `h-heatmap-cell rounded-heatmap-cell bg-heatmap-0` to `-3`, a critical day `shadow-(--shadow-heatmap-critical)`; label column `--spacing-heatmap-label`, `gap-heatmap`, dates `text-heatmap-axis`, legend `size-heatmap-swatch`; labelled, with a table view | Colour board (data on charts) | approved (P14) |
| VisuallyHidden | `cs-sr`, E6 | Text for screen readers only, such as an action column's header | Tailwind's `sr-only` | none: a utility in `ui` | approved (P14) |
| Menu choice item | Glass board user menu | A choice among a few values inside a menu, such as the theme | a labelled `group` of `menuitemradio` items with the SegmentedControl's look; row `h-control-touch px-menu-item-pad text-body` | Glass board | approved (P140) |
| Chart parts | Cards, Colour and Additions pages | The scales (`chart-geometry.ts`), the table view (`chart-table.tsx`) and the legend (`chart-legend.tsx`) that Sparkline, TrendChart and Heatmap share | existing chart tokens | Colour board (data on charts) | approved (P140) |

## 11. States

The shared states (master prompt 7) as the Cards and the Dialogs and feedback boards draw them.

| State | Form | Copy on the boards |
| --- | --- | --- |
| Loading | Skeleton blocks in the card's own layout (12, 24, 40 with `rounded-control-sm`, 12 high), `aria-busy="true"`; long jobs show their real steps (E5); never a blank page or one spinner over everything | — |
| Empty, in a card | A 600 title, one Mist line, one small secondary button at the foot; no icon (P12) | "No issues on 17 Nov" · "All 956 cells stayed within their normal range." · "Open the report" |
| Empty, full page | An icon in a tinted circle, a title, one line on why, the one action that fills it (8.4; P12) | — |
| Error | The in-card form with a `critical` icon before the title and a small secondary "Retry" with its icon; says whether anything was lost; the rest of the page keeps working; a trace ID for support | "Couldn't load issues" · "The request timed out. Nothing was lost." |
| No permission | A page: Access denied (A8). An action: visible but disabled, the reason on hover. A view-only page: an info banner naming the role needed | "View only. Ask an admin for the reviewer role to approve." · "Reviewers approve replies" |
| Partial data | The data-health strip names what is missing in `warning` with a 14 px icon, and which conclusions it limits | "Alarm data · Missing" · "3 of 4 files loaded; the ranking may change" |
| Not enough data | An outline pill, one line, a small tertiary button pulled to the text edge (`-ms-3`) | "No likely cause" · "The files for NR_0107_2 cover 3 of the 14 days needed, so CellScribe does not guess." · "See what is missing" |
| Stale | A warning banner with a bold lead-in saying when the data last arrived; 26 hours by default (N17) | "Stale data. Last file 08:52, usual time 07:00; the report will be late." |
| Waiting for approval | A neutral pill with the clock, or "Waiting for you" as a `primary` pill; who must approve and since when | "Waiting for a manager" · E7's table: Waiting for · Why · Waiting |
| Validation | The error line under the field: icon and message in `critical`, the field's border `critical`; what was typed is kept | — |
| Success | A toast on `inverse` with the next step; in a page, the success banner (F5) | "Reply sent · Optimisation team" · "View thread" · "Approved by you and sent at 08:14." |
| Failure to act | An alert toast with a retry, or a critical banner | "Couldn't send the report" · "Mailbox disconnected at 05:40. A workspace admin must reconnect it." |
| Offline | Field app only (Phase 7) | — |

## 12. Media

- **`AmbientBackground`** (`components/media/`, master prompt 8.3) has three modes. *image*, the default, puts the export's background image (`reference/extracted/assets/background.jpg`) behind the Midnight app. *video* runs only on sign-in and first-time setup: muted, looping, inline, the poster first; paused for reduced motion, hidden tabs and data-saver connections; never behind dense data; phones show the poster. *shader* is an optional slow gradient in the brand greens, lighter than video. A scrim keeps all text at AA contrast.
- **Images** earn their place: sign-in and setup visuals, the ground, error pages (404, access denied), the field app's splash. Empty states use the icon set in a tinted circle, not photos (8.4). `ResponsiveImage` serves next/image in AVIF and WebP at 640, 1280, 1920 and 2560 wide, with blur placeholders. The ground is the exception while it is the export's file: it is served as the original JPEG, so the six screens can match their captures exactly (P135).
- **Video** (8.6): 8 to 15 s, a seamless loop, graded like the images, 1920 and 1280 wide, H.264 MP4 and WebM with no audio, a poster frame, under 2.5 MB at 1920.
- **Content** (8.5): dark and calm, green-teal or neutral; towers, antennas, cities at night, fibre, abstract signal textures; no logos, readable text or recognisable faces. The media plan comes first (step 1D); licences go to `credits.json` and `CREDITS.md`.

## 13. Accessibility and performance

- **WCAG 2.2 AA in both themes** (6.11): text 4.5:1, interface parts and chart marks 3:1. The figures in 3.5 are the floor; the gallery measures the rest with axe in both themes, and over the image at its brightest spot under each panel.
- **Focus:** every interactive component shows the `focus-ring` recipe (2 px `focus-ring`, 2 px offset) on `:focus-visible`.
- **Keyboard, labels and roles:** full keyboard use; Radix gives dialogs, menus, popovers, tooltips, tabs, switches, selects, scroll areas and toasts their roles and focus handling; tables have keyboard row selection and a sticky header (master prompt 7). Icon-only buttons are labelled; charts are images with a sentence (`role="img"`, as D1 and D4 draw them) and have a table view; progress and toasts use live regions (`role="status"`, `role="alert"`).
- **Targets and preferences:** 24 with a mouse, 44 on touch, 48 in the field app (Q9); status never by colour alone; reduced motion and reduced transparency as sections 7 and 8 say. Logical utilities throughout, so right to left can follow; Noto Sans Arabic is already in the stack.
- **Performance** (6.12): largest contentful paint under 2.5 s, layout shift under 0.1, JavaScript per route under 300 KB with gzip (P147), 360 KB signed in with data (P169), at most two stacked blurred layers. For the kit: self-hosted subset fonts with metric fallbacks; skeletons sized like their content; charts drawn with d3-scale and d3-shape only; lucide icons imported one by one; a token-only theme keeps the generated CSS small.

## 14. Fidelity and verification

- **Screens.** A1, D1, E6, D4, E7 and F5 and their seven states (A1 wrong password; D4 reject; E7 waiting for others, decided today, reject; F5 approved and sent, reject) match their captures at 1440 in both themes: 26 captures. Daylight drops the image ground. The screens are built with the release set to V1 (P25); the captures show "V1" and "V2" tags the product never shows, so a second reference set without them is generated from the clean boards before batch 3.1 (P16).
- **Tolerance.** At most 0.1 % of pixels differ per capture (P13); two renders of one page differ by about 0.01 %. A real difference is fixed in code, never in the reference. Captures and diffs go to `reviews/<batch>/`.
- **Gallery (step 2.3).** One section per foundation board, laid out with utilities and the gallery tokens, in both themes, captured at 1440 and compared with `reference/screenshots/<board>--<theme>.png` (20 captures) by `comparePng` in `scripts/reference/lib/pixels.mjs`. Every component enters the gallery with each variant, size and state before a screen uses it. Board-only values: Q12. Widths of 1280, 1024, 768 and 390 have no pixel reference; the visual review checks them against 6.2.
- **Tokens.** A test compares the generated variables with `tokens.json` (84 per theme, three on the image ground), checks that every name in 05b exists, and compiles a few stray classes (`p-5`, `bg-red-500`, `text-sm`) to prove they produce nothing.
- **Found in step 1B.** `patterns.md` gives D4's side column a 300 basis; the board says 340. `literal-values.md` leaves out the seven state boards, colour mixes, border and stroke widths, letter spacing and layout bases; 05b §7 adds them.

## 15. Open questions

None is open. All seventeen raised in step 1B are settled, and 02 holds each answer: Q2, Q6 to Q10, Q12, Q14 and Q16 as DS1 to DS9 (decided by the main thread, 19 Nov 2026); Q1 as P31, Q3 to Q5 as P41, Q11 as P42, Q13 as P43, Q15 as P14 and Q17 as P44 (approved by the user, 19 Nov 2026). The sections above apply them. Later kit additions are in 10.1, and the email frame's questions are in 05c §7.
