# Phase 2 architect consultation: memo, part 2 (groups 5 to 8)

20 Nov 2026. The `architect` subagent's answer (Fable 5.2, `claude-fable-5-2`) to groups 5 to 8 of [brief-2.md](brief-2.md), recorded as returned, in short form. The main thread's checks are at the end; the decisions are recorded, as proposed, in [ADR 0010](../../adr/0010-phase-2-architecture-decisions.md). Every number is a proposed default held in configuration.

Files the architect opened: both briefs; 06c §5 to §7; P86 to P94.

## 5. Reports, uploads and invitations

- **G1-Q1** · (a) one `status` (`generating`, `built`, `waiting_for_approval`, `sent`, `failed`) with `failure { stage, at, reason }`; `run_id` for daily reports; other reports record the runs they read in `delivery.report_run` (proposed).
- **G2-Q5** · (a) the structured report stored once at build, immutable and schema-versioned; Excel, PDF and preview render from it; the preview paged at 500 rows.
- **O9-Q1** · (a) at once up to 50,000 rows or 200 PDF pages and a 20 s render; above that, 422 `export-too-large`; files cached by report and look.
- **O10-Q3** · (a) one write. **O10-Q4** · (a) J10's reviewer-first switch holds every report sent to a list. Needs input: the user's confirmation.
- **J20-Q5** · Re-encode: decode with a pixel limit in a worker, re-encode to PNG, strip all metadata, keep a master at most 512 px high and the mail derivative; only the re-encoded file is served. (The architect proposed PNG, JPEG and WebP up to 1 MB and 2,000 px; see the checks.)
- **E3-Q2** · Uploads are scanned before parsing by the same ClamAV as mail, in Compose under a profile; fail closed (`waiting_for_scan`); an infected file is deleted and audited. ClamAV needs about 1.5 GB.
- **07 §17 item 7** · The invitation preview: a definer function by token hash, telling valid, expired, used and not valid apart for the token holder; the inviter's name from a second narrow function shared with M1; 10 a minute per address of origin; `no-store`, no referrer.
- **O12-Q3** · (a) 422 with per-row errors, nothing created; "already invited" and "already a member" are row errors. **O12-Q5** · one endpoint; a service and store in each feature.

## 6. Field app

- **FA-8** · (b) a plain bearer in Keystore-backed storage; 180 days absolute and 30 idle, no rotation; expiry answers 401 `device-expired`, keeps the data, and re-enrols onto the same device row; a nullable `public_key` reserved on `field.device`.
- **FA-9** · `GET /v1/public/field-config` holds no tenant data; `X-App-Version` on every call; an older app gets 426 `app-too-old` with `min_app_version`, which never wipes; the revoke check runs first; the floor rises only to a version at least 30 days old.
- **FA-10** · Yes, in the same transaction: deactivation revokes the person's phones in the organisation, an ended membership those in the workspace; a role change does not; J3 and I2's confirmations list the phones with their last sync.
- **FA-11** · Best effort, through Expo's background task module: network required, at most every 15 minutes, uploads only.
- **FA-12** · Opaque server cursors; sample batches of 200, acknowledged by batch ID and count, deduped by sample ID; order session, samples, results, with the expected count; "complete" only when counts match; backoff 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter; the 7-day prune from full acknowledgement.
- **FA-13** · No over-the-air updates in V1; the store, or the install's own download page.
- **FA-14** · The speed-test token in `/v1/devices/me`: HMAC-signed, scoped to device and workspace, 24 hours, renewed on every read; the proxy in front of LibreSpeed checks it; the tests run in a Kotlin module (`modules/speedtest`).
- **FA-15** · One pack file per visit area through one signed address: radius 2 km, zoom 12 to 16, 25 MB a visit, 300 MB a phone; pruned 7 days after the visit is synced. Needs input: the tile source and its licence for offline copies.
- **FA-17** · Accept: a `cs_definer` lookup by the code's hash; one problem type; 5 tries per person per 15 minutes and 10 per address of origin, before the lookup; codes of at least 40 bits.
- **K1-Q6** · Refresh tokens off; a 10-minute access token; `prompt=login` with `max_age=0`; `POST /v1/devices` refuses an `auth_time` older than 10 minutes; end-session after enrolment.
- **K1-Q10** · (a) for V1; private authorities revisited with the first self-hosted pilot.
- **K13-Q6** · (a) `kind`, `reason` and the change link only. **K13-Q7** · `field.test_point` (site, sector, latitude, longitude, label, order); one point per sector at 200 m plus one at the site, at most 12; a result matches a point within 50 m. Needs input: the pilot's radio team on the distances.
- **K3-Q5** · (a) the field module composes the summary from an allow-list, with no KPI figures. **02b §4** · field engineers' `field_sessions.read` limited to their sessions and assigned visits, as a query scope.
- **K7-Q3** · `workflow.change` gains `planned_at` and `status` (`planned`, `done`, `cancelled`); `done_at` nullable, set exactly when done. A deviation from the source's DDL.
- **K14-Q5** · A session carries `visit_id` and a `phase`; a verdict records the result IDs it used; retests append, the latest valid result per point and phase counts.
- **K13-Q9** · One visits read with filters, paging and counts; K14 one read; the track simplified on the server (10 m, at most 2,000 points); an arriving session is `receiving`, then `complete`.
- **K13-Q8** · Pull only; a reassigned visit leaves the phone at the next sync; recorded sessions still upload and are accepted.
- **K4-Q3** · The cell table gains optional `eci` or `nci`, `pci` and `arfcn` from the site upload; the phone matches offline; samples keep raw identities. Needs input: a sample site export; extends P27.
- **K4-Q5** · Accept: no background location permission; check on Android 10 in Phase 7. **K5-Q9** · Accept: a fixed, versioned page beside LibreSpeed, behind the same token check.

