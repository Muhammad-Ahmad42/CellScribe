# D13 · Energy-saving advisor

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02. The V2 sources say little: this spec keeps to what they say and puts every other question in section 13.

## 1. Identity

| | |
| --- | --- |
| ID and name | D13 · Energy-saving advisor |
| Route | `/w/[workspaceId]/energy-savings`, route group `(app)`, inside the app frame (C1) [06b · D13] |
| Release | V2, flag `energy_advisor` [06b · Flags]. Its "send for approval" action needs `change_proposals` (V2) as well. With `energy_advisor` off the route is Page not found (A9) |
| Label | confirmed [INV · D13; PLAN · Functionality map]. The table, its columns and the endpoints are **inferred** |
| Can see it | `energy_savings.read`: Readers [07b · 4] |
| Can act on it | Review a candidate: anyone who can see it. Send for approval: `change_proposals.create`, Engineer by default [07b · 4] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7]: board `reference/extracted/boards/e7-approvals.html`, screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`. A candidate's guardrails reuse D4's compact conditions table [board D4]. Pills and the empty, error and loading forms follow the Cards board [02 · P12]; rows become cards on phones as the Tables board draws them [board tables].

## 3. Purpose, entry points and exits

Show where energy can be saved: low-traffic windows and sleep-mode candidates, each with the KPI guardrails that must hold, so an engineer can review a candidate and send it for approval [INV · D13; PLAN · Functionality map].

- The advisor needs hourly data, so the plan adds it "once hourly data flows" [PLAN · What clients want]. Nothing is pushed to the network: sending for approval drafts a change proposal (D14) [PLAN · Functionality map].
- **Entry points.** Set in this spec: the rail's Analysis area, under the flag (Q2); the address typed. No source names another entry point.
- **Exits.** "Send for approval" opens D14 for the new proposal [06b · D14]. A candidate's cell opens its page (D5, V1) only when that flag is on (Q7).

## 4. Layout

Inside the app frame (C1); main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header**, plain (as E7): the title and a Mist line [patterns · Page header].
2. **Data banner** when the data is not hourly (section 8).
3. **Body**: a row that wraps, gap 20, aligned to the top.
   - **Candidates table**, `flex: 2 1 600px`, in a card frame. Columns: Cell and site, Window, Candidate, Guardrails, and an action column. Sorted by cell name, one sorted column (`?sort=`; Q3).
   - **Review card** `aside`, `flex: 1 1 340px`, padding 18 × 20, gap 14, shown for the selected candidate (`?candidate=`): the cell, the window, the candidate kind, D4's compact table "KPI that must hold" · "Limit" · "Now", and "Send for approval" (primary).

## 5. Components

- Kit: PageHeader, Card, Table (compact), Pill (neutral, outline, success, warning), Button (primary, tertiary small), Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, `NotEnoughData`, `StaleBanner`, `ActionButton`, `Gate` [06 §8; components].
- No new component.
- Code home: feature `changes` [06b · D13]: `components/energy-candidate-table.tsx`, `components/energy-candidate-review.tsx`, `services/energy-service.ts` (`.mock.ts`, `.http.ts`), `store/energy-store.ts` in the workspace's store registry, `hooks/use-energy-candidates.ts`. Copy in `changes`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cell name, site name | string | — | "NR_0412_2" (the export's cell) and its site | `GET /v1/workspaces/{workspaceId}/energy-savings` → `data[].cell_name`, `data[].site_name` (**inferred**) | `features/changes/mocks/energy.fixtures.ts` · `energySample` |
| Candidate kind | enum `low_traffic_window`, `sleep_mode` | — | pill: "Low-traffic window", "Sleep-mode candidate" | the same, `data[].kind` (**inferred**) | `energySample` |
| Window | local start and end hour, weekdays | hours | "01:00 to 05:00 · Mon to Sun {zone}"; a missing window is a dash | the same, `data[].window` (**inferred**) | `energySample` |
| Guardrails | array of `{ kpi_name, limit, now }` | KPI's own unit | "Drop rate" · "Stays below 1.0%" · "0.4%"; figures tabular, units shown. The limit text comes from the API | the same, `data[].guardrails` (**inferred**; the values are not in any source, Q4) | `energySample` |
| Guardrail state | enum `holds`, `at_risk`, `unknown` | — | icon plus word: "Holds", "At risk", "Not measured"; never a zero for a missing value | the same, `data[].guardrails[].state` | `energySample`; `energyAtRisk` |
| Data granularity | enum `hourly`, `daily` | — | decides the banner | the same, `granularity` (**inferred**) | `energySample` (hourly); `energyDailyOnly` |
| Data as of | RFC 3339, UTC | — | "Data to 17 Nov 2026 · 23:00 {zone}" | the same, `as_of` | `energySample`; `energyStale` |
| Proposal already sent | uuid or null | — | when set, the action becomes "Open proposal" | the same, `data[].proposal_id` (**inferred**) | `energySent` |
| Allowed actions | string[]: `send_for_approval` | — | shows or disables the action [F3] | the same, `data[].allowed_actions` | `energySample` |
| Workspace time zone | IANA zone | — | named in the Mist line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` |

