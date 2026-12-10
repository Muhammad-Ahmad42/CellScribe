# Component catalogue

Step 0.2 · 19 Nov 2026 · source: `reference/extracted/cs-foundation.css` and the ten foundation boards.

Every class below is in the shared stylesheet unless the last section says otherwise. Each one becomes a React component whose Tailwind classes reproduce its declarations through theme tokens (ADR 0008). The folder names follow section 5 of the master prompt (`apps/web/src/components/…`).

## How to read the boards

- **Demo states.** The boards pin states with `is-hover`, `is-focus`, `is-pressed`, `is-disabled` and `is-loading`. In the product, hover, focus and press come from Tailwind's `hover:`, `focus-visible:` and `active:` variants; `is-loading`, `is-active`, `is-error` and `is-selected` stay as props.
- **Focus.** Every interactive class shows `outline: 2px solid var(--focus-ring)` with a 2 px offset on `:focus-visible`.
- **Icons.** Inline SVG with class `cs-ic`: 16 px by default, `cs-ic--14`, `cs-ic--20` and `cs-ic--24` for the other sizes, stroke 1.75, round caps and joins. The boards use 60 distinct icons. Matching them to lucide-react names is a step 2.2 task.
- **Figures.** `cs-num` turns on tabular numerals; `cs-mono` is JetBrains Mono at 12/16.

## Kit · `components/ui/`

| Component | Classes | Variants | Sizes | States |
| --- | --- | --- | --- | --- |
| Button | `cs-btn` | `--primary`, `--secondary`, `--tertiary`, `--danger`, `--danger-quiet`; `--block` | `--sm` 32, default 40, `--lg` 48 | hover, focus, pressed, disabled, loading (the icon spins) |
| IconButton | `cs-iconbtn`, `cs-dot` | `--outline`; with a notification dot | `--sm` 32, default 40 | hover, focus |
| Field | `cs-field`, `cs-label`, `cs-help`, `cs-error` | help text or error text under the control | — | error (icon plus message) |
| Input | `cs-input`, `cs-inputwrap` | plain; with a leading icon; with a trailing `cs-kbd` | 40 high (44 on Sign in) | focus, `is-error`, disabled, read-only |
| Select | `cs-select` | trigger with a trailing chevron | 40 high | focus |
| Textarea | `cs-textarea` | — | min 96 high, resizes vertically | focus |
| Checkbox | `cs-check` | label on the right | 18 box in a 24 row | checked |
| Switch | `cs-switch` | — | 40 × 24, 20 thumb | `aria-checked`, focus |
| SegmentedControl | `cs-seg` | two or more buttons | 30 buttons in a 36 track | `aria-pressed` |
| Chip | `cs-chip`, `cs-chip-x` | filter chip; removable | 32 high | `is-active` |
| Dropzone | `cs-drop` | — | padding 24 | — |
| Progress | `cs-progress` | — | 6 high | value by width |
| Pill | `cs-pill` | `--critical`, `--warning`, `--success`, `--neutral`, `--primary`, `--outline` | 24 high, 14 icon | — |
| Tag | `cs-tag` | — | 20 high | — |
| Confidence | `cs-conf`, `cs-conf-bar` | word, percentage and a meter | 44 × 6 meter | — |
| Kbd | `cs-kbd` | — | 20 high | — |
| Link | `cs-link` | — | — | — |
| Avatar | `cs-avatar` | initials | 32 | — |
| Card | `cs-card`, `cs-card-head`, `cs-card-title`, `cs-divider`, `cs-figure-lg` | `--tint`, `--flat` | padding 16 | — |
| Banner | `cs-banner` | `--warning`, `--critical`, `--info` | padding 12 × 14 | — |
| FigureLink | `cs-fig` | a number with a dotted underline that opens its source (O5) | — | — |
| Skeleton | `cs-skel` | any block | — | pulses every 1.6 s |
| Table | `cs-tablewrap`, `cs-table`, `cs-sort` | `--compact`; `num` cells right-aligned; `sel` checkbox column | 48 rows, 32 compact | row hover, `aria-selected`, `aria-sort` |
| BulkBar | `cs-bulkbar` | count plus tertiary actions | 48 high | — |
| Tabs | `cs-tabs`, `cs-tab` | — | 40 high | `aria-selected` |

Notes:

- **Pill** is the status mark: always an icon and a word. Critical is red, warning is amber, success is green. `--primary` and `--outline` are not statuses; `--outline` carries "Not enough data".
- **Tag** is used in the export for the "V1" and "V2" release marks. Those marks are design notes and do not appear in the product; the component stays for real labels.
- **Button** can be an `a` or a `button`. A leading icon is 16 px with an 8 px gap. Rules from the Buttons board: one primary button per view, a verb first, a disabled button explains itself on hover.
- **Table** rules from the Tables board: figures right-aligned against their normal, a dash with its reason for a missing value, one sorted column, a network-wide drop folded into one episode row.

## Data visualisation · `components/data-viz/`

| Component | Classes | Parts |
| --- | --- | --- |
| Sparkline | `cs-spark` | `s-line` (the KPI, accent), `s-area`, `s-band` (normal range), `s-cmp` (last week, dashed), `s-episode`, `s-dot`, `s-grid`, `s-axis` |
| TrendChart | `cs-spark` at chart size | the same parts, with axis labels and the episode shaded |
| Heatmap | screen-only `hm`, `hm0` to `hm3`, `hmc` | cells by group and day; four strengths of the text colour; a critical day gets a red inset ring |
| HealthRing | none; inline SVG, 72 × 72 on Home | a ring with the score in the middle, labelled for screen readers |

