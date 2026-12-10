# Phase 2 architect consultation: brief, part 1

20 Nov 2026. The one consultation that opens Phase 2 [10 §2; ADR 0002]. Written by the main thread (Opus 5.5) for the `architect` subagent (Fable 5.2). Part 1 holds this header and groups 1 to 4; [brief-2.md](brief-2.md) holds groups 5 to 8, the counts and the items already answered.

## CellScribe

Telecom KPI analysis and reporting for LTE and 5G radio teams. It reads the KPI exports operators already produce, computes issues in code, lets AI write grounded notes whose numbers are checked against the facts, and keeps an engineer in control of everything sent. An email agent sorts and answers the team's mail, reports go out in Excel and PDF, and a field app (V1, Expo) runs tests on site.

## Fixed: respect these, do not reopen them

- **ADR 0003 · Next.js as a thin UI layer.** No business rules in the web tier; the API decides states and rules [06 §1].
- **ADR 0004 · Zustand and Axios on one data path.** Fixtures, mock service, store, component now; FastAPI, Axios, service, store later. Features never import each other; shared code goes to `components/` (presentational only) or `lib/` (P39).
- **ADR 0005 · The session in the web tier.** Tokens stay server-side; the browser reaches the API through the web tier's forwarder.
- **ADR 0007 and ADR 0009 · Step 1B decisions.** Among them: definer functions owned by `cs_definer` (X1), lookups before a workspace is set (C3), invitations (C4), member names for the current workspace only (C5), one workspace setting per transaction (C6), the organisation chain (C7), partitions and retention (C8), agent states (C10), support staff (C11), organisation flags (C12), role names (C13), drafts (C14), Keycloak sends M2 and M3 (C15), the mail edge (C17a).
- **ADR 0008 · Tailwind** for all styling.
- **A modular monolith:** FastAPI, PostgreSQL with forced row-level security, one Keycloak realm for every organisation, jobs in PostgreSQL.
- **The approved decisions P1 to P120**, in `02-conflicts-and-decisions.md`, `02b-decisions-step-1c.md` and `02c-decisions-step-1c-emails.md`.

The ADRs are under `docs/implementation/adr/`.

## The memo wanted

For each ID: the decision; why, in one or two lines; the risk or follow-up. Mark a question "needs input" when you can't decide it, and say what is missing. Keep the IDs, so the main thread can record the answers in ADR 0010.

## Reading the entries

- IDs keep their source: "06 Q20" is 06 §18; "07 §17 item 7" is the backend's open list; "FA-8" is 06c §11; "E-A3" is 05c §7; "E7-Q2" is §13 of `screens/E7-approvals.md`.
- Options and "Rec" are the source's own. "None given" means the source has no options or no recommendation.
- "Merges" names questions that ask the same thing; one answer covers them all. "Open:" names the files to read for more.
- Paths are relative to `docs/implementation/`.

## 1. Data layer and frontend

