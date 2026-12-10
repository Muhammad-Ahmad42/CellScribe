# Step 3.6c · Application-wide consistency audit

28 Nov 2026, on the user's instruction to bring every page to the redesigned Home's look (P243, ADR 0023). Home (D1) is the baseline.

## What exists

| Area | Route | Built? | Screens |
| --- | --- | --- | --- |
| Home | `/w/{id}` | Yes | D1 |
| Worklist | `/w/{id}/issues` | **No, stub** (D2 is batch 3.8) | D4 (one issue) is built |
| Network health | `/w/{id}/network-health` | **No, stub** (D6, batch 3.8) | |
| Analyses | `/w/{id}/analyses` | Yes | E1, E2, E3, E4, E5, E6 |
| Approvals | `/w/{id}/approvals` | Yes | E7, O7 |
| Email agent | `/w/{id}/email-agent` | Yes | F1 to F8 |
| Reports | `/w/{id}/reports` | Yes | G1, G2, O10 |
| Changes | `/w/{id}/changes` | **No, stub** (D9, D10, batch 3.8) | |
| Ask CellScribe | `/w/{id}/ask` | **No, stub** (D11, batch 3.8) | |
| Knowledge base | `/w/{id}/knowledge-base` | **No, stub** (D12, batch 3.8) | |
| Field visits | `/w/{id}/field-visits` | **No, stub** (K13, batch 3.8) | |
| Manager | `/w/{id}/manager` | **No, stub** (H1 to H3, batch 3.8) | |
| Settings | `/w/{id}/settings/*`, `/org/*`, `/account/*` | Yes, except V1 pages (integrations, sites, devices: batch 3.8) | I1, I2, J1 to J4, J6 to J8, J10 to J14, J20, J21 |

A stub renders its title and crumbs over an empty body (`components/layout/route-stub.tsx`, batch 2.4); it has nothing to restyle until its screen is built.

## Shared shell

- One frame for every signed-in page: `AppShell` → `FrameBody` (rail, top bar, `main`), from `app/(app)` layouts. No page has its own sidebar or top bar.
- One ground: `AmbientBackground` in the root layout, drawn once per document (checked: one globe in the HTML of sign-in, workspaces, Home and profile) and kept across client navigation. Sign-in pages use `AuthShell` over the same ground.
- One page header: `PageHeader` (title, meta line, crumbs, actions); Home uses its `greeting` size.
- Tokens: one source, `packages/tokens/src/tokens.json`; no feature defines its own colour.

## Inconsistencies found (built pages)

| # | Where | What | Fix |
| --- | --- | --- | --- |
| 1 | E6, G2, F1 | Three stat-card variants (`analyses/stat-card.tsx`, `reports/report-stat-card.tsx`, `email-agent/outcome-card.tsx`) with a 12 px muted label and compact padding, where Home's KPI card has a 14 px label in full text and 24 × 20 padding; the first two are identical files | One kit `StatCard` (`components/ui/stat-card.tsx`) with Home's look; tinted cards take the emerald edge |
| 2 | Every page but Home | The header's meta line is 13 px; Home's is 14 | `PageHeader` meta is 14 px for all |
| 3 | Settings menu | The current item lacked the rail's emerald edge | Done in step 3.6b (shared `--shadow-nav-active`) |
| 5 | E1, E6, D7, E7, F4, the processing queue, G1, J13, J14, column mapping | List filters drawn as chip rows or segmented buttons, while F2 uses labelled dropdowns; D7's segments run off the screen at 390 | The kit's `FilterSelect` and `FilterMultiSelect`; every list filter becomes a labelled dropdown (P257, the user's correction) |
| 6 | Daylight, every page | The globe was hidden in Daylight (the export hid its image there) | Per-theme globe tokens; the globe shows in soft mint in Daylight (P258, the user's correction) |
| 4 | E6 episodes | Severity shown in a pill only, where Home's KPI cards also carry a severity edge | Done in step 3.6b (`SEVERITY_EDGE`) |

Already consistent from tokens and the kit (checked on the 1440 captures of step 3.6b and this step): palette, type scale, card surfaces, borders and radius, buttons, inputs, selects, switches, chips, tabs, segmented controls, tables (40 px rows, tinted head), pills and severity, banners, empty and error states, skeletons, dialogs and menus (glass), charts (smooth lines).

## Not changed, and why

- The seven stub areas: building them is batch 3.8 (functional work with specs, contract and tests), which the user's instruction says needs approval.
- Card titles carry an icon only where Home's do; adding icons to every card would invent meaning the specs do not give.
