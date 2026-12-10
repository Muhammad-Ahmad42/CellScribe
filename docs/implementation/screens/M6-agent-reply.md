# M6 · Agent reply

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan, [ARCH · heading] for the System Architecture and [DID · heading] for the Database and Interface Design. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); M6 uses its thread form (approved, P108), and this spec gives only what is specific to M6.

## 1. Identity

| | |
| --- | --- |
| ID and name | M6 · Agent reply [INV · M6] |
| Trigger | The agent run reaches sending [ARCH · Agent design, States]: at once when the release rule sends on its own (a routine internal reply), or when the decision job runs after the named approver approves (a held internal reply or a complaint reply; in V1 an external reply) [INV · M6; 02 · S4, N1, N2; 07 §10, §11]. **Confirmed** |
| Sender | The workspace's own mailbox, so the thread stays whole and any answer comes back to the agent (**inferred**). MVP: the hosted address through the transactional email service [PLAN · Technology choices, Outbound email; 07 §12], fixture "North operations mailbox" <kpi-reports@mail.cellscribe.example> [F5 §6; B3 §6]. V1: the client's mailbox, through its own mailbox API [PLAN · Technology choices]. The display name is **inferred** (M6-Q7); the provider is the user's choice (backlog B15) |
| Recipients | The sender and the approved internal list only, never an address found in the email's text or on its Cc line [PLAN · Step by step 8, Guardrails]. KPI report: J10's approved internal list ("Optimisation team"), and the sender unless a machine sent the email (M6-Q3) [J10 §6; F3 §8]. Analysis request: the internal sender [PLAN · What it handles]. Complaint reply: the person who forwarded the complaint ("Care desk") [F8 §6]. V1 external reply: the outside sender, with the internal list on Cc, as F5 shows [F5 §8] |
| Release | MVP, no flag: KPI report and analysis request replies, held or not, and complaint replies [02 · N2]. V1: external replies (`external_sends`), change verdicts (`changes`), P1 ticket follow-ups (`p1_tickets`). V2: replies that carry a change draft (`change_proposals`) [06b · Flags] |
| Label | confirmed [INV · M6; PLAN · Reply format]. The thread headers, the footer, the link rule and every fixture text are **inferred** or **proposed**, as marked |
| Turned off in J2 | No. It answers a sender, so J2 does not list it [J2 §3]. A workspace stops it only with J10's level (Observe) or its rules [J10 §8] |

## 2. Reference

No email is drawn. M6 follows the Product plan's reply format for KPI reports and analysis requests [PLAN · Reply format], and F5's draft card for drafted letters [board f5-reply-review]. O6 shows an external reply "exactly as it will arrive", footer included, so O6 and M6 render from one source [O6 §6].

**The thread form of 05c §3** (approved, M6-Q2, P108). A reply sits inside someone's conversation, so it reads like a person's email: no header, colours, notice styling or button. What is specific to M6:
- the body is the reply format's lines or the approved draft, with figures in text and their sources on the "Data used" line;
- after the `-- ` delimiter, the sign-off is the draft's own, then "Sent by CellScribe for {workspace}." and the why line, with no preferences link;
- an external reply (V1) carries only the approved text and its attachment: no link and no CellScribe line, since it speaks for the operator.

## 3. Purpose, trigger and links

Answer an email in its own thread with what CellScribe found, every figure checked, so the people who asked can act without opening anything [PLAN · Step by step 6 to 8].

**What sends it.** The `agent` job hands the run to sending; delivery's `send` job sends once, keyed by the inbound message ID, so a retry or a "Run again" never sends twice [07 §7, §10; F3-Q2]. One reply per inbound email [ARCH · Agent design]. A failed send retries with backoff; after the third try nothing more is sent and the draft stays in the app [ARCH · When things go wrong; F5 §8]. Each send writes a `delivery.outbound` row, which F6 lists and F3 and F5 show [04b · delivery.outbound; F6 §6].

**Links** (06b gives F3 "for a recipient who is a member"; M6-Q1 (approved, P108) sets one link chosen by type, since one threaded message goes to every recipient alike):

