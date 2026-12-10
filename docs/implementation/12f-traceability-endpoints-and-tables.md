# Traceability: endpoints and tables

Part of the traceability matrix; the method and the coverage are in [12-traceability.md](12-traceability.md). `DID-E` IDs are the endpoint areas and `DID-T` IDs the table groups of the Database and Interface Design; the line is that of `docs/sources/markdown/database-and-interface-design.md`. Paths sit under `/v1/workspaces/{ws}` unless they start with `/v1`, with every ID as `{id}`.

## 1. Source endpoints · 18 areas, 69 rows

Every source endpoint, with the specs that call it. "Met by another path" means a spec reaches the same purpose through an **inferred** path or grain.

| ID | Area (DID line) | Endpoint | Used by (spec label) | Status |
| --- | --- | --- | --- | --- |
| DID-E01 | Session (743) · MVP | `GET /v1/me` | 73 specs, every page that reads the session | Used, confirmed |
| DID-E02 | Sources and loads (744) · MVP | `GET /sources` | J7 J8 | Used, confirmed |
|  |  | `POST /sources` | — | Unused. The MVP's sources come with the workspace (B3); a connect form arrives with the V1 mailbox kinds and SFTP [J7 §1; I8] |
|  |  | `PATCH /sources/{id}` | J7 J8 | Used, confirmed |
|  |  | `POST /sources/{id}/test` | J7 J8 | Used, confirmed |
|  |  | `POST /files` | E3 E4 O11 | Used, confirmed |
|  |  | `GET /loads` | D1 | Used, confirmed |
|  |  | `GET /loads/{id}` | E4 | Used, confirmed |
| DID-E03 | KPIs (745) · MVP | `GET /kpis` | D5 D9 E2 J6 J8 J12 O10 O15 | Used, confirmed |
|  |  | `PATCH /kpis/{id}` | J6 J8 | Used, confirmed |
|  |  | `GET /cells/{id}/series` | D4 D5 | Used, confirmed |
|  |  | `GET /groups/{id}/series` | D6 | Used, confirmed |
|  |  | `POST /kpi-queries` | D6 | Used, confirmed |
| DID-E04 | Network (746) · V1 | `GET /cells` | D9 J9 K13 | Used, confirmed |
|  |  | `GET /cells/{id}` | D5 J9 | Used, confirmed |
|  |  | `GET /cells/near` | — | Unused. No screen looks up cells by place; F8's matching runs in the agent's `cells_near` tool. Its capability `cells.locate` (V1) is named by no spec |
|  |  | `POST /topology-imports` | J7 J9 | Used, confirmed |
| DID-E05 | Worklist (747) · MVP | `GET /issues` | D1 D2 D3 D5 D7 E6 H1 O15 | Used, confirmed |
|  |  | `GET /issues/{id}` | D4 D11 O8 O16 | Used, confirmed |
|  |  | `PATCH /issues/{id}` | D2 H2 O16 | Used, confirmed |
|  |  | `POST /issues/{id}/labels` | D4 O8 | Used, confirmed |
| DID-E06 | Analysis (748) · MVP | `POST /runs` | E2 E4 | Used, confirmed |
|  |  | `GET /runs/{id}` | E5 E6 | Used, confirmed |
| DID-E07 | Cases and changes (749) · V1 | `GET /cases` | — | Out of scope: P8 / I5 |
|  |  | `POST /cases` | — | Out of scope: P8 / I5 |
|  |  | `GET /cases/{id}` | — | Out of scope: P8 / I5 |
|  |  | `PATCH /cases/{id}` | — | Out of scope: P8 / I5 |
|  |  | `POST /cases/{id}/changes` | — | Met by another path: `POST /changes` (D9, inferred), since P8 removes cases [D9 §6] |
|  |  | `GET /verifications/{id}` | D10 K7 | Used, confirmed |
| DID-E08 | Reports and notes (750) · MVP | `GET /reports` | D1 G1 G3 | Used, confirmed |
|  |  | `GET /reports/{id}` | E6 G2 G3 O9 | Used, confirmed |
|  |  | `PATCH /notes/{id}` | D4 D11 G3 | Used, confirmed |
|  |  | `GET /reports/{id}/file` | D1 E6 G2 O9 | Used, confirmed |
| DID-E09 | Approvals (751) · MVP | `GET /approvals` | C1 D1 E7 H1 | Used, confirmed |
|  |  | `POST /approvals/{id}/decision` | D4 D14 E7 F3 F5 G3 H1 J11 O6 O7 | Used, confirmed |
| DID-E10 | Mail and agent (752) · MVP | `GET /mailboxes` | F1 | Used, confirmed |
|  |  | `POST /mailboxes` | — | Unused in the MVP. B3's create makes the hosted mailbox [B3 line 79]; client mailboxes connect in V1 [J7 §1] |
|  |  | `GET /threads` | — | Met by another grain: F2 lists per email (`GET /emails`, inferred); the architect settles it [F2-Q2, line 209; 02b §2] |
|  |  | `GET /threads/{id}` | — | Met by another grain: F3 reads per email (`GET /emails/{id}`, inferred) [F2-Q2; 02b §2] |
|  |  | `GET /agent-runs/{id}` | F3 | Used, confirmed |
| DID-E11 | Questions (753) · V1 | `POST /questions` | D11 | Used, confirmed |
| DID-E12 | Field (754) · V1 | `POST /devices` | — | Met by another path: K1's `POST /v1/devices` (inferred, FA-17): the phone has no workspace until its code is checked [06c §5.4]. J16 line 24 still names `POST /devices` |
|  |  | `GET /visits` | K2 K3 K4 K5 K6 K7 K10 K11 K12 K13 | Used, confirmed |
|  |  | `POST /sessions` | K6 K8 K14 | Used, confirmed |
|  |  | `POST /sessions/{id}/samples` | K4 K6 K8 K14 | Used, confirmed |
|  |  | `POST /sessions/{id}/results` | K5 K6 K8 K14 | Used, confirmed |
|  |  | `POST /visits/{id}/photos` | K8 K11 | Used, confirmed |
| DID-E13 | Integrations (755) · V1 | `GET /webhooks` | — | Unused. Not in the inventory's J15 row; J15-Q2 keeps them out [J15 line 161; 02 · N8] |
|  |  | `POST /webhooks` | — | As `GET /webhooks` |
|  |  | `GET /integrations` | J15 | Used, confirmed |
|  |  | `POST /integrations` | J15 | Used, confirmed |
|  |  | `POST /integrations/{id}/test` | J15 | Used, confirmed |
| DID-E14 | Administration (756) · MVP | `GET /members` | J16 K13 | Used, confirmed |
|  |  | `POST /members` | — | Met by another path: I2 writes through `/v1/organisations/{id}/memberships` (inferred), since the organisation admin may not be a member [02 · N13; J3 §6] |
|  |  | `PATCH /members` | — | Met by another path: I2 uses `PATCH /memberships/{id}` (inferred), for the same reason |
|  |  | `GET /api-keys` | J15 | Used, confirmed |
|  |  | `POST /api-keys` | J15 | Used, confirmed |
|  |  | `DELETE /api-keys/{id}` | J15 | Used, confirmed |
|  |  | `GET /usage` | — | Met by another path: J18's `GET /v1/organisations/{id}/usage` (path inferred): usage is the organisation's [J18 §1] |
|  |  | `GET /audit` | F3 J14 | Used, confirmed |
|  |  | `POST /audit/verify` | J14 | Used, confirmed |
|  |  | `GET /licence` | — | Met by another path: J19's `GET /v1/organisations/{id}/licence` (path inferred) [J19 §6] |
| DID-E15 | Events (757) · MVP | `GET /events` | C1 E5 F4 J14 J21 | Used, confirmed |
| DID-E16 | Inbound hooks (758) · MVP | `POST /v1/hooks/mail-routing` | — | No screen calls it: the edge worker does (`apps/mail-edge`, P36). Its messages reach F2 and F3 |
|  |  | `POST /v1/hooks/graph` | — | No screen calls it (V1); it feeds J7's V1 mailbox kinds |
|  |  | `POST /v1/hooks/gmail` | — | No screen calls it (V1), as `/graph` |
|  |  | `POST /v1/hooks/billing` | — | No screen calls it (V1); it keeps J18's subscription current [J18 §3] |
| DID-E17 | Outbound webhooks (762) · V1 | `eight events, signed` | — | Unused. No spec; client webhooks are out until approved [02 · N8; J15-Q2]. `case.updated` hangs on P8 |
| DID-E18 | MCP server (768) · V1 | `/v1/mcp` | — | No screen; J15's keys with `mcp:read` open it [DID · MCP server] |

