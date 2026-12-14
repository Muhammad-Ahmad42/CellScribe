# Finish fast, wave 1 G1: the contract for 5.9's V1 operations

Written 14 Dec 2026. The contract in `packages/contracts/openapi/` already held an operation for every V1 screen except the phone's uploads and finish. G1 audited 32 specs against it, filled the phone's gaps, and kept the web's mocks in line. 77 operations are still unserved by the API; wave 2 builds them. Each is below with its screens and one track.

## What G1 added or changed

| Operation | What | Spec that needs it |
| --- | --- | --- |
| `listVisits` (`GET /visits`), changed | Takes `assigned_to=me`, `since` and an optional `X-App-Version`; takes the device token as well as the session; 401 `device-revoked` and 426 added. `VisitPage` gains `removed` (tombstones) and `sync_cursor` | K2 §6, K3 §6, 06c §5.4, §6 |
| `Visit`, changed | Adds `finished_at`; `site.lat` and `site.lon`; cells with `sector`, `band`, `pci`, `azimuth_deg`, `lat`, `lon` and `open_issue` (no KPI figures); `complaint`; `change` with `status`, `planned_at`, `done_at`, `after_window_end`, `window_days`, `phase`, `baseline` and a `verdict` summary; `tests`, `points` (with `radius_m`) and `route`; `allowed_actions` also `record` and `finish` | K2, K3, K4, K5, K7 §6; K7-Q1 (a) |
| `getVisit` (`GET /visits/{visitId}`), new | One visit in the download's shape: refreshes a verdict summary, opens a notified visit, 404 means "left the list" | 06c §5.2 step 9, K7 §7 "Refresh", K2 §1 |
| `finishVisit` (`POST /visits/{visitId}/finish`), new, proposed | Device token, `Idempotency-Key`, `{ finished_at }`; idempotent, keeps the first time; audit `visit.finished` | K3 §6, K8 §6, K3-Q8 |
| `createFieldSession` (`POST /sessions`), new | The saved session: ID (UUIDv7 from the phone), visit, plan, times, phone, server, battery, `nr_reporting`, planned and marked points, expected counts. 201 with the upload status; audit `field_session.received` | K6 §6, K8 §6, K4 §6 |
| `uploadSessionSamples` (`POST /sessions/{id}/samples`), new | Up to 200 radio samples per batch, idempotent by sample ID; 200 with `accepted`, `duplicates` and the session's expected and received counts | K4 §6, K8 §6, 06c §6 |
| `uploadSessionResults` (`POST /sessions/{id}/results`), new | Up to 200 results per batch, idempotent by result ID; a stopped test has a null value and a `stop_reason`; same answer | K5 §6, K6 §6, K8 §6 |
| `getDeviceSession`, changed | Optional `speed_test_server { name, url, token, expires_at }` (null or absent: none) | 06c §5.4, K5 §6, K9 §6, 0010 FA-14 |
| K7's verdict read | Settled as K7-Q1 (a): the visit carries it (`change.verdict`), read with `getVisit`; no read of `/verifications` for a field engineer | K7 §6 |

New files: `schemas/visit-parts.yaml`, `visit-session.yaml`, `visit-change.yaml`, `visit-finish.yaml`, `field-session-create.yaml`, `field-upload-batches.yaml`, `field-upload-results.yaml`, `field-upload-status.yaml`; `paths/visit-finish.yaml`, `field-sessions.yaml`, `field-session-results.yaml`. `TestKind` joined `test-plan.yaml`; three parameters joined `parameters-admin-field.yaml`. `generated/schema.ts` was regenerated, not edited.

Conventions tests: the three phone-only writes are listed as device-token paths; the new schemas are in the bounded-text and audit lists; `generated.test.ts` now allows 180 s (generation had grown to 27 s against a 30 s limit and failed under load).

## Checked against the screens

Present and matching: a script check found no API path called by a web `.http.ts` file that the contract lacks (the unmatched strings were path fragments and the map style address `/tiles/style.json`, a web route). D2 reads `GET /worklist`, the contract's fuller form of the spec's `GET /issues`.

Spec paths the contract does not need, recorded so no track builds them:

| Spec mention | Why not |
| --- | --- |
| D2 `GET /fault-signatures/{id}`, `GET /runs?kind=daily&status=done` | The chip finds its name in `listFaultSignatures`; the day menu uses `listRuns?state=done` and each run's `day` |
| D6 `GET /groups/{id}/series`, `POST /kpi-queries` | D6 Q6: they give KPI series, not levels; the heatmap and sites reads replace them |
| D9 `POST /cases/{id}/changes` | Cases are out (P8) |
| J15 `/webhooks` | J15-Q2: out until the inventory lists them |
| J18 `POST /v1/hooks/billing` | Waits for J18-Q1 (which provider). Its signature and body are the provider's; T5 adds the hook to the contract with that answer |
| G3 `/reports/{id}/cells`, `/reports/{id}/approval` | The contract names them under `/compliance-packs/{packId}` |
| K7 `GET /v1/devices/me/visits/{id}/validation` | K7-Q1 option (c), not taken |
| K8 `POST /visits/{id}/photos` | V2 |

Already served (no track): `listIssues`, `getIssue`, `listEpisodes`, `getCellSeries`, `listKpis`, `listGroups`, `listCauses`, `listFaultSignatures`, `listSignatureIssues`, `listRuns`, `getFact`, `listFactRows`, notes, approvals (but `getApprovalOutgoing`), topology imports, `listDevices`, `issueDeviceCode`, `revokeDevice`, `enrolDevice`, `getFieldConfig`, `signOutDevice`.

## Operations by track (all 77 unserved, each once)

`listVisits` and `getDeviceSession` are served routes that changed; they sit in T6.

### T1 · Engineer views (D2, D3, D5, O15, O16)

| Operation | Screens |
| --- | --- |
| `GET /worklist` `listWorklist` | D2, O15 |
| `GET /assignees` `listAssignees` | D2, H2 |
| `POST /issues/triage` `triageIssues` | D2, H2 |
| `PATCH /issues/{issueId}` `updateIssueTriage` | D2, H2, O16 |
| `GET /episodes/{episodeId}` `getEpisode` | D3 |
| `GET /episodes/{episodeId}/series` `getEpisodeSeries` | D3 |
| `GET /episodes/{episodeId}/cells` `listEpisodeCells` | D3 |
| `GET /cells/{cellId}` `getCell` | D5 |
| `GET /cells/{cellId}/issues` `listCellIssues` | D5 |
| `GET /cells/{cellId}/neighbours` `listCellNeighbours` | D5 |
| `GET /cells/{cellId}/events` `listCellEvents` | D5 |
| `GET /kpis/summary` `getKpiSummary` | D1 (not in this list), D5 |

### T2 · Network and changes (D6, D8, D9, D10)

| Operation | Screens |
| --- | --- |
| `GET /bands` `listBands` | O15, D6 |
| `GET /network-health` `getNetworkHealth` | D6 |
| `GET /network-health/heatmap` `getNetworkHeatmap` | D6 |
| `GET /network-health/sites` `listNetworkSites` | D6 |
| `GET /forecasts` `listForecasts` | D8, D5 |
| `GET /changes` `listChanges` | D9 |
| `POST /changes` `registerChange` | D9 |
| `GET /changes/{changeId}` `getChange` | D9, D10 |
| `POST /changes/{changeId}/verifications` `rerunVerification` | D10 |
| `GET /changes/{changeId}/test-points` `listTestPoints` | K13 (plan form), D10 |
| `GET /verifications/{verificationId}` `getVerification` | D10 |
| `POST /verifications/{verificationId}/acceptance` `acceptVerification` | D10 |

### T3 · Knowledge (D11, D12)

| Operation | Screens |
| --- | --- |
| `POST /questions` `askQuestion` | D11 |
| `GET /questions/{questionId}` `getAnswer` | D11 |
| `GET /knowledge/documents` `listKnowledgeDocuments` | D12 |
| `POST /knowledge/documents` `addKnowledgeDocument` | D12 |
| `GET /knowledge/documents/{documentId}/citations` `listKnowledgeCitations` | D12, D11 |

### T4 · Manager (H1, H2, H3)

| Operation | Screens |
| --- | --- |
| `GET /manager/overview` `getManagerOverview` | H1 |
| `GET /manager/workload` `getTeamWorkload` | H2 |
| `GET /manager/workload/{person}/queue` `listWorkloadQueue` | H2 |
| `GET /manager/operations` `getOperations` | H3 |

### T5 · Platform (J5, J15, J17, J18, J19)