| Variant | Link line | Opens | Route |
| --- | --- | --- | --- |
| KPI report | "Analysis results: {url} \| Full report attached"; in V1 "Worklist: {url} \| Full report attached" [PLAN · Reply format] | E6 of the run in the MVP, since D2 is V1 [INV · decision 1]; D2 for the day in V1 | `/w/[workspaceId]/analyses/[runId]`; D2's in V1 |
| Analysis request | "Details in CellScribe: {url}" | F3 [06b · M6] | `/w/[workspaceId]/email-agent/emails/[emailId]` |
| Complaint reply | "Details in CellScribe: {url}" | F8 with the complaint selected, since care agents cannot open F3 [07b · 4] | `/w/[workspaceId]/email-agent/complaints?complaint=[complaintId]` |
| External reply (V1) | none | — | — |

A signed-out reader signs in first and comes back [06b · Emails]. Someone who may not open the page sees A8 after signing in.

## 4. Layout

**Headers** (inferred; M6-Q6): `From` the mailbox; `To` and `Cc` as section 1; `Subject` the draft's, "Re: " added once, never doubled; `In-Reply-To` the inbound `internet_message_id`; `References` the inbound's chain plus that ID [DID · Mail and the agent: `thread_key`]; a new `Message-ID`; `Auto-Submitted: auto-replied` [ARCH · Email threats; RFC 3834]; no `Reply-To`, so an answer comes back to the mailbox. No hidden preheader: clients show the first line.

**HTML part**, in order (the text part has the same words, section 8):
1. **Body.** For a format reply: the "Partial data" line first when the run is marked partial; an `h2` "Summary" (body size, 600) and its bulleted list; an `h2` over the ranked list, an ordered list. For a drafted letter: the draft's blocks in order, greeting, paragraphs, lists and sign-off [07b · agent.draft `body`].
2. **Chart** (analysis request, M6-Q4): one inline image after the findings, as wide as the column at most; its alt text gives the trend in words with its figures.
3. **Closing lines** (format replies), one paragraph each: "Data health", "Data used", "Not checked", the link line [PLAN · Reply format, Step by step 6].
4. **Signature block** (thread footer): a hairline, then "Sent by CellScribe for {workspace}." and the why line, in the body size. None on an external reply.
5. **Attachments**: the report's Excel for a KPI report [PLAN · What it handles]; the draft's own attachments for a drafted letter [F5 §6].

The top list holds the critical issues, at most 5; with none critical, the top 3 by impact (proposed). Figures follow 06 §12's formats in the workspace zone, with tabular numerals.

## 5. Components

- Shared parts (05c §5, approved, P106, P108): `EmailShell` `thread`, `EmailFooter` `thread` and `ReplyBlocks`, which renders a draft's typed blocks (heading, paragraph, bulleted list, ordered list) into the HTML and text parts with the same words, as escaped text, never as HTML from the model. `EmailHeader`, `EmailButton`, `EmailNotice` and `FactTable` are not used.
- **Proposed: `InlineChart`**. Purpose: one chart image sent inside the message (`cid:`), with alt text and a caption line. Variants: none. Approved with M6-Q4, P108.

## 6. Data

Every value is filled by the API at send time; nothing comes from the web. Text from the model arrives already number-checked and stripped of outside links [07 §10, prompt hygiene].

