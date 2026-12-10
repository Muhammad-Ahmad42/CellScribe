# M8 · Approval request

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M8. Its own decisions are P110.

## 1. Identity

| | |
| --- | --- |
| ID and name | M8 · Approval request [INV · M8] |
| Trigger | An item starts to wait in Approvals: its module writes the approval in the same transaction as the step that needs it, and delivery's `notify` job sends M8 [07 §7, §11 steps 1 and 2]. If the item still waits, one reminder follows: the escalation N19 makes a reminder of M8 [02 · N19; PLAN · Step by step 7]. **Inferred** [INV · M8] |
| Sender | CellScribe, never the workspace's agent mailbox, so a reply to M8 can never reach the agent (**proposed**): fixture "CellScribe" <notifications@mail.cellscribe.example>, on the hosted domain of B3's fixture. The provider and domain wait for backlog B15; V2 white-label adds a sender name and domain [07b · delivery.branding] |
| Recipients | Each person who may decide the item, one email per person per item [07 §11 step 2]: the people J10 names for its type [J10 §6; 07b · workflow.approver_assignment]; with nobody named, the people whose role decides it by default: reviewers and managers for notes, held replies and held reports, managers for complaint replies (P40) [J10 §8]; for a recipient-list change, every other workspace admin, never its author [J11 §3; P33]. Teams, pools and care agents are M8-Q4. Nobody whose J2 row is off, or whose membership has ended, gets one |
| Release | MVP, no flag: notes, held replies, complaint replies, held reports and recipient-list changes [07 §11; 02 · N12]. V1: external replies (`external_sends`), compliance packs (`compliance_packs`), P1 tickets (`p1_tickets`). V2: change drafts (`change_proposals`) [06b · Flags] |
| Label | inferred [INV · M8]. The digest, the reminder and the expiry are approved (M8-Q1, M8-Q2, P110) |
| Turned off in J2 | Yes: the row "Approvals waiting" · "When an item needs your approval" (approved, P77) [J2 §6]. Off stops M8 and its reminder for that workspace; the bell still lists the item [J2-Q4; O3 §3] |

## 2. Reference

No email is drawn. M8 uses the frame of 05c with its `workspace` header. Its content mirrors E7's item card, the type word, the title, why it waits and since when [board e7-approvals; E7 §4.2], so the email, E7 and O3 say the same thing.

## 3. Purpose, trigger and links

Tell the person who must approve that an item waits for them, why and since when, and take them to the page where they decide [INV · M8, E7].

**What sends it.** `approval.requested` [07 §8]; the `notify` job reads the same composed approval as E7, with the owning module's display text (E7-Q2), and writes O3's `approval_requested` item for the same people [O3 §6.1]. It waits for the digest window first (M8-Q1). The approval sweep sends the reminder and expires the item; an expiry sends no email [07 §11 step 7; backlog B18]. No email follows a decision.

**Links** [06b · M8]. M8 carries no `?from=`; each page's crumbs default to their own trail [F5 §1].

| Type | Button | Opens | Route |
| --- | --- | --- | --- |
| `note` | "Review the note" | D4, the note's issue | `/w/[workspaceId]/issues/[issueId]` |
| `reply`, `complaint_reply` | "Review the reply" | F5 | `/w/[workspaceId]/email-agent/replies/[replyId]` |
| `report` | "Review the report" | G2 | `/w/[workspaceId]/reports/[reportId]` |
| `recipient_list_change` | "Review the change" | J11 with the change open [J11 §1] | `/w/[workspaceId]/settings/recipient-lists?change=[changeId]` |
| `external_reply` (V1) | "Review the reply" | F5 | as `reply` |
| `compliance_pack` (V1) | "Review the pack" | G3 with the pack selected | `/w/[workspaceId]/compliance-packs?pack=[packId]` |
| `ticket` (V1) | "Review the ticket" | F3 | `/w/[workspaceId]/email-agent/emails/[emailId]` |
| `change_draft` (V2) | "Review the change draft" | D14 | `/w/[workspaceId]/change-proposals/[proposalId]` |
| A digest, or a type with no page | "Open approvals" | E7 | `/w/[workspaceId]/approvals` |

