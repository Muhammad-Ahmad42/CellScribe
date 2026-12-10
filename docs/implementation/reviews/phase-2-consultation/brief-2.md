# Phase 2 architect consultation: brief, part 2

20 Nov 2026. Groups 5 to 8, the counts and the items already answered. The header, the fixed architecture, the memo form and how to read an entry are in [brief.md](brief.md); paths are relative to `docs/implementation/`.

## 5. Reports, uploads and invitations

- **G1-Q1 · A report's states and its runs.** D1 and E6 read `built`, `waiting_for_approval`, `sent` and `failed`; G1 shows ready, generating and failed; `delivery.report` links one run, while weekly, monthly and on-demand reports cover several.
  (a) One `status` that adds `generating`, with `failure { stage, at, reason }`, a `period`, a `scope`, and `run_id` for daily reports only. (b) Two fields: a build state and a send state.
  Rec: (a): D1 and E6 keep their fields, and the list reads one state. Open: `screens/G1-reports.md`.
- **G2-Q5 · One structured report.** How does G2's preview read the report?
  (a) Delivery builds one structured report and renders the Excel, the PDF and the preview (sheet pages with typed cells) from it. (b) G2 shows the PDF in a frame. (c) The API renders HTML.
  Rec: (a): the three show the same rows, and tables stay accessible. Open: `screens/G2-report-preview.md`.
- **O9-Q1 · A PDF on request** (builds on G2-Q5).
  (a) The API renders either look at once from the structured report and answers 200 with the file. (b) The light PDF is stored at build time, and a dark one is a job: 202, then the file.
  Rec: (a): one call, and O9 needs no job handling. Open: `screens/O9-export.md`.
- **O10-Q3 · A report and its schedule: one write or two.**
  (a) One `POST /reports` with an optional `schedule`, all or nothing. (b) `POST /schedules`, then `POST /reports`.
  Rec: (a): nothing is left half made, and one idempotency key covers both. Open: `screens/O10-new-report.md`.
- **O10-Q4 · Which reports wait for approval** (merges M4-Q6). No source says whether a report sent to a list waits.
  (a) J10's reviewer-first switch for KPI reports (P79 (a)) holds every report sent to a list. (b) Reports to approved internal lists go out once built, as the daily reply does (S4).
  Rec: (a): one switch rules every report. Open: `screens/O10-new-report.md`; `screens/M4-scheduled-report.md`.
- **J20-Q5 · Storing the logo** (E-A3 carries it in mail). It is kept under the workspace's storage key and served same-origin as `logo_url` (G2-Q6). Does the API re-encode it and strip its metadata before any report uses it?
  None given. Open: `screens/J20-branding.md`.
- **E3-Q2 · Scanning uploads for malware** (merges O11-Q4, 07 §17 item 6). ClamAV scans mail attachments at the gate. Are uploads scanned before parsing too, and does ClamAV join the local Compose file?
  None given. If uploads are scanned, O11 names the scan as a step, and an infected file needs a row state and its words (O11-Q4). Open: `screens/E3-upload-files.md`; `screens/O11-upload-progress.md`.
- **07 §17 item 7 · The invitation preview** (merges A2-Q3, A2-Q4, M1-Q4). A2 shows the inviter, the workspace and the role before anyone signs in, and an organisation admin who invites from J3 may not be a member of that workspace [C5].
  Rec: a narrow unauthenticated lookup by token hash, like C3's, rate-limited, returning only the names, the role and the address, and telling expired, used and not valid apart; the inviter's name through a narrow definer function keyed by the invitation, shared with M1. Open: `screens/A2-accept-invitation.md`; `screens/M1-invitation.md`.
- **O12-Q3 · Invitations all or nothing.** O12 sends up to 20 rows at once (P105).
  (a) One request for every row, refused whole when a row fails, with each row's errors. (b) The rows that pass are sent; the rest come back.
  Rec: (a): a retry with the same key never invites anyone twice. Open: `screens/O12-invite-people.md`.
- **O12-Q5 · One options read for I2 and O12.** The same workspaces and roles serve `workspaces` (I2) and `admin` (O12), and features never import each other.
  Rec: one endpoint, a service in each feature. Open: `screens/O12-invite-people.md`.

## 6. Field app

The field app is V1, built in Phase 7; the approved flow is P86 to P94 [06c §5].

- **FA-8 · The device token.** Its lifetime and an idle limit, rotation, and how it is held.
  (a) Bound to a Keystore key, each request signed (proof of possession). (b) A plain bearer in Keystore-backed storage.
  Rec: none given. Whatever the answer, only a revocation wipes the phone; an expiry keeps the data and asks for a new enrolment. Open: `06c-field-app.md` §5.3.