| Value | Type | Unit | Format | Module · table | Fixture (`packages/emails/fixtures/agent-reply.fixtures.ts`) |
| --- | --- | --- | --- | --- | --- |
| From | `{ name, address }` | — | display name, then address | intake · `intake.mailbox.address` [DID]; the name **inferred** (M6-Q7) | "North operations mailbox", kpi-reports@mail.cellscribe.example |
| To, Cc | `{ address, name }[]` | — | header only | delivery · `delivery.recipient_list_member` from the list IDs the draft holds; intake · `intake.mail_message.from_addr` for the sender [07b · 1; DID] | `.dailyReport`: the Optimisation team's four members [J11 §6] |
| Thread | `in_reply_to`, `references`, `message_id` | — | headers | intake · `mail_message.internet_message_id`, `mail_thread.thread_key` [DID] | values from faker on the fixed seed |
| Sent by a machine | boolean | — | decides whether the sender is a recipient (M6-Q3) | intake · the inbound `Auto-Submitted` header, read from the raw message (**inferred**: no column holds it) | `.dailyReport` true (OSS scheduler); others false |
| Subject | text | — | section 8 | agent · `agent.draft.subject` [07b · 1] | per variant |
| Body | blocks of segments | — | `ReplyBlocks` | agent · `agent.draft.body` (jsonb) [07b · 1] | per variant |
| Counts | `critical_cells`, `episodes` | cells; episodes | the subject's ICU plurals | analysis · the run's issue counts and `analysis.episode_group` [07b · 1] | 4; 2 [E6 §4.1] |
| Top issues | `{ cell, kpi, value, unit, impact_count, impact_unit, cause_family, confidence_pct, action_title, note_state }[]` | the KPI's unit; failed, users, drops | one line each, section 8.1 | analysis · issues [E6 §6]; ai · `ai.action.title` [07b · 1]; ai · `ai.note` state [02 · N1] | E6's four critical rows [board e6-analysis-results] |
| Data health | `reported`, `expected` cells; `missing` | cells | "956 of 956 cells reported" | normalisation · the load's health [G2 §6] | 956 of 956; `.dailyReportPartial` 717 of 956 |
| Partial | `files_loaded`, `files_expected`, `day` | files | "3 of 4 files loaded for 17 Nov" | the run's partial mark [ARCH · When things go wrong] | `.dailyReportPartial` |
| Data used, Not checked | text lists | — | joined with " · " | ai · the facts packet [07 §10] | "Daily KPI files, 17 Nov · each cell's normal"; "Busy hour: no hourly data in these files" [F3 §8] |
| Chart | PNG and its alt text, built by code from the facts | — | `InlineChart` | ai · the facts packet; the renderer is M6-Q4 | `.analysisRequest`: D4's 14 daily values [D4 §4.1] |
| Link | URL | — | the link line | delivery builds it from the route with the workspace ID [06b · Emails] | `https://app.cellscribe.example/w/{workspaceId}/…` (host **proposed**) |
| Attachments | `{ name, bytes, media_type }[]` | bytes | MIME parts | delivery · the report file [04 §4]; agent · the draft's attachments | `.dailyReport`: `reportsFixtures.files`' Excel; `.regulatorDesk`: "North_week46_availability.xlsx", 188,416 bytes [O6 §6] |
| Workspace, list | names | — | the footer | core · `core.workspace.name`; delivery · `delivery.recipient_list.name` | "North region"; "Optimisation team" |
| Why | enum `sender`, `list`, `sender_and_list` | — | the why line | delivery, from the recipients (inferred) | `.dailyReport` `list` |
| Recorded | `kind`, `release`, `approver`, `recipients`, `sent_at`, `attempts`, `message_id` | — | not shown | delivery · `delivery.outbound` [04b], read by F6, F5, F3; `reply.sent` (F6-Q3) | as each variant |

Fixtures reuse `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh): `.dailyReport` sent 06:41 [F3 §8]; `.analysisRequest` sent 07:02 to "NOC shift lead" [F2 §6]; `.complaintHarbourRoad` (F8's draft) and `.complaintHillPark` (sent 17 Nov · 16:06 after the care lead approved; text **proposed**, from F8's outage facts); `.dailyReportPartial`, `.dailyReportFallback`, `.reviewerFirst`; `.unsafeDraft` (a tag and an outside URL in the draft, for the escaping test); V1 `.regulatorDesk` (F5's `repliesFixtures.regulatorDesk`).

## 7. Actions

| Link or action | Trigger | Result | Permission | Confirmation | Success | Failure |
| --- | --- | --- | --- | --- | --- | --- |
| Analysis results, Details in CellScribe | The link line | Opens the page of section 3 in the right workspace | That page's view capability; signed out, sign-in first [06b · Emails] | none | The page opens | A8 after sign-in; A9 if the item is gone |
| Attachment | The client's own control | Opens the report's Excel | none: it is in the message | none | — | — |
| Reply by email | The reader answers | A new inbound email in the same thread: it passes the gate again (allowlist, SPF, DKIM, DMARC, attachments), and a new run starts at classifying, with the thread's earlier emails fetched by its key [ARCH · Agent design, Memory; 07 §12]. Its text is data, never an instruction [PLAN · Guardrails]. A sender off the allowlist is held, and the admin gets M9 | The gate | none | F2 lists it | Held: F7 and M9 |
| Auto-reply to M6 | An out-of-office or a bounce | Carries `Auto-Submitted` or is a delivery report: logged, never answered [ARCH · Email threats] | — | — | — | — |

M6 holds no button and no decision link; nothing in it changes data.

## 8. States

Every variant: the HTML part carries the same words in section 4's structure. No hidden preheader (proposed): the preview is the first line.

**8.1 KPI report, sent on its own** (default, `.dailyReport`, 18 Nov 2026 · 06:41). The lines follow the reply format; "ranked by users or attempts affected" follows N14 and E6, since "4,812 failed" counts attempts [02 · N14; E6 §4.1]. Notes not yet approved are marked "pending review" [02 · N1].

```text
Subject: Re: Daily KPI report, North region | 4 critical cells, 2 network-wide episodes