A signed-out reader signs in first and comes back [06b · Emails].

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M8:
1. **Header.** `EmailHeader` `workspace`, fixture "Sample Telecom" [J20; P84].
2. **Heading** that says the point, such as "A note waits for your approval".
3. **Paragraphs:** what the item is and what approving does; then "Approve or reject it in CellScribe. If someone else decides first, the link shows their decision."
4. **Facts** in `FactTable`, rows by type (section 8), then the line "Times in {zone} · UTC{offset}".
5. **Button** (`EmailButton`), labelled by type (section 3), then "Or copy this link into your browser:" and the full URL.
6. **Footer** (`EmailFooter` `standard`): "You get this because {reason}."; "Workspace: {name}"; "Choose which emails you get in Notification preferences." to J2 for this workspace (`?workspace=` [J2 §1]); "Replies to this email aren't read."; "Sent by CellScribe".

The why line: "you're named to approve {types} in {workspace}"; "your role approves {types} in {workspace}"; for a list change "you're a workspace admin in {workspace}" (proposed). Headers: `Auto-Submitted: auto-generated` [RFC 3834], so no agent answers it (proposed).

## 5. Components

- Shared parts (05c §5, approved, P106): `EmailShell` `standard`, `EmailHeader` `workspace`, `FactTable`, `EmailButton`, `EmailFooter` `standard` and `DigestList`.
- `DigestList`. Purpose: the waiting items of a digest, each with its type word and label (600), a Mist line with its detail and waiting time, and a text link to its page. Variants: none. Extends `FactTable`'s row rhythm.

## 6. Data

| Value | Type | Unit | Format | Module · table | Fixture (`packages/emails/fixtures/approval-request.fixtures.ts`) |
| --- | --- | --- | --- | --- | --- |
| Recipient | `{ user_id, name, address }` | — | `To` only; the recipient's own address is the one shown [0009 · C5] | core · `core.app_user`; workflow · `workflow.approver_assignment` and the role defaults [07b · 1] | per fixture below |
| Preference | boolean | — | sends or not | delivery · `delivery.notification_preference`, kind `approval_requested`, channel email [07b · 1; J2 §6] | on |
| Approval | `id`, `subject_type`, `requested_at`, `expires_at`, `status`, `reminded_at` | — | the button's page; "18 Nov 2026 · 06:40" | workflow · `workflow.approval` [07b · 2]; `reminded_at` **inferred** | per fixture |
| Display text | `title`, `label`, `why`, `detail`, `approver_label` | — | subject, heading line, facts | the owning module's text, as E7 reads it (**inferred**, E7-Q2): ai for notes, agent for replies, delivery for reports and lists | E7's items [E7 §8] |
| Severity | enum | — | the word, never colour alone | analysis · the note's issue | Critical |
| Impact | `impact_count`, `impact_unit`, `attempts` | failed; attempts | "4,812 failed of 9,930 attempts" [02 · N14] | analysis · the issue [D4 §4.1] | NR_0412_2 |
| Number check | `matched`, `total`, `held_back` | figures | "5 of 5 figures match"; "3 of 4 figures match · 1 figure held back" | ai · the note's check; agent · the draft's [07 §10] | per fixture |
| List change | `list_name`, `proposed_by_name`, `adds[] { name }`, `removes[] { name }`, `rename` | people | "1 · Hina Example"; a missing name "1 · no name given"; names, never addresses [0009 · C5] | delivery · `delivery.recipient_list_change`, names from `delivery.recipient_list_member` [07b · 1] | J11's RAN optimisation change [J11 §6] |
| Report | `title`, `list_name`, counts | issues | "31 · 4 critical · 11 major · 16 minor" | delivery · `delivery.report` [G2 §6] | `reportsFixtures.heldForApproval` |
| Branding | `display_name`, logo | — | `BrandMark` | delivery · `delivery.branding` [07b · 1]; how the logo travels is 05c E-A3 | "Sample Telecom" with the fixture logo; `.noLogo` |
| Workspace, zone | name; IANA zone | — | the footer; every time | core · `core.workspace` | "North region"; Asia/Riyadh |
| Link | URL | — | button and text | delivery, from the item's `target` and 06b's route, with the workspace ID [E7 §6] | `https://app.cellscribe.example/w/{workspaceId}/…` (host **proposed**) |
| Reason | enum `named`, `role_default`, `workspace_admin` | — | the why line | workflow (**inferred**) | per fixture |
| Digest items | the fields above per item, at most 20 | items | `DigestList`; beyond 20, "and {n} more in Approvals" (proposed) | as above | `.notesDigest` |