- **FA-9 · The public field settings** (merges K1-Q7, K9-Q7). What the read exposes, how the lowest supported version is set, and what `/v1/devices/me` returns.
  Rec (K1-Q7): `min_app_version` in `/v1/devices/me` and an `app-too-old` problem type on any device call; K9 also needs the role and the enrolment time. Needs: the status code. Open: `screens/K1-sign-in-and-register.md`; `06c-field-app.md` §5.4.
- **FA-10 · Ending access** (merges J16-Q3). Does deactivating a person (J3) or ending a membership (I2) revoke their phones in the same transaction? When does a phone learn of a revoke (next contact, or push), and what happens to data not yet synced?
  None given. Open: `06c-field-app.md` §11; `screens/J16-devices.md`.
- **FA-11 · Background sync.** Do uploads run while the app is closed, through a background task, within Android's limits?
  None given. Open: `06c-field-app.md` §6.
- **FA-12 · The sync protocol** (merges K6-Q6, K8-Q6). Cursors, batch sizes, resumable acknowledgement, the 7-day prune, and what "Synced" means.
  Proposed: an item is a session, a sample batch, the results or a visit mark; batches of 200; "Sync now" does not resend failed items; "Synced" means the session, its samples and its results all acknowledged. Still open: whether results upload before the last sample batch, and the backoff shown as "next try". Open: `screens/K8-sync-queue.md`.
- **FA-13 · Over-the-air updates.** Is EAS Update used for SaaS, and how do self-hosted and air-gapped installs update?
  None given. Open: `06c-field-app.md` §10.
- **FA-14 · The speed-test token and the test engine** (merges K5-Q8). Who issues the session token and for how long, so a day of visits needs no renewal; and do the tests run in the Kotlin module or in JavaScript, given throughput accuracy and V2's iPhone app?
  None given; 06c §2 already keeps the token in SecureStore. Open: `screens/K5-run-tests.md`.
- **FA-15 · Offline map tiles** (merges K3-Q7). Tiles come from object storage through signed addresses, which expire. How do the tiles around assigned sites reach the phone, and how long are they kept?
  Rec (K3-Q7): a tile pack per visit area, downloaded with the visit, size-capped, counted in K8's storage and pruned with the visit. Open: `screens/K3-visit.md`.
- **FA-17 · The code's workspace** (merges K1-Q8). `POST /v1/devices` must find the code's workspace before any workspace is set; the source's path sits under `/v1/workspaces/{ws}`.
  Rec: a definer function by the code's hash, beside `field.device_lookup`, as `core.accept_invitation` [C3, C4]; 07b §3 lists none. Open: `screens/K1-sign-in-and-register.md`.
- **K1-Q6 · The phone's Keycloak client.** "No refresh token" is the client's switch; the access token's lifetime against the time to find a code; `prompt=login` on a shared phone; whether to end the browser's Keycloak session after enrolment.
  None given. Open: `screens/K1-sign-in-and-register.md`; `06c-field-app.md` §5.2.
- **K1-Q10 · Servers with a private certificate authority.** Android apps don't trust an authority a person adds.
  (a) Self-hosted servers need a publicly trusted certificate. (b) The app also trusts authorities installed on the phone, such as one pushed by device management.
  Rec: (a) for V1; (b) if the first self-hosted pilot needs it. Open: `screens/K1-sign-in-and-register.md`.
- **K13-Q6 · Where a visit comes from** (merges K3-Q6). 07b links a visit to a change only, cases are out (P8), and visits also come from issues and complaints.
  (a) `field.visit` gains `kind` and `reason`, with the change link only. (b) Links to an issue and a complaint as well: nullable `issue_id` and `complaint_id`, or one reason kind with a subject reference (K3-Q6).
  Rec: (a) for V1. Open: `screens/K13-field-visits.md`; `screens/K3-visit.md`.
- **K13-Q7 · Test points** (joins G8). Only a verdict's `field_result` holds them. How many, how far from the site, placed by coordinates and azimuth, stored where, and carried from the baseline to the session after the change?
  None given. Open: `screens/K13-field-visits.md`.
- **K3-Q5 · What a field engineer may read** (merges K7-Q1). K3 and K7 show issues, a change, a complaint and a verdict, but the field engineer holds no `issues.read`, `changes.read` or `complaints.read`.
  (a) The assigned visit carries a summary of each, with the change, the baseline and a verdict summary, under `visits.read`, and no KPI figures. (b) `changes.read` for field engineers, limited to their visits' changes. (c) A device read such as `GET /v1/devices/me/visits/{visitId}/validation`.
  Rec: (a). Open: `screens/K3-visit.md`; `screens/K7-change-validation.md`.
