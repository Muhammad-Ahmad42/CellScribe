# Traceability: Product plan and System Architecture

Part of the traceability matrix; the method and the coverage are in [12-traceability.md](12-traceability.md). Each row names a function, rule or target of the source, with its line in `docs/sources/markdown/`. "Specs" are those that meet it; each spec's kit, endpoints, tables and full test list are in 12c, 12d and 12e. "Tests" gives up to three §13 titles from those specs that name the requirement. **Gap** marks a row nothing meets.

## 1. Functionality map · 41 functions (PLAN · Functionality map)

| ID | Requirement · PLAN line | Rel. | Specs | Main tables | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- | --- |
| PLAN-F01 | Hands-off intake: upload, mailbox, SFTP, scheduled pull; never the same file twice · 112 | MVP | E3 O11 J7 B5 E2 F2 F3 E1 | `intake.source`, `intake.file`, `intake.mailbox` | "E3 uploads ready files in order with their own idempotency keys"; "O11 opens when E3 starts an upload"; "J7 lists the mailbox and uploads with their state" | SFTP and scheduled pulls wait for I8; MVP sources are the hosted mailbox and uploads [J7 §1] |
| PLAN-F02 | Vendor KPI mapping, Huawei first · 113 | V1 | J8 | `kpi.column_map`, `kpi.definition` | "J8 lists the columns of the last file with their state"; "J8 maps a column and checks the mapping rules"; "J8 tests a draft mapping on the last file" | MVP maps the client's own columns; the vendor dictionary is V1 [INV · J8] |
| PLAN-F03 | Data health gate and a score on every report · 114 | MVP | E4 D1 E3 G2 M4 M10 J6 | `intake.load`, `intake.reject` | "E4 shows the score and the six data-health figures"; "D1 shows partial and stale data"; "E3 follows a file from upload to its data health" | — |
| PLAN-F04 | Hourly and 15-minute data, busy hour · 115 | V1 | D4 D5 D8 O5 | `kpi.cell_hour` (V1, DM2) | "D4 shows the MVP issue without alarms, hours or the ring"; "D5 shows the KPI as a table and by hour"; "D8 shows next-hour risk only with hourly data" | Flag `hourly_data` (proposed, 06b) |
| PLAN-F05 | Site and topology layer · 116 | V1 | J9 D6 D5 J7 K13 | `net.site`, `net.cell`, `net.cell_group`, `net.group_member`, `net.neighbour` | "J9 imports a file and shows its result"; "D6 shows the map with its list of sites"; "D5 shows the cell's site, band, sector and group" | A minimal site and group upload is MVP in J7 (P27, N5) |
| PLAN-F06 | Alarms, configuration and tickets · 117 | V1 | D5 D4 E4 O5 D12 | `net.alarm`, `net.config_change` | "D5 lines up changes and alarms with the KPI"; "D4 shows the MVP issue without alarms, hours or the ring" | Flag `alarms` (proposed, 06b). Past tickets reach D12 as "past ticket resolutions" |
| PLAN-F07 | Drive-test and crowdsourced data · 118 | V2 | — | none | — | **Gap.** No screen in the inventory and no table (04 §9.3) |
| PLAN-F08 | Impact-ranked worklist, network-wide drops as one episode · 119 | MVP | E6 D1 D2 D3 M4 M6 | `analysis.issue`, `analysis.episode`, `analysis.episode_group` | "E6 ranks issues by impact with counts and units"; "D1 opens the worklist from Top issues in V1"; "D2 lists the day's issues ranked by impact" | The page D2 is V1 (I1); MVP ranking reaches E6, D1 (P1) and the reply |
| PLAN-F09 | Per-cell baselines by hour and weekday · 120 | MVP | D4 D5 D6 D11 O5 | `kpi.baseline` | "D4 draws the trend against the cell's normal with a table for screen readers"; "D5 draws no band when the normal is not learned"; "D6 never shows a missing day as normal" | Weekday shape open: N6 (backlog B13) |
| PLAN-F10 | Fault signatures, eight families · 121 | MVP | D7 D4 | `analysis.fault_signature` (inferred, 07b) | "D7 lists fault signatures sorted by today's count"; "D4 opens all fault signatures"; "D7 shows a rule's KPI conditions" | Real list waits for N15 (backlog B14) |
| PLAN-F11 | Neighbour and handover analysis · 122 | V1 | D5 F3 D10 | `net.neighbour` | "D5 shows neighbours and handover findings" | — |
| PLAN-F12 | "What changed?" · 123 | V1 | D5 D4 F3 | `net.config_change`, `net.alarm` | "D5 lines up changes and alarms with the KPI" | — |
| PLAN-F13 | Capacity forecast, next-hour risk with hourly data · 124 | V1 | D8 D5 | `analysis.forecast` | "D8 lists cells by weeks until congestion"; "D5 opens the capacity forecast for the cell"; "D8 opens the cell page on its Capacity tab" | Congestion KPI open (backlog B14) |
| PLAN-F14 | Anomaly detection · 125 | V2 | D2 D5 O15 | `analysis.anomaly` | see the specs' §13 | A filter on D2 and a section on D5, no page [INV · D]; flag `anomaly_detection` |
| PLAN-F15 | Fix verification, pass or fail · 126 | V1 | D9 D10 K7 K14 | `workflow.change`, `workflow.verification` | "D9 shows a pill for every verdict state"; "D10 shows the verdict with its confidence"; "K7 shows each state before the verdict" | A change is registered on its own, with no case (P8) |
| PLAN-F16 | QoS compliance pack · 127 | V1 | G3 E7 H1 O6 | `delivery.report` (kind compliance pack) | "G3 selects a pack through the URL"; "G3 sends a pack for approval"; "G3 approves a pack through O6" | Flag `compliance_packs` |
| PLAN-F17 | Energy-saving advisor · 128 | V2 | D13 | none named (04 §9.3) | "D13 lists energy candidates"; "D13 reviews a candidate"; "D13 sends a candidate for approval" | **Gap.** No table for candidates (04 §9.3) |
| PLAN-F18 | Likely cause with confidence, evidence for and against · 129 | MVP | D4 E6 O8 M4 | `analysis.cause`, `ai.label` | "D4 opens the figure source from the note and the evidence"; "O8 accepts a cause"; "D4 records cause feedback" | Confidence form I9; cut-offs not agreed |
| PLAN-F19 | Grounded notes, every number checked · 130 | MVP | D4 E6 E7 F5 G2 O5 M6 D11 | `ai.facts_packet`, `ai.note`, `ai.number_check` | "D4 opens the figure source from the note and the evidence"; "F5 opens each figure's source rows"; "G2 opens the figure source from a note" | A held figure blocks approval (P61) |
| PLAN-F20 | Approved action library · 131 | MVP | J13 D4 M6 | `ai.action` (inferred, 07b) | "J13 groups actions by cause"; "D4 adds and removes suggested actions"; "J13 shows an action as the note shows it" | — |
| PLAN-F21 | Knowledge base with citations · 132 | V1 | D12 D11 | `ai.kb_document`, `ai.kb_chunk` | "D12 lists the documents"; "D12 searches through the address"; "D12 opens a citation" | Flag `knowledge_base` |
| PLAN-F22 | Ask CellScribe · 133 | V1 | D11 D4 | `ai.facts_packet`, `ai.model_call` | "D11 shows the real steps while it answers"; "D11 says how sure the answer is"; "D11 holds back an answer whose numbers fail the check" | Flag `ask` |
| PLAN-F23 | Email agent · 134 | MVP | F1 F2 F3 F4 F5 F6 F7 F8 J10 M6 M7 M9 | `intake.mail_message`, `agent.agent_run`, `agent.tool_call`, `agent.draft` | "F1 counts today's emails in the workspace zone"; "F2 lists emails with sender, type, confidence, files and state"; "F3 shows one email from start to end" | MVP scope N2: reply to reports and requests, draft complaints, hand the rest over |
| PLAN-F24 | Schedules and alert rules · 135 | MVP | J12 O10 M4 M5 B5 B7 | `delivery.schedule`, `delivery.alert_rule` (inferred, 07b) | "J12 lists schedules with their next time"; "O10 adds the schedule fields"; "M5 renders the alert with its group, KPI, limit and value" | No "Weekdays only" (D5) |
| PLAN-F25 | Approval and feedback, the reason retrains · 136 | MVP | E7 D4 F5 F8 G2 O7 O8 M8 J10 J11 | `workflow.approval`, `workflow.approver_assignment`, `ai.label` | "E7 approves an item and moves it to decided today"; "D4 approves the note"; "F5 approves and sends a reply" | Who approves notes: P3 |
| PLAN-F26 | Ticketing integration · 137 | V1 | J15 D4 E7 H2 D10 | `workflow.ticket_link` | "J15 tests a connection"; "J15 connects a tool and hides the secret" | Flag `p1_tickets`; no case links (P8) |
| PLAN-F27 | Change proposals with rollback, never pushed · 138 | V2 | D14 D13 E7 | `agent.draft` (kind `change_draft`), `workflow.approval` | "D14 shows the change and its rollback"; "D14 states that nothing is pushed to the network"; "D14 approves a proposal" | Flag `change_proposals` |
| PLAN-F28 | Reports: Excel and PDF, branded per operator · 139 | MVP | G1 G2 O9 O10 M4 J20 E6 D1 | `delivery.report`, `delivery.branding` | "G1 lists reports with their period, groups, data health and state"; "G2 shows the report's header, state and summary"; "O9 opens with PDF and Light from G2 and E6" | Word is not built (S9) |
| PLAN-F29 | Web workspace: worklist, cell page, heatmap, map · 140 | V1 | D2 D3 D5 D6 D8 O15 O16 D1 | `analysis.issue`, `kpi.cell_day`, `net.site` | "D2 adds and removes filters"; "D6 draws the group heatmap as D1 does"; "D8 filters by group through the address" | Flag `web_workspace` (I1) |
| PLAN-F30 | Chat channels: Teams, Slack, WhatsApp · 141 | V1 | J15 J2 | none: `/integrations` has no table (04 §9.3) | "J15 tests a connection"; "J2 shows chat at V1 only"; "J15 connects a tool and hides the secret" | Flag `integrations` |
| PLAN-F31 | API and MCP server · 142 | V1 | J15 | `core.api_key` | "J15 shows a new key once"; "J15 revokes a key after confirming"; "J15 validates the new key" | No screen shows the MCP server; keys with `mcp:read` open it [DID · MCP server] |
| PLAN-F32 | Live radio view and tests (Android) · 143 | V1 | K1 K2 K3 K4 K5 K6 K8 K9 J16 | `field.device`, `field.session`, `field.sample`, `field.test_result`, `field.test_plan` | "K3 opens the tests and the validation"; "K4 shows the serving cell's readings with units"; "K5 stops a running test" | Flag `field` |
| PLAN-F33 | Change validation in the field · 144 | V1 | K7 K13 K14 D10 D9 | `field.visit`, `workflow.verification` | "K7 shows the baseline at the same points"; "K13 plans a validation visit from D10"; "K14 shows a session's points on the map and in a table" | — |
| PLAN-F34 | Investigation kit and the lighter iOS app · 145 | V2 | K10 K11 K12 K3 K4 | `field.photo` | "K10 opens photos and measuring from an item"; "K11 takes a photo offline"; "K12 measures azimuth and tilt" | **Gap.** No table for checklists or azimuth estimates (04 §9.3; 02b §4). Flag `field_kit` |
| PLAN-F35 | Workspaces and roles; single sign-on in V1 · 146 | MVP | I1 I2 J3 J4 B1 B2 B3 B4 B6 O1 O12 O13 A8 C1 J5 M1 | `core.workspace`, `core.membership`, `core.org_admin`, `core.invitation` | "I1 lists the organisation's workspaces"; "I2 lists who holds which role in each workspace"; "J3 lists everyone in the organisation with their roles" | Eight roles plus keys (S5); SSO flag `single_sign_on` |
| PLAN-F36 | Audit trail · 147 | MVP | J14 F3 J10 | `audit.event`, `audit.org_event` (inferred) | "J14 lists audit events newest first"; "J14 checks the chain and shows the result"; "J14 shows Access denied without audit.read" | No screen reads `audit.org_event` (backlog B28) |
| PLAN-F37 | Deployment choice: SaaS, self-hosted, open-weight model · 148 | V1 | J17 J21 | none named (04 §9.3) | "J17 lists updates and the up-to-date line" | Flag `self_hosted` |
| PLAN-F38 | Evaluation harness: golden set every release must match · 149 | MVP | — | none | — | No screen by design: I6 keeps the results internal. The check is the CI golden-set gate [ARCH · Release pipeline] |
| PLAN-F39 | Plans and metering · 150 | V1 | J18 I1 | `commercial.plan`, `commercial.subscription`, `commercial.usage_day` | "J18 shows the plan"; "I1 shows the plan column only in V1"; "J18 shows usage by period through the address" | Flag `plans_and_licence` |
| PLAN-F40 | Licence keys, signed and offline · 151 | V1 | J19 M10 | `commercial.licence` | "J19 shows the licence"; "J19 installs a licence and shows rejections" | — |
| PLAN-F41 | White-label · 152 | V2 | J20 | `delivery.branding` (V2 adds colours) | "J20 shows the branding and its preview"; "J20 shows the name alone with no logo"; "J20 refuses a logo that breaks the rules" | Scope I11; flag `white_label` |