Fixtures, on `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh):
- `.noteNr04122` (default): to Muhammad Aziz (`meFixtures.twoWorkspaces`, Manager), for whom E7 shows it waiting; requested 06:40, sent 06:45 after the window [E7 §6].
- `.noteReminder`: the same, reminded at 08:40 under M8-Q2 (b).
- `.complaintRiverside`: to Ayesha Example, J10's complaint approver; requested 07:40; text and check as `repliesFixtures.complaintRiverside` [F5 §4.2; J10 §6].
- `.replyHeld`: the 06:59 analysis request under `agentSettingsFixtures.reviewerFirst`, to Omer Farooq, J10's approver for held replies; 07:01; 6 of 6 (proposed).
- `.reportHeld`: `reportsFixtures.heldForApproval`, to Muhammad Aziz, J10's report approver; 06:52 [G2 §8].
- `.listChange`: Ali Example's change to RAN optimisation at 08:12, to the workspace admin of `meFixtures.workspaceAdminOnly` [J11 §6].
- `.notesDigest`: the six notes E6 shows waiting at 06:40, to Omer Farooq, J10's approver for notes (proposed, under J10-Q5 (a)) [board e6-analysis-results].
- V1 `.externalRegulatorDesk` (08:00), `.packWeek46` (08:25), `.ticketRingR12` (08:10); V2 `.changeDraftNr02913` (08:20) [E7 §8].

## 7. Actions

| Link or action | Trigger | Result | Permission | Confirmation | Success | Failure |
| --- | --- | --- | --- | --- | --- | --- |
| Review | The button, or the URL under it | The item's page (section 3), in the right workspace | That page's view capability; signed out, sign-in first [06b · Emails] | none | The page, where the decision happens | A8 after sign-in; the page's not-found state, or A9 |
| Review one item | A `DigestList` link | That item's page | as above | none | as above | as above |
| Open approvals | The digest's button | E7, Waiting for you [E7 §3] | `approvals.read` | none | E7 opens | A8 |
| Notification preferences | The footer link | J2 for this workspace | signed in | none | J2 opens | — |
| Reply to M8 | The reader answers | Goes to an address that takes no mail and that the gate never reads (proposed); the paragraph says to decide in CellScribe | — | — | — | — |

No decision from the email (approved, M8-Q3, P110): approving needs the person signed in, the version they saw and its content hash [07 §11.4, 11.5; E7-Q5], and a link that approved on click could be fired by a mail scanner that opens links. A forwarded M8 grants nothing: its link still needs sign-in and the capability.

## 8. States

**8.1 A note** (default, `.noteNr04122`). Preheader "Notes on critical issues: the assigned reviewer approves · waiting since 06:40". The text part:

```text
Subject: A note on NR_0412_2 waits for your approval

Sample Telecom

A note waits for your approval

CellScribe wrote a note on NR_0412_2 and checked every figure in it against the source rows. Approved notes go into tomorrow's report and the cell's history.

Approve or reject it in CellScribe. If someone else decides first, the link shows their decision.

Issue: NR_0412_2 · PSCell change success fell to 51.5%
Severity: Critical
Impact: 4,812 failed of 9,930 attempts
Number check: 5 of 5 figures match
Why it waits: Notes on critical issues: the assigned reviewer approves
Waiting since: 18 Nov 2026 · 06:40
Expires: 19 Nov 2026 · 06:40
Times in Asia/Riyadh · UTC+03:00

Review the note
Or copy this link into your browser:
https://app.cellscribe.example/w/{workspaceId}/issues/{issueId}