- **02b §4 · Field sessions, assigned only.** Does `field_sessions.read` carry an "assigned only" limit for field engineers, as `visits.read` does? K14 infers it; 07b §4 does not say.
  None given. Open: `screens/K14-field-session.md`.
- **K7-Q3 · A planned change's time.** A baseline is recorded before a planned change, but `workflow.change.done_at` is NOT NULL and names a done change. Can a change carry its planned time before it happens?
  None given for the architect's part. Open: `screens/K7-change-validation.md`.
- **K14-Q5 · Which verdict a session joins.** `field_result` names no session. How is a session marked as the baseline or the session after a change, and what happens when a point is retested?
  None given. Open: `screens/K14-field-session.md`.
- **K13-Q9 · The web's visit and session reads** (merges K14-Q4). `GET /visits` is the field engineer's; K13 needs day, engineer and state filters, counts and each row's sessions, for Readers too; K14 needs points, results and the validation.
  K14: one read with points, results and the validation, or separate reads; also how the track is simplified, and what the server knows of an arriving session. Rec: none given. Open: `screens/K13-field-visits.md`; `screens/K14-field-session.md`.
- **K13-Q8 · Reassigning a visit already on a phone.** What does the phone do, what happens to sessions it recorded offline for that visit, and how does an assignment reach a phone, air-gapped installs included?
  None given. Open: `screens/K13-field-visits.md`.
- **K4-Q3 · Naming cells from their identities.** A cell's name needs its NR cell identity or ECI, or PCI with ARFCN, which P27's site upload does not hold. Where do the identities come from, and does the phone or the API match them?
  None given. Open: `screens/K4-radio-view.md`.
- **K4-Q5 · Location while the screen is off.** 06c never asks for background location, yet `expo-location`'s background updates may need it.
  Rec: check in Phase 7 whether a foreground service keeps updates with foreground permission only; if not, the Kotlin module runs its own location service. Joins P92 and FA-11. Open: `screens/K4-radio-view.md`.
- **K5-Q9 · The web test's page.** LibreSpeed ships unmodified [ARCH · Licences].
  Rec: beside the LibreSpeed container, and on site for air-gapped installs; 06c §7 already places it so. Open: `screens/K5-run-tests.md`.

## 7. Emails

- **E-A1 · Filling the templates.** How does the API fill each email's HTML and text parts? M4 has the most variants (kinds, partial marks, formats, two footers), and M6's blocks need escaping and link filtering.
  (a) One exported file per variant. (b) Parts the API assembles. Rec: none given. Open: `05c-email-frame.md` §1 and §7.
- **E-A2 · One message per address.** Each address on a list gets its own message, matched to members, so the footer, J2's opt-out and C5 hold. M4 adds: does J2's opt-out drop a member's address from a list's send?
  None given; the specs assume one message per address. Open: `05c-email-frame.md`; `screens/M4-scheduled-report.md`.
- **E-A3 · The logo in mail** (merges M2-Q7; J20-Q5 stores it). Signed links last 10 minutes [07 §12], and nothing may load from outside the message.
  Rec: an inline attachment, re-encoded to 80 px high. Keycloak's emails (M2-Q7): a theme-served image, or one carried inside the email; none given. Open: `05c-email-frame.md` §4.