## 2. The existing pipeline (PLAN · Where CellScribe stands today)

| ID | Requirement · PLAN line | Rel. | Specs | Main tables | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- | --- |
| PLAN-X01 | "/0" and NIL read as missing, not 0 % · 33 | MVP | E4 O5 D2 | `kpi.cell_day` flags | "O5 never shows a missing value as zero"; "D2 never shows a missing value as zero" | — |
| PLAN-X02 | Outage cell-days set aside · 33 | MVP | E4 O5 | `kpi.cell_day` flags | see the specs' §13 | — |
| PLAN-X03 | Plain % rank shown beside the impact rank · 34 | MVP | — | none | — | **Gap.** No spec shows a plain % rank; N14 shows the count with its unit only |
| PLAN-X04 | Severity Critical / Warning / Normal · 34 | MVP | D4 E6 D2 | `analysis.issue.severity` | "E6 filters issues by severity through the address" | Settled as Critical, Major, Minor (S11) |
| PLAN-X05 | Fixed sentence after two failed number checks · 39 | MVP | D4 F5 M6 G2 | `ai.number_check` | "D4 lists number-check mismatches"; "F5 marks partial data, the fallback and missing causes" | — |
| PLAN-X06 | Answer card WHEN / WHY / UNUSUAL / ACTION · 40 | V1 | D11 | none | "D11 shows the real steps while it answers"; "D11 says how sure the answer is"; "D11 holds back an answer whose numbers fail the check" | D11-Q4 recommends checked sentences; the card is an option |
| PLAN-X07 | Excel: one sheet per KPI, an episodes sheet, the notes · 40 | MVP | G2 O9 M4 | `delivery.report` | "G2 switches sheets through the address"; "G2 scrolls a wide sheet inside its frame"; "G2 downloads Excel and exports a PDF" | — |

