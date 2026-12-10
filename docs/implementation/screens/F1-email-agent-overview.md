# F1 · Email agent overview

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F1 · Email agent overview [INV · F1] |
| Route | `/w/[workspaceId]/email-agent`, route group `(app)`, inside the app frame (C1); rail area Email agent, which opens F1 for most people and F8 for someone who may open only complaints [06b · F1, Rail areas; C1 §4.1] |
| Release | MVP (no flag). In the MVP the agent works at Observe and Advise; Act with approval is V1 [INV · F; PLAN · Autonomy, step by step]. V1 rules and counts arrive only when their flags are on, as the API returns them [F4]: external replies (`external_sends`), P1 tickets (`p1_tickets`) [06b · Flags] |
| Label | inferred [INV · F1]. The summary read, the mailbox's state fields and the rule wording are **inferred** or **proposed**; section 6 marks each |
| Can see it | `threads.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. The mailbox rows also need `sources.read` (Readers), which covers "mailbox state (F1 …)" [07b · 4]. A care agent's rail item opens F8; at F1's address a care agent or a field engineer gets A8 [06 §3.3] |
| Can act on it | F1 only opens lists and settings. Each link needs the view capability of the page it opens (section 7) and is hidden without it, as D1's links are. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Dashboard · D1 Home" [patterns · D1], the model for dashboards:
- D1's plain page header; the Key KPIs section's form for the four outcome counts (a heading row, then cards on a grid of at least 220); the bottom row of a table card (`flex: 2 1 560px`) beside a side column (`flex: 1 1 300px`) [board d1-home];
- E7's side card, RuleRows over a compact info Banner, for the mailbox and the agent level [patterns · E7; board e7-approvals];
- the Dialogs and feedback board's mailbox banner, "Mailbox disconnected at 05:40. A workspace admin must reconnect it.", and its stale banner [board dialogs-and-feedback].

Screenshots: `reference/screenshots/d1-home--midnight.png`, `d1-home--daylight.png`, `e7-approvals--midnight.png`, `dialogs-and-feedback--midnight.png`.

## 3. Purpose, entry points and exits

Show what the email agent did today: the emails by type with the rule each type follows, how many went out on their own, wait for approval, were quarantined or failed, and the mailbox and the agent level, so a person can open the list behind any of them [INV · F1; INV · F, "every email agent screen shows what the agent may do on its own"].

- **Entry.** The rail's Email agent [C1 §4.1]; the crumb "Email agent" on F3 and F5, which opens the area's first entry [06 §3.2]; the address typed.
- **Exits.** F2 (the header, a type, the waiting and failed counts); F6 (sent on their own); F7 (quarantined); F4 and F8 (the pages card); J10 (the agent level) [06b · F1]; J7 (the mailbox). Besides the rail, F1 is the only page that opens F4, F6 and F8 [06b · F4, F6, F8].

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Widths at 1440 are worked out from D1's rules, which give the same boxes [D1 §4].

| Region | Rule [patterns · D1, E7; 05b §7.3] | At 1440 | Kit and utilities |
| --- | --- | --- | --- |
| Page header, plain | Title and Mist line (gap 2) at the start; primary "Open emails" at the end; aligned to the bottom; the row 50 high | 1124 × 50 at (278, 89) | `PageHeader` |
| Banner slot | Full width, between the header and the outcomes: a disconnected or paused mailbox; stale data | 1124 wide | `Banner` critical, warning; `StaleBanner` |
| Today's outcomes | A `section`: heading row 24 (title, then a Mist hint naming the zone), gap 12, a grid `minmax(min(220px, 100%), 1fr)`, gap 16 | four cards 269 wide, at least 110 high | `grid-fit` with `--container-kpi-grid`; heading `text-section-heading` |
| Outcome card | `article` Card, padding 16 × 18, a stack, gap 4: the label (`text-label` Mist; quarantined and failed carry their status icon in its colour before the word); the figure (`text-figure-lg`); the meta line (`text-meta` Mist); the link, tertiary sm, pinned to the foot | — | D1's KPI card: `py-4 px-card-compact-inline gap-1`; link `mt-auto -ms-3` |
| Bottom row | A flex row that wraps, gap 16, stretched | 1124 wide | `flex flex-wrap items-stretch gap-4` |
| Today by type | Card with no padding, `flex: 2 1 560px`, clipped. Head, padding 14 16 12 20: `text-card-heading` title, tertiary sm "Open emails" with a chevron at the end. A Table at least 620 wide in a frame that scrolls sideways; seven rows of 48 | 725 wide | `grow-2 basis-split-main min-w-0 p-0 overflow-hidden`; head `pt-card-head-start pe-4 pb-3 ps-card-inline`; `min-w-card-table` |
| Side column | `aside`, `flex: 1 1 300px`, a stack, gap 16: "Mailbox and agent", then "Email agent pages" | 383 wide | `grow basis-split-side min-w-0 flex flex-col gap-4` |
| Mailbox and agent | Card 18 × 20, gap 10: the title; RuleRows "Mailbox" (a small Pill at the end), "Address" (wraps anywhere), "Last email", "Agent level"; a compact info Banner; tertiary sm links at the foot, gap 8, wrapping | — | E7's side card: `py-card-block px-card-inline gap-card-tight`; `RuleRow`; `Banner` info `py-banner-compact px-3` |
| Email agent pages | Card 18 × 20, gap 10: the title; one RuleRow per page, the link (500, `primary-text`) at the start, its Mist line at the end | — | `RuleRow` |

Columns of Today by type: **Type** (the type word as a link to F2 for that type and day; plain text at 0; 500; padding 20 at the start) · **Emails** (`num`) · **What the agent does** (Mist, wraps). Rows are not click targets as a whole (inferred, as E1).

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader (plain), Card, Table, RuleRow (P14), Pill (success, warning, critical; sm), Button (primary; tertiary sm), Link, Banner (critical, warning, info compact), StaleBanner, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. No new component.
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `circle-check`, `circle-x`, `circle-pause`, `shield-alert`, `octagon-alert` (the critical banner), `clock` (the stale banner), `chevron-right`, and the compact banner's icon as E7 draws it.
- Code home: feature `email-agent` [06 §2.2]. `components/`: `outcomes-section.tsx`, `outcome-card.tsx`, `emails-by-type-card.tsx`, `mailbox-agent-card.tsx`, `agent-pages-card.tsx`, `overview-banners.tsx`. `services/email-summary-service.ts` and `mailboxes-service.ts`, each with `.mock.ts` and `.http.ts`; `store/email-summary-store.ts` and `mailboxes-store.ts` in the workspace's registry [06 §6.3]; `hooks/use-email-summary.ts`, `use-mailboxes.ts`. `lib/email-types.ts` holds the seven type words and their order, presentation only, shared with F2 and F3. Copy namespace `email-agent` [06 §12].
- J7 (feature `admin`) reads the same mailboxes. Where a service that two features call lives joins "Shared lists" (02b §1, with 06 Q20).

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Day | `YYYY-MM-DD`, cut in the workspace zone | — | "today" runs from 00:00 in the zone, as E7's Decided today (inferred) | the clock, sent as `?day=` | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 08:40 Asia/Riyadh) |
| Summary | `EmailSummary` | — | the page | `GET /v1/workspaces/{ws}/emails/summary?day=` (**inferred**: no source counts emails; F1-Q2) | `features/email-agent/mocks/email-summary.fixtures.ts` · `emailSummaryFixtures.referenceMorning` |
| Total | integer | emails | the header line; ICU plural | `total` | 10 |
| By type | seven of `{ email_type, count, rule_label }`; `email_type` as F2 §6 | emails | the table, in F2's type order; 0 is a real count and shows "0" | `by_type[]`; `rule_label` is display text from the API, from J10's release rule for the type [07b · agent.release_rule; E7-Q2 (a)] (**inferred**) | section 8's rows |
| Outcomes | `sent_on_its_own`, `waiting`, `quarantined`, `failed`: integers | emails | the four figures | `outcomes` (**inferred**; each counts the emails of the day in that F2 state, `sent_on_its_own` only those released by rule [F2 §6]) | 2, 1, 1, 1 |
| Oldest waiting | RFC 3339, or null | — | "Oldest since 07:40" | `oldest_waiting_since` (inferred) | 04:40 UTC |
| Agent level | enum `observe`, `advise`; `act_with_approval` (V1) | — | RuleRow and Banner | `autonomy` (**inferred**: composed by the API from `agent.setting` [07b · 1], as E7's rules read is) | advise; `.observe`; `.v1` |
| Anything received | boolean | — | the empty states | `has_any_email` (inferred) | true; `.noneEver` false |
| Stale mark | `{ last_arrival_at, usual_at }`, or null | — | the stale banner; the API decides, 26 hours by default [02 · N17] | `stale` [06 §6.4] | `.stale` (last file 17 Nov 06:12, usual time 06:00, as E1's) |
| Mailbox | `{ id, address, kind, state, state_since, last_received_at }`; `state` `connected`, `paused`, `disconnected` | — | the RuleRows; `kind` is `routing` in the MVP [04b · Values inside MVP tables] | `GET /v1/workspaces/{ws}/mailboxes` [DID · Endpoints]; `state`, `state_since`, `last_received_at` (**inferred**; F1-Q3) | `features/email-agent/mocks/mailboxes.fixtures.ts` · `mailboxesFixtures.connected` ("kpi-reports@mail.cellscribe.example", B3's; last email 05:37 UTC); `.disconnected` (since 02:40 UTC, the board's 05:40); `.paused` |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Session | capabilities; flags | — | links shown or hidden | `/v1/me` | `meFixtures.twoWorkspaces` (Manager), `.engineerNoApprovals`, `.viewer`, `.careAgent`, `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