Summary
- NR_0412_2: PSCell change success fell to 51.5% against a normal of 74.5%, with 4,812 failed of 9,930 attempts. Likely cause: Transport (High · 82%).
- Network-wide: Transport drop · R-12 on 23 cells on 8 sites, open since 16 Nov; RRC setup dip · Central on 9 cells on 4 sites on 17 Nov.
- Since 16 Nov: RRC setup dip · Central is new; Transport drop · R-12 is still open.

Top issues, ranked by users or attempts affected
1. NR_0412_2 | PSCell change success 51.5% | 4,812 failed | Likely cause: Transport (82%) | Action: Check the X2 transport link shared by episode R-12 | Note pending review
2. NR_0415_1 | Downlink throughput 22 Mbps | 4,130 users | Likely cause: Transport (71%) | Action: Check the X2 transport link shared by episode R-12 | Note pending review
3. NR_0412_1 | PSCell change success 58.2% | 3,940 failed | Likely cause: Transport (79%) | Action: Check the X2 transport link shared by episode R-12
4. NR_0413_3 | SgNB addition success 88.4% | 2,615 failed | Likely cause: Transport (76%) | Action: Check the X2 transport link shared by episode R-12

Data health: 956 of 956 cells reported
Data used: Daily KPI files, 17 Nov · each cell's normal
Not checked: Busy hour: no hourly data in these files
Analysis results: https://app.cellscribe.example/w/{workspaceId}/analyses/{runId} | Full report attached