## 3. The email agent (PLAN · The email-triggered agent)

| ID | Requirement · PLAN line | Rel. | Specs | Main tables | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- | --- |
| PLAN-EA01 | CellScribe-hosted address, one per workspace · 162 | MVP | B3 J7 F1 B7 | `intake.mailbox` | "B3 previews the whole mailbox address"; "J7 lists the mailbox and uploads with their state"; "F1 shows the mailbox state" | Address form P47; edge worker `apps/mail-edge` (P36) |
| PLAN-EA02 | Microsoft 365 shared mailbox · 163 | V1 | J7 F1 | `intake.mailbox` kind `graph` | "J7 lists the mailbox and uploads with their state"; "F1 shows the mailbox state"; "J7 copies the mailbox address" | Connect form arrives with the V1 kinds [J7 §1] |
| PLAN-EA03 | Google Workspace mailbox · 164 | V1 | J7 F1 | `intake.mailbox` kind `gmail` | "J7 lists the mailbox and uploads with their state"; "F1 shows the mailbox state"; "J7 copies the mailbox address" | As EA02 |
| PLAN-EA04 | Client's own mail server over IMAP · 165 | V1 | J7 F1 | `intake.mailbox` kind `imap` | "J7 lists the mailbox and uploads with their state"; "F1 shows the mailbox state"; "J7 copies the mailbox address" | As EA02 |
| PLAN-EA05 | Scheduled KPI report: full analysis, threaded reply to the approved list · 171 | MVP | F2 F3 M6 E6 E1 J10 | `delivery.report`, `agent.release_rule` | "F2 lists emails with sender, type, confidence, files and state"; "F3 approves and sends a waiting reply"; "M6 follows the reply format for the daily report" | Sent on its own, notes marked pending review (N1) |
| PLAN-EA06 | Analysis request: findings and a chart to the sender · 172 | MVP | F3 M6 M7 | `agent.agent_run`, `agent.tool_call` | "F3 opens the analysis and the data health" | Chart image approved (P108) |
| PLAN-EA07 | Forwarded complaint: mask, match cells, draft for the care lead · 173 | MVP | F8 E7 F5 F6 M6 | `agent.draft`, `workflow.approval` | "F8 lists the complaints assigned to the care agent"; "F5 reviews internal and complaint replies at release MVP"; "F8 opens a complaint from its link" | Care lead is a named approver (N3, P40); D3 deviation |
| PLAN-EA08 | Alarm or outage notice: cells and users affected, ticket update · 174 | V1 | F2 F3 J15 | `workflow.ticket_link` | "F2 shows each email state with its detail"; "F3 shows each outcome" | MVP hands it to a person (N2); tickets V1 |
| PLAN-EA09 | Change completed: register and send a before/after verdict · 175 | V1 | F2 F3 D9 D10 | `workflow.change` | "D9 lists registered changes"; "D10 shows the verdict with its confidence"; "D9 shows a pill for every verdict state" | MVP hands it to a person (N2) |
| PLAN-EA10 | Management or regulator request: compliance pack and cover note · 176 | V1 | F2 G3 O6 | `delivery.report` | "G3 edits the cover note and keeps the text on a conflict"; "O6 hands each opener its result"; "G3 handles a failed decision" | MVP hands it to a person (N2) |
| PLAN-EA11 | Anything else or suspicious: quarantine, tell the admin, run no tools · 177 | MVP | F7 M9 F2 | `intake.mail_message` | "F7 lists held emails with their reasons"; "M9 links only to Quarantine and Notification preferences"; "F7 opens a held email from its link" | — |
| PLAN-EA12 | Step 1, receive: raw email with a hash, duplicates dropped · 187 | MVP | F2 F3 | `intake.mail_message`, `intake.attachment` | "F3 composes the steps from the message and the run" | Received and gating sit on the message (D1) |
| PLAN-EA13 | Step 2, gate in code: allowlist, SPF/DKIM/DMARC, type, size, scan · 188 | MVP | F3 F7 J10 | `intake.sender_allowlist`, `intake.file_rule` | "F3 shows an email held at the gate"; "F7 shows each gate check as icon and word"; "J10 adds and removes allowlist senders" | — |
| PLAN-EA14 | Step 3, classify with confidence; ask or hand over below it · 189 | MVP | F2 F3 M7 J10 | `agent.setting` | "F2 lists emails with sender, type, confidence, files and state"; "M7 asks in fixed words"; "J10 offers the confidence floor" | Floor 70 % (P79); fixed question words (P109) |
| PLAN-EA15 | Step 4, extract cells, dates, KPIs and places · 190 | MVP | F3 | `agent.agent_run` | see the specs' §13 | — |
| PLAN-EA16 | Step 5, plan and run read-only tools on typed fields · 191 | MVP | F3 | `agent.tool_call` | see the specs' §13 | — |
| PLAN-EA17 | Step 6, write; "Data used" and "Not checked" lines · 192 | MVP | F5 M6 D4 | `ai.number_check` | "F5 holds back a reply whose figure fails the number check"; "D4 lists number-check mismatches" | — |
| PLAN-EA18 | Step 7, release policy; approval with an escalation timer · 193 | MVP | F5 E7 J10 M8 | `agent.release_rule`, `workflow.approval` | "F5 approves and sends a reply"; "E7 approves an item and moves it to decided today"; "M8 gathers items into a digest" | Timer values P110; the Teams card waits for V1 (M8-Q7) |
| PLAN-EA19 | Step 8, deliver in the thread to the sender and approved list; audit · 194 | MVP | M6 F6 F3 J14 | `delivery.outbound`, `audit.event` | "M6 keeps the thread's headers"; "F6 lists sent replies with recipients, approver and thread"; "J14 lists audit events newest first" | — |
| PLAN-EA20 | Step 9, learn: edits and rejections retrain; misrouted emails reviewed weekly · 195 | MVP | O7 O8 | `ai.label` | "O7 holds one reason at a time"; "O7 checks the reason and the note" | **Gap.** No screen for the weekly misrouting review |
| PLAN-EA21 | Autonomy: observe · 201 | MVP | J10 F1 | `agent.setting.autonomy` | "J10 shows the agent levels for the release"; "F1 shows the agent level and links to its settings"; "J10 saves the agent settings with If-Match" | — |
| PLAN-EA22 | Autonomy: advise · 202 | MVP | J10 F1 E7 | `agent.setting.autonomy` | "J10 shows the agent levels for the release"; "F1 shows the agent level and links to its settings"; "J10 saves the agent settings with If-Match" | Wording P69 |
| PLAN-EA23 | Autonomy: act with approval · 203 | V1 | J10 O6 F5 D14 | `agent.setting.autonomy` | "J10 names approvers per item type"; "O6 confirms an external send from each opener"; "F5 approves and sends a reply" | Flag `external_sends` |
| PLAN-EA24 | Autonomy: act autonomously · 204 | Later | — | none | — | Out of scope: the source says "Later" |
| PLAN-EA25 | Guardrail: email is untrusted; no outside links; recipients from the list · 208 | MVP | F3 F5 F7 M6 M9 J11 | `delivery.recipient_list` | "F3 sanitises the email before display"; "F5 sanitises the incoming email before display"; "F7 opens a held email from its link" | M6's chart image against "no images": settled by P108 |
| PLAN-EA26 | Guardrail: least agency, write actions need a named approver · 209 | MVP | F3 E7 F5 J10 | `workflow.approver_assignment` | "F3 approves and sends a waiting reply"; "E7 approves an item and moves it to decided today"; "F5 approves and sends a reply" | — |
| PLAN-EA27 | Guardrail: tenant isolation, the mailbox fixes the workspace · 210 | MVP | F2 O1 C1 | `intake.mailbox` | "O1 lists the workspaces with the current one checked"; "O1 switches workspace with a full reload"; "O1 handles the current workspace" | — |
| PLAN-EA28 | Guardrail: privacy, numbers, IMSIs and names masked · 211 | MVP | F8 F6 F7 M9 | `agent.draft` | "F8 shows the masked complaint as text"; "F7 shows held text masked and only to those who may release" | Masking cannot be undone (P67) |
| PLAN-EA29 | Guardrail: cost and abuse limits · 212 | MVP | J21 M10 F7 | `core.rate_limit` (inferred), `ai.model_call` | see the specs' §13 | — |
| PLAN-EA30 | Guardrail: reliability, renewals, catch-up, retry then alert · 213 | MVP | J21 M10 F4 O3 | `core.job`, `intake.mailbox` | "J21 keeps working when one part fails"; "F4 retries a failed job"; "J21 claims nothing when a support write fails" | — |
| PLAN-EA31 | Reply format · 224 | MVP | M6 F5 | `agent.draft` | "M6 follows the reply format for the daily report"; "F5 approves and sends a reply"; "F5 holds back a reply whose figure fails the number check" | — |