## 7. Emails

- **E-A1** · (b) parts assembled by the API with an auto-escaping, sandboxed template engine; M6's body as typed blocks with a link allow-list; a drift test renders every variant on both sides.
- **E-A2** · One message and one `delivery.outbound` row per address. Needs input: whether a member's opt-out of scheduled reports drops them from a list's send.
- **E-A3** · An inline PNG, 80 px high, at most 20 KB, made at upload; Keycloak's M2 and M3 carry the name as text only.
- **E-A4** · `delivery.outbound` gains `template`, the address and typed links (`invitation_id`, `alert_rule_id`, `approval_id`). After a third failure: M1 tells the inviter and J3 shows "Couldn't send"; M4's report is `failed` at stage `send`; the others record the state. A hard bounce goes on a workspace-scoped suppression list.
- **E-A5** · `delivery.outbound` allows a null workspace when `organisation_id` is set, through a platform function, visible to organisation admins; M10's licence alert is mail plus a banner.
- **M1-Q2** · (a) the `send` job asks for a fresh token. **M1-Q3** · (a) workspace and role nullable by kind; acceptance audited on the organisation chain.
- **M2-Q2** · Accept the wording. **M2-Q4** · Verification confirms on a click; Keycloak's own behaviour for earlier links, with copy that promises nothing.
- **M6-Q6** · A loop guard at intake: no automatic reply to `Auto-Submitted` other than `no`, bulk or list precedence, or an empty return path; at most 5 automatic replies per thread and sender in 24 hours; the API makes its own Message-ID.
- **M6-Q7** · (a) a display name of at most 64 characters, with no control characters, quotes, angle brackets or address-like text.
- **M6-Q8** · (c) inside means the domain is on J10's list; internal lists hold inside addresses only; an empty list means outside.
- **M7-Q4** · A ranked list; `two_types` when the runner-up is within 15 points and at least 30. **M7-Q5** · The answer is a new run with `parent_run_id`; the deadline is a delayed `clarification_expiry` job.
- **M8-Q5** · `notify` enqueues the send 5 minutes on, deduped; the reminder lives in `approval_expiry`'s sweep. **M9-Q4** · Accept.
- **M5-Q3** · Fire only on crossing from not past to past; a day with no figure changes nothing. **M5-Q4** · Accept. **M5-Q5** · No figure when fewer than 50 % of the group's cells report.
- **M10-Q5** · Dedupe keys prefixed by kind and scope, the load key with an hour bucket. **M10-Q6** · Held: AI notes for reports, bulk re-runs, summaries; not held: classification, extraction, reviewer drafts. Needs input: a hard stop for all AI, proposed at 120 % of the budget. **M10-Q7** · Accept; waits for P93.

