# Layout patterns

Step 0.2 · 19 Nov 2026 · measured on the six designed screens at 1440 px wide, Midnight on the image. The numbers are in `reference/extracted/measurements.json`; the screenshots are in `reference/screenshots/`.

Each pattern is the model for the undesigned screens named in section 3 of the master prompt.

## The app shell (D1, E6, D4, E7, F5)

| Part | Rule in the export | Measured at 1440 |
| --- | --- | --- |
| Page root | `cs cs-on-image`, flex row that may wrap, at least the viewport high | 1440 wide |
| Rail | `flex: 1 1 240px; max-width: 240px`, padding 16 × 12 | 240 wide, full height |
| Content column | `flex: 999 1 560px; min-width: 0`, a column | 1200 wide |
| Top bar | `min-height: 64px`, padding 12 × 28, bottom hairline | 1200 × 65 (64 plus the 1 px line) |
| Main | `max-width: 1180px`, centred, padding 24 × 28 × 40, column gap 20 | starts at x 250; inner width 1124 |

- Pages with breadcrumbs (E6, D4, F5) use 20 px top padding instead of 24.
- **Rail, top to bottom:** the logo row (44 high, 10 px below it), then three groups of items split by dividers: Home, Worklist, Network health · Analyses, Approvals (with its count), Email agent, Reports, Changes · Ask CellScribe, Knowledge base. A spacer pushes Settings to the bottom.
- **Top bar:** the workspace button on the left; help, notifications (with a red dot) and the avatar on the right.
- **Smaller widths:** the prototype only flips the rail to a horizontal strip below 800 px. The real rules are on the Navigation and the Spacing boards: full rail from 1280, icon rail (64 wide) from 1024, a menu sheet from 768, a bottom bar below 768.

## Page header

- **Plain (D1, E7):** title at 600 20/28 with a 13/20 muted line under it (2 px gap), actions on the right. The row is 50 high.
- **With breadcrumbs (E6, D4, F5):** a 20 px breadcrumb row, 8 px gap, then the title row. Status pills and tags sit beside the title; the meta line under it.
- Actions are right-aligned: secondary first, the one primary button last.

## Dashboard · D1 Home

Model for dashboards.

| Row | Rule | Measured |
| --- | --- | --- |
| Header | title and date line; "Upload files" (secondary) and "Open today's report" (primary) | 1124 × 50 |
| Three summary cards | grid `repeat(auto-fit, minmax(min(300px, 100%), 1fr))`, gap 16 | 3 × 364, 188 high, padding 18 × 20 |
| Key KPIs | heading row (24), 12 px gap, grid `minmax(min(220px, 100%), 1fr)`, gap 16 | 4 × 269, 110 high |
| Table and side card | flex row that wraps, gap 16: `flex: 2 1 560px` and `flex: 1 1 300px` | 725 and 383, 337 high |

- **Summary card:** a head row (600 14/20 title; a pill, a count or a meta line on the right), the body, and links pinned to the bottom. The middle card is the tinted one and carries what waits for the user.
- **KPI card:** a 12/16 label, the value at 600 24/32 with its unit, "vs … normal" in 13/20 muted, and a sparkline on the right. A critical pill sits in the label row.
- **Table card:** zero padding; its own head row with the title and an "Open worklist" link; then a `cs-table`.
- **Health ring:** 72 × 72 beside three lines of text.

## Result summary · E6 Analysis results

Model for result summaries.

| Row | Rule | Measured |
| --- | --- | --- |
| Header | breadcrumbs, title, meta line; "Download Excel" and "Open the report" | 1124 × 78 |
| Four stat cards | grid `minmax(min(240px, 100%), 1fr)`, gap 16 | 4 × 269, 117 high, padding 16 × 18 |
| Episodes | section heading, then grid `minmax(min(420px, 100%), 1fr)`, gap 16 | 2 × 554 |
| Issues table | `cs-tablewrap`: a toolbar (title, hint and a severity segmented control), the table, a footer | 1124 wide; toolbar 62, footer 49 |
| Notes table and report card | flex row, gap 16: `flex: 2 1 560px` and `flex: 1 1 300px` | 725 and 383 |

- **Stat card:** a 12/16 label, the figure at 600 24/32, then one line of pills or muted text. One card is tinted.
- **Episode card:** title with a severity pill, three label and value pairs (When, Where, KPIs), then a footer row split by a hairline: likely shared cause with its confidence, and a link.
- **Issues table columns:** rank badge, cell (with its episode under it), KPI, now against normal, impact, likely cause with confidence, severity, note state.

## Detail and evidence · D4 Issue analysis

Model for detail pages.