-- 
Sent by CellScribe for North region.
You get this because you're on the Optimisation team list.
```

Sources: figures, causes and episodes [board e6-analysis-results; E6 §4.2 MVP names]; the action [D4 §4.2]; data health [G2 §6]; Data used and Not checked [F3 §8]. The summary bullets are the note writer's text (proposed wording); the issue lines and closing lines are code's.

- **Subject rules** (proposed): `{n, plural, =0 {no critical cells} one {# critical cell} other {# critical cells}}, {m, plural, =0 {no network-wide episodes} one {# network-wide episode} other {# network-wide episodes}}`. With no missing cells the Data health line drops "; missing cells listed in the report".
- **Why lines:** "You get this because you sent the email it answers." · "You get this because you're on the {list} list." · "You get this because you sent the email it answers, or you're on the {list} list."

**8.2 KPI report or analysis request, held, then approved** (`.reviewerFirst`). The same words as 8.1 or 8.5; nothing says it was held or edited. F6 records "Approved and sent" or "Edited and sent", with the approver [F6 §8].

**8.3 Partial data** (`.dailyReportPartial`). As 8.1, with " | partial data" at the end of the subject, a first line before "Summary", "Partial data: 3 of 4 files loaded for 17 Nov.", and "Data health: 717 of 956 cells reported; missing cells listed in the report" [ARCH · When things go wrong; G2 §6]. Proposed.

**8.4 Fallback** (`.dailyReportFallback`), after two failed number checks [07 §10]. "Summary" holds the fixed sentence and the facts, one per line; the top list and closing lines stay:

```text
Summary
The written summary didn't pass the number check, so here are the facts as computed.
Critical cells: 4
Network-wide episodes: 2
NR_0412_2, PSCell change success: 51.5% (normal 74.5%)
```

The sentence is **proposed**: no source gives its words.

**8.5 Analysis request** (`.analysisRequest`, to NOC shift lead, 07:02). "Findings and a chart" [PLAN · What it handles]; text from D4's MVP note [D4 §4.2]:

```text
Subject: Re: NR_0412_2: why did PSCell change success drop?

Findings
- PSCell change success on NR_0412_2 fell to 51.5% on 17 Nov, well below its normal 74.5%: 4,812 failed of 9,930 attempts.
- X2 setup success fell to 90.2% on the same day.
- 22 other cells in episode R-12 show the same drop, so the shared transport link is the likely cause, not the radio.
Likely cause: Transport · X2 link degraded (High · 82%)
Action: Check the X2 transport link shared by episode R-12

Chart: PSCell change success on NR_0412_2, 4 to 17 Nov, against its normal of 71.8 to 77.2%. It stayed between 73.9% and 75.6% until 15 Nov, then fell to 63.8% on 16 Nov and 51.5% on 17 Nov.

Data used: Daily KPI file, 17 Nov · this cell's normal
Not checked: Busy hour: no hourly data in this file · alarms: no alarm log loaded · transport counters from the backhaul team
Details in CellScribe: https://app.cellscribe.example/w/{workspaceId}/email-agent/emails/{emailId}

-- 
Sent by CellScribe for North region.
You get this because you sent the email it answers.
```

In HTML the "Chart:" line is the image's alt text and its caption (M6-Q4). The cell's normal is named without its window, which N6 leaves open.

**8.6 Complaint reply** (`.complaintHarbourRoad`), after the named approver approves [02 · P40, P67]. The care agent's approved draft, word for word; names and numbers were masked at intake with no way back, so the reply cannot carry them [F8 §6.2]. A drafted letter carries no "Data used" or "Not checked" lines (proposed, as F5's board): they stay with the draft in F5 and F3.

```text
Subject: Re: Fwd: Complaint, slow mobile data

Hello,

We checked the network serving Harbour Road, Old Town for 15 to 17 Nov. Of the 2 cells serving the area, NR_0412_2 has been working below its normal level since Sunday, which can make mobile data slow. It is on today's report for our engineers.

We can't confirm the evening pattern yet, because we only have daily figures for these cells.

Kind regards,
North region network operations

Details in CellScribe: https://app.cellscribe.example/w/{workspaceId}/email-agent/complaints?complaint={complaintId}

-- 
Sent by CellScribe for North region.
You get this because you sent the email it answers.
```

The paragraph breaks are the draft's blocks [F8 §6]. `.complaintHillPark` follows the same form.

**8.7 External reply** (V1, `external_sends`; `.regulatorDesk`), after O6 confirms [O6 §7]. F5's draft word for word [F5 §8], with its attachment; no link, no signature block:

```text
Subject: Re: North region: service availability for week 46

Dear Service Quality Desk,

For week 46 (9 to 15 Nov), service availability in the North region was 99.31%, above the 99.0% target. The dropped-call rate was 0.62%.

3 cells were below the availability target during the week:
- NR_0174_1 at 97.8%: a power outage on 12 Nov, restored the same day
- NR_0233_2 at 98.4%: planned maintenance on 13 Nov
- NR_0390_3 at 98.9%: the cause is still being investigated

The cell-by-cell table is attached.

Kind regards,
North region network operations
```

**8.8 Later variants:** a change verdict (V1, `changes`) [PLAN · Worked examples], a P1 ticket follow-up (V1, `p1_tickets`) and a reply carrying a change draft (V2) are written when their release is planned (M6-Q9).

**8.9 When nothing is sent:** Observe level; a rejection or an expired approval (F2's "Handed to a person"); the gate held the email; the run failed or reached a limit; the type hands over [F2 §6; F3 §8]. A send that fails three times sends nothing more (M6-Q5).

## 9. Overlays and emails

- **Before it:** M8 asks the approver to decide a held reply [INV · M8]; O6 confirms an external one (V1). No M8 or M6 follows a rejection [O7 §9].
- **Instead of it:** M7, when the type is unclear; at most one of M6 and M7 answers an inbound email (inferred, one reply per inbound email).
- **After it:** a reply from a reader starts a new run; a hold sends M9 to the admin.
- **In-app:** no O3 item for a sent reply [O3 §6.1]; F6 lists it; F5 and F3 show its delivery.

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
| Wide clients | The thread form of 05c §3: one column, at most 600, at the start of the reading pane, like a typed reply |
| Narrow clients | Lines wrap; long cell names and URLs break anywhere; the chart scales to the width |
| Dark-mode clients | No colour is set, so a forced dark mode recolours the text as it does a person's email (proposed); the hand check is 05c §6 and backlog B30 |
| Images blocked | Only the chart is an image; its alt text carries every figure, and the "Chart:" line repeats them |
| Outlook on Windows | Lists keep inline margins |

## 11. Motion

None.

## 12. Accessibility

- The accessibility rules of 05c apply, in the thread form; the layout table has `role="presentation"`.
- "Summary", "Top issues…" and "Findings" are `h2` at body size; the lists are real `ul` and `ol`, so screen readers count the issues.
- The chart's alt text states the trend and its figures; nothing else is an image. Severity and states are words, never colour.
- Each link sits after its label ("Analysis results:"), so its purpose is clear in context (WCAG 2.4.4).
- Contrast is the client's own, as no colour is set. The plain-text part has the same words and the `-- ` delimiter, so clients fold the signature.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | Each fixture renders its HTML and text parts with the same words, in section 8's order | "M6 renders each variant with matching HTML and text parts" |
| 2 | The KPI reply's subject and lines follow the reply format, with ICU plurals and "pending review" | "M6 follows the reply format for the daily report" |
| 3 | `In-Reply-To`, `References`, `Auto-Submitted` and "Re: " are set once; no `Reply-To` | "M6 keeps the thread's headers" |
| 4 | Recipients are the sender and the approved list only; a machine sender is left out | "M6 sends to the sender and the approved list only" |
| 5 | The HTML of every fixture is under 102 KB; the test fails at 90 KB (05c §4) | "M6 stays under the 102 KB clipping size" |
| 6 | Every link opens a 06b route with the workspace ID; the external reply has none; no text from the draft becomes a link | "M6 carries only the allowed links" |
| 7 | Model text is escaped; `.unsafeDraft` (a tag and an outside URL) renders as plain text with the URL stripped | "M6 never renders HTML from the draft" |
| 8 | Each fixture appears in Mailpit with its headers, both parts and its attachment, and Mailpit's own HTML and link checks show no failure, where the pinned version has them | Manual: "M6 previews in Mailpit" |
| 9 | One inbound email gets one M6, whatever retries or reruns happen | API, Phase 5: "M6 is sent once per inbound email" |
| 10 | axe finds no serious or critical violation in the rendered HTML; the plain-text part reads in order | "M6 passes the email accessibility checks" [05c §6] |
| 11 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M6 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M6-Q1 · P108:** one link by email type: E6 for the daily reply (D2 in V1), F3 for an analysis request, F8 for a complaint reply, and none in an external reply. One threaded message can't carry a link per recipient, and care agents can't open F3.
- **M6-Q2 · P108 (section 2):** the thread form of 05c §3: no header, button or colours; the draft's own sign-off and one CellScribe line; nothing but the approved text on an external reply.
- **M6-Q3 · P108:** an inbound email marked as machine-sent (the OSS's daily file) gets its reply on the approved list only, never back to the sending address.
- **M6-Q4 · P108:** an analysis reply carries one chart image made by code from the facts, sent inside the message, with full alt text; the renderer is chosen at Phase 5 with its ADR.
- **M6-Q5 · P108:** a send that fails three times tells the reviewer through a new O3 kind, "A reply couldn't be sent" (O3-Q10), to the approver, or to the workspace admins for a reply sent on its own, opening F5 or F3.

**Settled by ADR 0010 (20 Nov 2026):**
- **M6-Q6 · ADR 0010:** a loop guard at intake: no automatic reply to `Auto-Submitted` other than `no`, bulk or list precedence, or an empty return path; at most 5 automatic replies per thread and sender in 24 hours; the API makes its own Message-ID. The headers of section 4 stand.
- **M6-Q7 · ADR 0010:** (a); a display name on `intake.mailbox`, at most 64 characters, with no control characters, quotes, angle brackets or address-like text.
- **M6-Q8 · ADR 0010:** (c); inside means the domain is on J10's list; internal lists hold inside addresses only; an empty list means outside. Rule 24: the email is assembled by the API from exported parts, with model output only as typed blocks; one `delivery.outbound` row per address.

**For a later step:**
- **M6-Q9 · V1 and V2 variants:** the change verdict, the P1 ticket follow-up, the external reply's Cc list (J10 names only the daily reply's), the reply with a change draft.
- **M6-Q10 · Data changed after sending:** whether a correction follows in the thread; no source says.
- **M6-Q11 · Contract (step 2.5):** the draft's blocks, `delivery.outbound`'s columns, `reply.sent`, the attachment size limit; O6 rendering from the same code as M6 (O6-Q1).

**Found in the sources and the plan:** see the group report; this spec's points are F3 §6's "1 network-wide episode" against E6's 2, the reply format's "users affected" against N14, the chart against the guardrails, 06b's per-member link, `Auto-Submitted` against the OSS scheduler, and the missing O3 kind.

**Built in batch 3.7** (27 Nov 2026): `emails/agent-reply.tsx`, 9 fixtures, in the thread form with its own text part, so the "-- " delimiter keeps its space. Draft blocks are escaped in both parts. P108's chart is kept as a `cid:` image with alt text and a caption.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