## Layout · `components/layout/`

| Component | Classes | Sizes | States |
| --- | --- | --- | --- |
| Rail | `cs-rail`, `cs-nav-group`, `cs-nav-item`, `cs-nav-count` | 240 wide, padding 16 × 12; items 36 high | hover, `aria-current="page"` |
| TopBar | `cs-topbar` | 56 in the stylesheet; every designed screen sets a minimum of 64 and padding 12 × 28 | — |
| WorkspaceButton | `cs-ws`, `cs-ws-mark` | 36 high, 28 mark | opens O1 |
| Breadcrumbs | `cs-crumbs` | 14/20 | `aria-current="page"` |
| BottomBar | `cs-bottombar`, `cs-bottom-item`, `cs-bottom-ic` | 64 high, 48 × 28 icon pill | `aria-current="page"` |

## Overlays · `components/overlays/`

| Component | Classes | Sizes |
| --- | --- | --- |
| Glass | `cs-glass` | blur 16, saturation 140 %, a light top edge and the overlay shadow |
| Scrim | `cs-scrim` | covers the page under a dialog |
| Dialog | `cs-dialog`, `cs-dialog-title`, `cs-dialog-actions` | padding 24, radius 16; 440 wide, 560 with a preview |
| Menu | `cs-menu`, `cs-menu-item`, `cs-menu-label`, `cs-menu-sep` | min 220 wide, 36 items, radius 10 |
| Drawer | `cs-drawer` | 480 wide |
| Toast | `cs-toast` | min 48 high, radius 12, on the inverse colour |

## Feedback · `components/feedback/`

The Cards and the Dialogs and feedback boards show these as compositions of the kit, not as classes of their own.

| Component | Built from | Copy pattern on the boards |
| --- | --- | --- |
| LoadingState | `cs-skel` blocks in the card's own layout, `aria-busy="true"` | — |
| EmptyState | a card with a 600-weight title, one line and one small secondary button | "No issues on 17 Nov" · "All 956 cells stayed within their normal range." · "Open the report" |
| ErrorState | the same, with a status icon before the title and a retry | "Couldn't load issues" · "The request timed out. Nothing was lost." · "Retry" |
| NotEnoughData | the same, with a small tertiary button | "No likely cause" · "The files cover 3 of the 14 days needed, so CellScribe does not guess." · "See what is missing" |
| StaleBanner | `cs-banner--warning` | "Stale data. Last file 08:52, usual time 07:00; the report will be late." |
| ViewOnlyBanner | `cs-banner--info` | "View only. Ask an admin for the reviewer role to approve." |
| SessionEnding (O14) | `cs-dialog` | "Your session ends in 2:00" · "Unsaved edits are kept." |

The board's empty state has no icon. Section 8.4 of the master prompt asks for an icon in a tinted circle on empty states, so the two differ (open decision P12).

## Ground and glass

`.cs-on-image` marks a page that sits on the background image. Inside it:

- cards, table frames and the rail become glass panels (`--glass-panel`, blur 24, saturation 140 %);
- `--border`, `--surface-2` and `--surface-3` are redefined to translucent values;
- the top bar goes transparent, and the workspace button and secondary buttons get a faint white fill.

Daylight drops `.cs-on-image`, so every surface is solid. The ground provider in step 2.2 reproduces this switch.

## Screen-only classes to promote

These live in the style block of single screens, not in the shared stylesheet. Each needs a kit component before a screen uses it. The user approved the eleven components on 19 Nov 2026 (P14); the design system spec (05, section 10) defines them.

| Class | Screen | What it is | Proposed component |
| --- | --- | --- | --- |
| `fig` | D4 | a figure inside a note, solid underline | variant of FigureLink |
| `fref` | F5 | a figure inside a reply, soft highlight with an underline | variant of FigureLink |
| `src` | D4, F5 | a small mono button naming a source file and row (28 high on D4, 24 on F5) | SourceLink |
| `ev` | D4 | one evidence row, for or against a cause | EvidenceRow |
| `frow` | F5 | one figure with its sources | FigureSourceRow |
| `rk` | E6 | the rank number in a 24 px square | RankBadge |
| `ap-ic` | E7 | the 40 px icon tile at the start of an approval item, also drawn on D1 and E6 | IconTile |
| `rule` | E7 | one row of "who approves what" | RuleRow |
| `step`, `step-dot` | F5 | one step of the release timeline | Timeline |
| `hm`, `hm0`–`hm3`, `hmc` | D1 | heatmap cells | Heatmap |
| `cs-sr` | E6 | text for screen readers only | VisuallyHidden |

`home-image`, `home-rail` and `rail-push` are prototype helpers for the background image, the 800 px rail flip and the spacer above Settings. They are replaced by the ground provider and the app shell.

## Not product components

`doc`, `doc-head`, `doc-eyebrow`, `doc-title`, `doc-lead`, `doc-section`, `doc-h2`, `doc-h3`, `doc-note`, `doc-spec`, `doc-rule`, `doc-stage` and `doc-swatch` lay out the foundation boards themselves. They are reused only by the kit gallery page in step 2.3.

## Logo

A rounded square in `--primary` with three rising bars in `--on-primary`: SVG paths `M6 18v-4`, `M12 18V9` and `M18 18V5` on a 24 × 24 grid, stroke 2.5.

| Place | Square | Radius | Icon |
| --- | --- | --- | --- |
| Sign in | 48 | 14 | 24 |
| Rail | 30 | 9 | 16 |

The wordmark "CellScribe" beside it in the rail is Inter 600 at 17/24.