## 4. The field app (PLAN · Field app for testing, investigation and validation)

| ID | Requirement · PLAN line | Rel. | Specs | Main tables | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- | --- |
| PLAN-FA01 | Test: a saved script at points or on a route; results on the cell's page · 248 | V1 | K5 K6 K14 | `field.test_plan`, `field.test_result` | "K5 stops a running test"; "K6 shows each point's results with units"; "K14 shows a session's points on the map and in a table" | **Gap.** D5 (cell page) shows no field results |
| PLAN-FA02 | Investigate: visit, checklist, photos, azimuth; report to the ticket · 249 | V2 | K3 K10 K11 K12 K13 | `field.visit`, `field.photo` | "K3 shows the complaint behind a visit"; "K10 opens photos and measuring from an item"; "K11 takes a photo offline" | **Gap.** No visit report screen (02b §4) |
| PLAN-FA03 | Validate a change: baseline before, same script after, one verdict · 250 | V1 | K7 D10 K14 K13 | `field.session`, `workflow.verification` | "K7 shows the baseline at the same points"; "D10 shows the verdict with its confidence"; "K14 shows the verdict the session joins" | — |
| PLAN-FA04 | Validation step 1: test points proposed around the cells · 267 | V1 | K13 | none | "K13 plans a visit without test points" | **Gap.** No table holds test points (04 §9.3) |
| PLAN-FA05 | Validation step 2: a baseline before the change · 268 | V1 | K7 | `field.session` | "K7 shows the baseline at the same points"; "K7 runs the validation at the baseline's points"; "K7 shows each state before the verdict" | A planned change has `done_at NOT NULL` (02b §4) |
| PLAN-FA06 | Validation step 3: the app reminds the engineer after the change · 269 | V1 | K7 K2 | none | see the specs' §13 | — |
| PLAN-FA07 | Validation step 4: field and OSS before and after, one verdict · 270 | V1 | D10 K7 K14 | `workflow.verification` | "D10 shows the verdict with its confidence"; "K7 shows each state before the verdict"; "K14 shows the verdict the session joins" | — |
| PLAN-FA08 | Validation step 5: a fail suggests rollback and opens a ticket · 271 | V1 | D10 K7 | `workflow.ticket_link` | "D10 suggests the rollback on a failed verdict"; "K7 shows a passed and a failed verdict" | Ticket needs `p1_tickets` and J15 (V1) |
| PLAN-FA09 | No subscriber identifiers; phone model and OS on every log · 277 | V1 | K4 K6 K14 J16 | `field.device` | "K4 explains a phone that reports only the LTE anchor" | — |
| PLAN-FA10 | MapLibre on self-hosted tiles · 275 | V1 | K3 K13 K14 D6 | none | see the specs' §13 | — |
| PLAN-FA11 | LibreSpeed test server · 276 | V1 | K5 K9 | none | "K9 explains a missing speed-test server" | — |
| PLAN-FA12 | Organisation Play account; managed Google Play · 278 | V1 | — | none | — | No screen by nature; release step [ARCH · Release pipeline 6] |
| PLAN-FA13 | iOS: speed and latency tests, checklists, photos, no radio · 242 | V2 | K4 K1 K10 K11 | none | "K4 shows the Android-only state on iOS" | iOS scope differs across sources (02b §4) |