## 2. Endpoints the specs add · inferred or proposed

Grouped by resource. None is in the source; each spec labels its own. One is **proposed**: `POST /visits/{id}/finish` (K3, K8; K3-Q8).

| Resource | Endpoints | Specs | Label | Tables behind it (04 §4, 07b) |
| --- | --- | --- | --- | --- |
| `/agent-runs` | `POST /agent-runs/{id}/rerun` | F3 | inferred | `agent.agent_run`, `agent.tool_call` |
| `/agent-settings` | `PATCH /agent-settings`, `GET /agent-settings` | J10 | inferred | `agent.release_rule`, `agent.setting` |
| `/alert-rules` | `GET /alert-rules` | J12 | inferred | `delivery.alert_rule` |
| `/api-keys` | `GET /api-keys/scopes` | J15 | inferred | `core.api_key` |
| `/approvals` | `GET /approvals/count`, `GET /approvals/reasons`, `GET /approvals/rules`, `GET /approvals/summary`, `GET /approvals/{id}/outgoing` | C1 D1 E7 O6 O7 | inferred | `workflow.approval`, `workflow.approver_assignment` |
| `/approvers` | `PUT /approvers`, `GET /approvers`, `GET /approvers/candidates` | J10 | inferred | `workflow.approver_assignment` |
| `/assignees` | `GET /assignees` | D2 H2 O16 | inferred | `core.membership` |
| `/audit` | `GET /audit/chain`, `GET /audit/export`, `GET /audit/{id}` | J14 | inferred | `audit.event` |
| `/bands` | `GET /bands` | O15 | inferred | `net.cell` |
| `/branding` | `GET /branding`, `PATCH /branding`, `DELETE /branding/logo`, `POST /branding/logo` | J20 | inferred | `delivery.branding` |
| `/causes` | `GET /causes` | J13 O8 O15 | inferred | none named |
| `/cells` | `PATCH /cells/{id}`, `GET /cells/{id}/neighbours` | D5 J9 | inferred | `net.alarm`, `net.cell`, `net.config_change`, `net.neighbour`, `net.site` |
| `/change-proposals` | `POST /change-proposals`, `GET /change-proposals/{id}` | D13 D14 | inferred | `agent.draft`, `workflow.approval` |
| `/changes` | `POST /changes`, `GET /changes`, `GET /changes/{id}`, `GET /changes/{id}/test-points`, `POST /changes/{id}/verifications` | D9 D10 K13 | inferred | `workflow.change`, `workflow.verification` |
| `/complaints` | `GET /complaints`, `GET /complaints/{id}`, `POST /complaints/{id}/send-for-approval` | F8 | inferred | `agent.agent_run`, `agent.draft` |
| `/device-codes` | `POST /device-codes` | J16 | inferred | `field.device` |
| `/devices` | `GET /devices`, `DELETE /devices/{id}` | J16 | inferred | `field.device` |
| `/diagnostic-bundle` | `GET /diagnostic-bundle` | J21 | inferred | none named |
| `/emails` | `GET /emails`, `GET /emails/summary`, `GET /emails/{id}` | F1 F2 F3 | inferred | `agent.agent_run`, `intake.attachment`, `intake.mail_message`, `intake.mail_thread` |
| `/energy-savings` | `GET /energy-savings` | D13 | inferred | none named |
| `/episodes` | `GET /episodes`, `GET /episodes/{id}`, `GET /episodes/{id}/series` | D3 E6 | inferred | `analysis.episode`, `analysis.episode_group` |
| `/facts` | `GET /facts/{id}`, `GET /facts/{id}/rows` | O5 | inferred | `ai.facts_packet`, `intake.file`, `intake.load`, `kpi.cell_day` |
| `/fault-signatures` | `GET /fault-signatures`, `GET /fault-signatures/{id}` | D2 D7 | inferred | `analysis.fault_signature` |
| `/file-rules` | `GET /file-rules`, `PUT /file-rules` | J10 | inferred | `intake.file_rule` |
| `/files` | `GET /files/{id}`, `POST /files/{id}/loads` | E3 J8 O11 | inferred | `intake.file`, `intake.load` |
| `/forecasts` | `GET /forecasts` | D5 D8 | inferred | `analysis.forecast` |
| `/groups` | `GET /groups` | D6 D8 E2 J12 O10 O15 | inferred | `net.cell_group`, `net.group_member` |
| `/invitations` | `GET /invitations` | B6 | inferred | `core.invitation` |
| `/jobs` | `GET /jobs`, `GET /jobs/summary`, `POST /jobs/{id}/retry` | F4 | inferred | `core.job` |
| `/knowledge` | `POST /knowledge/documents`, `GET /knowledge/documents`, `GET /knowledge/documents/{id}/citations` | D12 | inferred | `ai.kb_chunk`, `ai.kb_document` |
| `/kpis` | `GET /kpis/summary` | D1 | inferred | `kpi.baseline`, `kpi.cell_day` |
| `/library-actions` | `POST /library-actions`, `GET /library-actions`, `PATCH /library-actions/{id}`, `POST /library-actions/{id}/retire` | J13 | inferred | `ai.action` |
| `/load-days` | `GET /load-days` | E2 | inferred | `intake.load` |
| `/loads` | `GET /loads/{id}/cells` | E4 | inferred | `intake.load`, `intake.reject` |
| `/manager` | `GET /manager/operations`, `GET /manager/overview`, `GET /manager/workload`, `GET /manager/workload/{id}/queue` | H1 H2 H3 | inferred | `analysis.issue`, `delivery.outbound`, `workflow.approval` |
| `/network-health` | `GET /network-health`, `GET /network-health/heatmap`, `GET /network-health/sites` | D1 D6 | inferred | `kpi.baseline`, `kpi.cell_day`, `net.site` |
| `/notes` | `GET /notes`, `GET /notes/{id}` | D4 E6 | inferred | `ai.facts_packet`, `ai.note`, `ai.number_check` |
| `/notification-preferences` | `GET /notification-preferences` | J2 | inferred | `delivery.notification_preference` |
| `/notifications` | `GET /notifications`, `POST /notifications/read-all`, `GET /notifications/unread-count`, `POST /notifications/{id}/read` | C1 O3 | inferred | `delivery.notification` |
| `/quarantine` | `GET /quarantine`, `DELETE /quarantine/{id}`, `GET /quarantine/{id}`, `POST /quarantine/{id}/allow-sender`, `POST /quarantine/{id}/release` | F7 | inferred | `intake.attachment`, `intake.mail_message`, `intake.sender_allowlist` |
| `/recipient-list-changes` | `GET /recipient-list-changes/{id}`, `POST /recipient-list-changes/{id}/withdraw` | J11 | inferred | `delivery.recipient_list_change` |
| `/recipient-lists` | `GET /recipient-lists`, `POST /recipient-lists`, `GET /recipient-lists/{id}`, `POST /recipient-lists/{id}/changes` | J11 O10 | inferred | `delivery.recipient_list`, `delivery.recipient_list_member` |
| `/replies` | `GET /replies`, `GET /replies/export`, `PATCH /replies/{id}`, `GET /replies/{id}` | F5 F6 F8 | inferred | `agent.draft`, `delivery.outbound` |
| `/reports` | `POST /reports`, `POST /reports/{id}/approval`, `GET /reports/{id}/cells`, `GET /reports/{id}/sheets/{id}` | G2 G3 O10 | inferred | `delivery.report`, `workflow.approval` |
| `/runs` | `GET /runs`, `POST /runs/{id}/cancel`, `POST /runs/{id}/retry` | D2 E1 E5 | inferred | `analysis.run`, `core.job` |
| `/schedules` | `POST /schedules`, `GET /schedules`, `PATCH /schedules/{id}`, `POST /schedules/{id}/pause` | J12 | inferred | `delivery.schedule` |
| `/sender-allowlist` | `GET /sender-allowlist`, `POST /sender-allowlist`, `DELETE /sender-allowlist/{id}` | J10 | inferred | `intake.sender_allowlist` |
| `/service-health` | `GET /service-health` | J21 | inferred | `ai.model_call`, `core.job`, `core.support_grant`, `intake.mailbox`, `intake.source` |
| `/sessions` | `GET /sessions/{id}`, `GET /sessions/{id}/export`, `GET /sessions/{id}/samples`, `GET /sessions/{id}/track` | K14 | inferred | `field.sample`, `field.session`, `field.test_result` |
| `/settings` | `GET /settings`, `PATCH /settings` | J6 | inferred | `core.workspace` |
| `/setup` | `GET /setup`, `PATCH /setup/steps/{id}` | B5 B7 | inferred | `core.invitation`, `delivery.schedule`, `intake.load`, `intake.source` |
| `/sources` | `GET /sources/{id}/column-map` | J8 | inferred | `kpi.column_map` |
| `/support-grants` | `GET /support-grants`, `POST /support-grants`, `POST /support-grants/{id}/end`, `POST /support-grants/{id}/extend` | J21 | inferred | `core.support_grant` |
| `/support-staff` | `GET /support-staff` | J21 | inferred | `core.app_user` |
| `/test-plans` | `GET /test-plans` | K13 | inferred | `field.test_plan` |
| `/topology-imports` | `GET /topology-imports`, `GET /topology-imports/{id}` | J7 | inferred | `net.cell`, `net.cell_group`, `net.group_member`, `net.site` |
| `/v1/devices` | `POST /v1/devices`, `GET /v1/devices/me`, `POST /v1/devices/me/sign-out` | K1 K2 K3 K4 K5 K6 K7 K8 K9 K10 K11 K12 | inferred | `field.device` |
| `/v1/invitations` | `POST /v1/invitations/accept`, `POST /v1/invitations/preview` | A2 | inferred | `core.invitation` |
| `/v1/me` | `PATCH /v1/me`, `POST /v1/me/password` | J1 | inferred | `core.app_user`, `core.feature_flag`, `core.membership`, `core.org_admin`, `core.workspace` |
| `/v1/organisations` | `PATCH /v1/organisations/{id}`, `GET /v1/organisations/{id}` | B1 B2 B3 I1 | inferred | `core.organisation` |
| `/v1/organisations/{id}/deployment` | `GET /v1/organisations/{id}/deployment` | J17 | inferred | none named |
| `/v1/organisations/{id}/invitations` | `GET /v1/organisations/{id}/invitations`, `POST /v1/organisations/{id}/invitations`, `POST /v1/organisations/{id}/invitations/{id}/resend`, `POST /v1/organisations/{id}/invitations/{id}/withdraw` | J3 O12 | inferred | `core.invitation` |
| `/v1/organisations/{id}/invoices` | `GET /v1/organisations/{id}/invoices`, `GET /v1/organisations/{id}/invoices/{id}/download` | J18 | inferred | none named |
| `/v1/organisations/{id}/licence` | `GET /v1/organisations/{id}/licence`, `POST /v1/organisations/{id}/licence` | J19 | inferred | `commercial.licence` |
| `/v1/organisations/{id}/memberships` | `GET /v1/organisations/{id}/memberships`, `POST /v1/organisations/{id}/memberships`, `GET /v1/organisations/{id}/memberships/candidates`, `GET /v1/organisations/{id}/memberships/options`, `PATCH /v1/organisations/{id}/memberships/{id}`, `POST /v1/organisations/{id}/memberships/{id}/end` | I2 O12 | inferred | `core.membership` |
| `/v1/organisations/{id}/payment-method` | `POST /v1/organisations/{id}/payment-method/session` | J18 | inferred | none named |
| `/v1/organisations/{id}/roles` | `GET /v1/organisations/{id}/roles` | J4 | inferred | none named |
| `/v1/organisations/{id}/sso` | `PUT /v1/organisations/{id}/sso`, `GET /v1/organisations/{id}/sso`, `POST /v1/organisations/{id}/sso/test` | J5 | inferred | none named |
| `/v1/organisations/{id}/subscription` | `GET /v1/organisations/{id}/subscription`, `POST /v1/organisations/{id}/subscription/change` | J18 | inferred | `commercial.plan`, `commercial.subscription` |
| `/v1/organisations/{id}/usage` | `GET /v1/organisations/{id}/usage` | J18 | inferred | `commercial.usage_day` |
| `/v1/organisations/{id}/users` | `GET /v1/organisations/{id}/users`, `POST /v1/organisations/{id}/users/{id}/deactivate`, `POST /v1/organisations/{id}/users/{id}/reactivate` | J3 | inferred | `core.app_user`, `core.membership` |
| `/v1/organisations/{id}/workspaces` | `POST /v1/organisations/{id}/workspaces`, `GET /v1/organisations/{id}/workspaces`, `POST /v1/organisations/{id}/workspaces/{id}/admins` | B3 I1 | inferred | `core.membership`, `core.workspace`, `intake.mailbox` |
| `/v1/public` | `GET /v1/public/field-config` | K1 | inferred | none named |
| `/verifications` | `POST /verifications/{id}/acceptance` | D10 | inferred | `workflow.verification` |
| `/visits` | `POST /visits`, `PATCH /visits/{id}`, `POST /visits/{id}/checklist-events`, `POST /visits/{id}/estimates`, `POST /visits/{id}/finish`, `POST /visits/{id}/notes` | K3 K8 K10 K12 K13 | inferred; one proposed | `field.photo`, `field.test_plan`, `field.visit` |

