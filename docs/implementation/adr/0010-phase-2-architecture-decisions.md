# ADR 0010 · Architecture decisions that open Phase 2

- **Status:** accepted, 20 Nov 2026: the user approved it with the consultation's report ("Approve all"), with P121 to P128 as recommended. Proposed the same day. Amended 23 Nov 2026 (P155): R3 applies only where one part mixes modules (H1, J21); a screen whose parts each have one owning module, as D1 and E6, reads per part and composes in the route.
- **How it was made:** the one consultation that opens Phase 2 [10 §2; ADR 0002]. Opus wrote one brief of every open architecture question from step 1 (128 entries, covering 192 question IDs) in [brief.md](../reviews/phase-2-consultation/brief.md) and [brief-2.md](../reviews/phase-2-consultation/brief-2.md). The `architect` subagent (Fable 5.2) answered it in two parallel runs, recorded in [memo-1.md](../reviews/phase-2-consultation/memo-1.md) (groups 1 to 4) and [memo-2.md](../reviews/phase-2-consultation/memo-2.md) (groups 5 to 8). Opus checked the answers against the approved decisions P1 to P120 and the fixed ADRs (each memo's last section).
- **Scope:** the frontend's data layer, tenancy and identity, analysis, the email agent and approvals, reports and uploads, the field app, emails, and backend values. Each question's own answer is in the memos, by its ID.

## Context

Step 1 left questions that a spec could not settle alone: where shared code lives, how reads cross workspace security, how the field app's identity and sync work, how emails are assembled and recorded, and the values each module starts with. ADRs 0003, 0004, 0005, 0007, 0008 and 0009 and the approved decisions stayed fixed; the consultation answered inside them.

## Decision

### Rules

**Frontend and data layer**
1. A single-owner overlay lives in its feature and is mounted by the opener's route from that feature's one public entry; an overlay acting on several modules' subjects (O6, O7) lives in `components/overlays`, with its store in `lib/{domain}`.
2. Reference lists several features read (causes, groups, KPIs, bands) have one read-only reader in `lib/reference`; writes stay with their owner.
3. A screen that shows several modules' data gets one composed read from the API, with a status per part; the web never composes across services.
4. Text that encodes a rule comes from the owning module, in the request's locale, beside a code; the web branches on codes only.
5. The web tier's session record owns the idle and the maximum clocks; refreshing a token never extends a session, only the browser's "active" mark does.

**Access and tenancy**
6. A resource the caller may not know exists answers 404; inside the caller's own workspace a missing capability answers 403 with `required_roles`.
7. Reads across workspace row security go through a definer function that checks the organisation role first and returns a fixed, minimal shape; counts come from one aggregate call, never a fan-out.
8. Unauthenticated and pre-workspace lookups (the invitation preview, the enrolment code) are definer functions by hash, rate-limited before the lookup, with uniform failures.
9. The database mark, not Keycloak, is the authority for deactivation; changes in Keycloak are retried jobs.
10. A per-person limit on a capability ("assigned only") is a query scope in the API, below row-level security.

**Data and writes**
11. Links use stable IDs (the day for a load period, one reply ID across versions, an opaque fact ID); a write or a decision carries the version or hash it saw and answers 412 on a mismatch.
12. Anything sent is frozen: notes keep their actions' versions, runs keep the score they used, a report is built once into a stored, versioned, structured form, and the send job re-renders and checks the approved hash.
13. A module's fixed states are not extended for display; a detail field (`waiting_on`, a hold's stage) carries the rest.
14. Links between modules are typed nullable foreign keys, never one polymorphic reference.
15. Long work answers 202 with a job; list exports stream up to 10,000 rows and answer 422 past it; a report renders at once up to 50,000 rows or 200 PDF pages.
16. Timers are delayed, deduped jobs or one owning sweep, never held in process memory; a job's target is a kind and an ID, and the web maps it to a route.
17. Every file entering the system is scanned before parsing, and a scanner that is down fails closed; uploaded images are re-encoded and stripped, and only the re-encoded file is served or embedded.
18. Audit rows leave only as an archived oldest segment with an anchor; partition drops are recorded on a platform chain.
19. The contract holds only endpoints that are built; tables arrive with their module.

**Field app**
20. The device token is a bearer in Keystore-backed storage with a server-side life of 180 days and an idle limit of 30, and no rotation. Expiry never wipes the phone; revocation, deactivation and an ended membership do, in the same transaction.
21. `app-too-old` is 426 on any device call and never wipes.
22. The phone syncs by pull only, in the order session, samples, results; "Synced" means the counts match; no over-the-air updates and no push in V1.
23. Measurements are append-only and never refused because of a reassignment or a re-enrolment.

**Email and agent**
24. Emails are assembled by the API from parts the templates export, with auto-escaping; model output reaches mail only as typed blocks.
25. Every email is one `delivery.outbound` row per address; organisation-level rows have a null workspace under their own policy; bounce suppression is workspace-scoped.
26. The inside-or-outside test is J10's domain list, and it fails to "outside".
27. Code, not the model, decides `two_types` and every threshold.

### Values (proposed defaults, held in configuration)