## 5. Selling both ways (PLAN · Packaging, pricing and go-to-market)

| ID | Requirement · PLAN line | Rel. | Specs | Main tables | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- | --- |
| PLAN-SB01 | One codebase for SaaS and the single-tenant package · 365 | V1 | J17 J21 | none | "J21 shows the self-hosted parts only with their flag" | No screen of its own |
| PLAN-SB02 | Plan limits and feature flags from the subscription or licence · 366 | V1 | J18 J19 C1 | `core.feature_flag` | "J18 is not found with the flag off"; "J19 is not found with the flag off"; "C1 hides rail items whose flag is off" | 06b · Flags |
| PLAN-SB03 | Cell-count metering that matches the invoice · 367 | V1 | J18 | `commercial.usage_day` | "J18 shows usage by period through the address"; "J18 downloads an invoice" | — |
| PLAN-SB04 | A signed licence file that works offline · 368 | V1 | J19 | `commercial.licence` | "J19 shows the licence"; "J19 installs a licence and shows rejections" | — |
| PLAN-SB05 | Full data export in open formats · 369 | — | — | none | — | **Gap.** No spec and no release in the sources; the Architecture moves a workspace by full export and import [ARCH · Deployment] |
| PLAN-SB06 | Install, admin and API documentation; a support SLA per tier · 370 | — | O4 | none | "O4 shows the help of the current page"; "O4 has help for every page in the frame"; "O4 shows support only where a page has no help" | Documentation is outside the app; O4 links to support |
| PLAN-SB07 | Branding settings for white-label partners · 371 | V2 | J20 | `delivery.branding` | "J20 shows the branding and its preview"; "J20 shows the name alone with no logo"; "J20 refuses a logo that breaks the rules" | I11 |
| PLAN-SB08 | Subscription tiers: Pilot, Standard, Pro, Enterprise · 358 | V1 | J18 | `commercial.plan` | "J18 shows the plan"; "J18 changes the plan" | — |

## 6. Success metrics (PLAN · Success metrics and next steps)

| ID | Requirement · PLAN line | Rel. | Specs | Main tables | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- | --- |
| PLAN-SM01 | Report arrival to draft under 10 minutes, from audit timestamps · 415 | MVP | E5 F3 J14 | `audit.event` | "E5 shows the eight steps in order"; "F3 composes the steps from the message and the run"; "J14 lists audit events newest first" | Measured, not shown; the load test owns it (ARCH-Q01) |
| PLAN-SM02 | At least 90 % agreement with a senior engineer on the top 20 · 416 | MVP | — | none | — | No screen by design (I6) |
| PLAN-SM03 | Notes approved without edits, from the approval log · 417 | MVP | H2 | `workflow.approval` | "H2 shows a dash for missing turnaround" | Measured from the log; no screen shows the rate |
| PLAN-SM04 | False alarms: rejections marked "not a real issue" · 418 | MVP | O7 D4 | `workflow.approval.reason_code` | "O7 holds one reason at a time"; "O7 checks the reason and the note" | Reason added by P100 |
| PLAN-SM05 | Emails handled with no person routing them · 419 | V1 | H3 F1 | `agent.agent_run` | "H3 lists emails by type"; "F1 counts today's emails in the workspace zone"; "F1 opens the emails of a type" | — |
| PLAN-SM06 | Fixes verified as working · 420 | V1 | D10 D9 | `workflow.verification` | "D10 shows the verdict with its confidence"; "D9 shows a pill for every verdict state"; "D10 accepts a verdict" | — |
| PLAN-SM07 | Missed or late reports: zero · 421 | MVP | M10 J21 G1 | `intake.source` usual time | see the specs' §13 | — |

## 7. Quality targets (ARCH · Quality targets)