| Part | Rule | Measured |
| --- | --- | --- |
| Header | breadcrumbs; title with a severity pill; meta line; "Ask about this issue" and "Open cell page" | 1124 × 86 |
| Body | flex row that wraps, gap 16, aligned to the top | — |
| Main column | `flex: 2 1 600px`, a stack with gap 16 | 712 wide |
| Side column | `aside`, `flex: 1 1 340px`, a stack with gap 16 | 396 wide |

- **Main column, in order:** What happened (the trend chart with a period switch) · How serious (three figures in a grid `minmax(min(180px, 100%), 1fr)`) · Likely causes (rows with a confidence meter and Accept or Reject) · Evidence for the leading cause (two columns, For and Against; every line ends in a button that opens its source rows) · Fault signature that fired (a compact table of conditions).
- **Side column:** the Note card (state pill, the text with underlined figures, the number check, "Data used" and "Not checked", then Approve, Edit, Reject) and Suggested actions (a checklist from the action library). The Note card carries an accent border, as the Draft reply card does on F5.
- The reject dialog is a `cs-dialog` on glass over the scrim: reason chips, a text area, Cancel and a danger button.

## List and queue · E7 Approvals

Model for lists and queues.

| Part | Rule | Measured |
| --- | --- | --- |
| Header | title and one line; a small outline pill on the right ("Email agent level: Advise") | 1124 × 50 |
| Body | flex row that wraps, gap 20, aligned to the top | — |
| List column | `flex: 2 1 600px`, a stack with gap 16 | 736 wide |
| Side card | `aside.cs-card`, `flex: 1 1 300px`, padding 18 × 20 | 368 wide |

- **List column, in order:** tabs with counts · a row of filter chips with counts · one card per item.
- **Item card:** a 40 px icon tile, then a text block (`flex: 1 1 300px`: type label with pills, the title link, a meta line), a "Why it waits" block (`flex: 0 1 240px`, 13/20), and the actions on the right (Review, then Approve, then Reject).
- **Other tabs:** "Waiting for others" and "Decided today" replace the cards with a table.
- **Side card:** "Who approves what": one row per item type with the approver on the right, and an info banner about the agent level at the bottom.

## Review and compose · F5 Reply review

Model for review and compose pages.

| Part | Rule | Measured |
| --- | --- | --- |
| Header | breadcrumbs; title with a type pill; a meta line; "Open the email run" | 1124 × 86 |
| Release banner | `cs-banner--info`, full width | 1124 × 44 |
| Body | flex row that wraps, gap 20, aligned to the top | — |
| Main column | `flex: 2 1 600px`, a stack with gap 16 | 723 wide |
| Side column | `aside`, `flex: 1 1 320px`, a stack with gap 16 | 381 wide |

- **Main column:** the incoming email (avatar, sender, time, subject, body, three gate-check pills) and the draft reply (head with the number check, subject and attachment rows, the text at 14/22 with highlighted figures, then Approve and send, Edit, Reject and a hint line).
- **Side column:** Recipients (From, To with an "Outside your company" pill, Cc) · Release (a timeline of steps) · Figures and their sources (one row per figure).
- **States:** "Waiting for you" shows the banner and the actions; "Approved and sent" replaces both with a success line and extends the timeline.

## Sign-in and setup · A1 Sign in

Model for sign-in and setup screens.

| Part | Rule | Measured |
| --- | --- | --- |
| Page | a column on the image; `main` centres its content, padding 48 × 20 | 1440 × 900 |
| Card | `cs-card`, max 420 wide, padding 32, gap 22, radius 20 | 420 × 544 |
| Footer | one centred row of 12/16 muted text and links, 24 px from the bottom | — |

- **Card, in order:** the logo (48 px) with the title at 600 20/28 and a 14/20 line · an error banner when sign-in fails · the form (two fields 44 high, 16 px apart, and a full-width primary button 44 high) · an "or" divider · the company sign-in button.
- The export's "Single sign-on arrives with V1" line is a design note. The button itself is behind the V1 flag.

## Type in use

The screens use the Type board's scale plus a few sizes it does not list; `docs/design/literal-values.md` counts every one.

| Use | Style |
| --- | --- |
| Page title | 600 20/28 |
| Card and section titles | 600 14/20; section headings on the page 600 16/24 |
| Body and table cells | 400 14/20; figures 500 14/20 |
| Secondary lines | 400 13/20 (not on the Type board; the most used size after 14) |
| Labels, column headers, pills | 500 12/16 |
| Tags and counts | 500 11/16 (not on the Type board) |
| Headline figures | 600 24/32 |
| Reply and note text | 400 14/22 (not on the Type board) |
