# F3 · Email run

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F3 · Email run [INV · F3] |
| Route | `/w/[workspaceId]/email-agent/emails/[emailId]`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F3; C1 §4.1]. `?from=approvals` (E7's Review of a P1 ticket, V1 [E7 §4.2]) makes the middle crumb Approvals; absent, it reads Emails (inferred, as F5) |
| Release | MVP (no flag). V1 parts, present only when their flags are on and the API returns them [F4]: an external reply and O6 (`external_sends`); a P1 ticket draft decided here, which M8 opens (`p1_tickets`) [06b · Emails, Flags; 02 · N2]; the V1 tools in the tools table [07 §10] |
| Label | confirmed [INV · F3]. The two reads, the composed steps, run again and most fields are **inferred**; section 6 marks each |
| Can see it | `agent_runs.read`: Readers, that is WA, MG, RV, EN and VW [06b · F3; 07b · 4]. The audit card also needs `audit.read` (WA, MG, VW) [07b · 4]. A care agent or a field engineer gets A8 |
| Can act on it | Run again: `agent_runs.rerun` (WA, EN) and `rerun` in the run's `allowed_actions` [06b · F3; F3]. Approve and send, and reject: the approval's `allowed_actions`, over `approvals.decide.reply` (RV, MG), `approvals.decide.complaint_reply` (the approver J10 names, who may hold CA, RV or MG; MG when nobody is named [P40]), and in V1 `approvals.decide.external_reply` (MG) and `approvals.decide.ticket` (RV) [07b · 4]; an author may approve their own reply (P33). Review the reply: `replies.read`. Open the analysis: `analyses.read`. Open in quarantine: `quarantine.read`. Open in the audit log: `audit.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Detail and evidence · D4 Issue analysis" [patterns · D4] in the form F5 gives it, since F3 shows the same email and draft [patterns · F5; F5 §4.1]:
- F5's header with breadcrumbs and a pill beside the title, its full-width banner slot, and its body: a main column (`flex: 2 1 600px`) beside an `aside` (`flex: 1 1 320px`), gap 20;
- F5's incoming email card and Draft reply card; F5's Recipients `dl` for the gate checks, the fields and the delivery;
- the Timeline of real steps as E5 and F5 have it, with P64's failed step and F5's stopped step (approved, P65) [E5 §2; F5 §5];
- D4's compact table in a card for the tools [board d4-issue-analysis · Fault signature that fired]; E5's side card of RuleRows for the run [E5 §4].

Screenshots: `reference/screenshots/f5-reply-review--midnight.png`, `--daylight.png`, `--midnight--approved-and-sent.png`; `d4-issue-analysis--midnight.png`; `glass--midnight.png` (the steps).

## 3. Purpose, entry points and exits

Follow one email from start to end: what arrived, the gate checks it met, what CellScribe understood, the tools it ran, what it wrote and how its figures were checked, the rule that released it, and how it was delivered and logged; so a person can see why it ended as it did, decide on it while it waits, or run it again [INV · F3].

- **Entry.** F2's rows [06b · F3]; F5's "Open the email run" [board F5]; F4's email-run jobs [F4 §7]; F6's "Email run" [F6 §7]; M6 and M7 for a member [06b · Emails]. V1: E7's Review and M8 for a P1 ticket [E7 §4.2; 06b · M8].
- **Exits.** The crumbs to F1 and F2, or E7; "Open the analysis" to E5 or E6; "Review the reply" to F5; "Open in quarantine" to F7 with `?email=`; an attachment's data health to E4; "Open the processing queue" to F4 after a failed send; "Open in the audit log" to J14 with `?actor=agent:{runId}` [06b · J14]; O6 and O7 (section 9).
- **States.** Received and gating are the message's; the run starts at classifying, and an email held at the gate has no run [0009 · C10; 02 · D1]. A KPI report's run waits on the analysis it starts, its child [07 §10; E5 §6].

## 4. Layout

### 4.1 Desktop, at 1440 (F5's boxes, from the same rules)

Inside C1: main padded 20 × 28 × 40 under breadcrumbs, regions 20 apart [patterns · shell].

| Part | Rule | At 1440 | Kit and utilities |
| --- | --- | --- | --- |
| Header | Crumbs "Email agent / Emails / {subject}" (truncated with a Tooltip); 8 below, the title row (wraps, ends aligned, space between, gap 16). Title block, gap 6: `h1` the subject; a row wrapping at 8: the state Pill (F2's), then the meta line (13/20 Mist, tabular). At the end, gap 8: secondary "Run again" while allowed; tertiary "Open the analysis" with a trailing chevron when the run started one | 1124 × 86 at (278, 85) | `PageHeader`, `Breadcrumbs`, `text-page-title`, `gap-stack-tight` |
| Banner slot | Full width; one banner for the run's outcome (section 8) | 1124 × 44 at y 191 | `Banner` info, success, warning, critical; `PartialData` |
| Body | A row that wraps, gap 20, aligned to the top | from y 255 | `flex flex-wrap items-start gap-page-region` |
| Main column | `flex: 2 1 600px`, a stack, gap 16 | 723 wide at x 278 | `grow-2 basis-detail-main min-w-0 flex flex-col gap-4` |
| Aside | `aside`, `flex: 1 1 320px`, a stack, gap 16 | 381 wide at x 1021 | `grow basis-review-side min-w-0 flex flex-col gap-4` |
| Message | F5's incoming email card: `article` 18 × 20, gap 12; the head (neutral Avatar, the name at 600 over the address in Mist; the time in Mist, tabular), the subject (`h2`, `text-email-subject`), the body (`text-prose`, sanitised); at the foot, 12 below a hairline, one row per attachment: `paperclip` 16, the name (500), "xlsx · 9.8 MB" in Mist, and a tertiary sm "Data health 94 of 100" once loaded; or the Mist line "No attachments" | — | `Card` `py-card-block px-card-inline gap-3`; `Avatar` neutral; `SafeEmailBody` [06 §16] |
| Gate checks | Card 18 × 20, gap 12: `h2` with a Mist 12/16 line under it; a `dl` as F5's Recipients (grid `auto` then `1fr`, gap 8 × 14, 13/20): each `dt` in Mist, each `dd` a Pill then its Mist detail, wrapping at 6; a release from quarantine adds a 13/20 line under the `dl` | — | `gap-y-2 gap-x-meta-list`; `gap-inline-mark` |
| Type and fields | Card 18 × 20, gap 12: `h2`; a row wrapping at 8 × 16: the type (500) and `Confidence` (word, percentage, 44 meter); a Mist 12/16 line on the threshold; then the `dl` "Cells", "Dates", "KPIs", "Places" | — | `Confidence`; `dl` as above |
| Tools run | Card 18 × 20, gap 12: `h2` with its Mist line; a compact Table, at least 520 wide, scrolling sideways in its frame: Tool, Access, Ran on, Result, Time (`num`), State (Pill sm) | — | `Table` compact, `min-w-signature-table` |
| Draft reply | F5's Draft reply card, accent border, 18 × 20, gap 14: head (`h2` over the Mist author line; the number-check Pill); "Subject" and "Attached" rows; the text (`text-prose`, figures in tabular numerals, each a `FigureLink` that opens O5 with `?figure=<factId>`, since every number links to its evidence [DID · UX principles] (1C, overlays)); a `dl` "Data used" and "Not checked" as D4's note [board d4-issue-analysis]. While it waits, the actions 14 below a hairline, gap 8: primary "Approve and send" (`send`), secondary "Review the reply" (`pencil`), a spacer, danger-quiet "Reject" | — | `Card` accent `border-card-accent gap-card-loose`; `pt-card-actions border-t`; `flex-1` |
| Release and delivery | Card 18 × 20, gap 12: `h2`; a `dl` as above: "Release rule", "Approval", "To", "Cc", "Delivery"; an outside address carries the small warning Pill "Outside your company" (`globe`), V1 only [board f5-reply-review] | — | Pill warning `sm` |
| Steps | Aside Card 16 × 20, gap 12: `h2`, then the Timeline, steps 10 apart: the 20 dot; the step name (500) with its state word and times in Mist, tabular; a second Mist line | — | `Card` side `py-4 px-card-inline gap-3`; `Timeline` |
| This run | Aside Card 16 × 20, gap 10: `h2`, RuleRows, then a Mist 12/16 line naming the zone, as E5's side card | — | `RuleRow`; `gap-card-tight` |
| Audit entries | Aside Card 16 × 20, gap 10: `h2` with its Mist line; up to five rows, gap 6, 13/20: the time (tabular, Mist) then the entry; a tertiary sm "Open in the audit log" with a chevron, `-ms-3` | — | `text-secondary` |

### 4.2 Forms by outcome (inferred)

- **Held at the gate:** no run. Main: Message and Gate checks only; aside: Steps (Received, then the failed Gate checks). No Run or Audit card, since the agent wrote nothing; F7 holds the actions [INV · F7].
- **Released from quarantine:** a full run. Gate checks keeps the failed check and adds the release line; Steps add "Released from quarantine".
- **Asked the sender, handed to a person, logged at Observe:** no Draft card. The fields card says what was not extracted; Release and delivery says what was sent, a question or nothing.
- **Failed:** the failed step in the Timeline (P64), with its reason; later steps "Not run" [E5 §8].
- **A ticket draft (V1, `p1_tickets`):** the Draft card titled "Ticket draft"; its fields are set when V1 is planned (F3-Q8).

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader` with `Breadcrumbs`, `Card` (accent; side padding), `Avatar` (neutral), `Pill` (neutral, success, warning, critical, outline; `sm`), `Confidence`, `Table` compact, `Timeline` (done, current, to do, failed [P64]; stopped, approved P65), `RuleRow`, `Banner` (info, success, warning, critical; compact), `Button` (primary, secondary, tertiary, danger-quiet; sm), `Link`, `Tooltip`, `Toast`, `VisuallyHidden`, `Skeleton`, `LoadingState`, `ErrorState`, `NotEnoughData`, `PartialData`, `WaitingForApproval`, `ActionButton`, `Gate`, `SectionBoundary` [06 §8, §9, §14]. No new kit component.
- `SafeEmailBody` is 06 §16's one component that sanitises email HTML before display, the only place L10 allows `dangerouslySetInnerHTML`; it is a kit component in `components/ui`, with its sanitiser in `lib/email-html/` (P132; F5-Q5). F3 uses the same file (F3-Q9).
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `paperclip`, `send`, `pencil`, `rotate-ccw`, `chevron-right`, `lock`, `clock`, `globe`, `check`, `circle-check`, `circle-x`, `triangle-alert`, `octagon-alert`, `shield-alert`, `mail-question`, `user-round`, `hourglass`, the local dashed circle.
- Code home: feature `email-agent` [06 §2.2]. Shared with F5 inside the feature: `incoming-email-card.tsx`, the email body, `draft-reply-card.tsx`'s text and head [F5 §5]. F3's own `components/`: `email-run-header.tsx`, `email-run-banner.tsx`, `attachment-row.tsx`, `gate-checks-card.tsx`, `type-fields-card.tsx`, `tools-run-card.tsx`, `release-delivery-card.tsx`, `run-steps-card.tsx`, `run-step.tsx`, `run-summary-card.tsx`, `run-audit-card.tsx`; F2's `email-state-pill.tsx`. `services/emails-service.ts` (`get`), `agent-runs-service.ts` (`get`, `rerun`, and the decision call until 06 Q20 places it, as F5 does), `run-audit-service.ts`, each with `.mock.ts` and `.http.ts`. `store/email-store.ts` and `agent-run-store.ts`, keyed by ID, following events [06 §6.5]; `hooks/use-email.ts`, `use-agent-run.ts`, `use-run-audit.ts`; `lib/run-steps.ts` (step keys and reason codes to copy) and `lib/agent-tools.ts` (tool words). E1's `lib/run-label.ts` ("Daily load · 17 Nov") moves to `lib/` now that two features use it [02 · P39]. The audit read, which J14 also makes, joins "Shared lists" (02b §1). Copy in `email-agent`.

## 6. Data

Instants arrive in UTC and show in the workspace zone; days are `YYYY-MM-DD` in that zone [06 §12]. Figures use tabular numerals with their units; a missing value is "—" with its reason, never 0.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Email | `id`; `received_at`; `sender { name, address }`; `subject`; `body` (`html` or `text`) | — | the Message card; "Today 06:12", "Yesterday 21:40", else "17 Nov · 06:12" (F5's); the body sanitised before display [MP 6.9]; a complaint's body arrives masked, as stored [03 §10] | `GET /v1/workspaces/{ws}/emails/{emailId}` (**inferred**: the source reads a thread [DID · Endpoints]; F3-Q3) | `features/email-agent/mocks/emails.fixtures.ts` · `emailsFixtures.dailyReport`, and one read per F2 fixed row; `.unsafeHtml` (a script, an inline handler, a remote image, a link) |
| Attachments | `{ name, media_type, bytes, scan, load_id, health_score }[]` | MB; points | "xlsx · 9.8 MB", one decimal; "Data health 94 of 100" | → `attachments` [04b · intake.attachment]; `load_id` and the score **inferred** | four files, "KPI_NR_17Nov.xlsx" first, as E5's side card names it; the others proposed in the same pattern; scores 94, 92, 91 and 90 |
| Gate checks | four of `{ check, result, detail }`: `allowlist`, `authentication`, `files`, `scan`; `result` `passed`, `failed`, `not_run` | — | section 8 | → `gate` (the verdict `pass` or `quarantine` and `auth` [DID · Mail and the agent]; the four results **inferred**) | all passed; `emailsFixtures.quarantined` (allowlist failed) |
| Hold, release | `hold { reason, at }`; `release { by_name, at }`; or null | — | the banner and the gate line | → `hold`, `release` [07b · 2, `released_by`, `released_at`] (reason codes inferred) | `.quarantined` (06:12); `.released` |
| Run ID | uuid, or null when held | — | loads the run | → `run_id` (**inferred**; `agent_run.message_id` [DID]) | the ID of each `agentRunsFixtures` item; null on `emailsFixtures.quarantined` |
| Run | `AgentRun` | — | the rest of the page | `GET /v1/workspaces/{ws}/agent-runs/{runId}` [DID · Endpoints: "each run's steps and tool calls"]; the composed fields below **inferred** (F3-Q3) | `features/email-agent/mocks/agent-runs.fixtures.ts` · `agentRunsFixtures.dailyReport` |
| State | `state` and `waiting_on`; F2's `status` and `state_detail` | — | the Pill and the banner | → `state` [0009 · C10; 07b · agent.agent_run]; `status` (F2 §6) | every fixture |
| Classification | `email_type`; `confidence { word, pct }`; `floor_pct` | % | "Scheduled KPI report" with "High · 99%" [02 · I9]; "Below 70%, CellScribe asks the sender one question instead." | → `classification` (**inferred**; the floor from `agent.setting.confidence_floor` [07b · 1]; the 70 is a fixture value only, J10's spec sets the default [02 §6]) | 99 % |
| Fields | `cells { label, count }`, `dates { label }`, `kpis[]`, `places[]`, each null with a `reason` | cells | the `dl`; a missing field "—" with "None named" | → `fields` (**inferred** shape [PLAN · Step by step, 4]) | "All 956 cells", "17 Nov 2026", "Every KPI in the files", "North region" |
| Tool calls | `{ tool, access, input_summary, output_summary, duration_ms, state }[]`; `access` `read`, `internal_write`, `external_write` | s | "Data health", "Read", "Daily load · 17 Nov", "92 of 100 · 956 cells", "0.4 s"; tool words in `lib/agent-tools.ts` (proposed) | → `tool_calls` (`agent.tool_call`, "redacted inputs and outputs" [DID; 07b · 2]; summaries display text, **inferred**) | "Read the attachments" (internal write), "Data health", "Rank the worst cells" |
| Draft | `{ reply_id, kind, subject, attachments, body, written_by, written_at, number_check { matched, total, held[] }, fallback, data_used, not_checked, not_enough_data[] }`, or null | figures | as F5 §6, without figure links | → `draft` [07b · agent.draft]; F5's shapes (**inferred**) | subject "Re: Daily KPI report, North region \| 4 critical cells, 2 network-wide episodes" (1C, emails: 2, as E6, G2 and M6) [PLAN · Reply format]; the text in the plan's reply format with D1's and D4's values (proposed); 18 of 18 figures match |
| Release | `rule_label`; `approval { id, status, decision, requested_at, approver_label, waiting_for_you, decided_by { id, name }, decided_at, reason_label, content_hash, allowed_actions }`, or null | — | the banner, the `dl`, the approval step | → `release` [07 §11; 07b · workflow.approval]; `rule_label` and `approver_label` display text (**inferred**, E7-Q2 (a)) | "Routine internal reply: sent on its own"; no approval |
| Delivery | `{ kind reply, question or none; status not_sent, sending, sent, failed; to[], cc[] of { label, external }; sent_at; attempts }` | tries | the `dl` and the send step | → `delivery` (**inferred**; `delivery.outbound` has no endpoint [04 §9.3]) | sent 03:41 UTC (06:41) to "Optimisation team" [board tables · Compact rows] |
| Steps | `{ key, state, started_at, finished_at, line_params }[]` | — | the Timeline (section 8) | → `steps` (**inferred**: composed by the API from the message and the run, received and gating included [0009 · C10]) | eleven steps, 06:12 to 06:41 |
| Analysis | `{ id, kind, day, state }`, or null | — | "Open the analysis"; the label "Daily load · 17 Nov" [E1 §2] | → `analysis_run` (**inferred**: no table links a run to its analysis; F3-Q3) | `runsFixtures.list`'s "Daily load · 17 Nov", done [E1 §6] |
| Budgets, versions | `tool_calls`, `tokens_in`, `tokens_out` with their limits; `versions { prompt, tools, model }`; `autonomy`; `attempt`; `started_at`, `finished_at` | calls; tokens | "3 of 12", "11,820 of 30,000", "1,240 of 4,000"; versions in `text-code` | → the run [DID · Mail and the agent]; limits from `agent.setting` [07b · 1]; `attempt` **inferred** (F3-Q2) | advise; attempt 1; prompt "reply-3", tools "14", model "Gemini Flash-Lite" [ARCH · Key decisions] (proposed) |
| Allowed actions | `rerun` | — | shows "Run again" | → `allowed_actions` [F3] | absent on a run that sent; `.sendFailed` holds it |
| Partial | `{ files_loaded, files_expected, load_id }`, or null | files | the partial banner | → `partial` [06 §6.4] (inferred for runs [ARCH · When things go wrong]) | `.partial` (3 of 4) |
| Audit entries | `{ at, label }[]`; `total` | entries | five rows, newest first; `label` display text from the API | `GET /v1/workspaces/{ws}/audit?actor=agent:{runId}&limit=5` ([DID · Endpoints] `GET /audit`; the actor form [DID · Audit chain]; the filter as J14's [06b · J14]; **inferred**) | `features/email-agent/mocks/run-audit.fixtures.ts` · `runAuditFixtures.dailyReport` (9 entries) |
| Me | user, zone, capabilities, flags | — | gates; "you" | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager, Asia/Riyadh), `.reviewer` (F5's, proposed), `.engineerNoApprovals`, `.viewer`, `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.approvalAlreadyDecided` (409), `.contentChanged` (412) |

- **Run again:** `POST /v1/workspaces/{ws}/agent-runs/{runId}/rerun` with an `Idempotency-Key`, answered 202 with a job link (**inferred**; F3-Q2) · `agentRunsFixtures.rerunAccepted`.
- **Approve:** `POST …/approvals/{approvalId}/decision` with `{ "decision": "approved", "content_hash" }` and an `Idempotency-Key` made once per click [07 §11; E7 §6]; an external reply posts only after O6 confirms (V1). **Reject:** O7's write.
- **Fixtures**, one run per F2 fixed row (F2 §6): `.dailyReport` (the default), `.analysisRequest` (sent 07:02), `.processing` (with `agentRunEventsFixtures.processing`, played from 08:37), `.complaintRiverside` and `.regulatorDesk` (V1), the same items as F5's `repliesFixtures`, so "Open the email run" and "Review the reply" meet; `.regulatorDeskMvp` (handed to a person), `.askedSender` (Low · 41 %), `.alarmHandedOver` (V1 `.alarmTicket`, waiting for the NOC duty manager), `.changeHandedOver`, `.sendFailed` (three tries, 08:31). Set in tests: `.analysisHeld` (waiting for you at MVP, F5's), `.dailyReportWaiting`, `.observe`, `.partial`, `.fallback`, `.figureHeld`, `.rejected`, `.expired`, `.stepFailed`, `.released`; `emailsFixtures.quarantined` has no run.
- **Mocks.** A mock decision or run again changes the in-memory copy and plays the events that follow, so F2, F1, E7 and C1's count agree [06 §7].
- **Live updates** [06 §6.5]: the run store follows `agent_run.updated`, resource `agent_run`, the run's ID, version null (batch 5.7; F3-Q7), `approval.requested` and `approval.decided` for its approval, and `reset`. Steps change only when an event or a read says so; no timer moves them [MP 8.1; E5 §6].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Run again | Header, secondary (`rotate-ccw`), while `rerun` is allowed | Posts the rerun; a new attempt starts at classifying and the page follows its steps (F3-Q2) | `agent_runs.rerun` and `rerun` | none: nothing is lost, the earlier attempt stays in the audit log (inferred) | Status "Running again from the start."; the steps restart; "Attempt 2" | Alert toast "Couldn't run the email again. The request timed out." with "Retry" (same key). 409: status toast "This run changed meanwhile. The page is up to date." and a reload. 403: "You don't have access to run this email again."; `/v1/me` refreshes |
| Open the analysis | Header, tertiary with a chevron | E5 while the analysis runs or after it failed or was cancelled; E6 once done or replaced [E1 §7] | `analyses.read` | none | The page opens | Disabled with its reason [06 §8] |
| Approve and send | Draft card, primary, while the approval waits | Posts the decision; its job resumes the run, which sends M6 in the same thread [07 §11; S4]. While a figure is held, the API withholds `approve` (P61, as F5 applies it) | `approve` in the approval's `allowed_actions` | none for an internal or complaint reply; O6 for an external reply (V1, `external_sends`) [MP 7] | Toast "{Type} approved · {label}", such as "Complaint reply approved · Sector 7, Riverside" [E7 §7]; the banner turns to Sending, then Sent; focus moves to the banner | 409: status toast "Already decided: the reply to {label}. The page is up to date."; the run reloads. Time-out: alert toast "Couldn't approve the reply. The request timed out." with "Retry" (same key). 403: "You don't have access to approve this reply."; the button turns disabled. 429: "Too many requests. Try again in {seconds} seconds." 412: section 8 |
| Reject | Draft card, danger-quiet | Opens O7 for the approval (section 9) | `reject` in `allowed_actions` | O7 is the form | O7's; then the rejected banner | O7's |
| Review the reply | Draft card, secondary | F5 for `reply_id`, where the reply is edited [06b · F5] | `replies.read` | none | F5 opens | Disabled with its reason |
| Open a figure's source (1C, overlays) | A figure in the draft reply | Sets `?figure=<factId>`; O5 opens over F3 | anyone who can see the page | none | O5 opens | O5's spec |
| Open in quarantine | The hold banner, tertiary sm | F7 with `?email={emailId}` [06b · F7] | `quarantine.read` | none | F7 opens, the email selected | Hidden when not allowed |
| Open data health | An attachment's link; the partial banner | E4 for its load [06b · E4] | `loads.read` | none | E4 opens | Hidden when not allowed |
| Open the processing queue | The send-failed banner, tertiary sm | F4, where the failed send job can be retried [F5 §7] | `jobs.read` | none | F4 opens | Hidden when not allowed |
| Open in the audit log | The audit card, tertiary sm | J14 with `?actor=agent:{runId}` [06b · J14] | `audit.read` | none | J14 opens, filtered | — (the card is not rendered without it) |
| Open a crumb | "Email agent"; "Emails" or "Approvals" | The area's first entry; F2; E7 | `threads.read`; `approvals.read` | none | The page opens | — |
| Refresh | The Steps card, while live updates are paused | Reads the run once | `agent_runs.read` | none | The steps update | The Steps card's error state |
| Retry | An error state's "Retry" | Reloads that read | as the part | none | The part fills | The error stays, with its reference |

- While a write is pending its button shows its loading form and the other actions are disabled, so one click sends one request [E7 §7].
- A disabled action stays focusable (`aria-disabled`) and gives its reason on hover and focus: "Needs the {roles} role." from `required_roles`, or the API's reason, such as "This reply waits for Care lead." or "A figure doesn't match its source rows." [F5 §7; 06 §8].

## 8. States

**Steps** (exact copy). The step's name (500) is followed by its state word in Mist: "Waiting", "Running · since {time}", "Done · {time}", "Failed · {time}", "Not run" [E5 §8]; an approval in progress reads "Waiting · since {time}"; a rejected or expired one "Stopped · {time}" (approved, P65).

| Key | Name | Second line, by state |
| --- | --- | --- |
| `received` | Received | Done: "Stored with its hash" [ARCH · Agent design, States] |
| `gating` | Gate checks | Done: "All four checks passed". Failed: "Held in quarantine: {reason}" |
| `released` | Released from quarantine | Done: "By {name}" |
| `classifying` | Classified | Done: "{type} · {word} · {pct}%"; below the threshold: "{word} · {pct}%, below the {floor}% set in email agent settings" |
| `extracting` | Fields extracted | Done: "{count, plural, one {# field} other {# fields}} matched to the network" |
| `planning` | Tools planned | Done: "{count, plural, one {# tool} other {# tools}}, within a limit of {limit}" |
| `running_tools` | Tools run | Running, on jobs: "Waiting for {analysis}". Done: "{count, plural, one {# tool} other {# tools}} run", or "Waited {duration} for {analysis}" |
| `drafting` | Drafted | — |
| `checking` | Number check | Done: "{matched} of {total} figures match the source rows" [board f5-reply-review]; "Failed twice; the fixed fallback is used". Failed: "{count, plural, one {# figure held back} other {# figures held back}}" |
| `releasing` | Release rule | Done: the rule, such as "Routine internal reply: sent on its own" |
| `approval` | Approval | Waiting: "Waiting for you" or "Waiting for {approver}", then " · {rule}". Done: "Approved by {name}", or "Approved by you". Stopped: "Rejected by {name} · {reason}"; "Expired: nobody decided in time" |
| `asking` | Asked the sender | Done: "One question sent" [PLAN · Step by step, 3] |
| `handing_over` | Handed to a person | Done: the rule, such as "Alarm and outage notices go to a person" |
| `sending` | Sent | Running: "Sending". Done: "To {recipients}, in the same thread". Failed: "Delivery failed after {attempts} tries" |
| `closed` | Closed | Done: "Audit record sealed" [ARCH · Agent design, States] |

**Gate checks** (`dt` · the Pill · its detail): "Sender allowlist" · "On the allowlist" · "matches {pattern}"; "Sender authentication" · "Authenticated" · "SPF pass · DKIM pass · DMARC pass"; "File type and size" · "Allowed" · "{count} {type} files · {size} MB", or "No attachments"; "Virus scan" · "Clean" · "{count} files scanned at {time}", or "Nothing to scan". A passed check is the neutral Pill with `check`, as F5 draws its gate checks [F5 §2]; a failed one the critical Pill with `circle-x`: "Not on the allowlist", "Failed authentication" (detail "SPF fail · DKIM none · DMARC fail"), "Not allowed" (detail "{name}: {type} files aren't allowed" or "{name} is larger than {limit} MB"), "Threat found" (detail "{name}"); a check not reached the outline Pill "Not checked". Title "Gate checks", line "Checked in code before any model saw the email" [PLAN · Step by step, 2]; a release adds "Released for processing by {name} at {time}." [07b · 2].

**Page:**

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Sent on its own (default) | the run done; released by rule | Crumbs "Email agent", "Emails", "Daily KPI report, North region". Title "Daily KPI report, North region"; success Pill "Sent"; meta "Scheduled KPI report · High · 99% · received 06:12"; "Open the analysis". Success Banner (`circle-check`): "**Sent on its own at 06:41.** A routine internal reply to the Optimisation team, in the same thread." Message: "OR", "OSS report scheduler", "prs-scheduler@operator.example", "Today 06:12", the subject, the body, four attachment rows. Card titles "Gate checks", "Type and fields", "Tools run", "Draft reply", "Release and delivery", "Steps", "This run", "Audit entries". Lines: "Tools work on the fields above, never on the email's text" [PLAN · Step by step, 5]; "Written by CellScribe at 06:40"; Pill "18 of 18 figures match"; "Subject", "Attached", "Data used" "Daily KPI files, 17 Nov · each cell's normal", "Not checked" "Busy hour: no hourly data in these files" [PLAN · Reply format]. Tool headers "Tool" · "Access" · "Ran on" · "Result" · "Time" · "State"; access words "Read", "Internal write", "External write". Release: "Release rule" "Routine internal reply: sent on its own"; "Approval" "Not needed"; "To" "Optimisation team"; "Delivery" "Sent at 06:41, in the same thread". This run: "Agent level" "Advise"; "Attempt" "1"; "Started" "06:12"; "Finished" "06:41"; "Tool calls" "3 of 12"; "Tokens in" "11,820 of 30,000"; "Tokens out" "1,240 of 4,000"; "Versions"; "Analysis" "Daily load · 17 Nov"; "Times in Asia/Riyadh · UTC+03:00". Audit: "The agent's entries for this run, newest first"; "Open in the audit log" | default |
| Processing | the run is under way | Neutral Pill "Processing"; no banner; the steps as the run says, the next ones "Waiting"; the Draft and Release cards show "Shown once CellScribe gets there." in Mist | `.processing` |
| Waiting for the analysis | `waiting_on` jobs | Info Banner (`clock`): "**Waiting for the analysis.** CellScribe writes the reply once {analysis} finishes." with tertiary sm "Open the analysis" | `.dailyReportWaiting` (the same run at 06:20; set in tests) |
| Waiting for you | the approval waits for this person | Neutral Pill "Waiting". Info Banner (`lock`): "**{rule}.** You are the named approver. Nothing is sent until you approve." [board f5-reply-review]; "Approval" "Waiting for you since {time}"; the three actions | `.analysisHeld`; V1 `.regulatorDesk` ("External reply: a manager approves", since 08:00) |
| Waiting for others | it waits for someone else | Info Banner: "**{rule}.** Waiting for {approver} since {time}. Nothing is sent until they approve." [F5 §8]; the actions disabled with "This reply waits for {approver}." | `.complaintRiverside` ("Complaint replies: the care lead approves", "Care lead", 07:40) |
| Sending; sent after approval | approved | Info Banner (`clock`): "**Approved by {name} at {time}.** Sending the reply now." Then success: "**Approved by {name} and sent at {time}.** The reply and its sources are kept in the audit log.", "you" for the person [F5 §8] | after Approve |
| Send failed | delivery failed after three tries [ARCH · When things go wrong] | Critical Pill "Failed". Critical Banner (`role="alert"`): "**Not sent.** Delivery failed after three tries at 08:31. The reply stays here." with "Open the processing queue"; "Run again" when allowed | `.sendFailed` |
| Step failed; limit reached; needs attention | a step out of attempts; a run limit [ARCH · Agent design] | Critical Banner: "**{step} failed.** Nothing was sent; the step says why." The step: "This step stopped after {attempts} attempts. Reference {traceId}." or "Something went wrong in this step. Reference {traceId}." [E5 §8]. Limit: "**The run reached its limit of {limit}.** Nothing was sent.", with "12 tool calls", "30,000 input tokens", "4,000 output tokens" or "10 minutes". Needs attention: warning Banner "**Needs attention.** {reason} Nothing was sent." | `.stepFailed` |
| Held in quarantine | gate verdict `quarantine` | Warning Pill "Quarantined"; meta "Not classified · received 06:12". Warning Banner (`shield-alert`): "**Held in quarantine at 06:12.** {reason} No tools ran on this email." with "Open in quarantine". Reasons: "The sender is not on the allowlist.", "The sender failed authentication.", "An attachment isn't allowed.", "An attachment failed the virus scan.", "Too many emails came from this sender.", "CellScribe couldn't tell what this email asks." [INV · F7] | `emailsFixtures.quarantined` |
| Asked the sender | the type was below the threshold | Outline Pill "Asked the sender". Info Banner (`mail-question`): "**CellScribe asked the sender a question at 07:51.** It was {pct}% sure what this email asks, below the {floor}% set in email agent settings. The answer arrives as a new email." Fields: "Not extracted: CellScribe asked the sender first." Delivery: "Question sent at 07:51" [INV · M7] | `.askedSender` |
| Handed to a person | the type's rule, Observe, a rejection or an expiry (F2-Q1) | Outline Pill "Handed to a person". Info Banner (`user-round`): "**Handed to a person at {time}.** {rule} Nothing was sent." Observe: "**Logged at Observe.** CellScribe sorted and logged this email and sent no reply." Rejected: "**Rejected by {name} at {time} · {reason}.** Nothing was sent." Expired: "**Nobody decided this reply before its approval expired.** Nothing was sent." [F5 §8]. A hand-over to a person notifies the workspace admins in O3, which opens F3 (approved, P70) | `.alarmHandedOver`; `.observe`; `.rejected`; `.expired` |
| Partial data | the run's partial mark | `PartialData` under the banner: "**Partial data.** 3 of 4 files loaded for 17 Nov; the reply is marked partial." with "Open data health" [F5 §8; ARCH · When things go wrong] | `.partial` |
| Not enough data | a claim the files cannot support | Under "Not checked", the outline Pill "Not enough data" (dashed circle) and the line, such as "Evening pattern: only daily data in these files, so the reply says it can't be confirmed yet." [PLAN · Worked examples; INV · States] | `.complaintRiverside` |
| Figure held back; fallback | a mismatch; two failed checks | Warning Pill "{matched} of {total} figures match" and F5's compact warning Banner "**Number check:** {matched} of {total} figures match the source rows. Held back: {figure}; the source rows say {source_value}."; "Approve and send" disabled with "A figure doesn't match its source rows." (P61). Fallback: warning Pill "Fallback used" and "The number check failed twice, so the reply is the fixed sentence and its facts table." [07 §10] | `.figureHeld`; `.fallback` |
| Changed | 412 on a decision | Warning Banner in the Draft card: "**This reply changed since you opened it.** It now shows the latest version; review it before you decide." [F5 §8] | `problemFixtures.contentChanged` |
| Stale | the event stream down 30 s (C1's pill shows) | At the top of the Steps card: "Live updates paused at {time}. The steps may be behind." with small secondary "Refresh" [E5 §8] | `eventsFixtures.streamDropped`; no toolbar control |
| Loading | first load | No copy. Skeletons in each card's shape: the crumbs, a 28 title, a 24 pill and a 12 line; a 44 banner; the Message card (a 32 circle, two 12 lines, a 16 subject, three 14 lines, attachment rows of 20); four 20 rows in each `dl` card; the tools table head and three 32 rows; the Draft card as F5's; eleven steps (a 20 circle, two 12 lines); the RuleRows; `aria-busy="true"` on each | slow |
| Error | a read fails | The email read: in the main column, `ErrorState` "Couldn't load this email" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry"; nothing else shows. The run read: Message and Gate checks stay, and one `ErrorState` "Couldn't load this run" takes the place of the run's cards. The audit read: "Couldn't load the audit entries" in its card alone | error, for one read or all |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Not found | 404 | A9 in place [06 §3.3] | `problemFixtures.notFound` |
| No permission | no `agent_runs.read`, or 403 | A8 in place. Without `audit.read` the audit card is not rendered; an action without its capability is disabled with its reason | no permission |
| Not applicable | Empty, Validation, Offline | A missing email is 404; F3 holds no form (O7 holds the reason); offline is the field app's [06 §9] | — |

Someone else's decision arrives live and is announced: "{name} approved this reply.", "{name} rejected this reply." [F5 §8].

## 9. Overlays and emails

| Overlay | Trigger | Opens | Passed | On close |
| --- | --- | --- | --- | --- |
| O5 Figure source (1C, overlays) | A figure in the draft reply | O5's dialog | `?figure=<factId>` [06b · Overlays] | The parameter goes; focus returns to the figure |
| O6 Confirm external send (V1, `external_sends`) | "Approve and send" on an external reply | O6's form | the approval ID, the reply ID and the content hash shown [06b · O6] | Nothing is sent until O6 confirms; then Sending or Sent. On cancel, focus returns to the button |
| O7 Reject with reason | "Reject" | A dialog over the plain scrim, 460 wide [02 · DS2] | the approval ID, the subject type, the label | After a rejection the run reloads and focus moves to the banner; on cancel, focus returns to "Reject" |

- Both are inferred openers: the inventory gives F3 "approve or reject when waiting" [INV · F3], a rejection takes a reason [INV · O7] and an external send confirms with O6 [MP 7], yet neither overlay row names F3 (F3-Q6). Where their data lives is 06 Q20.
- The frame's O1 to O4 and O14 [C1]. O4's help (proposed): "One email from start to end: the gate checks, what CellScribe understood, the tools it ran, the reply and how it was released."
- **Emails.** M6 and M7 link here for a member; in V1, M8 for a P1 ticket [06b · Emails]. F3 sends nothing itself: an approval's job sends M6 [07 §11]; run again may send M6 or M7 under the rules; a hold sent M9 to the admin [INV · M9].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4. At 1280 (984 inside) the columns are about 629 and 335, side by side (worked out from the bases, as F5) |
| Laptop, 1024 to 1279 | Icon rail, padding 24. Side by side from 1052 (940 inside); below it the aside wraps under the main column at full width, its cards in their order [F5 §10] |
| Tablet, 768 to 1023 | Menu sheet, padding 24; the aside under the main column; the tools table scrolls sideways in its frame [05 §6.2]; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16; one column in DOM order. The header's buttons sit under the meta line at full width, "Open the analysis" first. The Message head wraps, the time under the sender. Each `dl` keeps its two columns, values wrapping anywhere. The tools table becomes cards: the tool (600) with its state Pill at the end, then "Ran on {input}", "{result} · {time}" [board tables · On a phone]. The Draft card's three actions each take a full-width row (F5's) |

Test widths 1920, 1440, 1280, 1024, 768 and 390; at 320 nothing scrolls sideways outside a table's frame.

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page | arrival | The frame's fade with the 8 px rise at `--dur-panel` [C1] | Fade |
| A step changes state | an event | Its dot's colour and icon change at `--dur-fast`; nothing slides, spins or pulses: the current step is the Timeline's still form [E5 §11; MP 8.1] | Instant |
| Banner, cards, actions | a decision, a send, a rerun | Swap in place | The same |
| Buttons and links | hover, press | Colour at `--dur-fast` | The same |
| Busy button | a pending write | The icon spins (`animate-spinner`) | Still icon |
| O6, O7 | open, close | Scale 0.98 to 1 with a fade over the plain scrim, `--dur-panel` (their specs) | Fade |
| Toasts; tooltips | show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- **Structure.** `h1` the subject; document title "{subject} · CellScribe", set once the email loads. Main cards are `article`s or `section`s labelled by their `h2`; the aside is an `aside`. Each `dl` pairs a label with its value.
- **Facts apart from model text** [INV · E]: "Written by CellScribe" marks the model's text; the gate checks, the tools, the number check and the steps are code's.
- **The email** passes through `SafeEmailBody` [MP 6.9]: no script, style, form, frame, remote image or active link reaches the page; links show as text (F5-Q5). It is never announced live.
- **Timeline.** An `ol` named "Steps"; each step's name and state word are text, the dot `aria-hidden`; the current step has `aria-current="step"` [E5 §12].
- **Live region.** One polite `role="status"` announces each change once: "{step} done. {next step} running."; "Reply sent."; "Running again from the start."; "{name} approved this reply." A failure is announced once, through the critical banner's `role="alert"`. Nothing on the first load, and no time is read out as it passes.
- **Names.** Visible labels lead [WCAG 2.5.3]: "Approve and send the reply to {label}", "Reject the reply to {label}", "Run again", "Open the analysis Daily load · 17 Nov", "Data health 94 of 100 for KPI_NR_17Nov.xlsx". Status is an icon and a word: every Pill, the gate checks, the confidence word [MP 6.11]. The tools table has a visually hidden caption "Tools run, in order", `scope="col"` headers, and its frame is focusable while it overflows.
- **Times** are `time` elements; the Run card's line names the zone, and each time's accessible name ends with "Asia/Riyadh time" [06 §12].
- **Focus.** After a decision, focus moves to the banner (`tabindex="-1"`); after Run again, to the first step. Keyboard order: crumbs; "Run again", "Open the analysis"; the banner's link; the attachments' links; the Draft card's actions; the aside's links. `--focus-ring` on every control.
- AA in Midnight and Daylight, including the small pills, the failed dot on `critical-soft` and the to-do ring; cards turn solid under reduced transparency or solid surfaces [02 · P43].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The page shows the message, its attachments, the four gate checks, the type with its confidence, the fields, the tools run, the draft with its number check, the release rule, the delivery and the audit entries, in that order | "F3 shows one email from start to end" |
| 2 | The Timeline starts at Received and Gate checks from the message, then the run's steps, each with its state word and times in the workspace zone | "F3 composes the steps from the message and the run" |
| 3 | A step changes only when an event or a read says so, and each change is announced once, politely | "F3 moves a step only when an event arrives" |
| 4 | `.unsafeHtml` renders no script, handler, remote image or active link | "F3 sanitises the email before display" |
| 5 | An email held at the gate shows the failed check, the hold banner with "Open in quarantine", and no run, draft or audit card | "F3 shows an email held at the gate" |
| 6 | While waiting for this person, Approve and send posts one decision with an `Idempotency-Key` and the content hash; the banner turns to Sending, then Sent | Playwright: "F3 approves and sends a waiting reply" |
| 7 | On an external reply (V1), Approve and send opens O6 and posts nothing until it confirms; Reject opens O7 with the approval | "F3 confirms an external send and rejects with a reason" |
| 8 | 409, 412, 403 and 429 on a decision give section 8's copy, and 409 reloads | "F3 handles a failed decision" |
| 9 | Run again shows only with `rerun` allowed; it posts with an `Idempotency-Key`, the steps restart and the attempt reads 2 | "F3 runs an email again" |
| 10 | Waiting for others names who and since when, and disables the decision with its reason | "F3 shows who must approve and since when" |
| 11 | "Open the analysis" opens E5 or E6 by the analysis state; an attachment opens its E4 | Playwright: "F3 opens the analysis and the data health" |
| 12 | Asked the sender, handed to a person, Observe, send failed, partial, not enough data, held figure and fallback show their copy | "F3 shows each outcome" |
| 13 | Without `audit.read` the audit card is absent; without `agent_runs.read` A8; a 404 A9 | "F3 shows only what the person may see" |
| 14 | At release MVP no external reply, ticket draft or V1 tool shows | "F3 hides V1 parts at release MVP" |
| 15 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the tools are cards | Playwright: "F3 at the test widths" |
| 16 | No serious or critical axe violation in both themes, in default, waiting for you, held and failed | Playwright: "F3 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §2):**

- **F3-Q1 · P70:** a hand-over to a person notifies the workspace admins in O3, which opens F3.

**For the architect (02b §2):**

- **F3-Q2 · Run again and one run per email** (joins "The email agent's reads": run again). The source keeps one run per inbound email (`message_id` UNIQUE [DID · Mail and the agent]) and one reply per inbound email [ARCH · Agent design]. (a) Each run again is a new attempt, unique on (message, attempt), with sending keyed by the inbound message so no second reply goes out; `rerun` is allowed only when the run failed, needs attention or ended with nothing sent. (b) The same run restarts and its checkpoints are discarded. Recommendation: (a): each attempt keeps its own audit trail.
- **F3-Q3 · The two reads** (joins "The email agent's reads": a composed read, and the link to an analysis run). (a) `GET …/emails/{emailId}` (message, attachments, gate checks, hold and release) and `GET …/agent-runs/{runId}` composed by the agent module (steps, classification, fields, tool calls, draft, release, approval, delivery, budgets, versions and the analysis run, which no table links today); it joins F5-Q3. (b) The web composes threads, runs and approvals. Recommendation: (a): the steps and rules are the API's [06 §1].
**Settled by ADR 0010 (20 Nov 2026):**

- **F3-Q2 · ADR 0010:** (a); the send is keyed by message and attempt.
- **F3-Q3 · ADR 0010:** (a); a nullable analysis run ID on the agent run.
- **F3-Q4 · ADR 0010:** (a); the audit card is the audit feature's, mounted by F3's route, and needs `audit.read`.
- **F5-Q5 for F3 · ADR 0010:** the email body is sanitised at read, inline styles stripped, shown in a sandboxed frame (06 §16).

**For a later step:**

- **F3-Q5 · A link back** (E5-Q5): E5 and E6 of an analysis started by an email could show "Open the email run" to F3 (proposed; for the main thread with E5 and E6).
- **F3-Q6 · Overlay openers:** 06b's O6 and O7 rows, and the inventory's, gain F3 (main thread).
- **F3-Q7 · Contract, step 2.5:** the two reads, `rerun`, the step keys and reason codes, the tool words, the events that name a run, `?from=approvals`, and J14's filter for one run, `?actor=agent:{runId}`, where 06b gives `?actor=agent`; the threshold's default is J10's spec.
- **F3-Q8 · V1 planning:** the ticket draft's form (`p1_tickets`) and the V1 tools' result lines.

**Settled in the group review (main thread, 20 Nov 2026):**

- **F3-Q9 · One sanitising component:** the email body component takes 06 §16's name, `SafeEmailBody`.

**Built in batch 3.4** (26 Nov 2026):

- Reads the email and its agent run; "Run again" makes a new attempt with a new run ID (P212).
- A held email shows no body and a fixed title, "Held email · CellScribe", with a link to F7 (P210, P66).
- An external reply asks O6 when any recipient is external.