| ID | Requirement · ARCH line | Rel. | Specs | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- |
| ARCH-Q01 | Report to draft reply under 10 minutes at p95, 1,000 cells · 321 | MVP | E5 F3 | "E5 shows the eight steps in order"; "F3 composes the steps from the message and the run"; "E5 moves a step only when an event arrives" | No spec test can show it; the load test owns it |
| ARCH-Q02 | A 10 MB workbook parsed and loaded in under 60 s · 322 | MVP | E3 E4 | "E3 uploads ready files in order with their own idempotency keys"; "E4 marks data health below the threshold"; "E3 follows a file from upload to its data health" | Upload limit 50 MB (P63); timing is a backend test |
| ARCH-Q03 | Analysis request reply under 3 minutes at p95 · 323 | MVP | F3 | "F3 composes the steps from the message and the run"; "F3 approves and sends a waiting reply"; "F3 runs an email again" | Backend test |
| ARCH-Q04 | Worklist visible within 2 s on 4G; interactions under 200 ms · 324 | V1 | D2 | "D2 moves through the worklist with j, k and o"; "D2 pages through the worklist" | **Differs** from the master prompt's LCP under 2.5 s; no spec names a timing test |
| ARCH-Q05 | About 5,000 cells of hourly data per app server · 325 | V1 | — | — | No screen; backlog B16 load test |
| ARCH-Q06 | Availability 99.5 % a month · 326 | MVP | J21 | "J21 shows the health of the workspace"; "J21 shows the data-health trend" | No screen shows it; J21 shows the workspace's own health |
| ARCH-Q07 | Recovery: 15 minutes of data, 4 hours to restore · 327 | MVP | — | — | No screen |
| ARCH-Q08 | Accuracy: top-20 agreement; zero unverified numbers in sent text · 328 | MVP | D4 F5 M6 G2 | "D4 opens the figure source from the note and the evidence"; "F5 opens each figure's source rows"; "G2 opens the figure source from a note" | Number check on every screen with a note; golden set has no screen (I6) |
| ARCH-Q09 | Isolation: no cross-tenant read · 329 | MVP | O1 C1 I1 B4 | "O1 lists the workspaces with the current one checked"; "C1 updates the rail when a membership changes"; "I1 lists the organisation's workspaces" | Cross-tenant tests live in the API suite |
| ARCH-Q10 | Model spend under 2 % of the subscription; a cost meter · 330 | MVP | J21 M10 | see the specs' §13 | Budget value set with the pilot (P85) |
| ARCH-Q11 | Field app: seven days offline; sync resumes · 331 | V1 | K8 K6 K2 | "K8 syncs now, or says why it can't"; "K6 saves results offline"; "K2 shows the sync state from each sync fixture" | — |
| ARCH-Q12 | Same release on x86-64 and ARM64 · 332 | MVP | — | — | No screen |

## 8. Security controls (ARCH · Security)

| ID | Requirement · ARCH line | Rel. | Specs | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- |
| ARCH-S01 | One identity system: Keycloak, OIDC and SAML, MFA · 263 | MVP | A1 A2 A3 A4 A5 A6 A7 J1 J5 K1 O2 O14 M2 M3 | "A1 wrong-password state matches the reference"; "A2 checks the password rules as you type"; "A4 to A5: reset the password and sign in" | A1 to A7 move to a Keycloak theme later (P2) |
| ARCH-S02 | Tenant isolation: workspace from the token; row-level security · 281 | MVP | O1 C1 B4 I1 | "O1 lists the workspaces with the current one checked"; "C1 updates the rail when a membership changes"; "B4 lists the workspaces and the role in each" | DM10, ADR 0005 |
| ARCH-S03 | Object keys by workspace; signed URLs expire after 10 minutes · 283 | MVP | G2 O9 K11 K14 | "G2 downloads Excel and exports a PDF"; "O9 downloads a dark PDF and returns focus"; "K14 downloads the results" | Logo in mail: 05c E-A3 |
| ARCH-S04 | Large clients get a dedicated database and bucket · 284 | V1 | — | — | No screen |
| ARCH-S05 | Cross-tenant access tests on every build · 285 | MVP | — | — | API suite; no screen |
| ARCH-S06 | Connector secrets with envelope encryption, never logged · 287 | MVP | J7 J15 J5 | "J15 tests a connection"; "J5 loads the settings and hides the secret"; "J15 connects a tool and hides the secret" | Secrets never shown again after saving |
| ARCH-S07 | TLS 1.2 or later, HSTS, encryption at rest · 291 | MVP | K1 | "K1 checks another server"; "2.1 scaffold: the home route answers with its security headers"; "2.3 security: a prefetch request with a forged nonce still gets the proxy's nonce and policy" | Infrastructure; K1 checks a private CA (K1-Q10); the web app sends HSTS since batch 2.1 (ADR 0011), and its policy on every page request since batch 2.3 (ADR 0013) |
| ARCH-S08 | Masking at intake; no subscriber identifiers in the field app · 292 | MVP | F8 F6 F7 K4 | "F8 shows the masked complaint as text"; "F7 shows held text masked and only to those who may release" | — |
| ARCH-S09 | Model endpoints that exclude training; prompts kept 90 days · 293 | MVP | J14 O5 J17 | "J14 follows the prompt retention rule"; "J14 exports the filtered events as CSV" | N18; J14 export holds no prompt text (P83) |
| ARCH-S10 | Data stays in the contracted region · 294 | MVP | B3 J6 | see the specs' §13 | `data_region` from the deployment (P48) |
| ARCH-S11 | Email threat: spoofed sender, SPF/DKIM/DMARC and an allowlist · 300 | MVP | F3 F7 J10 | "F3 shows an email held at the gate"; "F7 shows each gate check as icon and word"; "J10 adds and removes allowlist senders" | — |
| ARCH-S12 | Email threat: malicious attachment, type and size, scan, no macros, zip limits · 301 | MVP | J10 F7 E3 O11 | "J10 saves the attachment rules"; "F7 never opens a held attachment"; "E3 refuses a wrong type or an oversized file before sending" | Infected mail is never released (P66) |
| ARCH-S13 | Email threat: prompt injection, typed extraction, tool allowlists, no outside links · 302 | MVP | F3 F5 M6 M9 | "M6 renders each variant with matching HTML and text parts"; "M9 has a plain-text part with the same words"; "M6 carries only the allowed links" | — |
| ARCH-S14 | Email threat: exfiltration, approved recipient lists only · 303 | MVP | J11 M6 F5 O6 | "J11 lists recipient lists with what uses them"; "M6 sends to the sender and the approved list only"; "J11 opens a list and a waiting change from their links" | Lists are internal in the MVP (D4) |
| ARCH-S15 | Email threat: mail loops, Auto-Submitted, one reply per message · 304 | MVP | M6 F3 | "M6 keeps the thread's headers"; "M6 is sent once per inbound email" | Machine-sent mail is answered on the list only (P108) |
| ARCH-S16 | Email threat: flooding, rate limits, overflow to quarantine · 305 | MVP | F7 M9 | "F7 lists held emails with their reasons"; "M9 links only to Quarantine and Notification preferences"; "F7 opens a held email from its link" | M9 digest at most hourly (P113) |
| ARCH-S17 | Audit trail: append-only, hash-chained, daily digest hash · 307 | MVP | J14 O3 | "J14 lists audit events newest first"; "J14 checks the chain and shows the result"; "J14 shows Access denied without audit.read" | The digest email is a proposal (N19) |
| ARCH-S18 | Licence signing: Ed25519; 30-day grace with banners, then read-only · 309 | V1 | J19 M10 | "J19 shows the licence"; "J19 warns before and after expiry"; "J19 installs a licence and shows rejections" | — |
| ARCH-S19 | Mobile: one-time code, token bound to user and phone, revoke wipes · 311 | V1 | J16 K1 K9 | "J16 shows a new code once"; "K1 opens only without a device token"; "K9 signs out and wipes the phone" | P86 |
| ARCH-S20 | Secure delivery: scanning, SBOM, signed images, pen test · 313 | MVP | — | — | CI and release; no screen |