| Operation | Screens |
| --- | --- |
| `GET /v1/organisations/{id}/sso` `getSsoSettings` | J5 |
| `PUT /v1/organisations/{id}/sso` `saveSsoSettings` | J5 |
| `POST /v1/organisations/{id}/sso/test` `testSsoSettings` | J5 |
| `GET /v1/organisations/{id}/deployment` `getDeployment` | J17 |
| `GET /v1/organisations/{id}/subscription` `getSubscription` | J18 |
| `POST /v1/organisations/{id}/subscription/change` `changePlan` | J18 |
| `POST /v1/organisations/{id}/payment-method/session` `startPaymentSession` | J18 |
| `GET /v1/organisations/{id}/usage` `getUsage` | J18 |
| `GET /v1/organisations/{id}/invoices` `listInvoices` | J18 |
| `GET /v1/organisations/{id}/invoices/{invoiceId}/download` `downloadInvoice` | J18 |
| `GET /v1/organisations/{id}/licence` `getLicence` | J19 |
| `POST /v1/organisations/{id}/licence` `installLicence` | J19 |
| `GET /integrations` `listIntegrations` | J15 |
| `POST /integrations` `connectIntegration` | J15 |
| `POST /integrations/{integrationId}/test` `testIntegration` | J15 |
| `GET /api-keys` `listApiKeys` | J15 |
| `POST /api-keys` `createApiKey` | J15 |
| `GET /api-keys/scopes` `listApiKeyScopes` | J15 |
| `DELETE /api-keys/{keyId}` `revokeApiKey` | J15 |

### T6 · Field and sites (J9, J16, K13, K14, and the phone's server side)

The largest track (17). The phone's server side (the `listVisits` download, `getVisit`, `finishVisit`, `createFieldSession` and the two batch uploads) can go to a second builder in the same module if the orchestrator splits it; it shares no file with the web reads.

| Operation | Screens | State |
| --- | --- | --- |
| `GET /cells` `listCells` | J9, K13, D9 | present |
| `PATCH /cells/{cellId}` `correctCell` | J9 | present |
| `GET /members` `listMembers` | K13, J16 | present |
| `GET /test-plans` `listTestPlans` | K13 | present |
| `GET /visits` `listVisits` | K13, K2, K3, K7 | changed |
| `POST /visits` `planVisit` | K13 | present |
| `GET /visits/{visitId}` `getVisit` | K2, K7 | new |
| `PATCH /visits/{visitId}` `assignVisit` | K13 | present |
| `POST /visits/{visitId}/finish` `finishVisit` | K3, K8 | new |
| `GET /sessions/{sessionId}` `getFieldSession` | K14 | present |
| `GET /sessions/{sessionId}/track` `getFieldSessionTrack` | K14 | present |
| `GET /sessions/{sessionId}/samples` `listFieldSessionSamples` | K14 | present |
| `GET /sessions/{sessionId}/export` `exportFieldSession` | K14 | present |
| `POST /sessions` `createFieldSession` | K6, K8 | new |
| `POST /sessions/{sessionId}/samples` `uploadSessionSamples` | K4, K8 | new |
| `POST /sessions/{sessionId}/results` `uploadSessionResults` | K5, K6, K8 | new |
| `GET /v1/devices/me` `getDeviceSession` | K2, K3, K5, K9 | changed (served) |

### T7 · Outside sends and packs (G3, O6)

| Operation | Screens |
| --- | --- |
| `GET /compliance-packs` `listCompliancePacks` | G3 |
| `GET /compliance-packs/{packId}` `getCompliancePack` | G3 |
| `GET /compliance-packs/{packId}/cells` `listCompliancePackCells` | G3 |
| `POST /compliance-packs/{packId}/approval` `submitCompliancePack` | G3 |
| `PATCH /compliance-packs/{packId}/cover-note` `updateCoverNote` | G3 |
| `GET /approvals/{approvalId}/outgoing` `getApprovalOutgoing` | O6, E7 |

### After the release (V2, no track)

`GET /energy-savings` `listEnergySavings` (D13); `POST /change-proposals` `createChangeProposal` and `GET /change-proposals/{proposalId}` `getChangeProposal` (D14).

## Decisions and flags

1. **Finish's capability (K3-Q8).** `finishVisit` asks for `field_sessions.record`, so no new capability is invented. The recommendation of K3-Q8, `visits.finish`, is a one-line change in the contract and the role table if the user prefers it.
2. **Verdict figures on the phone (K7-Q2 against K3-Q5).** `change.verdict.target` carries the KPI's before and after, as K7 §6 shows ("74.5% to 92.0%"). ADR 0010's K3-Q5 keeps KPI figures out of the field module's allow-list. If the figures stay off the phone, `before` and `after` come out of `target` before T6 builds; removing them later would break the field app.
3. **`speed_test_server` is optional** on `getDeviceSession`, so the device endpoint already built stays within the contract. T6 returns it (null with none) and the contract can then make it required.
4. **Map pack (K3 §6).** The signed address for a visit's map tiles is not in the contract: the tile source and its licence are still an input to collect.
5. **Breaking changes.** None. Every change adds a field, a parameter, an operation or a response code. The one widened enum is `Visit.allowed_actions` (`record`, `finish`); the web derives its Zod enum from the generated values.
6. **Schemathesis** was not run: no API serves these operations yet. It runs against T6 in wave 2 and in the wave 3 smoke flows.

