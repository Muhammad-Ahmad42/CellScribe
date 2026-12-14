# F2 · Emails

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F2 · Emails [INV · F2] |
| Route | `/w/[workspaceId]/email-agent/emails`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F2; C1 §4.1]. Query: `?type=` and `?state=` [06b · F2], and `?day=` (**inferred**: F1's counts are by day, so its links need it; F2-Q3) |
| Release | MVP (no flag). V1 items appear only when their flags are on, as the API returns them [F4]: an external reply (`external_sends`) or a P1 ticket (`p1_tickets`) waiting [06b · Flags] |
| Label | confirmed [INV · F2]. The list endpoint, the state mapping and most fields are **inferred** (F2-Q1, F2-Q2) |
| Can see it | `threads.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A care agent or a field engineer gets A8 |
| Can act on it | Filter: `threads.read`. Open an email: `agent_runs.read` (Readers), F3's view [06b · F3]. "Open data sources" in the empty state: `sources.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows E1's table form [E1 §2, §4], which follows "List and queue · E7 Approvals" [patterns · E7]: E7's plain header, as F4 and F6 have it, then a frame with E6's toolbar and footer [patterns · E6].
- Rows are the Tables board's compact rows, 32 high, which the board gives to "sent replies, the audit log, emails" [board tables · Compact rows].
- The filters are Selects with their menu, as the Inputs board draws "KPI" and "Group", and E1's Day control [board inputs · Select and menu, Filters].
- On phones, rows become the Tables board's cards; a missing value is a dash with its reason [board tables · On a phone, Cell rules].

Screenshots: `reference/screenshots/tables--midnight.png`, `inputs--midnight.png`, `e7-approvals--midnight--decided-today.png`, `e6-analysis-results--midnight.png`.

## 3. Purpose, entry points and exits

List every email the workspace mailbox received, with its sender, type and confidence, attachments and state, so a person can filter them and open one [INV · F2].

- **Entry.** F1's "Open emails", its type rows and its waiting and failed cards [06b · F2; F1 §7]; F1's pages card; F6's empty state [F6 §8]; the address typed.
- **Exits.** F3 for each email, held ones included: F3 shows which gate check held it and links to F7, where its actions are [06b · F3, F7]; J7 from the empty state.

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell].

1. **Page header**, plain, as E7: the title and a Mist line; no action; the row 50 high [patterns · Page header].
2. **Emails frame** (`cs-tablewrap`) across the main width:
   - **Toolbar**, as E6's: padding 14 16 12 20, wraps, gap 12. At the start the card title "Emails" over a Mist 12/16 hint naming the zone. At the end, three fields in a row that wraps, gap 12, each a `Field` with its label above in `text-label`: "Type" (Select), "State" (Select), "Received on" (E1's Day control: previous, the day, next) [board inputs]. Then a tertiary sm "Clear the filters" while a filter is set.
   - **Table**: compact rows (`h-table-row-compact`), a sticky header; at E6's minimum width (`min-w-issues-table`), scrolling sideways in its frame below it, as E1 [patterns · E6].
   - **Footer**, as E6's: padding 8 12 8 20, a top hairline; the Mist count at the start, a small tertiary "Show more emails" with a chevron at the end.

| Column | Content, one line | Alignment |
| --- | --- | --- |
| Received | "08:37" today, "17 Nov · 06:12" before, as E1 [05 §4.3]; padding 20 at the start | start, tabular |
| From | The sender's name, or the address when there is none; the address in a Tooltip | start, truncates with a Tooltip [MP 7] |
| Subject | A link to F3 (500, `primary-text`) | start, truncates with a Tooltip |
| Type | The type word (section 6) | start |
| Confidence | "High · 96%" [02 · I9], or a dash with its reason | end, tabular |
| Files | "4 files", or "None" in Mist | end, tabular |
| State | The small state Pill, then its detail in `text-meta` Mist, gap 6 | start |

Newest first by received time. Rows are not click targets as a whole; the subject is the link (inferred, as E1).

## 5. Components