- **06 Q20 · Where shared overlays live** (merges O5-Q5, O6-Q2, O7-Q5's home, O11-Q3 with E3-Q4, O15-Q5, O16-Q5, D2-Q5, D6-Q4). Under P39, where do the service and store of an overlay that several features open live? Overlays: O5, O6, O7, O8, O10, O11, O15, O16.
  (a) The owning feature keeps service and store; each opener's route mounts the overlay from that feature's public entry, driven by an address parameter. (b) The dialog in `components/overlays`, its store in `lib/{domain}`.
  Rec: (a) for O5, O8, O15, O16 (`worklist`) and O11 (store in `analyses`, host in the workspace layout); (b) for O7, and O6 follows O7. O10: none given. Open: `06-frontend-architecture.md` §18; `screens/O7-reject-with-reason.md`.
- **02b §1 · Shared lists** (merges E2-Q5, D8-Q7, J13-Q5, O8-Q5, O10-Q5). Where do the services for lists several features read live: groups, KPIs, causes, bands?
  (a) Each feature's own service. (b) One shared reader in `lib/`.
  Rec: (b) for causes: one `ai` read for J13, D4, O8 and O15, published through `lib/`; the whole action library in one answer up to a cap you set. D8-Q7 defers to 06 Q20. Open: `screens/J13-action-library.md`.
- **J21-Q5 · One service-health read** (joins Shared lists). J21 shows mailboxes, the queue and loads, whose services sit in other features.
  (a) One `/service-health` read composed by `admin`, each part with its own status. (b) J21 reads F1's, F4's and E4's services.
  Rec: (a). Open: `screens/J21-service-health-and-support.md`.
- **06 Q21 · The admin A8 names** (A8-1). Neither `/v1/me` nor C5 gives an admin's name to someone outside the workspace; how does A8 name the person's admin (P46 (d))?
  None given; the plan says "your admin", with no name, until then. Open: `screens/A8-access-denied.md`.
- **06 Q22 · `required_roles` for a blocked route** (A8-3). Where does A8's roles line come from when the guard blocks a route before any request [C13]?
  Rec: a `required_roles` member in the 403 problem+json; the guard asks once for the page's main data. Open: `screens/A8-access-denied.md`.
- **06 Q25 · Drafts outside a workspace** (merges B2-Q4, O12-Q4, J1-Q4). C14 keys drafts by user, workspace and form, but B2, B3 and O12 opened from J3 have no workspace; and which fields may sit in a draft?
  (a) Key by user, organisation and form, under C14's other rules. (b) No draft on organisation forms.
  Rec: (a), cleared on send; typed addresses may stay under C14 (O12-Q4); a password never enters a draft (J1-Q4). Open: `screens/B2-organisation-details.md`.
- **O14-Q2 · Activity and tabs.** The event stream passes the forwarder, which renews the token [ADR 0005 §3], so an open tab never goes idle. What counts as activity, and how do tabs share one clock (P98)?
  Rec: the browser sends an "active" mark to the session handler at most once a minute while the person is active; the forwarder renews only after one; the stream and background refetches never renew; tabs share times only, by a broadcast. Open: `screens/O14-session-ending.md`.
- **O14-Q3 · The session's longest life** (merges 06 Q7). Does the session have a maximum life, and how does the browser learn it and the expiry?
  Rec: a `limitAt`, learnt through a session status handler and an expiry header on forwarded answers (06 Q7); a third A6 reason, `limit`. Needs a value: the maximum. Open: `screens/O14-session-ending.md`.

## 2. Tenancy and identity

- **I1-Q4 · `core.assign_workspace_admin`.** 07b §4 names no capability or route for "Add me as its admin".
  Rec: `members.manage` (org) on an organisation route, with `assign_me_admin` per row in `allowed_actions`. Open: `screens/I1-workspaces.md`.
- **I1-Q5 · The organisation's workspace list** [C6]. One organisation route lists every workspace, with people and admin counts for workspaces the admin is not a member of.
  Rec: per-workspace transactions under C6, the counts from I2-Q3's read; a failed load marks only its row (`load_unavailable: error`) and the page answers 200. Open: `screens/I1-workspaces.md`.
- **I2-Q3 · Reading an organisation's memberships** (merges J3-Q6's workspaces column). The membership policy shows the current workspace's rows only, so a non-member admin can read none.
  (a) A definer function that, after `core.is_org_admin`, returns the organisation's current memberships with names, emails and roles, paged, and nothing else. (b) Per-workspace transactions, the setting taken from the admin check.
  Rec: (a); it also serves I1's counts, J3's workspaces column and I2's candidates list. Open: `screens/I2-workspace-access.md`.
- **J3-Q6 · Who is "in the organisation"** (merges J4-Q5). What does `core.shares_org_with` count, and what carries J4's "everyone in the organisation, read only" (P76 (b))?
  J4: (a) `roles.read` held by every role; (b) a check through `core.shares_org_with`; and whether the settings menu then shows non-admins only J4.
  Rec (J3): current members, organisation admins and people deactivated here; people with only ended memberships listed with "No workspace". J4: none given. Open: `screens/J3-users.md`; `screens/J4-roles-and-permissions.md`.