## Gaps in G2's tables, confirmed against the contract

`p59_04` and `p59_06` guessed shapes the contract and ADR 0010 do not use. A corrective migration (`p59_10`) should land before T1, T2 and T6 build:

| Table | G2 has | The contract and the decisions need |
| --- | --- | --- |
| `workflow.issue_state.state` | `new`, `acknowledged`, `in_progress`, `dismissed`, `resolved` | `new`, `assigned`, `watching`, `dismissed` (D2 §6, `IssueTriageState`) |
| `workflow.change` | `applied_at` not null, `window_before` and `window_after`, `status` `draft` to `rolled_back` | `planned_at`, `done_at` (null until done), one `window_days`, `status` `planned`, `done`, `cancelled` (ADR 0010 K7-Q3), `ticket_ref`, target KPI, `origin`, `email_id`, registrant |
| `workflow.verification` | `verdict` `improved`, `no_change`, `worse`, `inconclusive`; no `version` | `pass`, `fail`, `not_enough_data`; `latest`, acceptance (who, when), `version` for the ETag |
| `field.visit` | `due_on` date, `origin`, `title`, state with `cancelled`, `completed_at` | `due_at` timestamp, `kind` `issue`, `complaint`, `change`, `site`, `reason`, test plan, `where`, planned points, route, `finished_at`, `version` |
| `field.session` | `state` `recording`, `finished`, `uploaded` | expected sample and result counts, upload state `receiving` or `complete`, phone model, OS and app version, server name, battery, `nr_reporting`, `phase` |
| planned and marked points | no table | one row per point (ID, kind, number, label, place, accuracy, distance) |
| `field.sample` | `tech`, `pci`, `rsrp`, `rsrq`, `sinr`, `extra` | `point_id`, accuracy, speed, mode, cell identity, band, ARFCN, TAC, CSI values, CQI, timing advance, neighbours |
| `field.test_result.kind` | `speed`, `latency`, `web`, with `download_kbps` and `upload_kbps` | `download`, `upload`, `latency`, `web`; `point_id`, `cycle`, `ended_at`, `value`, `unit`, `jitter_ms`, `state`, `stop_reason`, `server_id`, place, `replaced_by` |

## For the phone app (F2, F3)

`apps/field`'s local Zod schemas differ from the contract in these places; the sync engine maps them, or the schemas move to the generated types:

- `cells[].id` is an integer, not a string; a point has `lat` and `lon` (the local `east` and `north` are not in the contract) and no `tested_at`.
- The contract has no `plan` object: the plan is `test_plan` (ID, name), `tests`, `where`, `points` and `route` (with `path`); `route_length_m` is `route.length_m`.
- `complaint` adds `time_of_day`; `change` adds `status`, `planned_at`, `after_window_end`, `window_days`, a richer `baseline` (`ended_at`, `phone`, `server`) and `verdict`.
- A verdict's `result` is `improved`, `held`, `worse_within_tolerance`, `worse_beyond_tolerance` or `not_enough_data`, not `improved`, `unchanged`, `worse`; its `unit` is a string, and `field_result` carries both sessions.
- A result's field is `test` (not `kind`), as in the web's read of the same data; a stopped test has `state` `stopped`, a null `value` and a `stop_reason`.
- `map_tiles`, `downloaded_at` and a session's `sync_state` and `plan_name` stay phone-local.
- Every device call sends `X-App-Version`, including `finishVisit` and the three uploads.

## Web files changed because the contract changed

`apps/web/src/features/field/schemas/visits-schema.ts` (Zod for `Visit` and `VisitPage`), new `schemas/visits-detail-schema.ts`; `mocks/visits.fixtures.ts`, new `mocks/visits-build.fixtures.ts` and `mocks/visits-phone.fixtures.ts`; `mocks/visits-mock-writes.ts`; `mocks/visits-mock-state.ts`. No `*.http.ts` was touched; `visits-service.http.ts` compiles again through the corrected schema.

## Checks

- `packages/contracts`: `pnpm run generate` ok; `typecheck` ok; `test` 24 files, 244 tests passed (236 before, plus 8 in `test/phone-contract.test.ts`).
- `apps/web`: `typecheck` ok; `vitest run src/features/field` 8 files, 53 tests passed.