## 9. Operations alerts and support (ARCH · Operations)

| ID | Requirement · ARCH line | Rel. | Specs | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- |
| ARCH-O01 | Daily report not received 30 minutes after its usual time · 340 | MVP | M10 J21 J7 G1 | see the specs' §13 | Usual time set in J7 (P78) |
| ARCH-O02 | Mailbox subscription expiring or a stale Gmail watch · 341 | V1 | J21 F1 | "F1 shows the mailbox state" | Stays on J21 and in the bell (P112) |
| ARCH-O03 | Job queue: waits over 10 minutes or over 2 % failing · 342 | MVP | F4 J21 | "F4 lists jobs with their step, state and attempts"; "J21 keeps working when one part fails"; "F4 orders and pages jobs" | Stays on J21 and in the bell (P112) |
| ARCH-O04 | Ingestion: health below threshold, or parse failures · 343 | MVP | M10 E4 J6 D1 J8 | "E4 shows the score and the six data-health figures"; "J8 fixes a file that couldn't be read"; "E4 shows rejected rows and blocks a file that couldn't be read" | Parse failure is an M10 kind (N19) |
| ARCH-O05 | Model gateway errors or latency; fail over · 344 | MVP | D4 F5 | "F5 marks partial data, the fallback and missing causes" | Model errors stay with the CellScribe team (P85) |
| ARCH-O06 | Model spend above the workspace budget · 345 | MVP | J21 M10 | see the specs' §13 | — |
| ARCH-O07 | Database disk, replica lag, runaway queries · 346 | MVP | — | — | Internal; no screen |
| ARCH-O08 | Certificates and licences expiring within 30 days · 347 | V1 | M10 J19 | "J19 shows the licence"; "J19 warns before and after expiry"; "J19 installs a licence and shows rejections" | Alerts at 30, 7 and 1 days (P112) |
| ARCH-O09 | A registered device silent for three days · 348 | V1 | M10 J16 | "J16 lists the devices"; "J16 flags silent devices"; "J16 tells never seen from silent" | — |
| ARCH-O10 | Security: quarantine spikes, failed sign-ins, isolation failures · 349 | MVP | A7 J14 F7 | "J14 checks the chain and shows the result"; "F7 lists held emails with their reasons"; "F7 opens a held email from its link" | Lockout values P45; chain alert P83 |
| ARCH-O11 | Support tooling: health page, diagnostic bundle, time-limited support access · 359 | MVP | J21 O4 | "J21 shows the health of the workspace"; "O4 shows support only where a page has no help"; "J21 shows the data-health trend" | Bundle V1; grant limits P32, P85 |

## 10. When things go wrong (ARCH · Data flows)

| ID | Requirement · ARCH line | Rel. | Specs | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- |
| ARCH-W01 | The same email or file twice: ignored and logged · 124 | MVP | E3 F2 O11 | "E3 shows a refused duplicate with when it was loaded"; "O11 announces each milestone once"; "E3 announces each file's result once" | — |
| ARCH-W02 | Late or partial data: waits, then goes out marked partial · 125 | MVP | E4 M4 G2 D4 E6 | "E4 shows the partial data strip"; "M4 marks partial data"; "G2 marks partial data" | A late file sends no second email (P111) |
| ARCH-W03 | A corrected file replaces rows; sent reports flagged · 126 | MVP | G2 O5 D4 E4 | "D4 marks partial, stale and superseded issues"; "E4 replaces a file after confirming" | — |
| ARCH-W04 | A file that will not parse: no analysis, the reason and rows · 127 | MVP | E4 J8 M10 E3 | "E4 shows rejected rows and blocks a file that couldn't be read"; "J8 fixes a file that couldn't be read"; "M10 lists the first rejected rows" | — |
| ARCH-W05 | Model error or timeout: retry, secondary, template-only note · 128 | MVP | D4 G2 | see the specs' §13 | — |
| ARCH-W06 | Number check fails twice: fallback sentence with the facts · 129 | MVP | D4 F5 M6 | "D4 lists number-check mismatches"; "F5 marks partial data, the fallback and missing causes" | — |
| ARCH-W07 | Worker crash: back to the queue, dead-letter after three · 130 | MVP | F4 E5 | "F4 retries a failed job"; "E5 retries a failed step"; "F4 handles a failed retry" | — |
| ARCH-W08 | Send failure: retries, then the reviewer is told · 131 | MVP | F5 O3 G2 | "F5 shows the send state"; "G2 shows each send state" | New O3 kind (P108) |
| ARCH-W09 | Mailbox subscription lapses: renewed, caught up · 132 | V1 | J21 | see the specs' §13 | — |

## 11. Agent design, scope and other flows (ARCH · Agent design; System context; Other flows)