Writes: `POST /v1/workspaces/{workspaceId}/change-proposals` with `{ candidate_id }` and an `Idempotency-Key`; returns the proposal id (**inferred**; nothing in 04 creates one). Scenarios: default `energySample`, empty `energyEmpty`, not enough data `energyDailyOnly`, stale `energyStale`, slow, error (503), no permission (403). Partial does not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Review a candidate | Row press, or Enter | Sets `?candidate=`; the review card fills | anyone who can see it | none | The card shows the candidate | none |
| Send for approval | Primary "Send for approval" in the review card | `POST …/change-proposals`; D14 opens for the new proposal, waiting for approval; approvers are told in E7 and by M8 | `change_proposals.create`, and `send_for_approval` in `allowed_actions` | none: nothing is pushed to the network and nothing leaves the company, so neither O6 nor O13 applies | D14 opens with the toast "Sent for approval · {cellName}" | Alert toast "Couldn't send for approval" with "Retry"; 409: banner "A proposal for this candidate already exists." with "Open proposal" |
| Open proposal | Tertiary "Open proposal" when `proposal_id` is set | Opens D14 | `change_proposals.read` | none | D14 opens | Disabled with its reason when missing [06 §8] |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | candidates loaded | Title "Energy-saving advisor". Line "Low-traffic windows and sleep-mode candidates, with the KPIs that must hold. Data to {day} · {time} {zone}." Caption: "Energy-saving candidates". Headers "Cell", "Window", "Candidate", "Guardrails". Row action "Review". Review card title "{cellName}", table headers "KPI that must hold", "Limit", "Now". Button "Send for approval". Mist line "Nothing is changed on the network. Approvers decide first." |
| Loading | first load (slow scenario) | The line, five table rows in skeleton and the review card in skeleton; `aria-busy="true"` |
| Empty | no candidate (empty scenario) | In the table card: "No candidates yet" · "CellScribe has not found a window where traffic is low enough." |
| Not enough data | daily data only (not-enough-data scenario) | `NotEnoughData` with the outlined pill: "Not enough data" · "The advisor needs hourly data. Add hourly KPI exports to see candidates." |
| Guardrail states | per KPI | "Holds" (success, check); "At risk" (warning, triangle) with the line "This KPI is near its limit."; "Not measured" with a dash and "No data for this KPI." |
| Stale | `as_of` older than 26 hours [02 · N17] | `StaleBanner` in amber: "**Candidates may be out of date.** The last data arrived {day} · {time} {zone}." |
| Waiting for approval | a proposal exists | Pill "Waiting for approval" in the row; action "Open proposal" |
| Error | the list fails | In the table card: critical icon and "Couldn't load the candidates" · the shared cause line and "Nothing was lost." (06 §9) · "Retry" |
| No permission | no `energy_savings.read`, or 403 | Access denied (A8) in place. Without `change_proposals.create` the page loads and "Send for approval" is disabled with its reason |
| Success | a proposal created | The toast, then D14 |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Partial data, Offline and Validation do not apply: no form, and the guardrail states cover missing KPIs.

## 9. Overlays and emails