You get this because your role approves notes in North region.
Workspace: North region
Choose which emails you get in Notification preferences: https://app.cellscribe.example/account/notification-preferences?workspace={workspaceId}
Replies to this email aren't read.
Sent by CellScribe
```

Sources: the title, check and rule [E7 §8; P58]; the impact [D4 §4.1]; the hint line [D4 §4.1, the note's hint]. "Expires" shows only when the approval has an expiry (M8-Q2).

**8.2 The other types.** The same parts; the subject, preheader ("{why} · waiting since {time}"), heading, paragraph, facts and button change:

Facts are "label: value" rows, separated here by semicolons.

| Type · fixture | Subject | Heading | Paragraph | Facts (label: fixture value) | Button |
| --- | --- | --- | --- | --- | --- |
| Reply · `.replyHeld` | "A reply to NOC shift lead waits for your approval" | "A reply waits for your approval" | "CellScribe drafted a reply and checked every figure in it. Nothing is sent until it is approved." | Email: NR_0412_2: why did PSCell change success drop?; From: NOC shift lead; Number check: 6 of 6 figures match; Why it waits: Analysis replies: a reviewer approves first [F5 §4.2]; Waiting since: 18 Nov 2026 · 07:01; Expires: 19 Nov 2026 · 07:01 | "Review the reply" |
| Complaint reply · `.complaintRiverside` | "A complaint reply for Sector 7, Riverside waits for your approval" | "A complaint reply waits for your approval" | "{care agent} sent a reply to a customer complaint for approval. Customer details are masked, and nothing is sent until it is approved." With nobody assigned (P67): "CellScribe drafted a reply to a customer complaint. Customer details are masked, and nothing is sent until it is approved." | Complaint: Sector 7, Riverside; Forwarded by: Care team [F2 §6]; Number check: as the fixture; Why it waits: Complaint replies: the care lead approves [E7 §8]; Waiting since: 18 Nov 2026 · 07:40; Expires: 21 Nov 2026 · 07:40 | "Review the reply" |
| Report · `.reportHeld` | "Daily KPI report · 17 Nov waits for your approval" | "A report waits for your approval" | "Nothing goes to the Optimisation team until it is approved." [G2 §8] | Report: Daily KPI report · 17 Nov; Sends to: Optimisation team; Issues in it: 31 · 4 critical · 11 major · 16 minor; Why it waits: Reports held for review: the assigned reviewer approves (proposed, G2's words); Waiting since: 18 Nov 2026 · 06:52; Expires: 19 Nov 2026 · 06:52 | "Review the report" |
| List change · `.listChange` | "A change to RAN optimisation waits for your approval" | "A recipient list change waits for your approval" | "Ali Example proposed a change to RAN optimisation. The list keeps sending to its current members until another workspace admin approves." [J11 §3] | List: RAN optimisation; Proposed by: Ali Example; Adds: 1 · Hina Example; Removes: 1 · Bilal Ahmed; Why it waits: Recipient list changes: another workspace admin approves [J10 §8]; Waiting since: 18 Nov 2026 · 08:12; Expires: 25 Nov 2026 · 08:12 | "Review the change" |
| External reply (V1) · `.externalRegulatorDesk` | "An external reply to the regulator desk waits for your approval" | "An external reply waits for your approval" | "It goes outside the company once you approve it and confirm what will be sent." [O6 §3] | Email: North region: service availability for week 46; To: quality.desk@regulator.example, outside your company; Attached: North_week46_availability.xlsx; Number check: 6 of 6 figures match; Why it waits: External replies: a manager approves; Waiting since: 18 Nov 2026 · 08:00 | "Review the reply" |
| Compliance pack (V1) · `.packWeek46` | "The compliance pack for week 46 waits for your approval" | "A compliance pack waits for your approval" | "Nothing leaves the company until a manager approves it." | Pack: Week 46 · availability and call drops for the regulator; Built: 12 tables · built 06:45; Why it waits: Compliance packs: a manager approves before release; Waiting since: 18 Nov 2026 · 08:25 | "Review the pack" |
| P1 ticket (V1) · `.ticketRingR12` | "A P1 ticket for ring R-12 transport waits for your approval" | "A P1 ticket waits for your approval" | "CellScribe drafted a P1 ticket. It is opened only once a named approver agrees." | Ticket: ring R-12 transport; Affects: 23 cells affected; Why it waits: P1 tickets: a named approver; Waiting since: 18 Nov 2026 · 08:10 | "Review the ticket" |
| Change draft (V2) · `.changeDraftNr02913` | "A change draft for NR_0291_3 load balancing waits for your approval" | "A change draft waits for your approval" | "Nothing is pushed to the network." [INV · D14] | Change: NR_0291_3 load balancing; From: From the capacity note; Why it waits: Network changes: the change board; Waiting since: 18 Nov 2026 · 08:20 | "Review the change draft" |

The V1 and V2 rows carry no "Expires" until their timers are set (M8-Q8). The type words follow E7's table [E7 §4.2].

**8.3 A digest** (`.notesDigest`, sent 06:45 under M8-Q1 (b)). Subject "{count, plural, one {# item waits} other {# items wait}} for your approval": "6 items wait for your approval". Preheader "6 notes · waiting since 06:40". Heading the same as the subject. Paragraph "Approve or reject each one in CellScribe. If someone else decides first, its link shows their decision." The `DigestList`, each item a line, a Mist line and its link "Review the note":
- "Note · NR_0412_2 · PSCell change" · "5 of 5 figures match · waiting since 06:40"
- "Note · NR_0388_1 · RRC setup" · "3 of 4 figures match · 1 figure held back · waiting since 06:40"
- "Note · NR_0415_1 · DL throughput" · "5 of 5 figures match · waiting since 06:40"
- "Note · NR_0291_3 · DL throughput" · "4 of 4 figures match · waiting since 06:40"
- "Note · NR_0416_2 · SgNB addition" · "6 of 6 figures match · waiting since 06:40"
- "Note · NR_0502_1 · Call setup" · "3 of 3 figures match · waiting since 06:40"

Then the line "Times in Asia/Riyadh · UTC+03:00", the button "Open approvals" with "Or copy this link into your browser:" and its URL, and the footer of 05c §3 item 8, its why line "You get this because you're named to approve notes in North region." Values from E6's notes table [board e6-analysis-results].

**8.4 A reminder** (`.noteReminder`, 08:40). Subject "Reminder: a note on NR_0412_2 waits for your approval". Preheader "Waiting 2 h · Notes on critical issues: the assigned reviewer approves". Heading "A note still waits for your approval". The paragraph starts "It has waited 2 hours." The rest as 8.1. A reminder goes once, to the people who got the first email and may still decide; never for an item decided, expired or withdrawn meanwhile. Waiting times use E7's formatter [E7 §6]. Reminders due together for one person join one digest.

**8.5 After the email: what the link shows**

| Case | What the person sees |
| --- | --- |
| Someone else decided | The page's decided form: D4 "Approved by {name} at {time}." or "Rejected by {name} at {time} · {reason}." [D4 §4.3]; F5 "**Approved by {name} and sent at {time}.**" [F5 §8]; G2 its decided line [G2 §8]; J11 "Rejected by {name} at {time}: {reason}. The list is unchanged." or the changed list [J11 §8]; E7 under Decided today; O3's item ends " · Decided" (P96) |
| Expired | F5 "**Nobody decided this reply before its approval expired.** Nothing was sent."; G2 "No one approved it before it expired. Nothing was sent."; J11 "This change expired on {date} before anyone decided. The list is unchanged." |
| Withdrawn (a list change, P80) | J11 "Change not found" · "It may have been withdrawn, or the link is wrong." |
| Edited since | The page shows the latest version; a decision needs that version's hash, so the person approves what they see [07 §11.5; E7-Q5] |
| Gone, or access lost | The page's not-found state or A9; A8, or the action disabled with its reason [06 §8] |

**8.6 Not sent:** the J2 row is off; the membership has ended; the person is a list change's author [P33]; nobody may decide, as a list change in a workspace with one admin, which J11 explains (P80). An author of any other item who may decide gets M8 (P33).

## 9. Overlays and emails

- **O3:** the `approval_requested` item, "A {type} waits for you" · "{label} · {time}", for the same people at the same moment, opening the same page; listed whatever J2 says (P96) [O3 §6.1].
- **After approval:** M6 for a reply of any kind; M4 for a held report (inferred) [E7 §9]; a note goes into the next report; a list change applies. **After rejection or expiry:** no email [O7 §9].
- **V1:** a chat card for approvals [PLAN · Step by step 7] (M8-Q7).

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
The frame of 05c §2 sets the widths, the padding (24, and 16 under 480), the stacking of the facts, the full-width button, the light-only look and the hand check (05c §6, backlog B30). What is specific to M8:

| Client | Behaviour |
| --- | --- |
| Narrow clients | URLs break anywhere; a digest's rows keep their three lines |
| Dark-mode clients | A logo with a transparent fill may lose contrast, and the name beside it carries the brand |
| Images blocked | Only the logo is an image; the operator's name follows it as text; the button is HTML, never an image |

## 11. Motion

None.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M8:
- Layout tables carry `role="presentation"`; the heading is the one `h1`. `FactTable` is a data table with each label as a row header (`th scope="row"`).
- The logo's `alt` is empty, since the name follows it as text.
- The button names the result ("Review the note"); the URL follows "Or copy this link into your browser:".
- Severity and checks are words, never colour alone.
- The plain-text part starts with the name the header shows, has no preheader, and has the same words, the facts as "Label: value" lines.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | Each type's fixture renders both parts with the same words, with the subject, preheader and facts of section 8 | "M8 renders each item type with matching HTML and text parts" |
| 2 | The button and URL open the page of section 3 with the workspace ID; the digest opens E7; no link decides anything | "M8 links to the item's own page" |
| 3 | One M8 per person per item; a list change's author gets none; J2 off sends none | API, Phase 5: "M8 reaches each approver once" |
| 4 | Items for one person inside the window join one digest; a lone item keeps the single form | API, Phase 5: "M8 gathers items into a digest" |
| 5 | A reminder goes once and only while the item waits | API, Phase 5: "M8 reminds once while the item waits" |
| 6 | Times show in the workspace zone with the hint line; no member's address shows but the recipient's own | "M8 names the zone and never shows a member's address" |
| 7 | Every fixture's HTML is under 102 KB; the test fails at 90 KB (05c §4) | "M8 stays under the 102 KB clipping size" |
| 8 | With images blocked the operator's name and the button still show | "M8 reads with images blocked" |
| 9 | Each fixture appears in Mailpit with both parts, and Mailpit's own HTML and link checks show no failure, where the pinned version has them | Manual: "M8 previews in Mailpit" |
| 10 | axe finds no serious or critical violation in the rendered HTML; the plain-text part reads in order | "M8 passes the email accessibility checks" [05c §6] |
| 11 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M8 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M8-Q1 · P110:** `notify` waits 5 minutes after an item and gathers everything requested for the same person meanwhile: one item keeps the single form, two or more make a digest whose button opens E7. In V1 a P1 ticket may skip the wait.
- **M8-Q2 · P110:** reminders and expiry by type. Notes, held replies and held reports remind after 2 hours and expire after 24, as the next daily run replaces them. Complaint replies remind after 4 hours, expire after 3 days and go back to the care agent, as a rejection does (P67). List changes remind after 24 hours and expire after 7 days. The reminder goes to the same people; nobody is added.
- **M8-Q3 · P110:** nothing is decided from the email; M8 only opens the item's page (reasons in section 7).

**For the architect, at the start of Phase 2 (02c §1):**
**Settled by ADR 0010 (20 Nov 2026):**
- **M8-Q4 · ADR 0010:** a pool (J10-Q5 (a)); with nobody named, M8 goes to the fallback approvers; approver groups (E7-Q3) and care agents' reads (E7-Q4) are settled.
- **M8-Q5 · ADR 0010:** `notify` enqueues the send 5 minutes on, deduped; the reminder lives in `approval_expiry`'s sweep.
- **M8-Q6 · ADR 0010 (E7-Q2):** one text source; display text from the owning module beside a code.

**For a later step:**
- **M8-Q7 · Chat (V1):** the approval card the plan names, with J2's chat column.
- **M8-Q8 · V1 and V2:** copy, timers and the digest rule for external replies, packs, P1 tickets and change drafts; quiet hours, which no source names.
- **M8-Q9 · Contract (step 2.5):** `expires_at` and `reminded_at`, the reason codes, the digest's shape.

**Built in batch 3.7** (27 Nov 2026): `emails/approval-request.tsx`: one item, a reminder and a digest of up to 20, for all nine item types.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