- **The fixture day** is the ten emails F2 lists for 18 Nov (F2 §6): one scheduled KPI report, sent on its own at 06:41; one held at the gate at 06:12; four analysis requests (sent at 07:02, asked the sender at 07:51, failed at 08:31, processing since 08:37); the Riverside complaint, waiting for the care lead since 07:40 [board e7-approvals--waiting-for-others]; and an alarm notice, a change notice and the regulator desk's request, handed to a person. `emailSummaryFixtures.v1` turns on `external_sends` and `p1_tickets`: the regulator request then waits for a manager since 08:00, and the alarm notice's P1 ticket for the NOC duty manager since 08:10 [board e7-approvals; board f5-reply-review], so three wait.
- **Live updates** [06 §6.5]: the summary store follows events that name an email or its run (**inferred**: 07 §8 names none for mail; F2-Q4), `approval.requested`, `approval.decided` and `reset`, refetching in place with the data kept on screen and a burst folded into one refetch. The mailboxes store refetches on `reset` and when the page regains focus (inferred, as F6). After 00:00 in the zone the next refetch asks for the new day (inferred).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open emails | Header, primary | F2 with no filter [06b · F2] | `threads.read` | none | F2 opens | — |
| Open the day's emails | Today by type's head, tertiary sm | F2 with `?day=2026-11-18` | `threads.read` | none | F2 opens | — |
| Open a type | A type's word in the table | F2 with `?type=` and `?day=` (F2 §6) | `threads.read` | none | F2 opens, filtered | A count of 0 is plain text |
| Open sent replies | "Sent on their own" card | F6 with `?release=on_its_own&day=` [F6 §6] | `replies.read` | none | F6 opens | Hidden when not allowed |
| Open waiting emails | "Waiting for approval" card | F2 with `?state=waiting&day=` | `threads.read` | none | F2 opens | — |
| Open quarantine | "Quarantined" card | F7 [06b · F7] | `quarantine.read` | none | F7 opens | Hidden when not allowed |
| Open failed emails | "Failed" card | F2 with `?state=failed&day=` | `threads.read` | none | F2 opens | — |
| Open email agent settings | Mailbox and agent, tertiary sm | J10 [06b · F1, J10] | `agent_settings.read` | none | J10 opens | Hidden when not allowed |
| Open data sources | Mailbox and agent; the mailbox banners; the empty state | J7 [06b · J7] | `sources.read` | none | J7 opens | Hidden when not allowed; disabled with its reason in the empty state |
| Open a page | A link in Email agent pages | F2, F4, F6, F7 or F8 [06b · F] | `threads.read`, `jobs.read`, `replies.read`, `quarantine.read`, `complaints.read` | none | The page opens | The row is hidden when not allowed |
| Retry | A part's error state | Reloads that part only | as the part | none | The part fills | The error stays, with its reference |

