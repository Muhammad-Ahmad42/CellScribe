# Traceability matrix

Step 1D · 20 Nov 2026 · Phase 1, documents only. The chain the master prompt asks for: requirement → screen → components → endpoints → tables → tests. It covers the four sources and the 115 specs of step 1C. It changes no spec and settles nothing: every problem it finds is listed in sections 4 and 6 with a recommendation.

## 1. Files

| File | Holds | Lines |
| --- | --- | --- |
| 12-traceability.md | Method, coverage, gaps, orphans and conflicts | this file |
| [12a-traceability-inventory.md](12a-traceability-inventory.md) | `INV-`: the 115 items and their specs, the 7 items waiting for a decision, the 11 states and the status rule, the 9 roles, the 11 decisions, the 6 corrections and 9 cross-screen rules | 216 |
| [12b-traceability-plan-and-architecture.md](12b-traceability-plan-and-architecture.md) | `PLAN-` (107 rows) and `ARCH-` (82 rows), each with its specs, main tables, test examples and status | 252 |
| [12c-traceability-screens-a-to-e.md](12c-traceability-screens-a-to-e.md) | One block per spec, A1 to E7 (38): traces, release, roles, kit, endpoints, tables, every §13 title | 317 |
| [12d-traceability-screens-f-to-j.md](12d-traceability-screens-f-to-j.md) | The same for F1 to J21 (37) | 309 |
| [12e-traceability-field-overlays-emails.md](12e-traceability-field-overlays-emails.md) | The same for K1 to K14, O1 to O16 and M1 to M10 (40) | 329 |
| [12f-traceability-endpoints-and-tables.md](12f-traceability-endpoints-and-tables.md) | `DID-`: 69 source endpoint rows, the 75 resources the specs add, 72 source tables and 23 plan tables | 269 |

## 2. Method

### 2.1 IDs

| Prefix | What gets an ID | Lines from |
| --- | --- | --- |
| `INV-` | Each screen, overlay and email by its own ID (`INV-D4`); `INV-X` items waiting for a decision; `INV-S` states; `INV-R` roles; `INV-D` decisions; `INV-C` corrections; `INV-U` rules | `screen-inventory-and-page-map.md` |
| `PLAN-` | `F` the 41 functions; `X` the existing pipeline; `EA` the email agent; `FA` the field app; `SB` selling both ways; `SM` success metrics | `product-functionality-plan-and-email-triggered-agent.md` |
| `ARCH-` | `Q` quality targets; `S` security controls; `O` operations alerts and support; `W` failure handling; `A` agent design and flows; `I` integrations | `system-architecture.md` |
| `DID-` | `E` the 18 endpoint areas; `T` the 11 table groups | `database-and-interface-design.md` |

Line numbers are those of the Markdown copies in `docs/sources/markdown/` on 20 Nov 2026; running the converter again can move them.

### 2.2 What each spec gives

- **§1:** release, label, and the capabilities in "Can see it" and "Can act on it". Roles come from those capabilities in 07b §4.
- **§5:** the kit components the spec lists, and any it proposes.
- **§6 and §7:** the endpoints, with the spec's own label, and the tables the spec names.
- **§13:** every test title that starts with the spec's ID: 1,450 in all. The only §13 rows with no such title are the copy-check rows of seven emails ("the rule checks"), which 05c §6 runs for every email.

A script in the session's scratchpad read the 115 specs; it is not in the repository. Where it could be wrong, the result was checked by hand: short forms such as "`POST …/decision`", paths a spec cites only to say they are not used, and labels.

### 2.3 Labels

- **Endpoints:** **confirmed** when DID · Endpoints names the method and the path; otherwise **inferred**, or **proposed** where the spec says so. A path sits under `/v1/workspaces/{ws}` unless it starts with `/v1`, and every ID reads `{id}`.
- **Tables:** the 72 source tables keep 04b's release and label; the 23 tables of 07b §1 are **inferred**. "Behind its endpoints" means the link comes from 04 §4 and 07b, so the link is **inferred** even for a confirmed table.
- **Status in 12b:** met (a spec carries it); met, with a gap (part of it has no spec or no table); gap; out of scope by decision; no screen by nature (infrastructure, CI or release work, owned by the test and build plans).

### 2.4 Checks run