| ID | Requirement · ARCH line | Rel. | Specs | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- |
| ARCH-A01 | Agent states: received to done or closed, with approval pauses · 140 | MVP | F3 F2 F5 | "F3 composes the steps from the message and the run"; "F2 lists emails with sender, type, confidence, files and state"; "F5 shows the send state" | Starts at classifying (D1); rejected complaint returns (D3) |
| ARCH-A02 | Tool catalogue: nine read tools, five write or draft tools · 157 | MVP | F3 | see the specs' §13 | Read tools also on the MCP server (V1) |
| ARCH-A03 | Limits per job: 12 tools, tokens, 10 minutes, one reply · 174 | MVP | F3 M6 | "M6 is sent once per inbound email" | Fixed values, no screen edits them (02b §3) |
| ARCH-A04 | Never connects to network elements; nothing pushed · 28 | MVP | D14 D13 | "D14 states that nothing is pushed to the network" | — |
| ARCH-A05 | Learning loop: labels, weekly retrain, promote only if better · 117 | MVP | O7 O8 | "O7 holds one reason at a time"; "O7 checks the reason and the note" | No screen for promotion (I6) |
| ARCH-A06 | Licence and metering, nightly; banners after expiry · 118 | V1 | J18 J19 | "J18 shows usage by period through the address"; "J19 shows the licence"; "J19 installs a licence and shows rejections" | — |

## 12. Integrations (ARCH · Integrations)

| ID | Requirement · ARCH line | Rel. | Specs | Tests (examples from §13) | Note |
| --- | --- | --- | --- | --- | --- |
| ARCH-I01 | OSS report exports by email or SFTP · 191 | MVP | J7 F2 E3 | "J7 lists the mailbox and uploads with their state"; "E3 uploads ready files in order with their own idempotency keys"; "J7 shows each source state" | SFTP waits for I8 |
| ARCH-I02 | OSS performance files, 3GPP XML over SFTP · 192 | V1 | — | — | **Gap.** No spec names it; J8's V1 vendor dictionary is the nearest |
| ARCH-I03 | OSS configuration exports · 193 | V1 | D5 | see the specs' §13 | "What changed" tab |
| ARCH-I04 | OSS alarms · 194 | V1 | E4 D4 D5 O5 | "D4 shows the MVP issue without alarms, hours or the ring"; "D5 lines up changes and alarms with the KPI" | Flag `alarms` |
| ARCH-I05 | Site database upload · 195 | MVP | J7 J9 | "J7 imports the site list"; "J9 imports a file and shows its result"; "J7 hands the site list to J9 at V1" | Minimal upload in the MVP (P27); J9 in V1 |
| ARCH-I06 | Hosted mailbox: edge worker, raw message to storage, signed webhook · 196 | MVP | B3 J7 F1 | "B3 previews the whole mailbox address"; "J7 lists the mailbox and uploads with their state"; "F1 shows the mailbox state" | `POST /v1/hooks/mail-routing`; no screen calls it |
| ARCH-I07 | Microsoft 365 mailbox · 197 | V1 | J7 | "J7 lists the mailbox and uploads with their state"; "J7 copies the mailbox address"; "J7 pauses and resumes the mailbox" | As PLAN-EA02 |
| ARCH-I08 | Gmail mailbox · 198 | V1 | J7 | "J7 lists the mailbox and uploads with their state"; "J7 copies the mailbox address"; "J7 pauses and resumes the mailbox" | As PLAN-EA03 |
| ARCH-I09 | On-prem mail server, IMAP and SMTP · 199 | V1 | J7 | "J7 lists the mailbox and uploads with their state"; "J7 copies the mailbox address"; "J7 pauses and resumes the mailbox" | As PLAN-EA04 |
| ARCH-I10 | ServiceNow · 200 | V1 | J15 | "J15 tests a connection"; "J15 connects a tool and hides the secret" | — |
| ARCH-I11 | Jira Service Management · 201 | V1 | J15 | "J15 tests a connection"; "J15 connects a tool and hides the secret" | — |
| ARCH-I12 | Other ticketing tools, by email or signed webhook · 202 | V1 | J15 | "J15 tests a connection"; "J15 connects a tool and hides the secret" | — |
| ARCH-I13 | Microsoft Teams, cards with approve and reject · 203 | V1 | J15 J2 M8 | "J15 tests a connection"; "J2 shows chat at V1 only"; "J15 connects a tool and hides the secret" | Approvals from a card wait for V1 (M8-Q7) |
| ARCH-I14 | Slack · 204 | V1 | J15 J2 | "J15 tests a connection"; "J2 shows chat at V1 only"; "J15 connects a tool and hides the secret" | — |
| ARCH-I15 | WhatsApp templates · 205 | V1 | J15 | "J15 tests a connection"; "J15 connects a tool and hides the secret" | — |
| ARCH-I16 | Client identity provider · 206 | V1 | J5 A1 | "J5 shows Access denied without sso.manage"; "A1 hides company sign-in when single_sign_on is off" | Company sign-in button behind `single_sign_on` |
| ARCH-I17 | Gemini API from a billing-enabled project · 207 | MVP | J21 J14 | see the specs' §13 | AI spend on J21; model versions in J14 |
| ARCH-I18 | Ollama or vLLM inside the client network · 208 | V1 | J17 | see the specs' §13 | — |
| ARCH-I19 | Field app: REST, batched uploads, offline queue · 209 | V1 | K1 K8 | "K1 stops a role that can't enrol"; "K8 shows and announces upload progress"; "K1 retries the enrolment with one key" | — |
| ARCH-I20 | Speed-test server (LibreSpeed) · 210 | V1 | K5 | see the specs' §13 | — |
| ARCH-I21 | Map tiles from object storage · 211 | V1 | D6 K3 K13 K14 | "D6 shows the map with its list of sites"; "K14 shows a session's points on the map and in a table"; "D6 moves the map without dragging" | — |
| ARCH-I22 | Billing provider, merchant of record · 212 | V1 | J18 | "J18 shows the plan"; "J18 changes the plan"; "J18 downloads an invoice" | `POST /v1/hooks/billing` |
| ARCH-I23 | Client agent platforms: MCP server and REST · 213 | V1 | J15 | "J15 shows a new key once"; "J15 revokes a key after confirming"; "J15 validates the new key" | No screen shows the MCP server |
| ARCH-I24 | Error tracking and telemetry, client data scrubbed · 214 | MVP | — | — | No screen (P38) |