A link that names a figure keeps the visible label first in its accessible name, such as "Open sent replies, 2 today" (section 12).

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | Both reads answer | Title "Email agent". Line "Wednesday 18 Nov 2026 · {count, plural, =0 {no email today} one {# email today} other {# emails today}}", here "· 10 emails today". Button "Open emails". Section "Today's outcomes", hint "Since 00:00 · times in Asia/Riyadh · UTC+03:00". Cards: "Sent on their own" "2" "Routine internal replies" "Open sent replies"; "Waiting for approval" "1" "Oldest since 07:40" "Open waiting emails"; "Quarantined" "1" "{count, plural, one {No tools ran on it} other {No tools ran on them}}" "Open quarantine"; "Failed" "1" "{count, plural, one {Nothing was sent for it} other {Nothing was sent for them}}" "Open failed emails". Table "Today by type" · "Open emails"; headers "Type" · "Emails" · "What the agent does"; rows (the rule wording **proposed**, from [PLAN · What it handles; 02 · N2]): "Scheduled KPI report" 1 "Replies on its own to the approved internal list"; "Analysis request" 4 "Replies on its own to the internal sender"; "Customer complaint" 1 "Drafts a reply; the care lead approves"; "Alarm or outage notice" 1 "Hands it to a person"; "Change completed" 1 "Hands it to a person"; "Management or regulator request" 1 "Hands it to a person"; "Unknown" 1 "Holds it in quarantine; the workspace admin decides". Side: "Mailbox and agent"; "Mailbox" with the success Pill "Connected" (`circle-check`); "Address" "kpi-reports@mail.cellscribe.example"; "Last email" "08:37"; "Agent level" "Advise"; Banner "The email agent is on **Advise**: routine internal replies go out on their own; the rest wait for the named approver." (approved, P69); links "Open email agent settings", "Open data sources". "Email agent pages": "Emails" · "Every email and its state"; "Processing queue" · "Jobs running and waiting"; "Sent replies" · "What went out, and who released it"; "Quarantine" · "Emails held at the gate"; "Complaints" · "Complaints for care agents" | default |
| Observe | the level is Observe | Every rule but Unknown's reads "Sorts and logs it; sends nothing"; Banner "The email agent is on **Observe**: it sorts and logs each email and sends no replies." [E7 §8] | `emailSummaryFixtures.observe` |
| V1 rules | `external_sends`, `p1_tickets` on | "Management or regulator request" "Drafts a reply; a manager approves"; "Alarm or outage notice" "Updates the ticket; a P1 waits for a named approver" (proposed); "Waiting for approval" "3". At Act with approval the Banner reads "The email agent is on **Act with approval**: it opens tickets and sends external replies once the named approver agrees." [E7 §8] | `.v1` |
| Waiting for approval | an email of the day waits | The card's figure and "Oldest since {time}"; who must approve shows on each of F2's rows [INV · States] | default |
| Mailbox disconnected | `state` `disconnected` | Critical Banner (`octagon-alert`, `role="alert"`): "**Mailbox disconnected at 05:40.** A workspace admin must reconnect it." with tertiary sm "Open data sources" [board dialogs-and-feedback]. The RuleRow's critical Pill "Disconnected" (`circle-x`) | `mailboxesFixtures.disconnected` |
| Mailbox paused | `state` `paused` (J7's pause [INV · J7]) | Warning Banner: "**Mailbox paused at {time}.** A workspace admin can resume it in data sources." with "Open data sources"; the warning Pill "Paused" (`circle-pause`) (proposed, F1-Q3) | `.paused` |
| Stale | the summary's stale mark | StaleBanner: "**Stale data.** Last file 17 Nov 2026 · 06:12, usual time 06:00; the report will be late." with tertiary sm "Check data sources" [board dialogs-and-feedback; E1 §8]. The admin also gets M10 [INV · States] | `.stale`; the `stale` scenario |
| No email today | `total` 0, `has_any_email` true | Line "Wednesday 18 Nov 2026 · no email today". Figures "0", with "Routine internal replies", "Nothing waits", "None held today", "None failed today"; the seven rows show 0 as plain text | `.noneToday`; empty, for one feature |
| No email yet | `has_any_email` false | The figures as above. In the table card, the Cards board's form: "No emails yet" · "Emails sent to kpi-reports@mail.cellscribe.example appear here as they arrive." (without `sources.read`: "Emails sent to the workspace mailbox appear here as they arrive.") · small secondary "Open data sources" (disabled with its reason without `sources.read`) [02 · P12] | `.noneEver`; empty |
| Loading | first load | The title and the date show at once; the count is a 12-high Skeleton. Four outcome cards in skeleton (12, 32 and 12-high blocks); the table head and seven 48-high rows; four 38-high RuleRows and a 44-high block; five rows in the pages card; `aria-busy="true"` on each part [05 §11] | slow |
| Error, summary | the summary fails | The outcomes section holds `ErrorState`: "Couldn't load today's emails", the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", "Reference {traceId}", "Retry". Today by type is not rendered; the header line drops its count; the side column works | error, for the summary |
| Error, mailbox | the mailboxes read fails | In place of the first three RuleRows: "Couldn't load the mailbox", the same lines and "Retry"; the agent level stays | error, for the mailboxes |
| Rate limited | 429 | As the error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| No permission | no `threads.read`, or 403 on the summary | A8 in place [06 §3.3]. Without `sources.read` the three mailbox rows and the mailbox banners are not rendered; a link without its capability is hidden | no permission |
| Not applicable | Partial data, Not enough data, Validation, Success, Offline | F1 shows counts, not a KPI period, and holds no form; its only actions open pages; offline is the field app's [06 §9] | partial behaves as default |

## 9. Overlays and emails

- No overlay of its own. The frame's O1 to O4 and O14 [C1]; O11 stays open over F1 while an upload runs [INV · O11].
- O4's help (proposed): "What the email agent did today. Each figure and each type opens the emails behind it."
- No email is sent from F1, and none links here [06b · Emails]. The late daily report behind the stale state reaches the admin as M10 [INV · M10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4. At 1280 (984 inside): four outcome cards of 234; the table 632 and the side column 336, side by side (worked out from the rules, as D1) |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. At 1024 (912): three outcome cards to a row (293), the fourth under the first; the table 584 and the side column 312, side by side |
| Tablet, 768 to 1023 | Menu sheet, padding 24. At 768 (720): three outcome cards to a row (229); the table and the side column stacked at full width; the table scrolls sideways in its frame [05 §6.2]. Hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. "Open emails" full width under the line. One outcome card to a row. Today by type becomes a list of cards, as the Tables board draws them: the type (600) with its count at the end, then the rule in Mist [board tables · On a phone]. The side cards follow |

Every control keeps its drawn size and grows its hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390; at 320 nothing scrolls sideways outside the table's frame.

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving on F1 | The frame's fade with the 8 px rise at `--dur-panel` [C1] | Fade |
| Figures, rows, banners | a live refresh | Swap in place, without motion | The same |
| Links and buttons | hover, press | Colour at `--dur-fast` | The same |
| Tooltips | hover, focus | Fade at `--dur-menu` | Instant |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

Cards are not clickable as a whole, so they do not lift [02 · P42].

## 12. Accessibility

- `h1` "Email agent"; document title "Email agent · CellScribe". "Today's outcomes" is a `section` labelled by its `h2`; each outcome card is an `article` labelled by its label; Today by type and the side cards are `section`s labelled by their `h2`; the side column is an `aside`.
- Each figure reads as words with its card: "Sent on their own today, 2". Quarantined and failed carry an icon and a word, never colour alone [MP 6.11]. The mailbox state is a Pill with its icon and word.
- Link names keep the visible label first [WCAG 2.5.3]: "Open sent replies, 2 today", "Open waiting emails, 1 today", "Analysis request, 4 emails today".
- The table has a visually hidden caption "Emails today by type"; headers are `th scope="col"`; while it overflows, its frame is focusable, `role="region"`, named "Emails today by type" (D1-Q3). RuleRows are a description list.
- Times name the zone: the section's hint shows it, and "Last email" carries the Tooltip and accessible name "08:37, Asia/Riyadh time" [06 §12].
- Keyboard order: "Open emails"; the banner's link; the four cards' links; "Open emails" and the type links; the side cards' links. `--focus-ring` on every control.
- Live data changes are not announced; a mailbox that drops while the page is open shows the critical banner, announced once through `role="alert"`.
- AA in Midnight and Daylight; cards solid under reduced transparency or solid surfaces [02 · P43].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The header line names the day and the count; the hint names the zone; "today" runs from 00:00 in the workspace zone | "F1 counts today's emails in the workspace zone" |
| 2 | The four outcome cards show the summary's counts, a 0 as "0", with their meta lines and links | "F1 shows today's outcomes" |
| 3 | Today by type lists the seven types in order with their counts and rules; a type with emails opens F2 with `?type=` and `?day=`, a type at 0 is plain text | Playwright: "F1 opens the emails of a type" |
| 4 | "Sent on their own" opens F6 with `?release=on_its_own&day=`; "Waiting" and "Failed" open F2 with `?state=` and `?day=`; "Quarantined" opens F7 | Playwright: "F1 opens the list behind each outcome" |
| 5 | The mailbox rows show the address, the last email and the state; disconnected and paused show their banners | "F1 shows the mailbox state" |
| 6 | The agent level shows Observe, Advise or (V1) Act with approval with its banner, and "Open email agent settings" opens J10 | "F1 shows the agent level and links to its settings" |
| 7 | At release MVP no V1 rule shows; with `.v1` the regulator and alarm rows read their V1 rules and three wait | "F1 shows V1 rules only with their flags" |
| 8 | A link whose capability is missing is hidden; without `sources.read` the mailbox rows are not rendered; without `threads.read` A8 renders in place | "F1 shows only what the person may open" |
| 9 | A failed summary shows one error in the outcomes and hides the table; a failed mailbox read fails alone | "F1 keeps the page working when one read fails" |
| 10 | No email today shows zeros; no email ever shows the empty state with "Open data sources"; the stale banner shows with the stale mark | "F1 shows its empty and stale states" |
| 11 | A live event refreshes the counts without a reload | "F1 refreshes on live events" |
| 12 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the types are cards | Playwright: "F1 at the test widths" |
| 13 | No serious or critical axe violation in both themes, in default, empty and error | Playwright: "F1 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §2):**

- **F1-Q1 · P69:** F1 and E7 say: routine internal replies go out on their own; the rest wait for the named approver; E7's banner is corrected in backlog B3's reference set.

**Settled by ADR 0010 (20 Nov 2026):**

- **F1-Q2 · ADR 0010:** (a); `GET …/emails/summary?day=`, composed by the agent module, the day being the day in the workspace's zone.

**For a later step:**

- **F1-Q3 · Mailbox states** (J7 and J21 specs). F1 assumes `connected`, `paused` and `disconnected`, with `state_since` and `last_received_at`, on `GET /mailboxes`, and the paused copy; V1 mailboxes (Graph, Gmail, IMAP) add subscription renewals [ARCH · When things go wrong]. J7's spec settles them.
- **F1-Q4 · Step 2.2:** the icons of section 5. **Contract, step 2.5:** the summary fields, the event that names an email (F2-Q4), and the type and state enums of F2 §6.

**Built in batch 3.4** (26 Nov 2026):

- Reads the day's summary through F2's emails service and the mailboxes through `mailboxes-service`; each card fails alone.
- Both reads share the switcher source `emailAgent`, so one state applies at a time (P217).