1. Every inventory item has a spec, with the inventory's name, release and label.
2. Every PLAN row maps to a spec, or names its decision or its gap.
3. Every DID endpoint and table is used by a spec, or says why not.
4. Every spec traces to at least one requirement.
5. The capabilities in each §1 against 07b §4; the kit names against 05 §10 and §10.1; the §13 titles against the definition of done (accessibility and the five breakpoints).

## 3. Coverage

### 3.1 Specs and tests by release

| Set | MVP | V1 | V2 | Total |
| --- | --- | --- | --- | --- |
| Screens · specs (inferred) · tests | 53 (23) · 722 | 31 (4) · 391 | 5 (0) · 45 | 89 · 1,158 |
| Overlays | 14 (4) · 169 | 2 (2) · 25 | — | 16 · 194 |
| Emails | 10 (4) · 98 | — | — | 10 · 98 |
| All | 77 · 989 | 33 · 416 | 5 · 45 | 115 · 1,450 |

- O6 counts as MVP, as the inventory tags it, and stays behind the V1 flag `external_sends` (N2).
- The specs name 223 distinct endpoints: 46 confirmed, 176 inferred, 1 proposed. MVP specs name 145 of them, V1 specs 86, V2 specs 11.
- They use 91 distinct kit names; seven proposals are not yet approved (section 4, G14).
- No count differs from the Screen Inventory: 89 screens (53, 31, 5), 16 overlays, 10 emails and 11 states, each spec with the inventory's release and label.

### 3.2 Requirements

| Source | Rows | Met | Met, with a gap | Gap | Out of scope by decision | No screen by nature |
| --- | --- | --- | --- | --- | --- | --- |
| INV | 169 | 162 | — | 1 | 6 | — |
| PLAN | 107 | 94 | 6 | 3 | 3 | 1 |
| ARCH | 82 | 73 | — | 1 | — | 8 |

- **INV:** the 115 items, 12 state rows, 9 roles, 11 decisions with 6 corrections, and 9 rules are all met. Of the 7 items waiting for a decision, 6 are not built by decision (I2 to I6, P8) and global search has no spec (G1).
- **PLAN functions by release:** MVP 15, of which 14 met and the evaluation harness has no screen by I6; V1 20, all met; V2 6, of which 3 met, 2 met with a gap (energy candidates, field checklists) and 1 gap (drive-test data).
- **ARCH:** "met" means a spec carries the control or shows the state. The timing targets (Q01 to Q04) and the failure modes need backend and load tests, which the test plan owns.

### 3.3 DID endpoints and tables

| Set | Rows | Used by a spec | Met by another path or grain | Unused, with a reason | Out of scope | No screen by nature |
| --- | --- | --- | --- | --- | --- | --- |
| Endpoints | 69 | 46 | 8 | 6 | 4 (cases, P8) | 5 (inbound hooks, MCP) |
| Source tables | 72 | 63 | 2 (moved to `agent`, P22) | 3 | 3 (cases, P8) | 1 (`commercial.billing_event`) |
| Plan tables (07b §1: 23, and the checkpoint set) | 24 | 22 | — | — | — | 2 (`core.rate_limit`, the checkpoint tables) |

Of the 63 source tables used, 59 are named by a spec or sit behind its endpoints; four are used with no read named: `core.idempotency` (50 specs name its header), `kpi.cell_hour` (V1), `analysis.anomaly` (V2) and `workflow.ticket_link` (V1).

### 3.4 The kit (batch 2.3, 21 Nov 2026)

Every kit name in the specs' §5 and in 05 §10 and §10.1 now has a part in `apps/web/src/components/`, with unit tests, except AppShell (C1, batch 2.4) and SafeEmailBody (F5, P131). Parts no spec names were added for the boards and approved as P140: the Menu choice item and the chart parts; `EmptyPage` is inferred from 05 §11 (ADR 0013). The kit's gaps that later screens need are in backlog B43 to B45.

### 3.5 The data layer (batch 2.5, 22 Nov 2026)

The data C1 §6 needs is built: `/v1/me` through the session store, the approvals and unread counts, and the live events, each reachable in every state from the toolbar on the development page `/data`. C1's criteria that rest on data (3, 5, 7 to 10, 20, 23, 25, 29) are proven there for the data and stores; batch 2.4 proves them in the frame. The contract (`packages/contracts`) holds the paths and schemas the specs name for these, with the counts and `notification.created`/`notification.read` marked inferred (ADR 0014).