- **E-A4 · Recording sends** (merges M1-Q8 and M4's E-A4 point). `delivery.outbound` links only a report or an agent run, so M1, M5 and M8 to M10 have nowhere to record delivery. Who is told after a third failed send, what does a hard bounce of one address do, and does J3 show "Couldn't send" for M1?
  None given; P108 covers M6 only (the reviewer, through O3). Open: `05c-email-frame.md`; `screens/M4-scheduled-report.md`.
- **E-A5 · Organisation-level sends.** The outbox and notifications need a workspace, so the licence alert (M10) and the first organisation admin's invitation (M1) have no home.
  None given; M1-Q3 holds the invitation's own options. Open: `05c-email-frame.md`; `screens/M10-service-alert.md`.
- **M1-Q2 · Where the invitation token is made.** The API keeps only its hash, and job payloads hold IDs only.
  (a) The `send` job asks `core/` for a new token just before it renders; the raw token lives only in the email; a retried send makes a new one. (b) The raw token in the payload, encrypted. (c) The token stored encrypted on the invitation.
  Rec: (a). Open: `screens/M1-invitation.md`.
- **M1-Q3 · The first organisation admin's invitation.** `core.provision_organisation` invites an admin with no workspace, while `core.invitation` names one workspace and role.
  (a) `core.invitation` gains an organisation-admin kind with no workspace; M1 sends a first-admin variant; A2 gains a state that leads to B1. (b) A separate table. (c) The operator tool uses Keycloak's own account email.
  Rec: (a). Open: `screens/M1-invitation.md`.
- **M2-Q2 · Keycloak's email theme** (merges M2-Q3, M3-Q2; backlog B22, C15). The generator maps placeholders to Keycloak's variables and copy to the message bundle, escapes values, adds `Auto-Submitted` and runs the drift check; Keycloak may write the lifetimes as "1 day" and "1 hour".
  Rec: the bundle's sentences take the lifetime in hours for M2 ("24 hours") and in minutes for M3 ("60 minutes"); the generator is checked against Keycloak's documentation. Open: `screens/M2-verify-email.md`.
- **M2-Q4 · Single-use links** (merges M2-Q5, M3-Q5). A mail scanner that opens every link could use up a verify or reset link; and do earlier links keep working after a resend?
  Rec: once Keycloak serves A3, confirm on a click if Keycloak allows it; A5 already saves only on a click. Earlier links: none given. Open: `screens/M2-verify-email.md`; `screens/M3-password-reset.md`.
- **M6-Q6 · Threading and delivery.**
  Proposed: the headers of M6 §4; `Auto-Submitted: auto-replied` on every reply and `X-Auto-Response-Suppress` for Exchange; sending as the hosted mailbox's domain through the provider, with SPF, DKIM and DMARC aligned (B15); in V1 the client's own reply call, so its thread ID holds. Open: `screens/M6-agent-reply.md`.
- **M6-Q7 · The From name.** `intake.mailbox` has no display name.
  (a) Add one, set in J7, starting as the workspace's name. (b) Always "{workspace} via CellScribe". Rec: (a).
- **M6-Q8 · Inside or outside the company** (merges M7-Q6). What marks an address as outside the company (F5's "Outside your company"), for M6 and M7 (P109)?
  (a) The list kind. (b) A domain list in J10. (c) Both. Rec: none given. Open: `screens/M6-agent-reply.md`.
- **M7-Q4 · The classifier's second type.** Does it return a runner-up with its confidence, and what counts as close for `two_types`?
  Proposed: within 15 points of the leading type. Open: `screens/M7-clarifying-question.md`.
- **M7-Q5 · The answer's run.** Under one run per inbound email, how does the answer's run take the first email's fields and attachments; what is the classifier given; how is "asked once in this thread" known; which job holds the 24-hour deadline (P109)?
  None given. Open: `screens/M7-clarifying-question.md`.
- **M8-Q5 · Approval mail mechanics.** The 5-minute digest window inside `notify` (P110), and `reminded_at`.
  The reminder: in `approval_expiry`'s sweep, or a job of its own. Rec: none given. Open: `screens/M8-approval-request.md`.
- **M9-Q4 · Scheduling the quarantine digest** (builds on O3-Q4).
  Rec: the holding step enqueues `notify`; with no M9 in the last hour, `notify` enqueues `send` and a digest job an hour on, deduped per workspace and hour; the digest sends what is still held and starts the next hour, or stops. Open: `screens/M9-quarantine-notice.md`.
- **M5-Q3 · The crossing state.** `delivery.alert_rule` keeps `last_fired_at` only, and P111 sends once per crossing.
  Proposed: keep the last checked day and whether the group was past the limit then; kept on pause; cleared when the group, KPI, condition or limit changes. Open: `screens/M5-kpi-alert.md`.
- **M5-Q4 · Which run M5's link names.**
  Rec: the run of the checked day; a re-run that replaces it leaves E6 showing its replaced state.
- **M5-Q5 · A group's daily figure.**
  Proposed: the KPI's aggregation over the group's cells, weighted as J8 sets, outage days left out, read from `GET /groups/{id}/series`. Still open: how few reporting cells leave the day with no figure.
- **M10-Q5 · Dedupe keys for service alerts** (P112).
  Proposed, through `core.enqueue_job`: source and day; day; load; workspace and day; licence and days left; device and the start of its silence. Open: `screens/M10-service-alert.md`.
- **M10-Q6 · Non-urgent AI jobs.** Which AI jobs are held when spend passes the budget [ARCH · Operations]?
  None given. Open: `screens/M10-service-alert.md`.
- **M10-Q7 · The field engineer's link (V1).** Mail clients strip custom schemes such as `cellscribe-field://`.
  Rec: an `https` app link on the web's domain that opens K8, with a page for a phone without the app; it waits for P93's domain.

## 8. Backend values and leftovers

07 §17 items 1, 3 (first part), 4, 6 and 7 are merged above, into J8-Q5, J21-Q6, F2-Q2, E3-Q2 and the invitation preview.

- **07 §17 item 2 · Platform functions** [C2]. Do `core.enqueue_platform_job` and `core.sweep_jobs` count among the platform functions?
  The plan assumes they do, since only the scheduler and the platform kinds call them. Open: `07-backend-architecture.md` §4.
- **07 §17 item 3 (second part) · Partition drops and audit deletion** (with 02b §3's C8 point). Which chain logs a partition drop, since one partition holds many workspaces [C7, C8]? And may a shorter retention delete audit rows in batches (07 §16, U12), against "audit events are never edited"?
  None given. Open: `07-backend-architecture.md` §4 and §16.
- **J14-Q4 · The chain check.** `POST /audit/verify` recomputes a chain.
  (a) A job, answered 202, its result recorded as an audit event so J14 shows the last check. (b) Answered at once. After an archive or a deletion, the check starts from an anchor.
  Rec: (a), with the anchor, such as the archive's last hash, kept in the chain summary. Open: `screens/J14-audit-log.md`.
- **07 §17 item 5 · Values.** The replay window, checkpoint retention, the heartbeat interval, the retry backoff, and which actions need a fresh MFA, set with each module. Rate limits per tier wait for the pilot.
  None given. Open: `07-backend-architecture.md` §17.
- **07 §17 item 8 · A new mailbox address** (merges B3-Q7). Does the edge route cover every address on the domain, so a new workspace's mailbox receives mail as soon as B3 returns?
  The spec assumes it does; otherwise B5 needs a "setting up" state. Open: `screens/B3-create-workspace.md`; `adr/0009-architecture-follow-ups-1b.md` (C17a).
- **G12 · Unused source parts** (merges G13; 02c §2). Six source endpoints no spec uses (`POST /sources`, `POST /mailboxes`, `GET /cells/near`, `GET` and `POST /webhooks`, the outbound webhook events) and three tables (`analysis.model_version`, `delivery.webhook`, `delivery.webhook_delivery`).
  Rec: keep the endpoints in the contract as V1 or later; `analysis.model_version` stays for the analysis module; the webhook tables follow the endpoints. Open: `12f-traceability-endpoints-and-tables.md`.
- **G11 · Two capabilities no spec names:** `members.read` (MVP; J16 and K13 call `GET /members`) and `cells.locate` (V1).
  Rec: name `members.read` in J16 and K13, or drop it; keep `cells.locate` for a V1 lookup. Open: `12-traceability.md` §4.
- **G8 · Missing tables** (with K13-Q7). No table holds test points, checklists, azimuth estimates or energy candidates.
  Rec: name the tables when V1 and V2 are planned. Open: `12-traceability.md` §4.

## Count

| Group | Entries | Source questions they cover |
| --- | --- | --- |
| 1. Data layer and frontend | 8 | 27 |
| 2. Tenancy and identity | 11 | 14 |
| 3. Analysis and data | 15 | 20 |
| 4. Email agent, approvals and notifications | 32 | 43 |
| 5. Reports, uploads and invitations | 10 | 16 |
| 6. Field app | 22 | 33 |
| 7. Emails | 22 | 29 |
| 8. Backend values and leftovers | 8 | 10 |
| **Total** | **128** | **192** |

A question split across two entries counts once, where its larger part sits.

## Already answered, left out of the groups

By an approved decision:
- **M4-Q6's expiry.** P110: held reports remind after 2 hours and expire after 24. Which reports wait stays in O10-Q4.
- **J12-Q4's second part**, whether M4 at 07:00 waits when the day's files are late. P111: it waits, then goes out marked partial; nothing goes when no report can be built. The list's home stays in E4-Q3.
- **07 §17 item 5's approval expiry and escalation timers.** P110. The session's idle time and warning are P98; the support grant's length is P32 and P85.
- **E-A4 for M6.** P108: a third failed send tells the reviewer through a new O3 kind. The other emails stay in E-A4.

Settled by the main thread in a group review (any can be reopened):
- **J10-Q4's third gap**, which list the daily reply goes to: 07b gives `agent.release_rule` a `recipient_list_id`; 02b §3 already left it out.
- **K8-Q1**, where the sync state lives: `lib/sync`. Its protocol stays in FA-12.
- **K5-Q8's third part**, where the phone keeps the speed-test token: SecureStore, in 06c §2.