- O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4]. O4's help for this page: "The advisor looks for hours when a cell has little traffic. Sending a candidate for approval drafts a change for a reviewer. Nothing is changed on the network."
- No overlay of its own. Email: M8 Approval request goes to the person who must approve, when a proposal is sent [INV · M8; 06b · M8].
- Live updates: the store reloads on mount; `proposal_id` refreshes when the events store reports a decision [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Table and review card side by side (they need 940) |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the review card wraps under the table |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the review card under the table; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Rows become cards [board tables]: cell and kind pill, window, guardrail states as icons with words, then "Review". The review card opens below the chosen card at full width, and "Send for approval" is full width |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- The review card swaps its content without motion. Toasts slide over `--dur-panel`; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Energy-saving advisor". The table has a caption; the selected row has `aria-selected`. The review card is an `aside` labelled by its title; when a row is chosen, the live region says "Showing {cellName}".
- Keyboard order: the table's rows, then the review card's guardrail table and "Send for approval". A disabled "Send for approval" stays focusable and exposes its reason through the tooltip and `aria-describedby`.
- Guardrail state is icon plus word [MP 6.11]. `--focus-ring` on every control; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `energy_advisor` off the route is A9 | "D13 is not found with the flag off" |
| 2 | The table lists each candidate with window, kind and guardrails | "D13 lists energy candidates" |
| 3 | Choosing a row sets `?candidate=` and fills the review card | "D13 reviews a candidate" |
| 4 | "Send for approval" posts once, with an idempotency key, and opens D14 | Playwright: "D13 sends a candidate for approval" |
| 5 | Without `change_proposals.create` the action is disabled, focusable, with a reason | "D13 explains the disabled send action" |
| 6 | Daily-only data shows the not-enough-data state, not an empty table | "D13 shows not enough data without hourly data" |
| 7 | A missing guardrail value shows a dash and "Not measured", never zero | "D13 never shows a missing guardrail as zero" |
| 8 | Error, empty, stale and no-permission states show their copy | "D13 shows its states" |
| 9 | Rows become cards under 768 | Playwright: "D13 shows cards on a phone" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D13 passes accessibility checks in both themes" |

**When V2 is planned:**

- **Q1 · Fields.** The sources name only "low-traffic windows and sleep-mode candidates, with KPI guardrails". Cell, window, kind and guardrail states are **inferred**. Whether to show an estimated saving (in kWh or money) is not in any source. Recommendation: no saving figure until a source gives the method.
- **Q2 · Entry point.** No source says how people reach D13 (06b: "set in the V2 spec"). Options: (a) a rail item in Analysis, under the flag; (b) a link from Home only. Recommendation: (a).
- **Q3 · Sorting and filters.** Not in the sources. Recommendation: sort by cell name only, with no filter, until the V2 inventory says more.
- **Q4 · Guardrail KPIs and limits.** Which KPIs guard a sleep-mode change and at what limits is RF knowledge (backlog B13, B14). The fixture uses placeholders flagged **proposed**: "Drop rate", "Accessibility" with limits as plain text. Recommendation: agree them with a senior RF engineer.
- **Q5 · Per-candidate approval.** Whether one proposal covers several cells is not in the sources. Recommendation: one proposal per candidate.
- **Q6 (architect) · Storage and endpoints.** No table holds candidates, and no endpoint creates a proposal [04 · 9.3, "Energy-saving candidates; change proposal drafts" are marked "Nothing"]. The paths above are **inferred**. Whether a proposal is an `agent.draft` of kind `change_draft` [07b · 1] and how `draft_parameter_change` [ARCH · Agent tools] feeds this page are fixed with the contract at step 2.5.
- **Q7 · The cell page.** The cell name links to D5 only with the V1 flag; the D5 spec fixes the route.
- **Q8 · Rail area.** The area that D13 marks as current follows Q2.

**Built in batch 3.9** (7 Dec 2026), on mock data behind its flag: the table, the review card, phone cards, the states and "Send for approval". Section 13's recommendations are followed (no saving figure, a rail item, sort by cell name, one proposal per candidate), and the guardrails are placeholders until Q4 is agreed. Built differently: there is no "Show more"; the list loads every page, up to 2,000 candidates (P272). Not tested: the phone layout in a browser, accessibility scans, the live API.