## 3. Source tables · 11 groups, 72 tables

"Named" means the spec's §1, §6 or §7 names the table; "behind their endpoints" means the link comes from 04 §4 and 07b and is **inferred**.

| Group (DID line) | Table | Release · label (04b) | Named in specs | Behind their endpoints | Status |
| --- | --- | --- | --- | --- | --- |
| DID-T01 `core` (110) | `core.organisation` | MVP · inferred | M1 M10 | B1 B2 B3 I1 | Used |
|  | `core.workspace` | MVP · confirmed | I1 J6 M1 M4 M5 M6 M7 M8 M9 M10 | B3 J1 | Used |
|  | `core.app_user` | MVP · confirmed | J3 M1 M8 M9 M10 | J1 J16 J21 K13 | Used |
|  | `core.membership` | MVP · confirmed | M9 M10 | D2 H2 I1 I2 J1 J3 J16 K13 O12 O16 | Used |
|  | `core.org_admin` | MVP · inferred | J3 | J1 | Used |
|  | `core.api_key` | V1 · confirmed | J15 | — | Used |
|  | `core.job` | MVP · confirmed | E3 F4 | D2 E1 E2 E4 E5 E6 J21 | Behind `POST /runs`, uploads and `GET /jobs` (F4) |
|  | `core.idempotency` | MVP · inferred | — | — | Used by every create or send POST; 50 specs name the `Idempotency-Key` header, not the table |
|  | `core.feature_flag` | MVP · inferred | M5 | J1 | Read through `GET /v1/me` by every gated part; M5 names it |
| DID-T02 `audit` (119) | `audit.event` | MVP · confirmed | — | F3 J14 | Behind `GET /audit` (F3, J14); every write records an event |
| DID-T03 `intake` (120) | `intake.source` | MVP · confirmed | J7 J21 M10 | B5 B7 J8 | Used |
|  | `intake.mailbox` | MVP · confirmed | J7 M6 M7 | B3 F1 I1 J21 | Used |
|  | `intake.mail_thread` | MVP · confirmed | F2 F6 | F1 F3 | Used |
|  | `intake.mail_message` | MVP · confirmed | F2 F5 F7 M6 M7 M9 | F1 F3 | Used |
|  | `intake.attachment` | MVP · inferred | F2 F3 F7 M9 | F1 | Used |
|  | `intake.file` | MVP · confirmed | — | E3 E4 O5 O11 | Used |
|  | `intake.load` | MVP · confirmed | E4 M10 | B5 B7 D1 E2 E3 J8 O5 O11 | Used |
|  | `intake.reject` | MVP · inferred | — | D1 E4 | Used |
| DID-T04 `net` (128) | `net.site` | MVP · decision | — | D1 D5 D6 D9 J7 J9 K13 | Created in a minimal form in the MVP (P27 accepted); J9 in V1 |
|  | `net.cell` | MVP · inferred | D5 J7 J9 K3 K12 O15 | D9 K13 | Used |
|  | `net.cell_group` | MVP · inferred | E2 J9 | D6 D8 J7 J12 O10 O15 | Used |
|  | `net.group_member` | MVP · inferred | — | D6 D8 E2 J7 J9 J12 O10 O15 | Used |
|  | `net.neighbour` | V1 · confirmed | D5 J9 | — | Used |
|  | `net.config_change` | V1 · confirmed | — | D5 J9 | Used |
|  | `net.alarm` | V1 · confirmed | — | D5 J9 | Used |
| DID-T05 `kpi` (135) | `kpi.column_map` | MVP · inferred | — | J7 J8 | Used |
|  | `kpi.definition` | MVP · confirmed | G3 | D5 D9 E2 J6 J8 J12 O10 O15 | Used |
|  | `kpi.cell_hour` | V1 · inferred | — | — | V1 (DM2): D4's by-hour view, D5, D8 and O5's hourly rows, behind the series read |
|  | `kpi.cell_day` | MVP · confirmed | — | D1 D4 D5 D6 O5 | Used |
|  | `kpi.group_day` | MVP · inferred | — | D6 | Used |
|  | `kpi.baseline` | MVP · confirmed | — | D1 D4 D5 D6 | Used |
| DID-T06 `analysis` (141) | `analysis.run` | MVP · inferred | E1 M5 | D2 E2 E4 E5 E6 | Used |
|  | `analysis.issue` | MVP · confirmed | M4 | D1 D2 D3 D4 D5 D7 D11 E6 H1 H2 H3 O8 O15 O16 | Used |
|  | `analysis.episode` | MVP · confirmed | — | D1 D2 D3 D4 D5 D7 D11 E6 H1 H2 O8 O15 O16 | Used |
|  | `analysis.cause` | MVP · confirmed | D4 D7 M4 | D1 D2 D3 D5 D11 E6 H1 H2 O8 O15 O16 | Used |
|  | `analysis.forecast` | V1 · confirmed | D8 | D5 | Used |
|  | `analysis.anomaly` | V2 · confirmed | — | — | V2: D2's filter and D5's section name no read; no endpoint in the source |
|  | `analysis.model_version` | MVP · inferred | — | — | **Unused.** No spec reads it; model results stay internal (I6). J14 shows model versions from audit events |
| DID-T07 `ai` (148) | `ai.facts_packet` | MVP · confirmed | O5 | D4 D11 E6 G3 | Used |
|  | `ai.note` | MVP · confirmed | M6 | D4 D11 E6 G3 | Used |
|  | `ai.number_check` | MVP · confirmed | D4 D11 F5 O6 | E6 G3 | Used |
|  | `ai.model_call` | MVP · inferred | J21 M10 | D11 | Used |
|  | `ai.agent_run` | MVP · confirmed | — | — | Moved to `agent.agent_run` (P22); used under that name |
|  | `ai.tool_call` | MVP · confirmed | — | — | Moved to `agent.tool_call` (P22); used under that name |
|  | `ai.label` | MVP · confirmed | D5 O7 O8 | D4 | Used |
|  | `ai.kb_document` | V1 · confirmed | — | D12 | Used |
|  | `ai.kb_chunk` | V1 · confirmed | — | D11 D12 | Used |
| DID-T08 `workflow` (157) | `workflow.issue_state` | V1 · inferred | D2 H2 | — | V1 (DM8): D2's triage |
|  | `workflow.case_item` | — · decision | — | — | **Not created** (P8 / I5) |
|  | `workflow.case_issue` | — · decision | — | — | **Not created** (P8 / I5) |
|  | `workflow.case_event` | — · decision | — | — | **Not created** (P8 / I5) |
|  | `workflow.change` | V1 · confirmed | D9 | D10 K13 | Used |
|  | `workflow.verification` | V1 · confirmed | — | D10 K7 | Used |
|  | `workflow.approval` | MVP · confirmed | E7 F3 F5 F6 F8 G3 H2 M8 O7 | C1 D1 D4 D13 D14 H1 H3 J11 O6 | Used |
|  | `workflow.ticket_link` | V1 · confirmed | — | — | V1; D10 and J15 name it; no endpoint in the source (04 §9.3) |
| DID-T09 `delivery` (165) | `delivery.recipient_list` | MVP · confirmed | J11 M4 M5 M6 | O10 | Used |
|  | `delivery.report` | MVP · confirmed | G2 G3 J12 M4 M8 | D1 E6 G1 O9 O10 | Used |
|  | `delivery.outbound` | MVP · confirmed | F3 F5 F6 M4 M6 M7 | F8 H1 H2 H3 | Used |
|  | `delivery.webhook` | V1 · inferred | — | — | **Unused.** Client webhooks are out until approved (02 · N8; J15-Q2) |
|  | `delivery.webhook_delivery` | V1 · inferred | — | — | **Unused**, as `delivery.webhook` |
| DID-T10 `field` (170) | `field.device` | V1 · confirmed | J16 K1 K14 M10 | K2 K3 K4 K5 K6 K7 K8 K9 K10 K11 K12 | Used |
|  | `field.test_plan` | V1 · confirmed | K3 | K2 K4 K5 K6 K7 K8 K10 K11 K12 K13 | Used |
|  | `field.visit` | V1 · confirmed | — | K2 K3 K4 K5 K6 K7 K8 K10 K11 K12 K13 | Used |
|  | `field.session` | V1 · confirmed | — | K6 K8 K14 | Used |
|  | `field.sample` | V1 · confirmed | — | K4 K6 K8 K14 | Used |
|  | `field.test_result` | V1 · confirmed | K14 | K5 K6 K8 | Used |
|  | `field.photo` | V2 · confirmed | K10 K11 | K8 | Used |
| DID-T11 `commercial` (177) | `commercial.plan` | V1 · confirmed | J18 | — | Used |
|  | `commercial.subscription` | V1 · confirmed | J18 | — | Used |
|  | `commercial.licence` | V1 · confirmed | — | J19 | Used |
|  | `commercial.usage_day` | V1 · inferred | J18 | — | Used |
|  | `commercial.billing_event` | V1 · confirmed | — | — | Behind `POST /v1/hooks/billing`; no screen reads it |