### 3.6 The app frame (batch 2.4, 23 Nov 2026)

C1 is built ([ADR 0015](adr/0015-batch-2-4-app-frame.md)): the rail, top bar, sheets and bottom bar at the five widths, the settings menu (P71), O1 to O4 and O14, A8 and A9, page transitions, and all 74 navigation entries of 06b as routes, each answering with its stub, A8 or A9 (`e2e/routes.spec.ts`). Each of C1's 29 criteria has a browser test except AC1, which is the shell diff (`scripts/reference/capture-shell.mjs`, ten captures within 0.1 %); 12c names it so. The pages' bodies are stubs, so AC8 to AC10, AC22 and AC29 are proven over stubs and run again over real bodies with batch 3.1 (backlog B56). O3's three notification endpoints are in the contract, marked inferred, and the public deployment settings (06 Q24) are a mock source with an environment-backed twin until Phase 4.

### 3.7 The six designed screens (batch 3.1, 24 Nov 2026)

A1, D1, E6, D4, E7, F5 and O7. The specs' tests are the titles their §13 lists, with the changes the reviews made (`reviews/3.1/`): each screen's browser tests (`e2e/a1-*`, `d1-*`, `e6-*`, `d4-*`, `e7-*`, `f5-*`, `o7-reject`, `approvals-chunks`), its unit tests beside the code, the 26 strict captures (`scripts/reference/capture-screens.mjs`), the focus checks (`frame-focus-bars`, `kit-focus`, `kit-touch`, `kit-short-viewport`) and the route titles (`routes.spec.ts`). Criteria not tested yet, each named in the report: O5, O6, O8 and O9 parts, the drawer over J11, the unsaved-changes guard (B57), and D1's rank order, which is an expected failure until the user decides.

### 3.8 The frame's follow-ups (batch 3.1a, 25 Nov 2026)

The wide breakpoint (P156), the pulse on the ground's dots (P157) and the cut names' tooltips (B58), by C1's criteria 30 to 32, with `e2e/frame-wide.spec.ts`, `e2e/ground-pulse.spec.ts` and `e2e/frame-names.spec.ts`; 1920 joins the test widths of every screen ([ADR 0017](adr/0017-batch-3-1a-frame-follow-ups.md)).

### 3.9 Sign-in and setup (batch 3.2, 25 Nov 2026)