- Kit [components; 05 §10]: PageHeader (plain), Table (frame, compact, sticky header, `num` cells), Select, Field, the Day control built from IconButton (sm, outline) and Button (secondary sm) as E1 has it, Button (secondary sm; tertiary sm), Pill (`sm`: neutral, success, warning, critical, outline), Link, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, Card (phone rows), VisuallyHidden, ResourceView, `ActionButton` and `Gate` [06 §6.4, §8]. No new component.
- E1's Day control is now used by `analyses`, by F6 and here, so it moves to `components/` [MP 6.4; 02 · P39].
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `hourglass`, `circle-check`, `clock`, `shield-alert`, `circle-x`, `mail-question`, `user-round`, `chevron-left`, `chevron-right`, `calendar`, `chevron-down` (F2-Q5).
- Code home: feature `email-agent` [06 §2.2]. `components/`: `emails-table.tsx`, `email-row.tsx`, `email-card.tsx` (phone), `emails-filters.tsx`, `email-state-pill.tsx` (shared with F3). `services/emails-service.ts` with `.mock.ts` and `.http.ts` (`list`; F3 adds `get`); `store/emails-store.ts` in the workspace's registry [06 §6.3]; `hooks/use-emails.ts`; `lib/email-types.ts` (F1's), `lib/email-states.ts` (state words, icons and detail copy, presentation only), `lib/emails-query.ts` (nuqs parsers). Copy in `email-agent` [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Emails | page of `Email` | — | one row each, newest first by `received_at` | `GET /v1/workspaces/{ws}/emails?type=&state=&day=&limit=50&cursor=` (**inferred**: the source lists threads "by type and state", not emails [DID · Endpoints]; F2-Q2); cursor paging [DID · Conventions] | `features/email-agent/mocks/emails.fixtures.ts` · `emailsFixtures.list` |
| `id` | uuid, the inbound message | — | builds the F3 link | `data[].id` [DID · Mail and the agent, `intake.mail_message`] | `emailsFixtures.list` |
| `received_at` | RFC 3339, UTC | — | the Received cell, in the workspace zone | `data[].received_at` [DID · Mail and the agent] | as below |
| `sender` | `{ name, address }`; `name` may be null | — | From | `data[].sender` (`from_addr` [DID · Mail and the agent]; the name **inferred**) | as below |
| `subject` | text | — | Subject | `data[].subject` (the thread's [DID · Mail and the agent]; inferred per message) | as below |
| `email_type` | enum `kpi_report`, `analysis_request`, `complaint`, `alarm_notice`, `change_completed`, `management_request`, `unknown` (**inferred** names for the seven types [INV · F1]) | — | "Scheduled KPI report", "Analysis request", "Customer complaint", "Alarm or outage notice", "Change completed", "Management or regulator request", "Unknown"; an email held at the gate is never classified and shows as Unknown (inferred [0009 · C10; PLAN · What it handles]) | `data[].email_type` (`intake.mail_thread.email_type` [DID]; per message **inferred**) | as below |
| `confidence` | `{ word, pct }`, or null with `reason` `not_yet`, `held_at_gate` | % | "High · 96%"; "—" with "Not classified yet" or "Not classified: held at the gate" | `data[].confidence` (**inferred**; the classifier's confidence [PLAN · Step by step]; the word from the API, cut-offs open [02 · I9]; F5-Q1) | as below |
| `attachment_count` | integer | files | "{count, plural, =0 {None} one {# file} other {# files}}" | `data[].attachment_count` (inferred; `intake.attachment` [04b]) | as below |
| `state` | enum `processing`, `sent`, `waiting`, `quarantined`, `failed`, `asked_sender`, `handed_over` | — | the Pill (below) | `data[].state` (**inferred**: computed by the API from the message and its run, as the table below maps them; F2-Q2) | as below |
| `state_detail` | `{ code, step, at, approver_label, waiting_since, waiting_for_you, released_by_name }`; `code` also `low_confidence`, `no_answer` and `loop_guard` (batch 5.7; M7 §3.2, P109, M6-Q6) | — | the detail line (section 8) | `data[].state_detail` (**inferred**) | as below |
| Next cursor | string or null | — | shows "Show more emails" | `next_cursor` [DID · Conventions] | `emailsFixtures.list` |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Session | capabilities; flags | — | the subject link or plain text | `/v1/me` | `meFixtures.twoWorkspaces`, `.engineerNoApprovals`, `.viewer`, `.careAgent`, `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

**The seven states** (**inferred**; 07 §17 item 4 leaves the mapping to this spec). The API computes `state` from the message's gate verdict and the run's state [0009 · C10; 07b · agent.agent_run], so the web never composes states [06 §1]:

| State | Pill | From the message and the run |
| --- | --- | --- |
| Processing | neutral, `hourglass` (proposed) | received or being gated; or the run classifying, extracting, planning, running tools, drafting, checking, releasing or sending; or waiting on jobs, as a KPI report waits for its analysis [07 §10] |
| Sent | success, `circle-check` | the run done with its reply delivered, on its own or after approval |
| Waiting | neutral, `clock` [05 §3.3] | the run waiting on an approval |
| Quarantined | warning, `shield-alert` (proposed) | held at the gate and not released; or classified Unknown, whose rule quarantines [07b · agent.release_rule] |
| Failed | critical, `circle-x` [05 §3.3] | the run failed or needs attention: a step or the delivery stopped after its attempts, or a limit was reached; nothing was sent [ARCH · Agent design, When things go wrong] |
| Asked the sender | outline, `mail-question` (proposed) | the run closed after classifying, with one clarifying question sent (M7) [PLAN · Step by step] |
| Handed to a person | outline, `user-round` (proposed) | the run closed with nothing sent: the type's rule hands it over, the level is Observe, the reply was rejected, or its approval expired (F2-Q1) |

**Fixtures.** `emailsFixtures.list` holds 60 emails from 18 Oct to 18 Nov 2026 for North region, on the shared fixed seed [06 §7], with these ten fixed rows for 18 Nov (all **proposed** except where a board is cited), the same that F1 counts and F3 opens:

| Received | From | Subject | Type, confidence | Files | State, detail |
| --- | --- | --- | --- | --- | --- |
| 08:37 | NOC shift lead | PSCell change success, North cluster, last 7 days | Analysis request · High · 94% | None | Processing · Running tools |
| 08:20 | RAN optimisation | DL throughput on NR_0415_1 since Monday | Analysis request · High · 90% | None | Failed · Delivery failed (08:31) |
| 08:15 | Change management | CR done: tilt change on 12 cells [PLAN · Worked examples] | Change completed · High · 95% | None | Handed to a person · Rule for this type |
| 08:06 | NOC fault management | Ring R-12 transport alarm, 23 cells [board e7-approvals--waiting-for-others] | Alarm or outage notice · High · 93% | None | Handed to a person; at V1, Waiting · NOC duty manager · 30 min |
| 07:50 | RAN optimisation | Can you check the north cluster? | Analysis request · Low · 41% | None | Asked the sender · 07:51 |
| 07:05 (1C, emails, as F8) | Care team | Fwd: Slow data every evening, Sector 7, Riverside | Customer complaint · High · 88% | None | Waiting · Care lead · 1 h [board e7-approvals--waiting-for-others] |
| 07:05 | Service Quality Desk | North region: service availability for week 46 [board f5-reply-review] | Management or regulator request · High · 96% | None | Handed to a person; at V1, Waiting · You · 40 min |
| 06:59 | NOC shift lead | NR_0412_2: why did PSCell change success drop? | Analysis request · High · 91% | None | Sent · 07:02 [board tables · Compact rows] |
| 06:12 | billing@unknown-sender.example | Account statement | Unknown · — | 1 file | Quarantined · Not on the allowlist [board navigation] |
| 06:12 | OSS report scheduler | Daily KPI report, North region (F6's thread) | Scheduled KPI report · High · 99% | 4 files | Sent · 06:41 [board tables · Compact rows] |

Sender addresses use `operator.example` for the operator's teams (`noc.shift@`, `ran.optimisation@`, `change.mgmt@`, `fm-alerts@`, `care.team@`, `prs-scheduler@`) and the board's `quality.desk@regulator.example`. `emailsFixtures.listV1` turns on `external_sends` and `p1_tickets`; `.listEmpty` holds none.

**Filters** (URL, nuqs, defaults left out of the address; the navigation entry's `query` lists them) [06 §3.2, §10]:

| Parameter | Values | Default | Control |
| --- | --- | --- | --- |
| `type` | the seven `email_type` values | none: "All types" | Select "Type" |
| `state` | the seven `state` values | none: "All states" | Select "State" |
| `day` | `YYYY-MM-DD`, received in the workspace zone | none: "Any day" | The Day control "Received on"; Next disabled on today, as drawn |

- An unknown value falls back to the default (inferred, as E7). Paging: 50 a page [DID · Conventions]; "Show more emails" appends through `loadMore` [06 §6.4].
- **Live updates** [06 §6.5]: the store follows `agent_run.updated`, resource `agent_run`, the run's ID, version null (batch 5.7; F2-Q4), `approval.requested`, `approval.decided` and `reset`. It refetches the pages loaded so far, keeping the rows on screen, a burst folded into one refetch; a new email appears at the top.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open an email | The subject; on phones the card's title | F3 for the email [06b · F3] | `agent_runs.read` | none | F3 opens | Without the capability the subject is plain text, its reason in a Tooltip from `required_roles` [06 §8]; A9 when the email no longer exists (404) |
| Filter by type | The Type Select | Sets `?type=` and loads the first page | `threads.read` | none | The table shows the matching emails; the count follows | The frame shows the error state |
| Filter by state | The State Select | Sets `?state=` | `threads.read` | none | as above | as above |
| Filter by day | The Day control: the day button opens the browser's own date input; Previous and Next step one day | Sets `?day=` | `threads.read` | none | as above | as above |
| Clear the filters | Tertiary sm at the toolbar's end while a filter is set; the filtered empty state | Removes `type`, `state` and `day` | `threads.read` | none | Every email shows | — |
| Show more emails | Small tertiary in the footer | Loads the next page | `threads.read` | none | Rows join at the foot; focus stays on the button | Alert toast "Couldn't load more emails" with "Retry"; the rows shown stay |
| Open data sources | The empty state's button | J7 [06b · J7] | `sources.read` | none | J7 opens | Disabled with its reason |
| Retry | "Retry" in the error state | Loads the first page again | `threads.read` | none | The table shows | The error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | emails loaded | Title "Emails". Line "Every email the workspace mailbox received". Toolbar "Emails", hint "Times in Asia/Riyadh · UTC+03:00". Labels "Type", "State", "Received on"; values "All types", "All states", "Any day" or the day as "18 Nov 2026". Options: the type words of section 6; "Processing", "Sent", "Waiting", "Quarantined", "Failed", "Asked the sender", "Handed to a person". Headers "Received" · "From" · "Subject" · "Type" · "Confidence" · "Files" · "State". Footer "{count, plural, one {Showing # email} other {Showing # emails}}" · "Show more emails" | default |
| State details | per row, in Mist after the Pill | Processing, the current step: "Received", "Gate checks", "Classifying", "Extracting fields", "Planning tools", "Running tools", "Waiting for the analysis", "Writing the reply", "Checking every number", "Applying the release rule", "Sending". Sent: the time, with the Tooltip "Sent on its own at {time}" or "Approved by {name} and sent at {time}". Waiting: "{approver} · {waiting time}", or "You · {waiting time}" for the person, as E7 words waiting times [E7 §6]. Quarantined: "Not on the allowlist", "Failed authentication", "File not allowed", "Infected file", "Too many emails" (the per-sender limit [ARCH · Security]), "Unknown type"; a release adds the Tooltip "Released by {name}". Failed: "Delivery failed", "{step} failed", "Limit reached", "Needs attention". Asked the sender: the time. Handed to a person: "Rule for this type", "Observe level", "Reply rejected", "Approval expired" (proposed) | default |
| Dashes | no confidence | "—", with the reason in a Tooltip and the cell's accessible name: "Not classified yet", "Not classified: held at the gate" [board tables · Cell rules] | default (06:12) |
| Waiting for approval | an email waits | The Waiting Pill and "who · since how long" on the row, never colour alone [INV · States] | default (the Riverside complaint, 07:05) |
| Loading | first load | The toolbar's controls render; ten skeleton rows, 32 high, in the columns' shape; `aria-busy="true"` on the frame [05 §11] | slow |
| Empty | no email ever arrived | In the frame, the Cards board's form: "No emails yet" · "Emails sent to the workspace mailbox appear here as they arrive." · small secondary "Open data sources" [02 · P12] | empty |
| Empty, filtered | the filters match nothing | "No emails match these filters" · "Try another type, state or day." · small secondary "Clear the filters" | empty, with a filter set |
| Error | the list fails | In the frame: critical icon, "Couldn't load the emails" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The header keeps working | error |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits until then | `problemFixtures.rateLimited` |
| No permission | no `threads.read`, or 403 | A8 in place [06 §3.3]. Without `agent_runs.read` the subjects are plain text with their reason | no permission |
| Not applicable | Partial data, Not enough data, Stale, Validation, Success, Offline | The list holds no KPI period: partial and stale return the default, and an email's own figures show on F3; no form; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- No overlay of its own. The frame's O1 to O4 and O14 [C1]; O11 stays open over F2 while an upload runs [INV · O11].
- O4's help (proposed): "Every email the workspace mailbox received, with its type and what happened to it. Open one to follow it from start to end."
- No email is sent from F2, and none links here [06b · Emails]. Each row is the record of what M6 or M7 answered, or of the M9 that a hold sent the admin [INV · M6, M7, M9].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4. At 1440 the table fits the 1124 inner width; at 1280 (984) it scrolls sideways in its frame, the header sticky |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. The fields wrap under the toolbar's title; the table keeps its minimum width and scrolls sideways in its frame |
| Tablet, 768 to 1023 | Menu sheet, padding 24; the fields on two lines; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The toolbar stacks: title and hint, then each field at full width. Rows become cards, as the Tables board draws them (padding 12 × 14, gap 6): the subject (600) with the state Pill at the end; "{sender} · {time}"; "{type} · {confidence}"; "{files} · {detail}" [board tables · On a phone]. "Show more emails" at full width |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12]; at 320 the cards reflow with no sideways page scroll.

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Select menus | Fade at `--dur-menu` | Instant |
| Rows and pills | New, refreshed or changed rows appear and swap without motion | The same |
| Buttons and links | Colour at `--dur-fast` | The same |
| Tooltips | Fade at `--dur-menu` | Instant |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Emails"; document title "Emails · CellScribe". The table has a visually hidden caption "Emails, newest first"; headers are `th scope="col"`. Each Pill's word carries its meaning without colour [MP 6.11].
- Each Select is named by its visible label, "Type" and "State" (Radix Select: a listbox with arrow keys, type-ahead and Escape). The Day control is `role="group"` named "Received on": "Previous day", "Choose a day, now {day or Any day}", "Next day".
- A dash's reason, a truncated value and a sender's address are in the cell's accessible name, not only in a Tooltip. The Received header's accessible name names the zone (P59's rule) [06 §12].
- Subject links read "{subject}, open the email run"; plain-text subjects expose their reason through `aria-describedby`.
- Keyboard order: the three fields, "Clear the filters", each row's subject, "Show more emails". `--focus-ring` on every control.
- Live region: one polite `role="status"`. After a filter change: "{count, plural, one {Showing # email} other {Showing # emails}}". When an email in view leaves Processing: "{subject}, {state}". Nothing on the first load.
- AA in Midnight and Daylight, including the small pills on the compact rows; the frame and cards turn solid under reduced transparency or solid surfaces [02 · P43].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each row shows the received time in the workspace zone, sender, subject, type, confidence as a word with its percentage, files and state, on one 32-high line | "F2 lists emails with sender, type, confidence, files and state" |
| 2 | Emails come newest first, 50 a page; "Show more emails" sends the cursor and appends | "F2 pages through emails with the cursor" |
| 3 | The filters write `type`, `state` and `day` to the URL, defaults left out; that address restores the view; an unknown value falls back | Playwright: "F2 keeps its filters in the URL" |
| 4 | F1's links land on the matching view: `?type=` with `?day=`, and `?state=waiting` or `failed` with `?day=` | Playwright: "F2 opens filtered from the overview" |
| 5 | Each of the seven states shows its Pill, icon and word, and its detail; a waiting row names who and since when | "F2 shows each email state with its detail" |
| 6 | An email held at the gate shows "Unknown" and a dash with "Not classified: held at the gate", never 0 | "F2 shows a dash with its reason for a missing confidence" |
| 7 | The subject opens F3, held emails included; without `agent_runs.read` it is plain text with its reason | Playwright: "F2 opens an email run" and "F2 explains a subject a role cannot open" |
| 8 | At release MVP no row waits for an external reply or a P1 ticket; `.listV1` shows both | "F2 shows V1 items only with their flags" |
| 9 | The empty, filtered empty, error and rate-limited states show their copy | "F2 shows its empty and error states" |
| 10 | A live event for an email in view refreshes its row without a reload and announces it leaving Processing once | "F2 refreshes rows on live events" |
| 11 | At 390 the rows are cards; the fields stack | Playwright: "F2 shows emails as cards on a phone" |
| 12 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "F2 passes accessibility checks in both themes" |

**Settled by ADR 0010 (20 Nov 2026):**

- **F2-Q2 · ADR 0010:** (a); a row per email, with its thread ID, cursor-paged; F2's states map to the message's and the run's states as the run's detail fields carry them (07 §17 item 4).

**For a later step:**

- **F2-Q4 · Contract, step 2.5:** the type and state enums of section 6, the detail codes, and the events that name an email when it arrives and when its run changes; F6-Q3 asks the same for a sent reply.
- **F2-Q5 · Step 2.2:** the icons for Processing, Quarantined, Asked the sender and Handed to a person. The confidence follows I9's word and percentage; F5-Q1 is settled with the percentage kept, so F2 keeps the word too.

**Settled in the group review (main thread, 20 Nov 2026):**

- **F2-Q1 · Outcomes with no state of their own:** the inventory's seven states hold; rejected, expired, Observe and needs-attention outcomes map onto them (section 6).
- **F2-Q3 · `?day=` on F2:** 06b's F2 row lists `?day=`.

**Built in batch 3.4** (26 Nov 2026):

- `emails-service` serves the list, one email and the summary; F1 and F3 reuse it. Filters and paging stay in the address.
- A held email's subject is masked in the list (P66, security F1).
- A link to a page the person cannot open stays a link, and the page shows A8 (P216).