## 8. Backend values and leftovers

- **07 §17 item 2** · Both are platform functions, executable only by the scheduler's role.
- **07 §17 item 3 (second part)** · A partition drop is one event on a platform chain; dropped only when every workspace's retention has passed; audit rows leave only as an archived oldest segment with an anchor. Needs input: a floor for audit retention, proposed at 12 months.
- **J14-Q4** · (a) one verify job per chain at a time, at most one per 10 minutes, plus a nightly check.
- **07 §17 item 5** · Replay window 5 minutes (nonces 10); checkpoints kept 14 days; heartbeat 30 s, dead at 90 s; backoff 1, 5 and 30 minutes, 3 attempts for sends and 5 for internal jobs; fresh MFA within 10 minutes for role changes, removing an organisation admin, support grants, company sign-in settings, mailbox credentials, turning reviewer-first off, shortening retention, audit archive or deletion, and deleting a workspace.
- **07 §17 item 8** · The edge accepts every address on the hosted domain; the API resolves it; addresses carry a random part.
- **G12** · Unused endpoints stay in the traceability list but out of the generated contract until built. **G11** · Keep `members.read` (J16, K13) and `cells.locate` (V1). **G8** · `field.test_point` shaped now; the rest with V1 and V2.

## New rules (for ADR 0010)

14. A report is built once into a stored, versioned, structured form; every rendering reads it.
15. Every file entering the system is scanned before parsing; a scanner that is down fails closed.
16. Uploaded images are re-encoded and stripped; only the re-encoded file is served or embedded.
17. Unauthenticated and pre-workspace lookups are definer functions by hash, rate-limited before the lookup, with uniform failures.
18. The device token is a bearer with server-side expiry and no rotation; expiry never wipes; revocation, deactivation and an ended membership do, in the same transaction.
19. `app-too-old` is 426 on any device call and never wipes.
20. The phone syncs by pull only, in the order session, samples, results; "Synced" means the counts match; no over-the-air updates and no push in V1.
21. Measurements are append-only and never refused because of a reassignment or re-enrolment.
22. A per-person limit on a capability is a query scope in the API, below row-level security.
23. Links between modules are typed nullable foreign keys, never one polymorphic reference.
24. `workflow.change` has a status and a planned time (a deviation from the source).
25. Emails are assembled by the API from exported parts with auto-escaping; model output reaches mail only as typed blocks.
26. Every email is one `delivery.outbound` row per address; organisation-level rows have a null workspace under their own policy.
27. Bounce suppression is workspace-scoped.
28. Timers are delayed, deduped jobs or one owning sweep, never held in process memory.
29. Audit rows leave only as an archived oldest segment with an anchor; partition drops go on a platform chain.
30. The contract holds only endpoints that are built; tables arrive with their module.
31. The inside-or-outside test is the domain list, and it fails to outside.
32. Code, not the model, decides `two_types` and every threshold.

## The main thread's checks (20 Nov 2026)

- **J20-Q5 against P84.** P84 approved PNG or JPEG, at most 2 MB, at least 80 px high, never SVG. The architect's WebP and 1 MB would change it, so P84 stands; its processing rules (pixel limit, re-encoding, stripped metadata, the master and the mail derivative) apply, with the architect's 2,000 × 2,000 px limit, which P84 leaves open.
- **Two export caps.** O9 renders a report up to 50,000 rows; F6 and J14 stream list exports up to 10,000 rows (part 1). They cover different exports and both stand.
- **FA-8's `device-expired`.** The holder of a token learns it expired, so the phone keeps its data and re-enrols, as 06c §5.3 requires; any other caller still sees one answer [0009 · C3].
- **For the user:** O10-Q4, E-A2's opt-out, the audit retention floor, M10-Q6's hard stop, K4-Q3 (extends P27) and K7-Q3 (a deviation). The pilot inputs (tile licence, a sample site export, the radio team's distances, the first self-hosted install) and P93's domain wait for their batches.