| Area | Value |
| --- | --- |
| Session | Idle 30 minutes, warning 2 minutes before (P98); longest life 12 hours from sign-in (P121); "active" mark at most once a minute |
| Reads and exports | Lists cursor-paged at 50; notifications at 20; action library whole up to 500; health parts 2 s each; list exports 10,000 rows; report renders 50,000 rows or 200 pages within 20 s |
| Analysis | A request covers at most 31 days; a file is late 30 minutes past its usual arrival; a schedule waits 90 minutes by default (0 to 360) |
| Jobs | Heartbeat 30 s, dead at 90 s; backoff 1, 5 and 30 minutes with jitter; 3 attempts for sends, 5 for internal jobs; checkpoints kept 14 days; replay window 5 minutes |
| Security | Fresh MFA within 10 minutes for role changes, removing an organisation admin, support grants (5 minutes), company sign-in settings, mailbox credentials, turning reviewer-first off, shortening retention, audit archive or deletion, deleting a workspace |
| Audit | One verify job per chain at a time, at most one per 10 minutes, plus a nightly check; retention floor 12 months (P124) |
| Field app | Token 180 days, idle 30; enrolment codes of at least 40 bits, 5 tries per person per 15 minutes; sample batches of 200; backoff 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter; map packs 2 km, zoom 12 to 16, 25 MB a visit, 300 MB a phone; one test point per sector at 200 m plus the site, at most 12, matched within 50 m |
| Emails | Logo 80 px high, at most 20 KB, inline; at most 5 automatic replies per thread and sender in 24 hours; mailbox display names at most 64 characters; `two_types` within 15 points and at least 30; a group has no figure when fewer than 50 % of its cells report |
| Uploads | Logos PNG or JPEG, at most 2 MB, at least 80 px high, at most 2,000 × 2,000 px (P84 and the consultation); ClamAV in Compose under a profile |

### Answers that need the user (02c §3)

P121 to P128, with their options and recommendations, are in [02c §3](../02c-decisions-step-1c-emails.md): the session's longest life, "Not sure yet" in training, which reports wait for a reviewer, the audit retention floor, a member's opt-out of list emails and a hard stop for AI spend; and two V1 changes to source tables, cell identities in the site upload and a status for planned changes.

## Consequences

- **Closed questions:** 06 §18 Q20 to Q22 and Q25; 07 §17 items 1 to 8; 06c FA-8 to FA-15 and FA-17; 05c E-A1 to E-A5; and every architect item of 02 §12, 02b §1 to §5 and 02c §1 and §2, by the IDs in the memos.
- **Plan files to update in the approval pass:**
  - **06:** §16, sanitising at read in a sandboxed frame (F5-Q5); §5, the session clocks; §18, the closed questions.
  - **07 and 07b:** the definer functions (organisation memberships with counts, the actor resolver and support directory, the invitation preview, the enrolment code); the columns and tables named in the memos, among them `kind` on `analysis.run`, the zone history, `mailbox_id` on `intake.source`, a hold record, `delivery.report_run`, `delivery.outbound`'s template and typed links, `field.test_point`, `field.device.public_key`; the platform chain; the retention table's facts packets and notifications.
  - **06c:** §5 and §6 with FA-8 to FA-17's answers; 05c §7 closed.
  - **Specs:** the screens whose answers change their copy or states, among them J1 (Keycloak's update-password action), K1 (`auth_time`, the 10-minute window), K8 (the incomplete state), O14 (`limit`), A6 (the third reason), J3 and I2 (phones listed on confirmation).
  - **11:** isolation tests for null-workspace rows, the 404-for-guessed-ID tests per owner type, and the drift test between exported and assembled emails.
- **Verified:** J1-Q1 against Keycloak 26.8.1's documentation (application-initiated `kc_action=UPDATE_PASSWORD`).
- **Kept against the memo:** P84's logo formats and size (J20-Q5).
- **Waiting for inputs, not decisions:** the tile source's licence for offline packs (FA-15), a sample site export (K4-Q3), the pilot radio team's distances (K13-Q7), the first self-hosted pilot (K1-Q10) and the company's domain (P93).

## Applying it (main thread, 20 Nov 2026)

Applied to 06, 06c, 06d (new: 06's lint rules, moved out to keep 06 under 400 lines), 07, 07b, 05c, 11 and 81 specs. Points settled while applying it:
- **Heartbeat.** The 30 s heartbeat and the 90 s limit replace ADR 0007 B1's 15-minute lock, since the user accepted this ADR later.
- **Audit floor.** The source lets a workspace set its audit retention from 3 to 10 years [DID · Retention], and that range stands. P124's 12 months is the system's absolute floor below it, so it changes nothing today; P124's wording in 02c §3 did not name the source's range.
- **Replay windows.** The memo's 5 minutes is applied to the event stream's replay window (07 §8); its "nonces kept 10 minutes" belongs to signed webhook requests and waits for the webhooks (V1).
- **Internal lists.** Rule 26 settles J11-Q8 over J11-Q5's "no domain check": an internal list holds inside addresses only, checked on save and on send.
- **Rule 19.** The `api-contract-keeper` applies it from step 2.5: endpoints that are not built stay out of the generated contract.
- **Retention.** The new rows sit in 07b §5 until 04 §8 takes them in Phase 4.

