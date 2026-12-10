# J6 · Workspace settings

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J6 · Workspace settings [INV · J6] |
| Route | `/w/[workspaceId]/settings/general`, route group `(app)`, inside the app frame (C1) with Settings current; the settings menu shows "Workspace settings" current, first in its "Workspace" group [06b · J6; C1 §4.4]. `/w/[workspaceId]/settings` opens it when it is the first settings page the person may open [06 §3.3] |
| Release | MVP (no flag) |
| Label | confirmed [INV · J6: name, operator, time zone, thresholds; Save]. Region and the field rules come from B3 (P48, P52). Who changes which field is approved, P72 (a). The data-health section is approved, P73; the Workspace ID field is drawn on the Inputs board and settled by P73. The endpoints are **inferred** (04 §9.3: no endpoint changes a workspace) |
| Can see it | `settings.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4] |
| Can act on it | **Decision, P72 (a).** Name, operator name and region: `settings.manage`, the workspace admin. Time zone: `workspaces.manage` (org), the organisation admin; everyone else sees it read only with the Inputs board's line "Set by your organisation admin.". Data-health threshold, stale limit: `settings.manage`, WA. KPI thresholds: `kpis.manage`, WA [06b · J6; DID · Endpoints]. A field the person may not change is read-only, never hidden. The web never compares roles [0009 · C13]. 07b §4 gave the name and region to `workspaces.manage`; its rows now follow P72 and P73 |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design]: `reference/extracted/boards/inputs.html` draws three of its fields with their help lines: "Workspace name" ("Shown in the top bar and on every report."), "Time zone" disabled as "Asia/Riyadh · UTC+03:00" with "Set by your organisation admin.", and "Workspace ID" read-only with "Read-only. Quote it when you contact support." The KPI thresholds sit in E6's table frame with a toolbar [patterns · E6]. Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`, `e6-analysis-results--midnight.png`. The frame and menu are C1's [C1 §4.4].

## 3. Purpose, entry points and exits

Let an admin keep the workspace's name, operator, region and time zone, its data-health limits and each KPI's target and alarm level [INV · J6; ARCH · Security, Roles: the workspace admin configures thresholds].

- **Entry.** The Settings rail item, as the first settings page for Readers [C1 §4.1]; the settings menu; I1 for a workspace the person belongs to (a non-member gets A9 [0009 · C4]) [06b · J6]; the address typed.
- **Exits.** Any settings page through the menu; J8 from the empty KPI table; any rail area. Every exit with unsaved input raises the unsaved-changes guard [06 §10].
- **What it drives.** E4's "Below threshold" pill and banner and M10's "data health falls below the workspace threshold" read the data-health threshold [E4 §8; INV · M10; ARCH · Operations]; the stale banner on E1, D1, F1 and G1 reads the stale limit [02 · N17]; local days and report times follow the time zone [DID · Conventions].

## 4. Layout

Inside C1: main at most 1180, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 the two sit side by side, 20 apart (`gap-page-region`); the content column takes the rest of main (864 at 1440) with no narrower cap. Below 1024 they stack: the menu's full-width secondary Button naming "Workspace settings", then the content column. Widths are worked out from C1's rules; nothing is measured.

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order. C1 §4.4: the `column` variant from 1024; below, the `disclosure` variant naming "Workspace settings" | `SettingsMenu` |
| Content column | Holds the next three regions as a stack, gap 20 (`min-w-0`) | — |
| Page header, plain | Title "Workspace settings"; Mist line "{workspace} · {zone} · UTC{offset}" | `PageHeader` |
| Banner slot | View only, conflict, partial save, save error (section 8) | `Banner`, `ViewOnlyBanner` |
| Workspace card | Card 18 × 20 (`py-card-block px-card-inline`), title "Workspace", fields 16 apart (`gap-4`), each Input or Select 40 high: Workspace name, Operator name, Region, Time zone, Workspace ID | `Card`, `Field`, `Input`, `Select` (typeahead, B3 Q8) |
| Data health card | The same card form, title "Data health": "Data health threshold" and "Stale after" | `Card`, `Field`, `Input` (`inputmode="numeric"`) |
| KPI thresholds | E6's table frame: a toolbar (title, hint), columns "KPI" (name 500, code under it in Mist), "Unit", "Better when", "Target", "Alarm level"; the last two hold 40-high Inputs in the 48 rows; sticky header; it scrolls sideways in its frame below `min-w-card-table` | `Table` in `Card` `p-0 overflow-hidden`, `Input` |
| Form footer | A row: primary "Save changes" at the start | `Button` |

