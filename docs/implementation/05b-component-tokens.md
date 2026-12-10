# Component tokens

Step 1B · 19 Nov 2026. The value-by-value companion to [05-design-system.md](05-design-system.md), sections 2 and 5. Every literal value in `docs/design/literal-values.md` (109 values) has one row or more here: the value, where it is used, its theme variable, and its layer and use. Section 7 adds the values that list does not count. Tailwind does all the styling (ADR 0008), so every token is a theme variable.

**Rules (P7).** The same value, never rounded; a negative margin uses the negative form of its positive token (`-ms-3` is −12 px). One name per meaning: a value used for two meanings gets two names, and places that share a meaning share a name. A value that already has a token uses it (8 px spacing is `--spacing-2`, the export's `--space-2`). A colour outside the token blocks becomes a theme or component token with its exact value. An arbitrary value may reference a token (`z-(--z-dialog)`) but never holds a literal colour, size or duration.

**Columns.** *Theme variable* is the name the token file emits, in a Tailwind namespace where one fits: `--color-*`, `--spacing-*` (padding, margin, gap, inset and sizes), `--container-*` (widths and bases), `--radius-*`, `--text-*` (a size with its line height, weight and tracking), `--font-weight-*`, `--tracking-*`, `--shadow-*`, `--blur-*`, `--breakpoint-*`, `--ease-*`, `--animate-*`. *Layer · use* gives the layer and either the utility the token produces or `var()`, when a recipe or the `(--variable)` form reads it. Namespaces, utility names and type hints are confirmed against the Tailwind 4 documentation at step 2.2; a shadow that is only inset may move to Tailwind's inset-shadow namespace then.

**Layers.** *primitive*: an export scale token under its Tailwind name. *theme*: a role, per theme or shared. *image*: a value that changes on the image ground; the default follows in brackets. *component*: a new name. *gallery*: boards only, kept out of the Tailwind theme so it makes no utility. Classes cited are in `reference/extracted/cs-foundation.css`; A1, D1, E6, D4, E7 and F5 are the screens' clean boards, and "five app screens" means all but A1.

## 1. Radius

Tokens exist for 6, 10, 16 and 999 px: `--radius-sm`, `-md`, `-lg` and `-full`, whose export names already sit in Tailwind's radius namespace.

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `2px` | D4 trend legend: the line mark (16 × 2) | `--radius-legend-line` | component · `rounded-legend-line` |
| `3px` | D4 trend legend: the band and episode swatches (14 × 10) | `--radius-legend-swatch` | component · `rounded-legend-swatch` |
| `4px` | `.cs-kbd` | `--radius-kbd` | component · `rounded-kbd` |
| `4px` | `.hm` heatmap cells (D1) | `--radius-heatmap-cell` | component · `rounded-heatmap-cell` |
| `4px` | `.doc-swatch` (boards) | `--doc-swatch-radius` | gallery · `var()` |
| `5px` | `.fref` (F5) | `--radius-figure-ref` | component · `rounded-figure-ref` |
| `6px` | `.cs-tag`; `.src` (F5) | `--radius-sm` | primitive · `rounded-sm` |
| `7px` | `.cs-seg button` | `--radius-seg-item` | component · `rounded-seg-item` |
| `7px` | `.rk` (E6) | `--radius-rank-badge` | component · `rounded-rank-badge` |
| `8px` | `.cs-btn--sm`, `.cs-iconbtn--sm` | `--radius-control-sm` | component · `rounded-control-sm` |
| `8px` | `.src` (D4) | `--radius-source-link` | component · `rounded-source-link` |
| `9px` | the rail's logo square, 30 px (five app screens) | `--radius-logo-sm` | component · `rounded-logo-sm` |
| `10px` | icon tiles: D1 "Latest report", E6 "The report", `.ap-ic` (E7) | `--radius-md` | primitive · `rounded-md` |
| `12px` | `.cs-btn--lg` | `--radius-control-lg` | component · `rounded-control-lg` |
| `12px` | `.cs-bulkbar`, `.cs-toast` | `--radius-bar` | component · `rounded-bar` |
| `12px` | `.cs-bottom-item` | `--radius-bottom-item` | component · `rounded-bottom-item` |
| `14px` | the sign-in logo square, 48 px (A1) | `--radius-logo-lg` | component · `rounded-logo-lg` |
| `20px` | the sign-in card (A1) | `--radius-sign-in-card` | component · `rounded-sign-in-card` |
| `999px` | `.cs-pill`, `.cs-chip`, `.cs-chip-x`, `.cs-switch` and its thumb, `.cs-progress`, `.cs-conf-bar`, `.cs-nav-item`, `.cs-nav-count`, `.cs-ws`, `.cs-ws-mark`, `.cs-avatar`, `.cs-bottom-ic`, `.cs-dot`; `.step-dot` (F5) | `--radius-full` | primitive · `rounded-full`, which must give 999 px |

## 2. Spacing

Padding, margin and gap. Tokens exist for 4, 8, 12, 16, 24, 32 and 48 px: the export's `--space-1` to `--space-12`, emitted as `--spacing-1` to `--spacing-12`. Block-start is the top; inline-start is the leading side.

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `-12px` | a tertiary button pulled to the text edge: D1 summary-card links; Cards board | `--spacing-3`, negative | primitive · `-ms-3` |
| `-8px` | a small tertiary button pulled to the card's end in a head row: D1 "Open map", D4 "All fault signatures" | `--spacing-2`, negative | primitive · `-me-2` |
| `-6px` | `.cs-chip-x` pulled to the chip's end | `--spacing-chip-remove-pull` (6px) | component · `-me-chip-remove-pull` |
| `-6px` | D1 summary-card links pulled into the bottom padding | `--spacing-card-links-pull` (6px) | component · `-mb-card-links-pull` |
| `-6px` | F5 hint line pulled up under the reply actions | `--spacing-action-hint-pull` (6px) | component · `-mt-action-hint-pull` |
| `-1px` | `.cs-tab` overlaps the tab list's hairline | `--spacing-hairline` (1px), negative | component · `-mb-hairline` |
| `0px` | resets and zero sides: list and `dl` margins, table cards, `margin: 0 auto` on main, the block side of pill and row paddings | `--spacing-0` (**inferred**, ADR 0012: the token theme drops the spacing multiplier) | component · `m-0`, `p-0`, `py-0`, `mx-auto` |
| `1px` | D4 "Suggested actions": the checkbox nudged to the first text line | `--spacing-check-nudge` | component · `mt-check-nudge` |
| `1px` | `.fref` inline margin (F5) | `--spacing-figure-ref-margin` | component · `mx-figure-ref-margin` |
| `2px` | a 16 px icon nudged onto a 20 px first line: `.cs-banner--*` icons, `.doc-rule` icons | `--spacing-icon-nudge` | component · `mt-icon-nudge` |
| `2px` | `.cs-seg` gap | `--spacing-seg` | component · `gap-seg` |
| `2px` | `.cs-rail` gap | `--spacing-rail-items` | component · `gap-rail-items` (not `rail`, which is the 240 container: `w-rail` must reach it) |
| `2px` | `.cs-bottom-item` gap, icon pill to label | `--spacing-bottom-label` | component · `gap-bottom-label` |
| `2px` | `.cs-menu` gap | `--spacing-menu-stack` | component · `gap-menu-stack` |
| `2px` | lines of one text block: page-header title and meta (D1, E6, E7); label and value (D4 "How serious", D4 note facts); E7 "Why it waits"; E7 side-card head; D1 health text | `--spacing-stack-text` | component · `gap-stack-text`, `mb-stack-text` |
| `2px` | D1 heatmap, above the date axis | `--spacing-heatmap-axis` | component · `mt-heatmap-axis` |
| `3px` | `.cs-seg` padding | `--spacing-seg-track` | component · `p-seg-track` |
| `3px` | D1 heatmap grid gap | `--spacing-heatmap` | component · `gap-heatmap` |
| `4px` | `.cs-pill`, `.cs-sort` and `.cs-tabs` gaps; `.cs-ws` start padding; `.cs-bottombar` block padding; `.cs-menu-label` end padding; `.cs-menu-sep` block margin; screens: dialog head, KPI cards, label rows, Accept and Reject, E6 `dl` rows, `.ev:first-of-type`, `.fref` inline padding, F5 subject and list | `--spacing-1` | primitive · `gap-1`, `ps-1`… |
| `6px` | `.cs-kbd` inline padding | `--spacing-kbd-pad` | component · `px-kbd-pad` |
| `6px` | `.cs-field` gap: label, control, message | `--spacing-field` | component · `gap-field` |
| `6px` | `.cs-error` gap: icon to message | `--spacing-field-error` | component · `gap-field-error` |
| `6px` | `.cs-chip` gap | `--spacing-chip` | component · `gap-chip` |
| `6px` | `.cs-tag` inline padding | `--spacing-tag-pad` | component · `px-tag-pad` |
| `6px` | `.cs-table--compact th` block padding | `--spacing-table-head-compact` | component · `py-table-head-compact` |
| `6px` | `.cs-nav-group` block-end padding | `--spacing-nav-group-end` | component · `pb-nav-group-end` |
| `6px` | `.cs-nav-count` inline padding | `--spacing-nav-count-pad` | component · `px-nav-count-pad` |
| `6px` | `.cs-crumbs` gap | `--spacing-crumbs` | component · `gap-crumbs` |
| `6px` | `.cs-menu` padding; `.cs-menu-sep` inline margin | `--spacing-menu-pad` | component · `p-menu-pad`, `mx-menu-pad` |
| `6px` | the small pill's inline padding (D1 KPI card, E7 items, F5 recipients) | `--spacing-pill-sm-pad` | component · `px-pill-sm-pad` |
| `6px` | an icon, swatch, tag or pill beside its label: legends (D1, D4); E6 "Open episode" and "1 figure held back"; D4 For and Against heads, "Written by CellScribe"; tagged rows (D4, E7); F5 address and pill; A1 single sign-on note | `--spacing-inline-mark` | component · `gap-inline-mark` |
| `6px` | the row gap of a wrapping inline row: legends (D1, D4), D4 headline figure line, A1 footer | `--spacing-wrap-row` | component · `gap-y-wrap-row` |
| `6px` | parts of a small group: E6 stat cards; D1 and E6 short lists; D4 note label and text; F5 paragraph and list; `.frow`; page-header title and pill row (D4, F5); A1 button and its note | `--spacing-stack-tight` | component · `gap-stack-tight` |
| `6px` | D4 "Likely causes" head, margin below | `--spacing-cause-list-head` | component · `mb-cause-list-head` |
| `6px` | pills or source buttons in a wrapping row (F5 gate checks, F5 sources) | `--spacing-mark-row` | component · `gap-mark-row` |
| `6px` | `.src` gap (D4, F5) | `--spacing-source-link-gap` | component · `gap-source-link-gap` |
| `7px` | rail dividers, block margin | `--spacing-rail-divider` | component · `my-rail-divider` |
| `8px` | every use (stylesheet 17, screens 62) | `--spacing-2` | primitive · `gap-2`, `p-2`… |
| `9px` | `.rule` block padding (E7) | `--spacing-rule-row` | component · `py-rule-row` |
| `10px` | `.cs-textarea` block padding | `--spacing-textarea-block` | component · `py-textarea-block` |
| `10px` | `.cs-check` gap | `--spacing-check` | component · `gap-check` |
| `10px` | `.cs-banner` gap | `--spacing-banner` | component · `gap-banner` |
| `10px` | `.cs-table th` block padding | `--spacing-table-head` | component · `py-table-head` |
| `10px` | `.cs-nav-item` gap, icon to label | `--spacing-nav-icon` | component · `gap-nav-icon` |
| `10px` | `.cs-ws` inline-end padding | `--spacing-ws-end` | component · `pe-ws-end` |
| `10px` | `.cs-menu-item` gap and inline padding; `.cs-menu-label` inline padding | `--spacing-menu-item-pad` | component · `gap-menu-item-pad`, `px-menu-item-pad` |
| `10px` | the rail's logo row: logo square to wordmark | `--spacing-rail-wordmark` | component · `gap-rail-wordmark` |
| `10px` | the rail's logo row: margin below | `--spacing-rail-logo-after` | component · `mb-rail-logo-after` |
| `10px` | a banner inside a card, block padding (D4 number check, E7 agent level) | `--spacing-banner-compact` | component · `py-banner-compact` |
| `10px` | card stack, tight: D1 "Waiting for you" and "Latest report", E7 side card, F5 "Recipients", D4 note facts | `--spacing-card-tight` | component · `gap-card-tight` |
| `10px` | block-end padding before rows that bring their own padding: E6 notes head, D4 "Likely causes" | `--spacing-card-list-end` | component · `pb-card-list-end` |
| `10px` | D4 cause rows, block padding | `--spacing-cause-row` | component · `py-cause-row` |
| `10px` | `.frow` block padding (F5) | `--spacing-figure-source-row` | component · `py-figure-source-row` |
| `10px` | `.src` inline padding (D4) | `--spacing-source-link-pad` | component · `px-source-link-pad` |
| `10px` | `.step` gap, dot to text (F5) | `--spacing-timeline-step` | component · `gap-timeline-step` |
| `10px` | between timeline steps (F5) | `--spacing-timeline` | component · `gap-timeline` |
| `12px` | every use (stylesheet 16, screens 57) | `--spacing-3` | primitive · `p-3`… |
| `14px` | `.cs-banner` inline padding | `--spacing-banner-inline` | component · `px-banner-inline` |
| `14px` | A1 head: logo to title | `--spacing-sign-in-head` | component · `gap-sign-in-head` |
| `14px` | card stack, loose: D1 "Today's load", E6 "The report", D4 "What happened" and "Note", F5 "Draft reply" | `--spacing-card-loose` | component · `gap-card-loose` |
| `14px` | a card head row holding a small button or control, block-start padding: D1 "Top issues" and "Network health", E6 issues toolbar and notes head | `--spacing-card-head-start` | component · `pt-card-head-start` |
| `14px` | a hairline-separated action row, block-start padding (D4 note, F5 reply) | `--spacing-card-actions` | component · `pt-card-actions` |
| `14px` | `dl` column gap (E6 episodes, F5 recipients) | `--spacing-meta-list` | component · `gap-x-meta-list` |
| `14px` | D1 heatmap legend, column gap | `--spacing-heatmap-legend` | component · `gap-x-heatmap-legend` |
| `14px` | E7 approval item, row gap when it wraps | `--spacing-approval-item-row` | component · `gap-y-approval-item-row` |
| `16px` | every use (stylesheet 8, screens 52) | `--spacing-4` | primitive · `p-4`… |
| `18px` | card block padding: D1 summary cards, E6 episodes, D4 cards, E7 side card, F5 main cards | `--spacing-card-block` | component · `py-card-block` |
| `18px` | compact card inline padding: D1 KPI cards and "Network health", E6 stat cards, E7 items; E7 tables' first and last cells | `--spacing-card-compact-inline` | component · `px-card-compact-inline` |
| `18px` | D4 trend legend, column gap | `--spacing-trend-legend` | component · `gap-x-trend-legend` |
| `20px` | `.cs-btn--lg` inline padding | `--spacing-btn-lg-inline` | component · `px-btn-lg-inline` |
| `20px` | card inline padding: D1, E6, D4, E7 side card, F5; table-card heads and footers; first and last cells of tables in cards (D1, E6) | `--spacing-card-inline` | component · `px-card-inline`, `ps-card-inline` |
| `20px` | between page regions: `main` on the five app screens; the column gap on E7 and F5 | `--spacing-page-region` | component · `gap-page-region` |
| `20px` | main's block-start padding under breadcrumbs (E6, D4, F5) | `--spacing-page-top-crumbs` | component · `pt-page-top-crumbs` |
| `20px` | A1 page inline padding (main and footer) | `--spacing-sign-in-inline` | component · `px-sign-in-inline` |
| `20px` | A1 footer, column gap | `--spacing-sign-in-footer` | component · `gap-x-sign-in-footer` |
| `20px` | E7 approval item, column gap | `--spacing-approval-item-column` | component · `gap-x-approval-item-column` |
| `20px` | F5 reply list indent | `--spacing-list-indent` | component · `ps-list-indent` |
| `22px` | A1 sign-in card gap | `--spacing-sign-in-card-gap` | component · `gap-sign-in-card-gap` |
| `24px` | `.cs-drop` and `.cs-dialog` padding; `.cs-topbar` inline padding (class); main's block-start padding (D1, E7); A1 footer block-end padding | `--spacing-6` | primitive · `p-6`… |
| `28px` | page inline padding at 1440: top bar and main (five app screens) | `--spacing-page-inline` | component · `px-page-inline` |
| `28px` | D4 evidence columns, column gap | `--spacing-evidence` | component · `gap-x-evidence` |
| `32px` | A1 sign-in card padding | `--spacing-8` | primitive · `p-8` |
| `36px` | `.cs-inputwrap > .cs-input` inline-start padding, room for the leading icon | `--spacing-input-icon-start` | component · `ps-input-icon-start` |
| `40px` | main's block-end padding (five app screens) | `--spacing-page-bottom` | component · `pb-page-bottom` |
| `40px` | `.doc` gap (boards) | `--doc-gap` | gallery · `var()` |
| `48px` | A1 main's block padding; A1 password input's inline-end padding | `--spacing-12` | primitive · `py-12`, `pe-12` |
| `56px` | `.doc` padding (boards) | `--doc-padding` | gallery · `var()` |

## 3. Type styles

Weight, size and line height as rendered. The first 30 rows are the 24 styles `literal-values.md` counts on the six screens (six styles have two meanings); the last 7 are stylesheet styles it leaves out. Each `--text-*` token carries its line height, weight and, where noted, tracking, so one utility sets the whole style; `font-sans` or `font-mono` sets the family.

| Style | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `500 14px/20px` | figures in tables and lists (Type board "figure") | `--text-figure` | primitive · `text-figure` |
| `500 14px/20px` | control labels: `.cs-btn`, `.cs-nav-item`, `.cs-ws`, `.cs-tab`; the current crumb | `--text-control` | component · `text-control` |
| `400 13px/20px` | secondary lines: page-header meta, card lines, short lists, `dl`, "Why it waits", step text; `.cs-banner`, `.cs-conf` | `--text-secondary` | component · `text-secondary` |
| `500 12px/16px` | `.cs-label` (with 0.01em), `.cs-pill`, `.cs-chip`, table headers, `.cs-nav-group`, `.cs-menu-label`, A1 "Forgot password?" | `--text-label` | primitive · `text-label`; `tracking-label` on labels |
| `400 14px/20px` | body: tables, menu items, checkboxes, crumbs, toasts, inputs | `--text-body` | primitive · `text-body` |
| `400 12px/16px` | meta lines, `.cs-help`, `.cs-error`, notes under cards | `--text-meta` | primitive · `text-meta` |
| `600 14px/20px` | `.cs-card-title`; bold names in cards | `--text-card-heading` | primitive · `text-card-heading` |
| `600 14px/20px` | the primary button's label (`.cs-btn--primary` sets 600) | `--text-control` with `--font-weight-semibold` | component · `text-control font-semibold` |
| `500 11px/16px` | `.cs-tag`, `.cs-kbd`, small pills (D1, E7, F5) | `--text-mark` | component · `text-mark` |
| `500 13px/20px` | emphasised secondary text: coloured counts (D1, E6), D1 list names, E6 cause names, D4 "23.0 points below", F5 step titles | `--text-secondary-strong` | component · `text-secondary-strong` |
| `500 13px/20px` | `.cs-seg button` | `--text-control-sm` | component · `text-control-sm` |
| `600 12px/16px` | `.cs-ws-mark`, `.cs-avatar`, `.rk` | `--text-badge` | component · `text-badge` |
| `600 14px/22px` | figures in prose: `.fig` (D4), `.fref` (F5) | `--text-prose-figure` | component · `text-prose-figure` |
| `600 24px/32px` | `.cs-figure-lg`, −0.01em, tabular | `--text-figure-lg` | primitive · `text-figure-lg tabular-nums` |
| `400 14px/22px` | note and reply text: D4 note, F5 email and draft | `--text-prose` | component · `text-prose` |
| `600 13px/20px` | bold lead-ins in banners (D4, E7, F5); figures in `.frow` (F5) | `--text-secondary-bold` | component · `text-secondary-bold` |
| `400 12px/20px` | 12 px text on a 20 px line: A1 "or", D1 "Next: tomorrow 07:00", D1 heatmap group names | `--text-meta-inline` | component · `text-meta-inline` |
| `600 20px/28px` | page titles, −0.01em (A1 and the five app screens) | `--text-page-title` | primitive · `text-page-title` |
| `600 20px/28px` | a count in a card head (D1 "Waiting for you") | `--text-head-count` | component · `text-head-count` |
| `600 17px/24px` | the wordmark, −0.01em | `--text-wordmark` | component · `text-wordmark` |
| `600 11px/20px` | `.cs-nav-count` | `--text-count` | component · `text-count` |
| `400 11px/20px` | D1 heatmap dates | `--text-heatmap-axis` | component · `text-heatmap-axis` |
| `600 16px/24px` | section headings on a page (D1 "Key KPIs", E6 "Episodes") | `--text-section-heading` | primitive · `text-section-heading` |
| `600 16px/24px` | `.cs-dialog-title` | `--text-dialog-title` | component · `text-dialog-title` |
| `500 14px/32px` | a unit inside a headline figure: D1 "Mbps", E6 "of 148" | `--text-figure-unit` | component · `text-figure-unit` |
| `600 15px/24px` | A1 "Sign in" button | `--text-sign-in-action` | component · `text-sign-in-action` |
| `600 20px/20px` | D1 health ring score | `--text-ring-score` | component · `text-ring-score` |
| `600 32px/40px` | D4 headline figure (`cs-figure-lg` at 32/40, −0.01em) | `--text-figure-xl` | component · `text-figure-xl` |
| `600 32px/40px` | Type board "reading": field-app live readings, −0.02em | `--text-reading` | primitive · `text-reading` |
| `600 15px/22px` | F5 incoming email subject | `--text-email-subject` | component · `text-email-subject` |
| `400 16px/24px` | Type board "body-mobile"; `.doc-lead` | `--text-body-mobile` | primitive · `text-body-mobile` |
| `500 16px/24px` | `.cs-btn--lg` (600 on primary) | `--text-control-lg` | component · `text-control-lg` |
| `500 11px/14px` | `.cs-bottom-item` | `--text-bottom-item` | component · `text-bottom-item` |
| `400 11px/14px` | `.cs-spark .s-axis` | `--text-axis` | component · `text-axis` |
| mono `400 12px/16px` | `.cs-mono`, `.doc-spec` (Type board "code") | `--text-code` | primitive · `font-mono text-code` |
| mono `500 12px/16px` | `.src` (D4) | `--text-source-link` | component · `font-mono text-source-link` |
| mono `500 11px/16px` | `.src` (F5) | `--text-source-link-sm` | component · `font-mono text-source-link-sm` |

## 4. Durations

Tokens exist for 120, 160 and 200 ms (`--dur-fast`, `--dur-menu`, `--dur-panel`), and `--dur-fade` (200 ms) for the fades kept under reduced motion, which the reduced-motion block leaves alone (approved, P152). Tailwind has no duration namespace as far as this plan knows, so utilities read them as `duration-(--dur-fast)`; Tailwind's default transition duration and curve are set to `--dur-fast` and `--ease-enter` (both confirmed at step 2.2).

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `0.9s` | `.cs-btn.is-loading .cs-ic`: the loading spin, linear, endless | `--dur-spinner`, inside `--animate-spinner` | component · `animate-spinner` |
| `1.6s` | `.cs-skel`: the pulse, ease-in-out, endless | `--dur-skeleton`, inside `--animate-skeleton` | component · `animate-skeleton` |
| `44` · `0.35` · `0.5` | the glow's radius in the image's pixels, and the point and opacity where its fall-off slows (P172) | `script.ground.glow` · `.knee` · `.kneeOpacity` | the TypeScript object, `tokens.ground` |

## 5. Colours outside the token blocks

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `rgba(128, 128, 128, 0.3)` | `.doc-swatch` inset ring (boards) | `--doc-swatch-ring` | gallery · `var()` |
| `rgba(0, 0, 0, 0.04)` | `.cs-btn--secondary`: `0 1px 1px …` | `--shadow-btn-secondary` | component · `shadow-(--shadow-btn-secondary)` |
| `#FFFFFF` | `.cs-btn--danger` label | `--color-on-danger` | theme, both themes · `text-on-danger` |
| `#FFFFFF` | `.cs-switch::after`, the thumb | `--color-switch-thumb` | component · `bg-switch-thumb` |
| `rgba(0, 0, 0, 0.2)` | the switch thumb: `0 1px 2px …` | `--shadow-switch-thumb` | component · `shadow-(--shadow-switch-thumb)` |
| `rgba(0, 0, 0, 0.28)` | glass panels on the image: `inset 0 1px 0 var(--glass-edge), 0 12px 32px …` | `--shadow-panel` (`var(--shadow-card)`) | image · `shadow-(--shadow-panel)` |
| `rgba(5, 60, 44, 0.82)` | `.cs-card--tint` on the image; the export's `rgba(16, 185, 129, 0.16)` let the image through and its text fell to 3.6:1 (P161) | `--color-card-tint` (`var(--color-tint)`) | image · `bg-card-tint` |
| `rgba(14, 42, 32, 0.9)` | a pressed chip on the image, whose text fell below 4.5:1 on the export's tint (P161) | `--color-chip-active` (`var(--color-primary-soft)`) | image · `bg-chip-active` |
| `#B2C5BD` | a placeholder on the image, for the same reason (P161) | `--color-placeholder` (the theme's) | image · `placeholder:text-placeholder` |
| `0 0 1px, 2px, 3px, 6px, 10px` of Night | the soft edge of text drawn on the ground, so no letter meets a dot or line of the image directly (P174) | `--shadow-ground-text` (`none`) | image · utility `ground-text`; `plain-text` takes it off again |
| `320px` · `160px` | the Select's list at its highest; the least height a dialog's scrolling rows keep on a phone (3.2) | `--spacing-select-list` · `--spacing-dialog-body-min` | shared |
| `680px` | running text on wide screens keeps its 1440 width (P171) | `--container-running-text` | shared · `wide:max-w-running-text` |
| `rgba(255, 255, 255, 0.03)` | table headers on the image | `--color-table-head` (`var(--color-surface-2)`) | image · `bg-table-head` |
| `rgba(255, 255, 255, 0.04)` | table row hover on the image | `--color-table-row-hover` (`var(--color-surface-2)`) | image · `hover:bg-table-row-hover` |
| `rgba(255, 255, 255, 0.06)` | `.cs-ws` and `.cs-btn--secondary` fill on the image | `--color-control-fill` (`var(--color-surface-1)`) | image · `bg-control-fill` |
| `rgba(234, 242, 238, 0.16)` | their border on the image | `--color-control-edge` (`var(--color-border-strong)`) | image · `border-control-edge` |
| `rgba(255, 255, 255, 0.10)` | the secondary button's hover on the image | `--color-control-fill-hover` (`var(--color-surface-2)`) | image · `hover:bg-control-fill-hover` |

**The rest of the image ground.** These swaps carry no literal of their own; with the rows above they reproduce `.cs-on-image`.

| Theme variable | Default | On the image ground | Used by |
| --- | --- | --- | --- |
| `--color-border` · `--color-surface-2` · `--color-surface-3` | the theme's value | `var(--color-glass-line)` · `rgba(234, 242, 238, 0.05)` · `rgba(234, 242, 238, 0.09)` | every hairline and soft surface (the export's three overrides) |
| `--color-panel` | `var(--color-surface-1)` | `var(--color-glass-panel)` | cards, table frames |
| `--color-rail-panel` · `--color-rail-edge` | `var(--color-rail-bg)` · `var(--color-rail-border)` | `var(--color-glass-panel)` · `var(--color-glass-line)` | the rail and its end border; its dividers keep `--color-rail-border` |
| `--color-card-tint-edge` · `--shadow-panel-flat` | `transparent` · `none` | `var(--color-glass-line)` · as `--shadow-panel` | tinted and flat cards, which become panels on the image |
| `--panel-backdrop` | `none` | `blur(var(--blur-panel)) saturate(var(--glass-saturation))` | cards, table frames, the rail (recipe `panel-backdrop`) |
| `--color-topbar` | `var(--color-bg)` | `transparent` | the top bar |
| `--color-dot-ring` | `var(--color-surface-1)` | `var(--color-night)` | the notification dot's ring |

The export's rule order also gives a pressed or disabled secondary button the faint fill on the image; no capture shows it, so the off-image states apply.

## 6. Sizes

Widths and heights; the export has no size tokens. Sizes share the spacing namespace (`h-`, `w-`, `size-`, `min-h-`, `min-w-`); page widths and column bases use the container namespace.

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `0px` | `min-width: 0` on flex children: content column, cards, columns | `--spacing-0` | component · `min-w-0` |
| `1px` | `.cs-divider`, `.cs-menu-sep` height; the A1 "or" rules | `--spacing-hairline` | component · `h-hairline` |
| `1px` | `.cs-sr` width and height (E6) | none | — · Tailwind's `sr-only`: the same 1 × 1 clip, plus a −1 px margin that shows nothing |
| `2px` | D4 legend line mark, thickness | `--spacing-legend-line-thickness` | component · `h-legend-line-thickness` |
| `6px` | `.cs-progress`, `.cs-conf-bar` height | `--spacing-meter` | component · `h-meter` |
| `8px` | `.cs-dot` | `--spacing-dot` | component · `size-dot` |
| `10px` | D4 legend swatch height | `--spacing-legend-swatch-height` | component · `h-legend-swatch-height` |
| `12px` | the small pill's icon (D1, E7, F5) | `--spacing-pill-icon-sm` | component · `size-pill-icon-sm` |
| `14px` | `.cs-ic--14`; `.cs-pill .cs-ic` | `--spacing-icon-sm` | component · `size-icon-sm` |
| `14px` | D1 heatmap legend swatches | `--spacing-heatmap-swatch` | component · `size-heatmap-swatch` |
| `14px` | D4 legend swatch width | `--spacing-legend-swatch-width` | component · `w-legend-swatch-width` |
| `16px` | `.cs-ic` | `--spacing-icon` | component · `size-icon` |
| `16px` | D4 legend line mark, length | `--spacing-legend-line-length` | component · `w-legend-line-length` |
| `16px` | `.doc-swatch` (boards) | `--doc-swatch-size` | gallery · `var()` |
| `18px` | `.cs-check input` | `--spacing-check-box` | component · `size-check-box` |
| `18px` | `.hm` height (D1) | `--spacing-heatmap-cell` | component · `h-heatmap-cell` |
| `20px` | `.cs-ic--20` | `--spacing-icon-lg` | component · `size-icon-lg` |
| `20px` | `.cs-kbd` height | `--spacing-kbd` | component · `h-kbd` |
| `20px` | `.cs-tag` height | `--spacing-tag` | component · `h-tag` |
| `20px` | `.cs-switch::after`, the thumb | `--spacing-switch-thumb` | component · `size-switch-thumb` |
| `20px` | `.cs-chip-x` | `--spacing-chip-remove` | component · `size-chip-remove` |
| `20px` | `.cs-nav-count` min-width and height | `--spacing-nav-count` | component · `h-nav-count`, `min-w-nav-count` |
| `20px` | the small pill's height (D1, E7, F5) | `--spacing-pill-sm` | component · `h-pill-sm` |
| `20px` | `.step-dot` and its grid column (F5) | `--spacing-timeline-dot` | component · `size-timeline-dot` |
| `24px` | `.cs-ic--24` | `--spacing-icon-xl` | component · `size-icon-xl` |
| `24px` | `.cs-check` min-height: the pointer target | `--spacing-target-pointer` | component · `min-h-target-pointer` |
| `24px` | `.cs-switch` height | `--spacing-switch-height` | component · `h-switch-height` |
| `24px` | `.cs-pill` height; F5 outline pill | `--spacing-pill` | component · `h-pill` |
| `24px` | `.rk` (E6) | `--spacing-rank-badge` | component · `size-rank-badge` |
| `24px` | `.src` height (F5) | `--spacing-source-link-sm` | component · `h-source-link-sm` |
| `28px` | `.cs-ws-mark` | `--spacing-ws-mark` | component · `size-ws-mark` |
| `28px` | `.cs-bottom-ic` height | `--spacing-bottom-icon-height` | component · `h-bottom-icon-height` |
| `28px` | `.src` height (D4) | `--spacing-source-link` | component · `h-source-link` |
| `30px` | `.cs-seg button` height | `--spacing-seg-item` | component · `h-seg-item` |
| `30px` | the rail's logo square | `--spacing-logo-sm` | component · `size-logo-sm` |
| `32px` | `.cs-btn--sm`, `.cs-iconbtn--sm`, `.cs-chip` | `--spacing-control-sm` | component · `h-control-sm`, `size-control-sm` |
| `32px` | `.cs-table--compact td` | `--spacing-table-row-compact` | component · `h-table-row-compact` |
| `32px` | `.cs-avatar` | `--spacing-avatar` | component · `size-avatar` |
| `32px` | D4 "Severity": a row as tall as the headline figure's line | `--spacing-figure-slot` | component · `h-figure-slot` |
| `36px` | `.cs-nav-item` | `--spacing-nav-item` | component · `h-nav-item` |
| `36px` | `.cs-ws` | `--spacing-ws` | component · `h-ws` |
| `36px` | `.cs-menu-item` | `--spacing-menu-item` | component · `h-menu-item` |
| `40px` | `.cs-btn`, `.cs-iconbtn`, `.cs-input`, `.cs-select`, `.cs-tab` | `--spacing-control` | component · `h-control`, `size-control` |
| `40px` | `.cs-switch` width | `--spacing-switch-width` | component · `w-switch-width` |
| `40px` | icon tiles (D1, E6, `.ap-ic`) | `--spacing-icon-tile` | component · `size-icon-tile` |
| `40px` | E6 rank column | `--spacing-rank-column` | component · `w-rank-column` |
| `44px` | `.cs-conf-bar` width | `--spacing-conf-bar` | component · `w-conf-bar` |
| `44px` | `.cs-table .sel` width | `--spacing-table-select` | component · `w-table-select` |
| `44px` | A1 inputs and buttons | `--spacing-control-touch` | component · `h-control-touch` |
| `44px` | the rail's logo row | `--spacing-rail-logo` | component · `h-rail-logo` |
| `44px` | the account button in the top bar (five app screens) | `--spacing-account-button` | component · `w-account-button` |
| `48px` | `.cs-btn--lg` | `--spacing-control-lg` | component · `h-control-lg` |
| `48px` | `.cs-table td` | `--spacing-table-row` | component · `h-table-row` |
| `48px` | `.cs-bulkbar` height; `.cs-toast` min-height | `--spacing-bar` | component · `h-bar`, `min-h-bar` |
| `48px` | `.cs-bottom-ic` width | `--spacing-bottom-icon-width` | component · `w-bottom-icon-width` |
| `48px` | the sign-in logo square | `--spacing-logo-lg` | component · `size-logo-lg` |
| `56px` | `.cs-topbar`, the class height | `--spacing-topbar` | component · `h-topbar` |
| `56px` | `.cs-bottom-item` min-width | `--spacing-bottom-item` | component · `min-w-bottom-item` |
| `64px` | `.cs-bottombar` | `--spacing-bottombar` | component · `h-bottombar` |
| `64px` | the app's top bar, min-height (S13) | `--spacing-topbar-app` | component · `min-h-topbar-app` |
| `72px` | the health ring (D1) | `--spacing-health-ring` | component · `size-health-ring` |
| `96px` | `.cs-textarea` min-height | `--spacing-textarea-min` | component · `min-h-textarea-min` |
| `96px` | D4 cause meters | `--spacing-conf-bar-lg` | component · `w-conf-bar-lg` |
| `188px` | D1 summary cards, min-height | `--spacing-summary-card-min` | component · `min-h-summary-card-min` |
| `220px` | `.cs-menu` min-width | `--spacing-menu-min` | component · `min-w-menu-min` |
| `220px` | D4 cause names, min-width | `--spacing-cause-name-min` | component · `min-w-cause-name-min` |
| `240px` | the rail: max-width and basis | `--container-rail` | component · `max-w-rail`, `basis-rail` |
| `420px` | the A1 card, max-width | `--container-sign-in-card` | component · `max-w-sign-in-card` |
| `520px` | D4 signature table, min-width | `--container-signature-table` | component · `min-w-signature-table` |
| `620px` | tables in half-width cards (D1 "Top issues", E6 notes), min-width | `--container-card-table` | component · `min-w-card-table` |
| `820px` | `.doc-lead` max-width (boards) | `--doc-lead-max` | gallery · `var()` |
| `1000px` | E6 issues table, min-width | `--container-issues-table` | component · `min-w-issues-table` |
| `1180px` | main, max-width | `--container-page` | component · `max-w-page` |
| `1520px` | main from 1600, max-width (approved, P156; no board) | `--container-page-wide` | component · `wide:max-w-page-wide` |
| `383px` · `368px` · `396px` · `381px` | the side columns from 1600, max-width: their widths at 1440 on D1 and E6, E7, D4 and F5 (approved, P156; the values measured in 3.1a) | `--container-split-side-wide` · `--container-list-side-wide` · `--container-detail-side-wide` · `--container-review-side-wide` | component · `wide:max-w-…` |
| `307px` | E7's card actions from 1600, min-width: the widest set ("Approve and send"), so "Why it waits" starts at one place on every card (P173) | `--container-approval-actions-wide` | component · `wide:min-w-approval-actions-wide` |

## 7. Values the count missed

`list-literals.mjs` reads only hex and `rgba` colours, the six base screens, and widths, heights, paddings, margins, gaps, radii and durations. The checks block every pixel value in a class string, so these need tokens too.

**7.1 Colour mixes and composed shadows**

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `color-mix(in srgb, var(--on-inverse) 12%, transparent)` | a tertiary button's hover inside `.cs-bulkbar` | `--color-bar-action-hover` | component · `hover:bg-bar-action-hover` |
| `color-mix(in srgb, var(--on-nav-active) 16%, transparent)` | `.cs-nav-count` in the current item | `--color-nav-count-current` | component · `group-aria-[current=page]:bg-nav-count-current` |
| `color-mix(in srgb, var(--accent) 16%, transparent)` | two meanings: icon tiles (D1, E6, `.ap-ic` E7); the `.fref` fill (F5) | `--color-icon-tile` · `--color-figure-ref` | component · `bg-icon-tile`, `bg-figure-ref` |
| `color-mix(in srgb, var(--accent) 26%, transparent)` | `.fref:hover` | `--color-figure-ref-hover` | component · `hover:bg-figure-ref-hover` |
| `color-mix(in srgb, var(--primary) 45%, var(--border))` | the accent border: D4 "Note", F5 "Draft reply" | `--color-card-accent` | component · `border-card-accent` |
| `color-mix(in srgb, var(--text) 7%, transparent)`, then 24, 48 and 78 % | `.hm0` to `.hm3` (D1) | `--color-heatmap-0` to `--color-heatmap-3` | component · `bg-heatmap-0`… |
| `color-mix(in srgb, var(--text) 12%, transparent)` | the health ring's track (D1, Cards board) | `--color-ring-track` | component · `stroke-ring-track` |
| `0 8px 24px color-mix(in srgb, var(--primary) 35%, transparent)` | the sign-in logo's glow (A1) | `--shadow-logo-lg` | component · `shadow-(--shadow-logo-lg)` |
| `inset 0 0 0 1px var(--border-strong)` | `.cs-pill--outline` | `--shadow-pill-outline` | component · `shadow-(--shadow-pill-outline)` |
| `inset 0 1px 0 var(--glass-edge), var(--shadow-overlay)` | `.cs-glass` | `--shadow-glass` | component · `var()` in recipe `glass` |
| `0 0 0 2px var(--surface-1)` | `.cs-dot`; Night on the image | `--shadow-dot-ring` | image · `shadow-(--shadow-dot-ring)` |
| `inset 0 0 0 2px var(--critical)` | `.hmc`, a critical day (D1) | `--shadow-heatmap-critical` | component · `shadow-(--shadow-heatmap-critical)` |
| `inset 0 0 0 1.5px var(--border-strong)` | `.step-dot`, a step to do (F5) | `--shadow-timeline-todo` | component · `shadow-(--shadow-timeline-todo)` |
| `inset 0 -1.5px 0 var(--primary-text)` | `.fref` underline (F5) | `--shadow-figure-ref` | component · `shadow-(--shadow-figure-ref)` |

**7.2 Lines, rings and offsets**

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `1px` | every border: cards, tables, inputs, the rail, the top bar, chips, buttons, row dividers | none | — · Tailwind's bare `border`, `border-t`…, which give 1 px; numbered widths are not used |
| `2px` · `2px` · `1.5px` | `.cs-kbd` bottom border; `.cs-tab` underline when selected; `.cs-drop` dashed border | `--kbd-edge` · `--tab-indicator` · `--drop-edge` | component · `var()`, with a length hint |
| `2px` · `2px` | the focus outline's width and offset, every interactive class | `--focus-ring-width` · `--focus-ring-offset` | component · `var()` in recipe `focus-ring` |
| `1px` · `2px` | `.cs-link` underline thickness and offset; the toast button's offset | `--link-underline` · `--link-underline-offset` | component · `var()` in recipe `figure-link` family |
| `2px` · `3px` | `.cs-fig` dotted underline thickness and offset | `--figure-link-underline` · `--figure-underline-offset` | component · `var()` |
| `1.5px` | `.fig` solid underline (D4); its offset is `--figure-underline-offset` | `--figure-note-underline` | component · `var()` |
| `3px` | an open `cs-fig`, radius (Cards board) | `--radius-figure-link-open` | component · `rounded-figure-link-open` |
| `8px` | `.cs-dot` offset from the top and end | `--spacing-dot-offset` | component · `top-dot-offset end-dot-offset` |
| `12px` | `.cs-inputwrap` icon offset, the input's own padding | `--spacing-3` | primitive · `start-3` |
| `10px` · `6px` | offsets from the input's end: `.cs-inputwrap > .cs-kbd`; A1 show-password button | `--spacing-input-kbd-offset` · `--spacing-input-action-offset` | component · `end-input-kbd-offset`, `end-input-action-offset` |
| `2px` · `16px` | `.cs-switch` thumb inset; its travel when on (mirrored right to left) | `--spacing-switch-thumb-inset` · `--spacing-switch-thumb-travel` | component · `top-…`, `start-…`, `translate-x-…` |
| `-4px` · `-8px` | a dialog's or drawer's close button pulled into the corner (Dialogs board) | `--spacing-1`, `--spacing-2`, negative | primitive · `-mt-1 -me-2` |

**7.3 Layout**

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `560px` | the content column's basis beside the rail (`flex: 999 1 560px`) | `--container-shell-content` | component · `basis-shell-content` |
| `560px` | a two-column row's main column: D1 "Top issues", E6 notes | `--container-split-main` | component · `basis-split-main` |
| `300px` | the side column: D1, E6, E7 | `--container-split-side` | component · `basis-split-side` |
| `600px` · `340px` · `320px` | the main column on D4, E7 and F5; D4's side column (`patterns.md` says 300); F5's side column | `--container-detail-main` · `--container-detail-side` · `--container-review-side` | component · `basis-detail-main`… |
| `300px` · `240px` | E7 item: the text block; "Why it waits" (`flex: 0 1 240px`) | `--container-approval-text` · `--container-approval-why` | component · `basis-approval-text`… |
| `300px` · `220px` | grid minimums: D1 summary cards, D1 KPI cards | `--container-summary-grid` · `--container-kpi-grid` | component · `var()` in recipe `grid-fit` |
| `240px` · `420px` | grid minimums: E6 stat cards, E6 episodes | `--container-stat-grid` · `--container-episode-grid` | component · `var()` in `grid-fit` |
| `180px` · `280px` | grid minimums: D4 "How serious", D4 evidence | `--container-figure-grid` · `--container-evidence-grid` | component · `var()` in `grid-fit` |
| `72px` | D1 heatmap label column | `--spacing-heatmap-label` | component · `var()` in the heatmap's column template |
| `680px` | E7 tables, min-width ("Waiting for others", "Decided today") | `--container-approval-table` | component · `min-w-approval-table` |

**7.4 Overlays and the shell** (state boards and foundation boards)

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `460px` | dialog width on the D4, E7 and F5 reject states | `--container-dialog-form` | component · `max-w-dialog-form` |
| `440px` · `560px` | dialog width, and with a preview (Spacing board) | `--container-dialog` · `--container-dialog-preview` | component · `max-w-dialog`, `max-w-dialog-preview` |
| `20px` · `20` · `10` | the space around a dialog in the viewport; the dialog layer's stacking order (state boards); the sticky bars' order, below the dialog layer (C1, approved P55) | `--spacing-dialog-viewport` · `--z-dialog` · `--z-sticky` | component · `p-dialog-viewport`, `z-(--z-dialog)`, `z-(--z-sticky)` |
| `30` · `40` · `50` | the floating layer of menus, popovers, select lists and tooltips, above dialogs they open from; toasts above that; the skip link above everything (P141) | `--z-overlay` · `--z-toast` · `--z-skip` | component · `z-(--z-overlay)`, `z-(--z-toast)`, `z-(--z-skip)` |
| `45` | the Demo data badge, above the frame, overlays and toasts, below the skip link (P148) | `--z-demo-badge` | component · `z-(--z-demo-badge)` |
| `40px` | a loading skeleton's block in a card (05 §11; P141) | `--spacing-skeleton-block` | component · `h-skeleton-block` |
| `72` · `30` · `10` · `3` | the HealthRing's box and radius, the trend chart's plot edge, the sparkline's end dot, in SVG units (P141) | `script.ring.box` · `script.ring.radius` · `script.trend.edge` · `script.spark.dot` | the TypeScript object, `tokens.ring`, `tokens.trend`, `tokens.spark` |
| `16` | the space menus and popovers keep from the viewport's edges, so a phone shows them 16 in from each side (O2, O3, O4 §10; batch 2.4) | `--spacing-4`, read as `script.overlay.collisionPadding` | the TypeScript object, `tokens.overlay`, for Radix `collisionPadding` |
| `480px` | drawer width (Spacing board) | `--container-drawer` | component · `w-drawer` |
| `18px` | drawer padding, block-start and inline (Dialogs board) | `--spacing-drawer-pad` | component · `pt-drawer-pad px-drawer-pad` |
| `64px` · `6px` | the icon rail's width; the gap between its items (Spacing and Navigation boards) | `--spacing-rail-icon` · `--spacing-rail-icon-gap` | component · `w-rail-icon`, `gap-rail-icon-gap` |
| `48px` · `40px` · `36px` · `4px` | the phone top bar's height; the sheet's head row; the sheet handle's width and height (Navigation and Glass boards; named in 1C for C1) | `--spacing-topbar-phone` · `--spacing-sheet-head` · `--spacing-sheet-handle` · `--spacing-sheet-handle-h` | component · `h-topbar-phone`, `h-sheet-head`, `w-sheet-handle`, `h-sheet-handle-h` |
| `22px` · `48px` | the phone sheet's top radius; its rows (Glass board) | `--radius-sheet` · `--spacing-sheet-item` | component · `rounded-t-sheet`, `h-sheet-item` |
| `6px` · `10px` · `8px` | tooltip block and inline padding, radius (Navigation board) | `--spacing-tooltip-block` · `--spacing-tooltip-inline` · `--radius-tooltip` | component · `py-tooltip-block px-tooltip-inline rounded-tooltip` |
| `232px` | the user menu's width (Glass board, "Top bar and menu"; O2, P7, C1-7) | `--container-menu-account` | component · `w-menu-account` |
| `360px` · `600px` · `160px` · `480px` | widths: the notifications menu (Navigation board); the session-ending bar (Dialogs board), and the email column at most (05c, approved P106); the operator's logo in `BrandMark`, at most (G2, approved P65); the width below which an email stacks (05c, approved P106) | `--container-menu-wide` · `--container-session-bar`, and `email-width` in the email output · `--container-brand-logo` · `email-narrow`, email output only | component · `w-menu-wide`, `max-w-session-bar`; email literals (P31) |
| `768px` · `1024px` · `1280px` · `1600px` | breakpoints (Spacing board; 1600 approved, P156) | `--breakpoint-tablet` · `--breakpoint-laptop` · `--breakpoint-desktop` · `--breakpoint-wide` | component · `tablet:`, `laptop:`, `desktop:`, `wide:` |
| `44px` · `48px` | touch targets: the web on touch screens, the field app (Spacing board) | `--spacing-target-touch` · `--spacing-target-field` | component · `min-h-target-touch`… |

**7.5 Type, motion and glass**

| Value | Where used | Theme variable | Layer · use |
| --- | --- | --- | --- |
| `400` · `500` · `600` | font weights (Type board) | `--font-weight-normal` · `--font-weight-medium` · `--font-weight-semibold` | primitive · `font-normal`, `font-medium`, `font-semibold` |
| `-0.01em` · `-0.02em` · `0.01em` | page titles, `.cs-figure-lg`, the wordmark; Type board "reading", `.doc-title`; `.cs-label` | `--tracking-tight` · `--tracking-tighter` · `--tracking-label` | primitive · `tracking-tight`…, also inside the matching `--text-*` tokens |
| `-0.03em` | the Type board's "Aa" sample | `--doc-sample-tracking` | gallery · `var()` |
| `140%` | `saturate()` in `.cs-glass` and the glass panels | `--glass-saturation` | component · `var()` in `--glass-backdrop`, `--panel-backdrop` |
| `0.55` | `cs-pulse` at its low point | `--skeleton-low` | component · `var()` in the skeleton keyframes |
| `0.45` | a disabled IconButton: the Tables board's previous-page button, the Inputs board's next-day button (added in batch 2.4 under P7) | `--opacity-disabled` | component · `disabled:opacity-(--opacity-disabled)` |
| `ease-out` · `ease-in` | motion in and out (Spacing board; the export's transitions); the loops use `linear` and `ease-in-out` inside `--animate-spinner` and `--animate-skeleton` | `--ease-enter` · `--ease-exit` | component · `ease-enter`, `ease-exit` |
| `8px` · `0.98` | the page change's rise; the dialog's start scale (master prompt 8.1) | `--page-rise` · `--dialog-enter-scale` | component · TypeScript, for Motion |

**7.6 Strokes and chart geometry.** Chart components set SVG attributes from the generated TypeScript object; inline geometry is allowed only under `components/data-viz/` (rule 6.5 and the checks' configuration).

| Value | Where used | Token (TypeScript) | Layer · use |
| --- | --- | --- | --- |
| `1.75` | `.cs-ic` stroke | `icon.stroke` | component · lucide's `strokeWidth` |
| `1.75` · `2` · `2.25` | `.s-line`: table sparklines; KPI and episode sparklines (D1, E6); D4 trend line | `chart.line`, `chart.lineKpi`, `chart.lineTrend` | component · TypeScript |
| `1.5` · `4 3` | `.s-cmp` width and dashes | `chart.comparison`, `chart.comparisonDash` | component · TypeScript |
| `1` · `2` | `.s-grid` width; `.s-dot` ring | `chart.grid`, `chart.dotRing` | component · TypeScript |
| `2.5` · `8` | the logo's bars; the health ring's stroke (radius 30 in 72) | `logo.stroke`, `ring.stroke` | component · TypeScript |
| `80 × 24` · `96 × 28` · `200 × 56` · `640 × 196` | sparklines in rows (D1), KPI cards (D1), episode cards (E6); the D4 trend chart | `spark.row`, `spark.kpi`, `spark.episode`, `trend.viewBox` | component · TypeScript |
| `3.5` · `4.5` | D4 dot radii; every point and path | none | — · computed geometry, inline |

## 8. Gallery only

- The foundation boards' own `a` colours (`#1F5A40`, `#0F2A1E`; on the Colour board `#34D399`, `#6EE7B7`) style no element, since the boards hold no plain links. They are not ported.
- `.sw-image` on the Colour board paints `#070E0C`, which is `--color-night`, under the background image.
- The board stages draw scaled demos with their own sizes and two more colours (`rgba(16, 30, 25, 0.7)` on the Colour board, `rgba(15, 42, 30, 0.1)` on the Spacing board). Step 2.3 names them in the gallery token file as it builds each section (Q12 in 05).

## 9. Totals

- All 109 values in `literal-values.md` are mapped: 13 radii (19 rows), 27 spacings (87 rows), 24 type styles (30 rows), 2 durations, 11 colours (12 rows) and 32 sizes (73 rows). Section 3 adds 7 type styles and section 7 about 70 values the count misses.
- The file introduces 307 new theme variables (7 of them gallery-only; `--opacity-disabled` added in batch 2.4; `--spacing-sign-in-card` renamed `--spacing-sign-in-card-gap` in its design review, since `max-w-sign-in-card` read the spacing value before the container one) and 15 TypeScript keys (`overlay.collisionPadding`, read from `--spacing-4`, added in batch 2.4); 21 names are export tokens under their Tailwind names. Every new name holds an export value, or a value the master prompt states (the 8 px rise, the 0.98 scale).