## 4. Tables the plan adds · 07b §1, all inferred

| Table (07b §1) | Named in specs | Behind their endpoints | Status |
| --- | --- | --- | --- |
| `core.support_grant` | J21 | — | Used |
| `core.event_outbox` | — | C1 E5 F4 J14 J21 | Behind `GET /events` and every live view |
| `core.invitation` | A2 M1 | B5 B6 B7 J3 O12 | Used |
| `core.rate_limit` | — | — | Behind every 429 answer; specs use `problemFixtures.rateLimited` |
| `audit.org_event` | B2 | — | Written by B2, B3, I1, I2 and J3; **no screen reads it** (backlog B28) |
| `intake.sender_allowlist` | F7 J10 | — | Used |
| `intake.file_rule` | J10 | — | Used |
| `analysis.fault_signature` | — | D2 D7 | Used |
| `analysis.episode_group` | D2 D3 E6 M6 | — | Used |
| `ai.action` | D4 J13 M6 | — | Used |
| `workflow.approver_assignment` | J10 M8 | C1 D1 D4 D14 E7 F3 F5 G3 H1 J11 O6 O7 | Used |
| `delivery.recipient_list_member` | J11 M4 M5 M6 M8 | O10 | Used |
| `delivery.recipient_list_change` | J11 M8 | — | Used |
| `delivery.schedule` | B7 D1 G1 J12 M4 O10 | B5 | Used |
| `delivery.alert_rule` | J12 M5 | — | Used |
| `delivery.notification` | C1 O3 | — | Used |
| `delivery.notification_preference` | J2 M8 M9 | — | Used |
| `delivery.branding` | G2 J20 M4 M5 M8 M9 M10 | — | Used |
| `agent.setting` | F1 F3 J10 M7 | — | Used |
| `agent.release_rule` | F1 F2 J10 | — | Used |
| `agent.draft` | D14 F3 F5 F8 M6 | D13 F6 | Used |
| `agent.agent_run` | F2 F3 | F1 F8 | Used |
| `agent.tool_call` | F3 | — | Used |
| Checkpoint tables (07b §1, provisional) | — | — | No screen; the agent's resumable runs (backlog B17) |