A2 to A7, B1 to B7 and O12 ([ADR 0018](adr/0018-batch-3-2-sign-in-and-setup.md)), with A8 and A9 checked against their specs. The browser tests are `e2e/a2-*` to `a7-*`, `b1-*` to `b7-*`, `b5-end-to-end` (B3 to Home, with an invitation), `o12-*`, `unsaved-guard` (the guard and the drafts on D4's editor, O1 AC3, O14 AC6), `frame-menus-axe` (B66), `parts-chunks` (B64) and `scaffold` (no referrer on the link pages); the unit tests stand beside the code. Criteria not proven by a browser test, each named in the batch report: A6 over a real 401 and a closed stream, O12 opened from J3 (3.6), and the same answer time on A4.

### 3.10 The analysis flow (batch 3.3, 26 Nov 2026)

E1 to E5, D7, O5, O8, O9 and O11 ([ADR 0019](adr/0019-batch-3-3-analysis-flow.md)), with the fixes B69, B70 and B73. Each spec's acceptance criteria map to tests named by them:

- E1 `e2e/e1-runs.spec.ts` and `components/e1-*.test.tsx`; E2 `e2e/e2-start.spec.ts`; E3 `e2e/e3-upload.spec.ts`; E4 `e2e/e4-data-health.spec.ts`; E5 `e2e/e5-progress.spec.ts` and `components/e5-*.test.tsx`; D7 `e2e/d7-fault-signatures.spec.ts` and `fault-signature-screen.test.tsx`.
- O5 `e2e/o5-open.spec.ts`, `o5-layout.spec.ts`, `figure-source*.test.tsx`; O8 `e2e/o8-cause.spec.ts`, `cause-feedback-*.test.tsx`; O9 `e2e/o9-export.spec.ts`, `export-dialog*.test.tsx`; O11 `e2e/o11-progress.spec.ts`, `o11-upload-progress.test.tsx`.
- The runs data layer: `services/runs-service.mock.test.ts`, `runs-service.http.test.ts`. B69: `use-armed-part.test.tsx`, `use-opened-part.test.tsx`. Security fixes: `path-segment.test.ts`, `display-name.test.ts`, `file-checks.test.ts`, `reports-service.http.test.ts`.
- Criteria with no full test are listed in the batch report §2: E5 #6 (the live finish runs only in the integrated flow), E1 #7 (stale only with a spied list until the shape existed), O9 #1 (G2 not built), O11 #11 (no modal on those pages), O5 #1 for G2 and D11.

### 3.11 The email agent (batch 3.4, 26 Nov 2026)

F1 to F4, F6 to F8 and O6 ([ADR 0020](adr/0020-batch-3-4-email-agent.md)), with O7 opened from the new screens and the fixes carried from 3.3. Each spec's acceptance criteria map to tests named by them: `e2e/f1-*` to `f4-*`, `f6-*` to `f8-*`, `o6-*`, and the `f1-*` to `f8-*` component tests in `features/email-agent`. Security fixes: `mocks/held-subject.test.ts`, `lib/review-fixes.test.ts`, `approvals/hooks/use-waiting-decisions.test.tsx`, `replies-service.sent.test.ts`, `replies-sent.http.test.ts`. The criteria with no full test are listed in the batch report §2.

### 3.12 Reports (batch 3.5, 27 Nov 2026)

G1, G2 and O10 ([ADR 0021](adr/0021-batch-3-5-reports.md)), with the fixes carried from 3.4. Each spec's acceptance criteria map to tests named by them: `e2e/g1-*`, `g2-*`, `o10-*`, and the `g1-*`, `report-preview` and `new-report` component tests in `features/reports`. Tested at 1440 and 390 only (fast mode); the criteria with no full test are in the batch report §3.

### 3.13 Workspaces, account and administration (batch 3.6, 27 Nov 2026)

I1, I2, J1 to J4, J6 to J8, J10 to J14, J20 and J21, with O13's new openers ([ADR 0022](adr/0022-batch-3-6-administration.md)). Each spec's acceptance criteria map to tests named by them: `e2e/i1-*`, `i2-*`, `j1-*` to `j21-*`, and the `i1-*`, `i2-*`, `j1-*` to `j21-*` component tests in `features/workspaces`, `account`, `admin`, `email-agent` and `reports`. Security fixes: `workspaces/components/fresh-check.test.tsx`, `admin/components/support-extend-mfa.test.tsx`, `admin/schemas/branding-schema.test.ts`, and the contract's `test/security-shapes.test.ts`. Tested at 1440 and 390 only (fast mode); criteria with no test are in the batch report.

### 3.14 The emails (batch 3.7, 27 Nov 2026)

M1 to M10 in `packages/emails` on 05c's frame ([ADR 0024](adr/0024-batch-3-7-emails.md)). Each spec's acceptance criteria map to `packages/emails/test/<email>.test.ts`, whose titles name the email; the shared kit (`test/kit/describe-email.ts`) covers 05c §6's render, size, link, image and accessibility tests for every fixture variant. Not covered here: the hand check in mail clients (B30), Keycloak's theme for M2 and M3 (B22), and the mail headers, which the API sets.

### 3.15 The V1 screens behind flags (batch 3.8, 7 Dec 2026)

D2, D3, D5, D6, D8 to D12, G3, H1 to H3, J5, J9, J15 to J19, K13, K14, O15 and O16, on mock data ([ADR 0025](adr/0025-batch-3-8-v1-screens.md)). Each spec's acceptance criteria map to tests named by them: `apps/web/e2e/<id>-*.spec.ts` and the `<id>-*` component tests in `features/worklist`, `network`, `changes`, `ask`, `knowledge`, `reports`, `manager`, `admin` and `field`; the shared map in `components/data-viz`; the contract's `test/network-shapes`, `workflow-shapes`, `admin-field-shapes` and `security-shapes`. Tested at 1440 and 390 (fast mode); points built differently or not tested are in `reviews/3.8/notes.md`.

### 3.16 The V2 screens behind flags (batch 3.9, 7 Dec 2026)

D13 and D14 on mock data, behind `energy_advisor` and `change_proposals`. Tests: `features/changes/components/d13-energy*.test.tsx` and `change-proposal-*.test.tsx`, and the contract's `listEnergySavings`, `createChangeProposal` and `getChangeProposal` shapes (`reviews/3.9/contract.md`). No browser or accessibility tests were written or run.

### 3.17 The V1 server and the live screens (finish-fast, 14 Dec 2026)

The 77 V1 operations of 3.15's screens are served from the API, and each one maps to a module.

| Track | Screens | Module | Tables (migration) | Tests |
| --- | --- | --- | --- | --- |
| T1 | D2, D3, D5, O15, O16 | `modules/analysis/v1` | `p59_04` and `p59_10` (workflow), `p59_12` (cells) | `test_engineer_*` |
| T2 | D6, D8 to D10 | `modules/network`, `modules/changes` | `p59_03` (network), `p59_04` and `p59_10` (changes), `p59_05` (forecasts) | `test_network_api`, `test_changes_api`, `test_network_changes_contract` |
| T3 | D11, D12 | `modules/knowledge` | `p59_05` (knowledge) | `test_knowledge_*` |
| T4 | H1 to H3 | `modules/manager` | Reads only | `test_manager_*` |
| T5 | J5, J15, J17 to J19 | `modules/admin/platform`, `modules/commercial` | `p59_07` (platform), `p59_08` (commercial), `p59_13` (J5's `core.org_sso`, release backlog) | `test_platform_*`, `test_platform_sso_kept`, `test_commercial_*` |
| T6 | J9, J16, K13, K14, and the phone's server side | `modules/field/web`, `modules/field/phone` | `p59_01`, `p59_02` (devices), `p59_06` and `p59_11` (field), `p59_12` (cells) | `test_field_*`, `test_devices_api` |
| T7 | G3, O6 | `modules/delivery/packs`, `modules/delivery/outside` | `p59_09` (report kinds) | `test_packs_*`, `test_outside_send` |

- The track list is `reviews/finish-fast/v1-operations.md`, and the migrations are `reviews/finish-fast/v1-migrations.md`.
- In a live build, every screen reads its `*.http.ts` service. E1's `apps/web/e2e/live-v1-screens.spec.ts` opened the V1 screens on the live stack. None showed the error state, and no call failed. D3, D10 and K14 had no data, and O6 is behind `external_sends`.
- B159's chain from a loaded day to an issue's evidence is tested in `test_loaded_day_to_evidence.py`.
- The server runs at the V1 tier (ADR 0038 §10).
- The release backlog (`briefs/release-backlog.md`, 14 Dec 2026) adds `p59_14`. J21's extension counts from now (`test_support_grants_api`), `identity_sync` is audited (`test_identity_sync`), and J20's changes write named audit events (`test_branding_api`). Sends are at most once (`test_delivery_send_once`, `test_agent_reply_once`). J10's Agent tab gains the company domains (`company-domains.test.tsx`).
- The B167 fixes (`briefs/b167-fixes.md`) add `p59_15` to `p59_18`. I1, I2 and J1's user and invitation writes need the 10-minute fresh check (`test_admin_users_fresh_check`, `users-fresh.test.tsx`, `invite-people-fresh.test.tsx`). Approvals are locked, hash-bound and guarded (`test_b167_approval_fixes`, `test_p59_16_approval_guard`). The email agent's guards and purge are covered by `test_agent_guards` and `test_p59_17_checkpoint_purge`, and the AI limits by `test_ai_limits_flow`.
- The leftovers wave (`briefs/leftovers-wave.md`, 15 Dec 2026) adds `p59_19`, `p59_22`, `p59_23` and `p59_24`. Its tests:
  - M1 goes through `send_org`, and raw tokens leave `cs_app` (`test_p59_19_invitation_tokens`).
  - J5 refuses held and public domains (`test_p59_19_invitation_tokens`, `test_platform_sso`).
  - Released holds and attachments reach the agent (`test_agent_intake`).
  - M6, M7 and J10's daily list: `test_agent_question`, `test_agent_settings_list`, `test_agent_mail_units`.
  - The `hand_over` and `reply_send_failed` notices: `test_agent_notify`.
  - The gateway's failover, limits, crossing and meter: `test_ai_failover_flow`, plus the golden set in `tests/golden`.
  - The cause model: `test_cause_model_flow`, `test_analysis_cause_model`.
  - The B162 tests: `test_approval_races`, `test_audit_limits`, `test_workflow_refusals`.
  - M8 and its reminder: `test_delivery_m8_flow`.
  - Report scope: `test_delivery_schedule_scope`.
- The follow-ups wave (`briefs/followups-wave.md`, 15 Dec 2026) adds `p59_25` and `p59_26`, and fixes the three medium findings of `reviews/leftovers-security/report.md`. Its tests:
  - B186: `test_p59_25_send_org_suppression`.
  - M7 answers: `test_agent_answers`, `test_agent_answer_context`.
  - listRuns' order: `test_runs_order`.
  - P33 and P40 over HTTP, and E7's care-agent scope: `test_p33_author_cannot_approve`, `test_p40_complaint_approver`.
  - M1: `test_ai_note_names`.
  - M2: `test_agent_intake`.
  - M3: `test_ai_gateway_regions_units`, `test_ai_failover_regions`.

## 4. Gaps

| # | Gap | Where | Recommendation |
| --- | --- | --- | --- |
| G1 | Global search is accepted for V1 (I7), but no spec exists | 02 line 68; 06b line 251; D5 line 147 says "its spec is in the overlays group"; `screens/INDEX.md` lines 133 to 152 list 16 overlays only | Write its spec when V1 is planned, with D2 and O15 |
| G2 | Drive-test and crowdsourced data (PLAN-F07, V2): no screen, no table | PLAN line 118; INV line 87; 04 line 365 | Decide with V2 planning whether it is a page or an intake source |
| G3 | Full data export in open formats (PLAN-SB05): no spec and no release | PLAN line 369; ARCH line 222 | Ask the user for its release; it needs a page and a job |
| G4 | The plain % rank beside the impact rank (PLAN-X03) | PLAN line 34; 02 line 207 (N14 shows the count only) | Ask whether the rank still matters; if so, add it to E6 and D2 |
| G5 | The weekly review of misrouted emails (PLAN-EA20) has no screen | PLAN line 195 | A filter of F2 by corrected type, proposed for V1 |
| G6 | Field results "on each cell's page" (PLAN-FA01): D5 has no field section | PLAN line 248; D5 §4 to §6 | A V1 tab or card on D5, specified with K14 |
| G7 | The visit report attached to the ticket (PLAN-FA02) | PLAN line 249; 02b line 336 | With V1 ticketing (J15) |
| G8 | No table holds test points, checklists, azimuth estimates or energy candidates | 04 lines 361, 364, 365; K13 line 90; D13 §6 | Name the tables when V1 and V2 are planned |
| G9 | OSS performance files in 3GPP XML (ARCH-I02, V1): no spec | ARCH line 192 | With J8's V1 vendor dictionary |
| G10 | Web speed targets (ARCH-Q04) differ from the build rules, and no spec tests either | ARCH line 324 (worklist within 2 s on 4G, interactions under 200 ms); CLAUDE.md code rule 12 (LCP under 2.5 s) | The test plan checks both on D2, E6 and D4 |
| G11 | Two capabilities no spec names: `members.read` (MVP) and `cells.locate` (V1) | 07b lines 223, 165; J16 line 59 and K13 line 90 call `GET /members` without naming one | Name `members.read` in J16 and K13, or drop it; keep `cells.locate` for a V1 lookup |
| G12 | Six source endpoints unused: `POST /sources`, `POST /mailboxes`, `GET /cells/near`, `GET POST /webhooks`, the outbound webhook events | 12f §1 | Keep them in the contract as V1 or later; none blocks the MVP |
| G13 | Three source tables unused: `analysis.model_version`, `delivery.webhook`, `delivery.webhook_delivery` | 12f §3 | The first stays for the analysis module; the other two follow G12 |
| G14 | Kit proposals not yet approved: O7's Chip `choice` form with `ChipChoiceGroup` (MVP); O6's `FileChip` (V1); the phone kit `Reading`, `ActionBar`, `SyncStatus`, `MapPanel`, `PhotoTile` (V1, V2) | O7 line 71; O6 line 61; 02b line 321 | Ask for O7's with this step; the others with V1 and V2 planning |
| G15 | Tests the definition of done needs but no §13 title names | see the next list | Add the titles in the test plan |

G15 in detail:
- No titled test of the five breakpoints in 14 web specs: A8, A9, B1, B2, B3, B5, B7, E2, E3, E4, E5, J7, J19 and O4. Most test accessibility at 1440 and 390 only.
- No compact-phone test in K3, K5 and K6; no accessibility test in K6.
- No accessibility title in M6, M7 and M8; 05c §6 line 71 runs an axe check on every email, so only the titles are missing.
- No email names a test of its narrow form under 480 (05c lines 18 and 20).

## 5. Orphans

- **Specs with no requirement:** none. Every spec has its `INV-` row.
- **Specs with no PLAN or ARCH row:** one, A9 Page not found (INV line 113, inferred). It rests on counting rule 4 (INV line 51) and the error states; no function names it, and nothing needs to change.
- **Linked by inference:** nine inferred specs serve a confirmed function that the inventory does not name for them, and 12b links them so: B1, B2, B6 and M1 to PLAN-F35; E2 to PLAN-F01; J1, O2, M2 and M3 to ARCH-S01.
- **Plan items no screen reads:** `audit.org_event` (backlog B28), `core.rate_limit` and the checkpoint tables; `members.read` and `cells.locate` (G11).

## 6. Conflicts and inconsistencies

None of these is settled here.

| # | Found | Where | Recommendation |
| --- | --- | --- | --- |
| K1 | O10's "Can see it" gives `reports.create` to EN and MG only; 07b and P103 add WA, and O10's next row already cites P103 | O10 line 14; 07b line 198; 02b line 358 | Correct O10 line 14 to EN, MG and WA |
| K2 | G1's disabled reason "Engineers and managers can create a report" leaves out WA and is not the settled form | G1 line 110; P103; 02b line 383 ("Needs the {roles} role.") | Take the reason from `required_roles` in the settled form |
| K3 | J16 says the phone calls `POST /devices` [DID · Endpoints]; K1 and 06c use `POST /v1/devices` (inferred, FA-17) | J16 line 24; K1 line 244; 06c line 124 | J16 names K1's path |
| K4 | D5 points to a global search spec that does not exist | D5 line 147 | With G1 |
| K5 | O7's Chip `choice` form was left "for approval with the overlays group", but P95 to P105 and 05 §10.1 do not list it | O7 line 71; 02b lines 350 to 360 | Approve it with this step: no new token, and O7 is MVP |
| K6 | Paths moved from the workspace to the organisation or the account, all inferred, with no row in 02 §10: `GET /usage` and `GET /licence` become organisation paths (J18, J19); `POST PATCH /members` becomes `/v1/organisations/{id}/memberships` (I2); `POST /devices` becomes `POST /v1/devices` (K1). `GET /members` stays a workspace read (J16, K13) | DID lines 754, 756; 12f §1 | Record them as one deviation row, or at the contract step 2.5 |
| K7 | DID lists threads; F2 and F3 read per email | DID line 752; F2 line 209 | Already with the architect (02b §2) |

## 7. Questions for the user

1. **K5 · O7's chip choice form.** (a) Approve the Chip `choice` variant and `ChipChoiceGroup` as O7 draws them. (b) Use native radios styled as chips. Recommendation: (a); it adds no token and matches the three boards.
2. **K6 · Paths the specs moved.** (a) One deviation row in 02 §10 now. (b) Settle them in the contract at step 2.5. Recommendation: (a), so the deviation list stays complete.
3. **G3 · Full data export.** (a) V1, with self-hosted installs. (b) V2. (c) Out of scope for now. Recommendation: (a): the Architecture moves a workspace between SaaS and self-hosted by export and import.
4. **G4 · The plain % rank.** (a) Leave it out, as N14 does. (b) Show it beside the count on E6 and D2. Recommendation: (a), unless the pilot asks for it.
5. **G10 · Web speed.** (a) Test the Architecture's 2 s and 200 ms on the worklist and the build rule's 2.5 s on every route. (b) The build rule only. Recommendation: (a).