One form, one primary, at its foot (as J1). The three parts save together (section 7).

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card, Field, Input, Select, Table, Button (primary), Banner (warning, critical, info), ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton`, `Gate`, `SectionBoundary` [06 §8, §14]; `SettingsMenu` (C1 §5, for approval with this group). No new component.
- Code home, feature `admin` [06 §2.2]: `components/workspace-settings-form.tsx`, `workspace-details-fields.tsx`, `data-health-fields.tsx`, `kpi-thresholds-table.tsx`, `kpi-threshold-row.tsx`; `schemas/workspace-settings-schema.ts`, `schemas/kpi-threshold-schema.ts`; `services/workspace-settings-service.ts` and `kpi-catalogue-service.ts` (each `.mock.ts`, `.http.ts`); `store/workspace-settings-store.ts`, `store/kpi-catalogue-store.ts` (shared with J8 in the same feature) in the workspace registry [06 §6.3]; `hooks/use-workspace-settings.ts`, `use-kpi-catalogue.ts`. The zone list and its labels come from `lib/format`, as B3. Copy in `admin`.

## 6. Data

Times in the workspace zone; figures tabular; a missing value is "—" with its reason [06 §12].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Settings | `{ id, name, operator_name, region, time_zone, data_health_threshold, stale_after_hours, version }` | — | the two cards | `GET /v1/workspaces/{ws}/settings` (**inferred**) | `features/admin/mocks/workspace-settings.fixtures.ts` · `workspaceSettingsFixtures.northRegion` |
| Workspace name | string | — | trimmed, 2 to 80 (P52) | → `name`; written by `PATCH …/settings` (**inferred**) | `northRegion` ("North region") |
| Operator name | string | — | trimmed, 2 to 120 (P52) | → `operator_name` (B3 · section 6) | "Sample Telecom" |
| Region | string | — | open text, trimmed, 2 to 80 (P48, P52). `data_region` is neither shown nor changed: it comes from the deployment | → `region` | "North" |
| Time zone | IANA zone | — | "Asia/Riyadh · UTC+03:00", the offset today, from `lib/format` [board inputs] | → `time_zone` [DID · Tenancy] | "Asia/Riyadh" |
| Workspace ID | uuid | — | read-only, `font-mono` as the board draws it (approved, P73) | → `id` | `019a8b10-7c2e-7d41-9a3e-5b2f0c8e1a47` (proposed) |
| Data health threshold | integer 0 to 100 | points of 100 | "80" | → `data_health_threshold` (**inferred**: E4's `health_threshold`, M10) | 80 (approved default, P73; as E4's fixture) |
| Stale after | integer | hours | "26" | → `stale_after_hours` (approved, P73) | 26 [02 · N17] |
| Version | integer | — | `If-Match` | → `version` [07b · 2: `core.workspace.version`] | 4 |
| KPI catalogue | page of `{ slot, code, name, unit, better, target, alarm_at, version }` | the KPI's unit | name 500, code Mist; "Higher" or "Lower"; target and alarm in the unit, "—" "No limit set" when null | `GET /v1/workspaces/{ws}/kpis` [DID · Endpoints]; each row written by `PATCH …/kpis/{slot}` with its `If-Match` | `features/admin/mocks/kpi-catalogue.fixtures.ts` · `kpiCatalogueFixtures.exportKpis`, `.empty` |
| Capabilities, zone | `Capability[]` per workspace and organisation; zone | — | which fields are read-only; the header line | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.setupAdmin` (OA and WA), `.workspaceAdminOnly`, `.engineerNoApprovals`, `.twoWorkspaces` (MG; VW in South), `.careAgent` |
| Required roles | display text | — | the view-only line and disabled reasons | the API's `required_roles` [0009 · C13] | "Workspace admins", "Organisation admins" |
| Error | `AppError`, `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, new `.contentChanged` (412, **proposed**); `workspaceSettingsFixtures.invalid` (422) |

`kpiCatalogueFixtures.exportKpis` holds the export's six KPIs until the real list arrives (backlog B14), slots 1 to 6: PSCell change success (%, higher, target 98, alarm 95), SgNB addition success (%, higher, 98, 95), DL throughput (Mbps, higher, null, null), RRC setup success (%, higher, 99, 97), Availability (%, higher, 99, 97), Call drop rate (%, lower, 0.5, 1); the limits are **proposed** fixture values. Scenarios: default; empty (`.empty`); error (503 on the settings read, or on the catalogue alone through a per-feature override); slow; no permission (403); partial and stale behave as default.

**Field rules** (Zod; server `errors[]` land on the same fields; input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Workspace name, Operator name, Region | as B3 (P52) | B3's messages: "Enter a name for the workspace" · "Enter the operator's name" · "Enter the region this workspace covers" · "Use 2 to 80 characters" (120 for the operator) |
| Time zone | one zone from the list | "Choose a time zone" |
| Data health threshold | required; a whole number 0 to 100 (approved, P73) | "Enter a score from 0 to 100" |
| Stale after | required; a whole number 24 to 72 (approved, P73) | "Enter a number of hours from 24 to 72" |
| Target, Alarm level | empty, or a number; 0 to 100 for "%" (approved, P73) | "Enter a number, or leave it empty" · "Use a value from 0 to 100" |
| | the alarm level is on the worse side of the target | "The alarm level must be at or below the target, since higher is better" (or "at or above", for lower) |

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Save changes | Primary "Save changes"; Enter in a card field | Zod check; then, in order, one `PATCH …/settings` with the changed fields, and one `PATCH …/kpis/{slot}` per changed row, each with its `If-Match` and an `Idempotency-Key`, as the store's `write` sends them [06 §6.4]. A changed name or zone refreshes `/v1/me`, so the top bar and formatting follow (inferred) | per field (section 1, approved, P72): `settings.manage` for name, operator and region; `workspaces.manage` (org) for the time zone; `kpis.manage` for KPI rows; disabled with "Nothing to save yet" until a field changes | none; a changed zone shows its line under the field first (section 8) | Toast "Settings saved" | 422: messages under the fields. 412 on a part: the conflict banner. One part fails: the partial-save banner. 5xx or time-out: critical banner. 429: alert toast. Input kept in every case |
| Open file formats and mapping | Small secondary in the empty KPI table | Opens J8 | `sources.read` | none | J8 opens | Disabled with its reason |
| Open another page | The settings menu, the rail | Navigates | the entry's capability | the unsaved-changes guard when the form is dirty [06 §10] | The page changes | — |
| Retry | "Retry" in an error state | Reads that part again | `settings.read` | none | The part fills | The error stays, with its reference |

A read-only field keeps its value focusable and gives its reason in its help line; a disabled Save stays focusable and gives its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | both reads answer | Title "Workspace settings". Workspace card: "Workspace name" help "Shown in the top bar and on every report." [board inputs]; "Operator name" help "The network operator whose KPI files this workspace reads."; "Region" help "The part of the network this workspace covers."; "Time zone" help "Local days and report times follow this zone."; "Workspace ID" help "Read-only. Quote it when you contact support." [board inputs]. Data health card: "Data health threshold" help "A score from 0 to 100. Below it, the file is flagged on its data health page and workspace admins get a service alert."; "Stale after" help "Hours since the last file before pages show the data as stale. 26 by default." KPI thresholds: title "KPI thresholds", hint "The operator's own limits for each KPI. Leave a field empty for no limit."; headers "KPI" · "Unit" · "Better when" · "Target" · "Alarm level". Footer "Save changes" | default |
| Read-only fields | approved, P72 (a): no `workspaces.manage` (org) | Time zone read-only; its help line reads "Set by your organisation admin." [board inputs]. Name, operator and region stay editable for `settings.manage` and read only without it | `meFixtures.workspaceAdminOnly` |
| View only | no write capability at all | ViewOnlyBanner: "**View only.** {requiredRoles} can change these settings." Every field read-only; Save hidden | `meFixtures.engineerNoApprovals` |
| Zone changed | the Time zone differs from the saved one | Warning line under the field, with its icon: "Days already loaded keep their dates. From the next local midnight, files are cut into days in {zone}. The day of the change is marked partial and left out of baselines." (P72; ADR 0010 · J6-Q6) | default, after a change |
| Loading | first read | The header, both card heads at once; fields as a 12 label over a 40 Skeleton; six table rows of 48; `aria-busy="true"` | slow |
| Empty, KPIs | no KPI yet | In the frame: "No KPIs yet" · "KPIs appear when the columns of the first file are mapped." · small secondary "Open file formats and mapping" | empty |
| Error | the settings read fails | In the content column: ErrorState "Couldn't load the workspace settings" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry" | error |
| Error, one part | the catalogue read fails alone | In the frame: "Couldn't load the KPI thresholds" · the cause line · "Nothing was lost." · "Retry"; the cards still work | error for one feature |
| Validation | Zod or a 422 | The messages of section 6; focus moves to the first invalid field | `workspaceSettingsFixtures.invalid` |
| Saving | requests running | The button keeps its label in its loading form; a status says "Saving the settings"; fields read-only until the answers | slow |
| Saved | every part answers | Toast "Settings saved" | default |
| Partial save | one part fails, the others save | Warning banner: "**Some changes weren't saved.** {parts} saved; the rest are still in the form. Try again." | error for one feature, on write |
| Conflict | 412 on a part | Warning banner: "**These settings changed since you opened them.** Fields you didn't touch now show the latest values. Your changes are kept; save again to apply them." | `problemFixtures.contentChanged` |
| Error on save | 5xx or time-out | Critical banner: "Couldn't save the settings. Your changes are kept. Try again." | error on write |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| No permission | no `settings.read`, or 403 on the read | A8 in place; a 403 on save refreshes `/v1/me` and shows the critical banner "You can't change these settings." | no permission; `meFixtures.careAgent` |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | A settings form holds no data age, figures or approvals | partial and stale as default |

## 9. Overlays and emails

- No overlay of its own. O14 at the root; typed values are kept as a draft under P35 [06 §5]. The frame's O1 to O4 [C1]. O4's help (**proposed**): "The workspace's name, operator, region and time zone, its data health limits, and each KPI's target and alarm level."
- J6 sends no email. Its threshold decides when M10 goes to the workspace admins for low data health [INV · M10]; M10 links to E4, not here [06b · M10].
- No live event announces a settings change (07 §8), so another session sees a new name at its next `/v1/me` (inferred; J6-Q8).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Menu column 240 and the content column side by side, 20 apart; the content column takes the rest of main (864 at 1440); the table fits without scrolling |
| Laptop, 1024 to 1279 | Icon rail, padding 24; menu column stays at the start; the table scrolls sideways in its frame below its minimum |
| Tablet, 768 to 1023 | Menu sheet; the `disclosure` menu first, then the content column; full-width cards; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. KPI rows become cards, as the Tables board draws them: the name and unit, "Higher is better", then "Target" and "Alarm level" Inputs side by side, each with its label. "Save changes" full width |

Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

05 §8 only (P42); no list stagger. Page change: the template's fade with the 8 px rise; reduced motion, the fade. The zone's warning line and banners appear without motion. The zone listbox fades over `--dur-menu` (instant when reduced). The button's spinner while saving (still when reduced). Toasts slide at `--dur-panel` (fade when reduced). Skeletons pulse (still when reduced).

## 12. Accessibility

- `h1` "Workspace settings"; document title "Workspace settings · CellScribe". Each card is a `section` labelled by its `h2` ("Workspace", "Data health"); the frame is a `section` named "KPI thresholds", with a visually hidden caption.
- Each table Input is named for its row: "Target for PSCell change success, in %", "Alarm level for PSCell change success, in %". Help lines tie with `aria-describedby`; errors use `aria-invalid`; the first invalid field takes focus. Read-only fields stay focusable.
- The zone's warning line joins the field's `aria-describedby`, so it is read with the field and not announced on each change.
- Keyboard order: the settings menu, the five fields, the two data-health fields, each row's Target then Alarm level, Save. A status region says "Saving the settings"; toasts `role="status"`, failures `role="alert"`; banners `role="alert"` once.
- `--focus-ring` on every control; AA in both themes; cards and the frame solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The two cards and the table show the copy of section 8 with the fixture's values | "J6 shows the workspace settings with their help text" |
| 2 | Without `workspaces.manage` (org) the time zone is read-only with "Set by your organisation admin."; a workspace admin changes the name, operator and region (P72) | "J6 locks the time zone to the organisation admin" |
| 3 | A reader sees every field read-only, the view-only banner and no Save | "J6 is view only without a write capability" |
| 4 | Each rule of section 6 shows its message under its field and keeps the input | "J6 shows each field message under its field" |
| 5 | Save sends one settings `PATCH` and one `PATCH` per changed KPI, each with its `If-Match` and key; nothing unchanged is sent | "J6 saves only the parts that changed" |
| 6 | A changed name updates the top bar after the save | Playwright: "J6 renames the workspace in the top bar" |
| 7 | A changed zone shows its warning line before the save | "J6 warns before a time zone change" |
| 8 | A 412 shows the conflict banner, keeps the person's changes and takes the latest values elsewhere; one failed part shows the partial-save banner | "J6 handles a conflict and a partial save" |
| 9 | An empty catalogue shows the empty state with its link to J8 | "J6 shows the empty KPI table" |
| 10 | Leaving with changes raises the guard | "J6 guards unsaved changes" |
| 11 | The five widths behave as section 10 | Playwright: "J6 at the test widths" |
| 12 | No serious or critical axe violation in both themes, default, read-only and error | Playwright: "J6 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J6-Q1 · P72:** the workspace admin changes the name, operator and region here; the time zone stays the organisation admin's, read only for others. A new zone applies to files from then on, and days already loaded keep their dates.
- **J6-Q2 · P73:** the data-health threshold is set here, 0 to 100, default 80.
- **J6-Q3 · P73:** the stale limit is set here, 24 to 72 hours, default 26 (N17).
- **J6-Q4 · P73:** the Workspace ID shows read only, for support.
- **J6-Q5 · P73:** a KPI target or alarm level may be empty (no limit), stays within 0 to 100 for a percentage, and the alarm sits on the worse side of the target.

**Settled by ADR 0010 (20 Nov 2026):**

- **J6-Q6 · ADR 0010:** a day is stamped at load in the zone then in force and never recomputed; a zone history with effective dates; a change takes effect at the next local midnight; the transition day is marked partial and left out of baselines.
- **J6-Q7 · ADR 0010:** (a); one write, all or nothing; the 403 names the refused field.

**Settled in the group review (main thread, 20 Nov 2026):**

- The Workspace ID shows in full; the Inputs board's "ws_019a8c3e" is sample text.

**For a later step:**

- **J6-Q8 · Contract (step 2.5):** the settings read and write; `operator_name`, `region`, the threshold and the stale limit on `core.workspace` (07b §2 names only `version`); a batch KPI write instead of one `PATCH` per row; a `workspace.updated` event so other sessions refresh `/v1/me`.
- **J6-Q9 · What a target and an alarm level do** in the analysis is in no source; it is settled with the KPI dictionary (backlog B14).

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`workspace-settings-*`). The KPI read is `GET /kpis/settings` (P235). Save has no O13, as §7 says.
