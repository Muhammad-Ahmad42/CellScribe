# M7 · Clarifying question

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan, [ARCH · heading] for the System Architecture and [DID · heading] for the Database and Interface Design. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); M7 uses its thread form (approved, P108), and this spec gives only what is specific to M7.

## 1. Identity

| | |
| --- | --- |
| ID and name | M7 · Clarifying question [INV · M7] |
| Trigger | Classifying ends with the leading type's confidence below the floor set in J10: 70 % by default, from 50 to 95 % in steps of 5 (approved, P79) [PLAN · Step by step 3; ARCH · Agent design, States: "clarifying when confidence is low"; INV · M7]. **Confirmed**. When the agent asks and when it hands the email to a person instead is section 3.2 (**proposed**) |
| Sender | The workspace's own mailbox, as M6, so the answer comes back into the same thread [M6 §1]. Fixture "North operations mailbox" <kpi-reports@mail.cellscribe.example> |
| Recipients | The sender only: never the approved list, never an address on the email's Cc line [PLAN · Step by step 8, Guardrails]. Only a person inside the company (M7-Q2) |
| Release | MVP, no flag [INV · M7]. The words for the four types that hand over in the MVP change when those types act in V1 (M7-Q8) |
| Label | confirmed [INV · M7]. The patterns, the rules of 3.2 and the deadline are **proposed** |
| Turned off in J2 | No. It answers a sender, so J2 does not list it [J2 §3]. J10 sets the floor, not an off switch [J10 §8] |

## 2. Reference

No email is drawn. The Product plan's reply format is for findings [PLAN · Reply format]; M7 carries none, so it keeps only the format's place in the thread ("Re: <original subject>") and takes the thread form of 05c §3 (approved, P108), as M6 does [M6 §2]. Its in-app side is F3's "Asked the sender" state and F2's state of the same name [F3 §8; F2 §6].

## 3. Purpose, trigger and links

Ask the sender one plain question when CellScribe can't tell what an email asks, so it acts on the right thing instead of guessing [PLAN · Step by step 3].

### 3.1 What sends it

The run stops after classifying, at the step F3 calls "Asked the sender" (`asking`) [F3 §8]. Delivery's `send` job sends M7 once, keyed by the inbound message ID, and the run closes; F2 then shows "Asked the sender · {time}" [07 §7, §10; F2 §6]. M7 is that email's one reply, so no M6 follows it [ARCH · Agent design]. The classification and the question are audited [07 §9].

**The words are fixed** (approved, M7-Q3, P109): a template filled with the type phrases of 3.3. It never quotes the email, never carries model text and never names the confidence, so nothing untrusted reaches the sender through it. F3 shows the confidence and the floor.

### 3.2 Ask, or hand over

| Case | What happens | Source |
| --- | --- | --- |
| The leading type is one of the six known types, below the floor; a person inside the company sent it; nobody has asked in this thread yet | M7 | [PLAN · Step by step 3; J10 §3] |
| The leading type is "Anything else" | Quarantine, with F7's reason "CellScribe couldn't tell what this email asks."; no M7 | [PLAN · What it handles; F3 §8] |
| A machine sent it (`Auto-Submitted` other than `no`) | Handed to a person | [ARCH · Email threats] (inferred) |
| The sender is outside the company | Handed to a person: nothing goes outside in the MVP, and from V1 an outside send waits for approval | [02 · N2, S4] (approved, M7-Q2, P109) |
| The email answers an earlier M7 and is still below the floor | Handed to a person: one question only | [PLAN · Step by step 3] (inferred) |
| The level is Observe | Logged; nothing is sent | [J10 §8] |
| No answer by the deadline | Handed to a person (M7-Q1) | approved, P109 |

Every hand-over notifies the workspace admins in O3, which opens F3 (approved, P70).

### 3.3 Patterns and type phrases

- **`one_type`**: the leading type stands alone below the floor. "Do you want CellScribe to {action}? {follow-up}"
- **`two_types`**: the second type is close behind (M7-Q4). "Do you want CellScribe to {action A}, or to {action B}? Reply with the one you need."

