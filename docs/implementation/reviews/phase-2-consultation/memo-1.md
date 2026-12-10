# Phase 2 architect consultation: memo, part 1 (groups 1 to 4)

20 Nov 2026. The `architect` subagent's answer (Fable 5.2, `claude-fable-5-2`) to groups 1 to 4 of [brief.md](brief.md), recorded as returned, in short form. The main thread's checks are at the end. The decisions are recorded, as proposed, in [ADR 0010](../../adr/0010-phase-2-architecture-decisions.md).

Files the architect opened: the brief; 06 §18 (Q20, Q21); P46 and P98. No screen spec; no library documentation.

## 1. Data layer and frontend

- **06 Q20** · (a) for O5, O8, O15, O16 (`worklist`), O11 (store in `analyses`, host in the workspace layout) and O10 (owner `reports`, mounted by D2's and D3's routes); (b) for O7 and O6 (dialog in `components/overlays`, store in `lib/approvals`). Route files compose, so a route may mount another feature's public entry (P39). Follow-up: one public entry file per feature for overlays; the rule check fails deeper cross-feature imports; move O5's store to `lib/facts` if a third non-worklist opener appears.
- **02b §1 · Shared lists** · (b) one read-only reader in `lib/reference` for causes, groups, KPIs and bands; the action library whole up to 500, with a `truncated` mark. Writes stay with the owner (J13) and invalidate the reader.
- **J21-Q5** · (a) one composed read; each part carries `status` and `checked_at`; 200 when any part loads; 2 s per part.
- **06 Q21** · A8 names workspace admins through C5 only to a current member of that workspace; otherwise "your admin". No new definer function. Revisit with B26.
- **06 Q22** · Accept: `required_roles` in the 403 problem+json, display text in the request's locale; the guard requests the page's main data once. 403 inside the caller's workspace, 404 for another tenant's resource.
- **06 Q25** · (a), the draft key generalised to user, scope (workspace, organisation or none) and form; cleared on send; typed addresses may stay; passwords, tokens and mailbox credentials never. A DDL amendment to C14's key, recorded in 07b.
- **O14-Q2** · Activity is a pointer, key, touch or scroll event in a visible tab; the browser sends an "active" mark at most once per 60 s; the idle clock lives in the web tier's session record and moves only on that mark; refreshing a token never extends the session; tabs share times by broadcast. The web tier's clock is the authority and signs out at Keycloak on expiry. P98 stands.
- **O14-Q3** · The session's longest life is 12 hours from sign-in; `limitAt` from a status handler that never renews and an expiry header; A6 gains the reason `limit`; Keycloak's maximum session set to match. The 12 hours needs the user's confirmation.

## 2. Tenancy and identity

- **I1-Q4** · Accept: `members.manage` (org) on an organisation route, `assign_me_admin` per row; self-elevation is audited and notifies the workspace's admins.
- **I1-Q5** · Counts from one aggregate call of I2-Q3's function, not a fan-out; page size 50.
- **I2-Q3** · (a) with a counts variant; owned by `cs_definer` with a fixed search path; a non-admin gets an error, not zero rows.
- **J3-Q6** · `core.shares_org_with` counts current members and organisation admins only. J4 (b): an organisation-level "is in organisation" check, no new capability; the settings menu shows what the caller's capabilities allow.
- **I2-Q4** · (a) 409 for the last workspace admin, checked inside the definer function with a lock on the workspace row.
- **J3-Q5** · (c). The database mark per user and organisation is the authority; the Keycloak switch is a retried job; the mark records whether it turned the account off, so "Reactivate" restores only that; another organisation's invitation turns the account back on.
- **J4-Q2** · Accept: the organisation's release tier decides the rows.
- **J14-Q5** · A definer function, names only, in two reads: an actor resolver for names in the workspace's own audit rows, support tagged as CellScribe support; a support directory, names only, for callers who may grant support.
- **J21-Q6** · Accept all five: renewal updates `ends_at`, audited with both ends; `last_used_at` written at most once a minute; `/v1/me` gains `support_grants[]`; granting needs MFA no older than 5 minutes; the definer function writes both chain entries.
- **J1-Q1** · (b): a button starts Keycloak's update-password action on the themed page and returns to J1. Depends on a Keycloak fact to verify.
- **J1-Q2** · Accept: end the other sessions and send Keycloak's notice; the web tier ends its own session records too. The notice is one more Keycloak email beside M2 and M3.

## 3. Analysis and data