- **I2-Q4 · The last workspace admin** [C4]. May anyone end or demote a workspace's last current admin?
  (a) Refused: 409, with the reason in `allowed_actions`. (b) Allowed, and I1 flags the workspace.
  Rec: (a), keeping I1's flag for a workspace left without one by a deactivation. Open: `screens/I2-workspace-access.md`.
- **J3-Q5 · What deactivation is** (merges O12-Q6, and P74's "Reactivate"). One realm serves every organisation, so turning an account off in Keycloak locks the person out of all of them.
  (a) Account-wide, in Keycloak. (b) Organisation-wide: memberships here end, the account stays, A7 never shows. (c) (b), and the account is also turned off when the person belongs to no other organisation.
  Rec: (c): a mark checked where a token maps to a user, open sessions end, invitations withdrawn, approvers fall to the fallback; "Reactivate" turns the account back on where deactivation turned it off. Open: `screens/J3-users.md`.
- **J4-Q2 · The role table read.** One organisation route from `core.authz`, labels and lines as display text in the request's locale. Which release decides the rows, since flags can differ by workspace [C12]?
  Rec: the organisation's release tier. Open: `screens/J4-roles-and-permissions.md`.
- **J14-Q5 · Support people's names** (merges J21-Q6 (i)). C5 names members only, and `core.app_user`'s policy hides support users; how do the audit log and J21's grantee list name them?
  Options (J21-Q6): a definer function that lists support people, names only; or a grant to the support team, not a person.
  Rec: the definer function, names only; the audit module resolves every actor, support included. Open: `screens/J21-service-health-and-support.md`; `screens/J14-audit-log.md`.
- **J21-Q6 · Support grants** ((ii) to (vi); merges 07 §17 item 3's first part and item 5's MFA). Renewal; `last_used_at`; how a support person opens the workspace when `workspaces[]` lists memberships only [C4]; a fresh MFA to grant; who writes the organisation chain's reference when the granting admin holds no organisation role.
  Renewal: update `ends_at`, or add a row.
  Rec: update `ends_at`, with an audit event holding both ends; `last_used_at` on the grant; a support view of `/v1/me` listing granted workspaces; a fresh MFA; the definer function that records the grant writes both chain entries [C7]. Open: `screens/J21-service-health-and-support.md`.
- **J1-Q1 · Where the password form lives.** Tokens stay in the web tier and Keycloak serves sign-in (P2); how does J1 change a password?
  (a) An in-page form; the session handler calls Keycloak's account API with the user's token. (b) A button to Keycloak's update-password page, which returns to J1. (c) An API endpoint calling Keycloak's admin API.
  Rec: (a): one look, one set of P45 rules, tokens server-side. Open: `screens/J1-profile.md`.
- **J1-Q2 · After a password change.** Does it end the person's other sessions, and does Keycloak send a notice?
  Rec: end the other sessions and send Keycloak's own notice. Open: `screens/J1-profile.md`.

## 3. Analysis and data

- **E2-Q1 · One run per day** (02b §1, the analysis run). E2 offers dates, while a run has one `day` and an issue is unique per run, cell and KPI.
  (a) One run per day: E2 opens E5 for one day, E1 for several. (b) One run over a period, which changes `analysis.run` and the issue's key.
  Rec: (a). Open: `screens/E2-start-analysis.md`.
- **E2-Q2 · Does a scoped run replace the day's run?** A re-run supersedes the earlier run, but an analysis of 20 cells is not a re-run of the day.
  (a) Only a whole-day run replaces the earlier one; a scoped run stands beside it. (b) Every run replaces the one before.
  Rec: (a). Open: `screens/E2-start-analysis.md`.
- **E5-Q1 · Run states and steps** [C10]. `analysis.run.status` has no `cancelled` and no needs-attention.
  Proposed: `cancelled`, and `stopping` during a cancel; Failed for a step out of attempts; `GET /runs/{id}` composes `steps[]` from the jobs' `step`; cancel and retry endpoints; a job stops at its next step boundary.
  Rec: accept, recorded in 07b with the analysis module. Open: `screens/E5-analysis-progress.md`.
- **E1-Q2 · The run list, its trigger and scope.** `analysis.run` has neither, and no endpoint lists runs.
  (a) Add `trigger` (`schedule`, `email`, `manual`) and `scope`, with `GET /runs` filtered and paged. (b) Derive the trigger from the job or message that started the run.
  Rec: (a); the API decides the trigger. Open: `screens/E1-analyses.md`.
- **E4-Q2 · The load's grain** (merges D1-Q4). `intake.load` is one parse of one file, while D1, E4 and E6 show one score for a day's files.
  (a) The API composes the period's view from its current loads and keeps the period's score, with `GET /load-days` and `GET /loads/{id}` carrying the period; D1 reads it with `loads.read`. (b) E4 shows one file, and D1's figure is the latest run's, read with `analyses.read`.
  Rec: (a); also decide whether E4's route names the day. Open: `screens/E4-data-health-check.md`; `screens/D1-home.md`.
- **E4-Q3 · The expected-file list and the late wait** (merges J12-Q4, M4-Q7). Late and missing files need "the schedule's expected-file list", but 07b keeps only the usual arrival time on `intake.source`. Where is the list kept, and how long does a draft or report wait?
  Option (J12-Q4): on the schedule, whose daily form gains the expected files and the latest wait. Rec: none given for its home.
  P111 already sets the outcome: the report waits, then goes out marked partial, and a late file sends no second email. Open: `screens/J12-schedules-and-alert-rules.md`.
- **J6-Q6 · A zone change and stored days.** Under P72 a new zone applies from then on and loaded days keep their dates. How do `kpi.cell_day` keys, baselines and `YYYY-MM-DD` queries behave across the change?
  None given. Open: `screens/J6-workspace-settings.md`.
- **J6-Q7 · Who writes which field.** Under P72 the name, operator and region need `settings.manage`; the time zone needs `workspaces.manage` (org).
  (a) One `PATCH …/settings` that checks each field against its capability. (b) An organisation route for the zone.
  Rec: (a). Open: `screens/J6-workspace-settings.md`.
- **J7-Q5 · Sources and mailboxes** (DM9 (a)). The DDL gives `intake.mailbox` a workspace and no source.
  (a) `GET /sources` embeds the mailbox. (b) A second read, `GET /mailboxes`.
  Rec: none given; the spec reads one list. Open: `screens/J7-data-sources.md`; `04-data-model.md` (DM9).
- **J8-Q5 · Maps and sources** (merges 07 §17 item 1). Which way does the key run between `intake.source` and `kpi.column_map`?
  (a) One map per source, the map pointing at the source. (b) One map shared by sources that read the same files.
  Rec: none given; the spec shows (a), and 07 §17 notes the migration order suggests it. Open: `screens/J8-file-formats-and-mapping.md`.
- **J7-Q6 · The source test** (merges J8-Q6). Is the test parse a job answered 202, does it take J8's draft map, and where is its last result kept (on `intake.source`, inferred)?
  None given. Open: `screens/J7-data-sources.md`; `screens/J8-file-formats-and-mapping.md`.
- **J8-Q7 · A formula change.** Which rollups and baselines does a changed "Kind" or "Weighted by" recompute (P78)?
  None given. Open: `screens/J8-file-formats-and-mapping.md`.
- **O5-Q3 · Reading one fact.** One `GET /facts/{factId}` for every opener; how a fact ID is formed (a packet entry or a KPI row); and the check, since an address can carry any ID.
  Rec: the owner's read check (`notes.read`, `replies.read`, `reports.read`, an answer's asker, a field engineer's cells), 404 when it fails. Open: `screens/O5-figure-source.md`.
- **O5-Q4 · Facts packets and retention.** The retention table names no facts packet. Does a packet follow its note or the 90-day prompt rule, and does a removed part answer 410 or 200 with `removed_at`?
  Rec: packets follow their note; 200 with marks while the packet lives, 410 after. Open: `screens/O5-figure-source.md`.
- **O8-Q4 · The label model.** Labels are added, never edited: which one counts, what the cause row shows when two people disagree, whether "Not sure yet" enters retraining, the `right_cause_code` and `note` fields, and a label event.
  Rec: the latest per person counts; the row shows the latest label and its author; "Not sure yet" counts as a rejection only. Open: `screens/O8-cause-feedback.md`.

## 4. Email agent, approvals and notifications

**Jobs (F4).**

- **F4-Q1 · Job states and times.** `core.job_status` returns `state`, but the source has only `done_at`, `failed_at` and a lock.
  (a) `waiting`, `running`, `failed` and `done`, with `queued_at`, `started_at` and `failed_at` added to the status function. (b) Derived in the web.
  Rec: (a). Open: `screens/F4-processing-queue.md`.
- **F4-Q2 · Which jobs F4 lists** (its display-text part joins E7-Q2). Every workspace job, or a chosen set?
  Rec: every workspace job; platform jobs have no workspace.
- **F4-Q3 · Files and targets.** Payloads hold IDs only, yet F4 shows file names and a target page.
  (a) The API joins the file and the target when it lists jobs. (b) F4 shows neither. Rec: (a).
- **F4-Q4 · A retry and its attempts.** Does `core.retry_job` reset `attempts`?
  (a) Reset, so the job gets three more. (b) Keep the count and allow one more. Rec: (a), the audit trail naming who retried.

**The email agent's reads.**

- **F2-Q2 · One row per email or per thread** (merges 07 §17 item 4, F2's labels). The source lists threads and keeps one run per message; F2 lists every email and F3 shows one.
  (a) `GET …/emails`, one row per inbound message with its run, type and confidence, and `state` and `state_detail` computed by the API as F2 §6 maps the seven states. (b) One row per thread, with its latest message's state.
  Rec: (a). Open: `screens/F2-emails.md`.
- **F1-Q2 · The summary read.** No source counts emails by type or outcome.
  (a) `GET …/emails/summary?day=`, composed by the agent module. (b) The web counts from F2's list. Rec: (a). Open: `screens/F1-email-agent-overview.md`.
- **F3-Q2 · Run again.** The source keeps one run per inbound email (`message_id` unique) and one reply per email.
  (a) Each run again is a new attempt, unique on (message, attempt), sending keyed by the inbound message; allowed only after a failure, needs-attention or nothing sent. (b) The same run restarts and its checkpoints are discarded.
  Rec: (a): each attempt keeps its own audit trail. Open: `screens/F3-email-run.md`.
- **F3-Q3 · The email and run reads**, and the missing link from an agent run to an analysis run.
  (a) `GET …/emails/{emailId}` and `GET …/agent-runs/{runId}`, composed by the agent module, the run naming its analysis run. (b) The web composes threads, runs and approvals.
  Rec: (a). Open: `screens/F3-email-run.md`.
- **F5-Q3 · The reply read.** No source endpoint reads a draft or a sent reply.
  (a) One composed `GET …/replies/{replyId}`, the ID stable across draft versions so M8, E7 and F6 links never go stale; `PATCH` writes a new version. (b) The web composes it.
  Rec: (a). Open: `screens/F5-reply-review.md`.
- **F6-Q3 · Sent replies and exports** (merges J14-Q6). `delivery.outbound` has no endpoint, no event names a sent reply, and exports may stream or run as a job.
  (a) `GET /replies`, `GET /replies/export` and a `reply.sent` event. (b) The list built from F2's threads.
  Rec: (a); F6's and J14's exports stream, with a 422 past a row cap you set. Needs a value: the cap. Open: `screens/F6-sent-replies.md`.
- **O6-Q1 · The outgoing preview.** O6 must show a reply "exactly as it will arrive".
  (a) `GET …/approvals/{approvalId}/outgoing`, rendered by the send job's own code, with recipients, subject, body, attachments, number check and content hash. (b) The web assembles it from F5's read.
  Rec: (a). Open: `screens/O6-confirm-external-send.md`.

**Sanitising, care agents, quarantine and complaints.**

- **F5-Q5 · Where email HTML is sanitised** (merges F7-Q6). F3 and F5 show inbound mail; F7 shows mail the gate held.
  (a) The API returns HTML sanitised on an allowlist, and the web sanitises again; no remote image loads; links show as text. (b) The API returns the text part only.
  Rec: (a) for F3 and F5; (b) for F7, which fits P66's masked text and changes 06 §16's plan. Open: `screens/F5-reply-review.md`; `screens/F7-quarantine.md`.
- **E7-Q4 · Care agents as approvers** (merges F5-Q4, J4-Q3). P40 lets J10 name a care agent to approve complaint replies, but `approvals.read` and `replies.read` leave them out.
  (a) Care agents gain `approvals.read` and open a complaint reply under `complaints.read`, the API limiting both to their assigned complaints. (b) The registry stands; they decide where they already can.
  Rec: (a). Open: `screens/E7-approvals.md`; `screens/J4-roles-and-permissions.md`.
- **F3-Q4 · Audit entries on F3** (joins care agents). Who sees the run's audit card?
  (a) It needs `audit.read`, as J14 does. (b) The run read carries its entries under `agent_runs.read`. Rec: (a).
- **F7-Q5 · The quarantine resource** (merges M9-Q5). No endpoint exists, and `gate` holds only pass and quarantine, so an email held after sorting has no mark.
  (a) List, read, release, delete and allow-sender by message ID, the API taking the address the gate checked. (b) Actions on `/threads/{id}` and J10's allowlist. A released file that failed its type, size or archive check: (i) never parsed; (ii) goes on too.
  Rec: (a) and (i). How a hold after sorting is marked, and the code M9 reads: none given. Open: `screens/F7-quarantine.md`.
- **F8-Q6 · How a complaint is stored.** A run of the complaint type with an assignee and no table; C10 has no state for the care agent's turn.
  (a) `GET /complaints` and `/complaints/{id}` composed by the agent module; edits through `PATCH /replies/{replyId}`; `POST …/send-for-approval` with the hash; a `waiting_on` reason. (b) The web composes runs, drafts and approvals.
  Rec: (a); the reference number is the run's short reference, or the ticket's in V1. Open: `screens/F8-complaints.md`.
- **F8-Q7 · KPI figures per caller.**
  (a) The API leaves out `figures` for a caller without `kpis.read`, optional in the contract. (b) A separate read for engineers. Rec: (a).

**Approvals.**

- **E7-Q2 · Display text from the API** (merges F4-Q2's labels, M8-Q6; O3-Q4's and J14-Q5's labels follow it). E7 shows text that encodes rules: titles, why an item waits, who approves, rule rows, reasons.
  (a) Display text from the owning module, in the request's locale, as `required_roles` is. (b) Structured facts per type that the web words.
  Rec: (a); M8 reads the same composed approval as E7, display names only [C5]. Open: `screens/E7-approvals.md`.
- **E7-Q3 · Teams as approvers** (merges E6-Q5, J10-Q3). N3 allows "people or lists", but `workflow.approver_assignment` holds a `user_id`, and the boards wait for "Transport team".
  (a) J10 may name a group per type; "Waiting for" shows the group; "By" names the person who decided. (b) People only.
  Rec: (a); where a team comes from is part of the answer. Open: `screens/E7-approvals.md`; `screens/J10-email-agent-settings.md`.
- **J10-Q5 · Note reviewers: a pool or a rotation** (merges M8-Q4). No source says how a reviewer is assigned to a note (P3, P58); M8 also asks whether "nobody named" mails every reviewer and manager.
  (a) A pool: each named reviewer gets M8. (b) Assigned in turn, as complaints are (P67).
  Rec: (a). "Nobody named": none given. Open: `screens/J10-email-agent-settings.md`; `screens/M8-approval-request.md`.
- **E7-Q5 · Deciding on a changed item.** 07 §11 refuses a hash that does not match, but a card may show an older version than the one now waiting.
  (a) The decision carries the hash the card showed; a mismatch answers 412, shown as "changed". (b) The API decides on the version recorded with the request.
  Rec: (a). Open: `screens/E7-approvals.md`.
- **J13-Q4 · Notes and later library edits** (joins E7-Q5). D4 patches a note with `action_ids`.
  (a) The note stores each ticked action's version, so a sent note or report never changes. (b) The note points at the live action.
  Rec: (a). Open: `screens/J13-action-library.md`.
- **J10-Q4 · J10's writes across three modules.** Level, floor and rules are agent's; approvers, workflow's; the allowlist and attachment limits, intake's.
  (a) One endpoint per owner, each with its own version, one tab per form. (b) One composed write for the page.
  Rec: (a). It leaves two gaps in 07b: where the care agents who take complaints and their turn are kept (P67), and a version for `intake.file_rule`. Open: `screens/J10-email-agent-settings.md`.
- **J11-Q4 · Creating a recipient list.** 07b's change holds adds, removes and a rename, not a new list.
  (a) The row is written at once, empty and waiting; name and members come as its first change; nothing sends to it until approved. (b) The creation is itself a change; no list exists until approval.
  Rec: (a), with one waiting change per list (409 otherwise). Open: `screens/J11-recipient-lists.md`.
- **J11-Q5 · List addresses and C5.** Readers see every list address, while C5 keeps members' emails behind member administration.
  (a) Show them: a list is configuration, not a member record. (b) Only to `recipient_lists.manage`.
  Rec: (a), with no domain check on internal lists in the MVP. Open: `screens/J11-recipient-lists.md`.
- **O7-Q3 · Where a rejection's reason is stored.** `workflow.approval` keeps `decision` and `comment`, while E7, F5, D4 and G2 read `reason_label`.
  (a) `reason_code` on `workflow.approval`, the note in `comment`, `reason_label` returned from the code. (b) The code inside `comment`.
  Rec: (a); 07b already holds `reason_code` as inferred. Open: `screens/O7-reject-with-reason.md`.
- **O7-Q4 · Which rejections feed a model.** The plan retrains the cause model on accept and reject; the Architecture says every rejection feeds learning.
  (a) Notes write `ai.label`; reply and complaint-reply reasons go to the weekly agent review; report and list-change reasons are stored only. (b) Every reason becomes a label. Rec: (a).
- **O7-Q5 · The reason catalogue** (its home is in 06 Q20). Where do the reason lists come from?
  (a) The API serves the reasons per subject type, with chip and short labels; the web caches them per workspace. (b) Codes in the contract, words in the web's messages, `reason_label` from the same table.
  Rec: (a), its store in `lib/approvals`.

**Notifications.**

- **O3-Q4 · The notification read** (merges J2-Q4; M9-Q4 builds on it). `delivery.notification` holds a kind and a resource only. Which job writes the rows, and does an event someone turned off still write one?
  Rec: compose `params`, `target` and `subject_state` at read time through each owner's read checks (text as E7-Q2); delivery's `notify` writes the rows; an opt-out still writes the row, since preferences change email and chat only. Open: `screens/O3-notifications.md`.
- **O3-Q5 · Read state across tabs.** 07 §8 named no notification event.
  Rec: `notification.created` and `notification.read`, carrying no content; 07 §8 now lists both as inferred. Open: `screens/O3-notifications.md`.
- **O3-Q6 · How long notifications are kept.**
  Rec: 30 days, as jobs are pruned, older rows dropped by partition.
- **J2-Q1 · Preferences per workspace or per account.** 07b keys them by workspace; the page lives under `/account/`.
  (a) Per workspace, picked with a Select. (b) One set per account; the table loses `workspace_id`. (c) An account default with workspace overrides.
  Rec: (a): roles and events differ by workspace. Open: `screens/J2-notification-preferences.md`.

Groups 5 to 8 continue in [brief-2.md](brief-2.md).