| Type [F2 §6] | {action} (exact copy) | {follow-up} |
| --- | --- | --- |
| Scheduled KPI report | "load the attached file as a KPI report and reply with the summary" | "If so, reply yes." |
| Analysis request | "check the cells you name and reply with what it finds" | "If so, reply with the cells or cluster, the days and the KPIs, for example "check NR_0412_2, last 7 days"." (the plan's own example, with a fixture cell [PLAN · What it handles]) |
| Customer complaint | "check the network for the customer complaint you forwarded" | "If so, reply yes." |
| Alarm or outage notice | "pass it to a person in {workspace} as an alarm or outage notice" | "If so, reply yes." |
| Change completed | "pass it to a person in {workspace} as a completed change" | "If so, reply yes." |
| Management or regulator request | "pass your request for figures to a person in {workspace}" | "If so, reply yes." |

The last three hand over in the MVP [02 · N2], so their phrases say so; the phrases follow what each type does in the release.

### 3.4 Links

M7 has one recipient, so the API can decide: when the sender is a member who may open F3, the line "See what CellScribe did with your email: {url}" opens F3 [06b · M7]; otherwise no link (inferred). A signed-out member signs in first [06b · Emails].

## 4. Layout

**Headers** as M6 [M6 §4]: `From` the mailbox; `To` the sender; `Subject` "Re: {original subject}", never doubled; `In-Reply-To` and `References` from the inbound message [DID · Mail and the agent]; a new `Message-ID`; `Auto-Submitted: auto-replied`; no `Reply-To`. No hidden preheader: the preview is the first line.

**HTML part**, in order; the text part has the same words:
1. The opening paragraph: which email, and that nothing has happened yet.
2. The question paragraph (3.3).
3. How to answer, with the deadline when M7-Q1 (a) holds.
4. The link line, for a member only.
5. The line "Times in {zone} · UTC{offset}", the last line before the signature, since the email shows times (**proposed**: 05c puts it at the end of the data lines, and M7 has none).
6. The thread footer of 05c §3: after the `-- ` delimiter, "Sent by CellScribe for {workspace}." and "You get this because you sent the email it asks about." No preferences link.

No list, image or attachment.

## 5. Components

- Shared parts (05c §5, approved, P106, P108): `EmailShell` `thread`, `EmailFooter` `thread` and `ReplyBlocks`, here for paragraphs only. `EmailHeader`, `EmailButton`, `EmailNotice` and `FactTable` are not used.
- No new component.

## 6. Data

| Value | Type | Unit | Format | Module · table | Fixture (`packages/emails/fixtures/clarifying-question.fixtures.ts`) |
| --- | --- | --- | --- | --- | --- |
| From | `{ name, address }` | — | as M6 | intake · `intake.mailbox.address` [DID]; the name as M6-Q7 | "North operations mailbox", kpi-reports@mail.cellscribe.example |
| To | address | — | header only | intake · `intake.mail_message.from_addr` [DID] | ran.optimisation@operator.example [F2 §6] |
| Thread | `in_reply_to`, `references`, `message_id` | — | headers | intake · `mail_message.internet_message_id`, `mail_thread.thread_key` [DID] | faker on the fixed seed |
| Original subject | text | — | after "Re: " | intake · the message's subject [F2 §6] | "Can you check the north cluster?" |
| Received | RFC 3339, UTC | — | "18 Nov 2026 · 07:50", in the workspace zone, which the line "Times in Asia/Riyadh · UTC+03:00" names | intake · `mail_message.received_at` [DID]; the zone from `core.workspace` | 04:50 UTC |
| Pattern | enum `one_type`, `two_types` | — | 3.3 | agent · the classification (**inferred**; M7-Q4) | `one_type` |
| Types | `leading_type`, `second_type` or null, of F2's seven | — | the phrases of 3.3 | agent · the classification; `second_type` **inferred** (M7-Q4) | Analysis request; none |
| Confidence, floor | integers | % | not in the email; F3 shows "Low · 41%" and "below the 70%" | agent · the run; `agent.setting.confidence_floor` [07b · 1] | 41; 70 [F3 §6] |
| Deadline | RFC 3339 or null | — | "19 Nov 2026 · 07:51" | agent · the run (approved, M7-Q1, P109) | 04:51 UTC on 19 Nov |
| Link | URL or null | — | the link line | delivery, when the sender is a member with `agent_runs.read` (**inferred**) | null; `.memberSender` the F3 route |
| Workspace | name | — | the phrases and the footer | core · `core.workspace.name` | "North region" |
| Recorded | `kind` `question`, `sent_at`, `message_id` | — | not shown | delivery · `delivery.outbound`; F3's delivery `kind` `question` [F3 §6] | sent 04:51 UTC |

Fixtures on `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh):
- `.northCluster` (default): F2's 07:50 row, "Can you check the north cluster?" from RAN optimisation, Analysis request · Low · 41 %, asked at 07:51 [F2 §6; F3 `agentRunsFixtures.askedSender`]. RAN optimisation is a team address, not a member, so there is no link.
- `.memberSender`: the same email from Omer Farooq, a member, so the link shows (proposed).
- `.twoTypes`: "Week 46 figures" from RAN optimisation, one xlsx attachment, Scheduled KPI report against Management or regulator request (proposed).
- `.noDeadline`: as `.northCluster` under M7-Q1 (b).

## 7. Actions

| Link or action | Trigger | Result | Permission | Confirmation | Success | Failure |
| --- | --- | --- | --- | --- | --- | --- |
| See what CellScribe did | The link line, member only | F3 for the email, in the right workspace [06b · M7] | `agent_runs.read`; signed out, sign-in first | none | F3 shows "Asked the sender" | A8 after sign-in |
| Answer by email | The sender replies | A new inbound email in the same thread: the gate runs again, and a new run starts at classifying, given the thread's earlier email and the question asked [ARCH · Agent design, Memory] (M7-Q5). At or above the floor, the run goes on as that type, with the first email's fields and attachments, and M6 answers in the thread. Still below, a person takes it, with no second question. Its text is data, never an instruction [PLAN · Guardrails] | The gate | none | F2 lists the answer; M6 follows | Held at the gate: F7 and M9 |
| No answer | The deadline passes (M7-Q1 (a)) | The email is handed to a person; O3 tells the workspace admins (P70) | — | none | F2 "Handed to a person" | — |
| Auto-reply to M7 | An out-of-office or a bounce | Logged, never answered and never taken as the answer; the deadline still runs [ARCH · Email threats] | — | — | — | — |

## 8. States

**8.1 One type** (default, `.northCluster`, 18 Nov 2026 · 07:51):

```text
Subject: Re: Can you check the north cluster?

CellScribe isn't sure what you need from your email of 18 Nov 2026 · 07:50, so it has done nothing with it yet.

Do you want CellScribe to check the cells you name and reply with what it finds? If so, reply with the cells or cluster, the days and the KPIs, for example "check NR_0412_2, last 7 days".

Reply to this email to answer. If CellScribe still can't tell, or there's no answer by 19 Nov 2026 · 07:51, a person in North region picks it up.

Times in Asia/Riyadh · UTC+03:00

-- 
Sent by CellScribe for North region.
You get this because you sent the email it asks about.
```

**8.2 Two types** (`.twoTypes`). The question paragraph reads:

```text
Do you want CellScribe to load the attached file as a KPI report and reply with the summary, or to pass your request for figures to a person in North region? Reply with the one you need.
```

**8.3 A member sender** (`.memberSender`). After the third paragraph, before the times line:

```text
See what CellScribe did with your email: https://app.cellscribe.example/w/{workspaceId}/email-agent/emails/{emailId}
```

**8.4 No deadline** (`.noDeadline`, M7-Q1 (b)). The third paragraph reads "Reply to this email to answer. If CellScribe still can't tell, a person in North region picks it up." The times line stays, for the received time.

**8.5 When no question is sent.** Each case of 3.2 hands the email over and sends nothing. Proposed copy for the main thread to add to F2's details and to F3's hand-over banner (`{rule}`) [F2 §8; F3 §8]:

| Case | F2 detail | F3 banner's sentence |
| --- | --- | --- |
| Outside sender | "Outside sender" | "The sender is outside the company, so CellScribe didn't ask." |
| Machine sender | "Machine sender" | "A machine sent this email, so CellScribe didn't ask." |
| Asked once already | "Asked once already" | "CellScribe already asked once in this thread." |
| No answer | "No answer" | "The sender didn't answer CellScribe's question by {deadline}." |

The "Anything else" case is F7's quarantine; Observe is F3's "Logged at Observe" [F3 §8].

## 9. Overlays and emails

- **Instead of M6:** M7 is the email's one reply; M6 answers the answer [M6 §9].
- **After it:** an answer held at the gate sends M9 to the admin; a hand-over writes O3's `hand_over` item, "An email was handed to a person" · "{type} · {time}", for the workspace admins (P70) [O3 §6.1].
- **In-app:** no O3 item when a question is sent; F2 and F3 show "Asked the sender".

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
| Wide clients | The thread form of 05c §3: one column, at most 600, at the start of the reading pane |
| Narrow clients | The column takes the full width; the URL breaks anywhere |
| Dark-mode clients | No colour is set, so the client recolours it as a person's email; the hand check is 05c §6 and backlog B30 |
| Images blocked | Nothing changes: M7 has no image |

## 11. Motion

None.

## 12. Accessibility

- The accessibility rules of 05c apply, in the thread form; the layout table has `role="presentation"`.
- Short paragraphs, the question in its own; no heading, since the message is four lines long.
- The link, when present, follows its label, so its purpose is clear in context (WCAG 2.4.4).
- The contrast is the client's own. The plain-text part has the same words and the `-- ` delimiter.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | Each fixture renders its HTML and text parts with the same words, in section 8's order | "M7 renders each pattern with matching HTML and text parts" |
| 2 | Both patterns use the type phrases of 3.3, and no text from the inbound email appears beyond its subject | "M7 asks in fixed words" |
| 3 | M7 goes to the sender only, with the thread's headers and "Re: " once | "M7 asks the sender in the same thread" |
| 4 | No M7 for an outside sender, a machine sender, a second question in a thread, "Anything else" or Observe | API, Phase 5: "M7 hands over when it may not ask" |
| 5 | The link appears only for a member who may open F3 | "M7 links to the run for a member only" |
| 6 | The HTML is under 102 KB, and the test fails at 90 KB (05c §4); every link opens a 06b route with the workspace ID | "M7 stays small and carries only its link" |
| 7 | Each fixture appears in Mailpit with its headers and both parts, with no failure in Mailpit's own checks where the pinned version has them | Manual: "M7 previews in Mailpit" |
| 8 | An unanswered question hands over at the deadline and notifies the admins | API, Phase 5: "M7 hands over when nobody answers" |
| 9 | Times read "18 Nov 2026 · 07:50", with the line "Times in Asia/Riyadh · UTC+03:00" before the signature | "M7 writes its times as the frame does" |
| 10 | axe finds no serious or critical violation in the rendered HTML; the plain-text part reads in order | "M7 passes the email accessibility checks" [05c §6] |
| 11 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M7 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M7-Q1 · P109:** with no answer in 24 hours, the email is handed to a person, O3 tells the workspace admins (P70), and M7 names that time.
- **M7-Q2 · P109:** M7 is asked only of people inside the company; outside and machine senders are handed to a person.
- **M7-Q3 · P109:** the words are fixed: a template with type phrases, no model text, no quote of the email, no confidence figure.

**Settled by ADR 0010 (20 Nov 2026):**
- **M7-Q4 · ADR 0010:** the classifier returns a ranked list; code, not the model, sets `two_types` when the runner-up is within 15 points of the leading type and scores at least 30. The question is asked only then.
- **M7-Q5 · ADR 0010:** the answer is a new run with `parent_run_id`; the 24-hour deadline is a delayed `clarification_expiry` job, deduped. Not answered: how "asked once in this thread" is known; it stays open.
- **M7-Q6 · ADR 0010 (M6-Q8):** inside means the sender's domain is on J10's list; it fails to "outside".

**For a later step:**
- **M7-Q7 · Contract (step 2.5):** the pattern, the types and the deadline on the run; F2's and F3's new detail codes of 8.5, for the main thread to apply.
- **M7-Q8 · V1 phrases** for alarm, change and management emails once those types act.

**Built in batch 3.7** (27 Nov 2026): `emails/clarifying-question.tsx`, 4 fixtures, in the thread form with its own text part.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