- **E2-Q1** · (a); a multi-day request makes one run per day, at most 31 days.
- **E2-Q2** · (a): the run gains `kind` (`day` or `scoped`); only a `day` run supersedes; one issue per day, cell and KPI, the latest finished run winning.
- **E5-Q1** · Accept: `stopping`, `cancelled`, `failed` with the step named; `steps[]` from the jobs; cancel and retry endpoints; retry resumes from the failed step.
- **E1-Q2** · (a) plus `started_by` and the starting message's ID; `GET /runs` cursor-paged at 50.
- **E4-Q2** · (a): a stored health row per workspace, source and day, recomputed when a load finishes; a run records the score it used.
- **E4-Q3** · Split: each source says whether a file is expected daily; the schedule names the sources it waits for and the wait. Late at 30 minutes past the usual arrival; default wait 90 minutes, settable from 0 to 360.
- **J6-Q6** · A day is stamped at load in the zone then in force and never recomputed; a zone history with effective dates; a change takes effect at the next local midnight; the transition day is marked partial and left out of baselines.
- **J6-Q7** · (a) one write, all or nothing; the 403 names the refused field.
- **J7-Q5** · (a): `mailbox_id` on `intake.source`; `GET /sources` embeds the address and status, with no credential.
- **J8-Q5** · (a) one map per source, versioned; "copy from another source" for reuse.
- **J7-Q6** · A job (202); an optional draft map in the body; nothing written to `kpi`; the saved map's last result on `intake.source`, a draft's in the job; one test per source at a time (409).
- **J8-Q7** · A change makes a new map version from the next load; one job recomputes that KPI's rollups and baselines over the baseline window from stored inputs; finished runs, issues, notes and sent reports never change. Needs input: whether raw counters are stored.
- **O5-Q3** · Accept: an opaque fact ID with a kind prefix; the API applies the owner's read check; 404 on failure.
- **O5-Q4** · Accept: a packet follows its owner; the 90-day rule covers prompt and response text only; 200 with `removed_at`, then 410. Add packets to the retention table.
- **O8-Q4** · Accept, with "Not sure yet" stored as its own value and left out of retraining; the latest label per person counts; a note of at most 500 characters is never used in training; disagreement leaves the item out of training.

## 4. Email agent, approvals and notifications

- **F4-Q1** · (a) plus `run_at`. **F4-Q2** · every workspace job; platform jobs to support only. **F4-Q3** · (a) a resolver per job type; the target is a kind and an ID. **F4-Q4** · (a) from `failed` only, counted and audited.
- **F2-Q2** · (a) a row per email with its thread ID. **F1-Q2** · (a) the day in the workspace's zone. **F3-Q2** · (a); the send is keyed by message and attempt. **F3-Q3** · (a) a nullable analysis run ID on the agent run.
- **F5-Q3** · (a); `PATCH` carries its version, 412 on a mismatch. **F6-Q3** · (a) exports stream, 422 past 10,000 rows, formula cells guarded. **O6-Q1** · (a); the send job re-renders and refuses a changed hash.
- **F5-Q5** · (a) for F3 and F5, (b) for F7: sanitise at read, strip inline styles, show in a sandboxed frame; update 06 §16.
- **E7-Q4** · (a) care agents gain the reads, limited to their assigned complaints by the module's query. **F3-Q4** · (a) the audit card is the audit feature's, mounted by F3's route.
- **F7-Q5** · (a) and (i): a hold is its own record (stage `gate` or `sorting`, a reason code, who released or deleted it). **F8-Q6** · (a) `waiting_on` as a detail beside the state. **F8-Q7** · (a) figures left out without `kpis.read`.
- **E7-Q2** · (a) display text from the API, always beside a code. **E7-Q3** · (a) a named approver group owned by `workflow`, managed in J10. **J10-Q5** · (a) a pool; with nobody named, M8 goes to the fallback approvers. **E7-Q5** · (a) 412.
- **J13-Q4** · (a) versioned library actions, never edited in place. **J10-Q4** · (a); the complaint rota in `workflow`; `intake.file_rule` gains a version. **J11-Q4** · (a), one waiting change per list. **J11-Q5** · (a).
- **O7-Q3** · (a) `reason_code` checked against the subject's catalogue. **O7-Q4** · (a) only note rejections feed the cause model. **O7-Q5** · (a), store in `lib/approvals`.
- **O3-Q4** · Accept: composed at read time; an item whose check now fails comes back as unavailable; page size 20. **O3-Q5** · Accept, per-user channel. **O3-Q6** · 30 days. **J2-Q1** · (a) per workspace.

## New rules (for ADR 0010)

1. A single-owner overlay lives in its feature, mounted by the opener's route from one public entry; a cross-module overlay lives in `components/overlays` with its store in `lib/{domain}`.
2. Shared reference lists have one read-only reader in `lib/reference`; writes stay with the owner.
3. A screen showing several modules' data gets one composed read with per-part status.
4. Rule text comes from the owning module in the request's locale, beside a code; the web branches on codes only.
5. 404 for a resource the caller may not know exists; 403 with `required_roles` inside the caller's own workspace.
6. The web tier's session record owns the idle and maximum clocks; a token refresh never extends a session.
7. Reads across workspace row security go through a definer function that checks the organisation role first and returns a fixed, minimal shape.
8. The database mark, not Keycloak, is the authority for deactivation; Keycloak changes are retried jobs.
9. Links use stable IDs; a write or decision carries the version or hash it saw and answers 412 on a mismatch.
10. Anything sent is frozen: notes store action versions, runs the score they used, and the send job checks the approved hash.
11. A module's fixed states are not extended for display; a detail field carries the rest.
12. Long work answers 202 with a job; exports stream up to 10,000 rows and answer 422 past it.
13. A job target is a kind and an ID; the web maps it to a route.

## The main thread's checks (20 Nov 2026)

- **J1-Q1:** verified against Keycloak 26.8.1's documentation (Context7). A signed-in user is sent through an application-initiated action, `kc_action=UPDATE_PASSWORD`, on Keycloak's own page; the API sets a password only through the admin reset. (b) stands.
- **J21-Q6's longest grant:** answered by P32 (24 hours by default, 7 days at most, renewable), which the architect's suggestion matches.
- **J8-Q7's raw counters:** the source keeps them when a file sends them (`num` numerators, DID · DDL), so a formula change recomputes rates that have counters; a rate without counters restarts its baseline from the change.
- **For the user:** O14-Q3's 12-hour session life; O8-Q4's "Not sure yet" kept out of retraining (consistent with P101).
