# M9 · Quarantine notice

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M9. Its own decisions are P113.

## 1. Identity

| | |
| --- | --- |
| ID and name | M9 · Quarantine notice [INV · M9] |
| Trigger | An inbound email is held in quarantine [INV · M9]: by the gate, in code before any model, or after sorting when no known type fits [F7 §3; PLAN · What it handles; 07 §12]. The holding step enqueues delivery's `notify` job in its own transaction, with IDs only [07 §7; 0009 · C9]; `notify` writes the O3 items and either sends a notice at once or leaves the hold for the next digest (section 3; M9-Q2, M9-Q4) (**inferred**). The `send` job delivers it [07 §12] |
| Sender | As 05c §4: From name "CellScribe" at the deployment's address, `notifications@mail.cellscribe.example` in the fixtures, no Reply-To, `Auto-Submitted: auto-generated` (approved, P106). Never sent as, for or in reply to the held email's sender (**inferred**) |
| Recipients | Every current workspace admin of the workspace whose J2 "Quarantine" email is on [INV · M9; J2 §6]. One message per admin, so no admin's address shows to another (**inferred**, 05c E-A2). Addresses come from memberships only, never from the held email: not its From, Reply-To, Return-Path or any other header, so the sender never learns of the hold [INV · M9: "never the sender"; F7 §9] (**inferred**). An organisation admin without a membership gets none, as F7 is closed to them [0009 · C4] |
| Release | MVP, no flag [INV · M9] |
| Label | inferred [INV · M9]. What it shows and the digest are approved (M9-Q1, M9-Q2, P113) |
| Turned off in J2 | Yes, per workspace: the "Quarantine" row, not locked, since P77 locks service alerts only [J2 §6]. With it off, the bell still lists every hold [O3 §3], and a held daily report still raises M10's late alert, which stays on (P77) |

## 2. Reference

No email is drawn. M9 uses the frame of 05c and J20's branding: `EmailHeader` `workspace`, the operator's name and logo (approved, P65, P84). Its words are F7's: the reason pills and sentences, the held-at lines and the two banners [F7 §8.1]; its subject is O3's title for a held email [O3 §6.1].

## 3. Purpose, trigger and links

Tell a workspace admin that an email was held, why and when, and take them to F7 to release it, allow its sender or delete it, without showing what the email says (P66) [INV · M9, F7].

**How often** (approved, M9-Q2, P113):
1. The first hold after a quiet hour sends a notice at once.
2. Holds in the hour after any M9 are gathered; when the hour ends, one digest lists those still held. With none still held, nothing is sent.
3. A digest starts the next hour, so while holds continue an admin gets at most one M9 an hour, 24 a day at most. A flood held by the sender or workspace limits [ARCH · Email threats] fills one digest, not hundreds of emails.
4. The rule runs per workspace, the same for every admin; J2's opt-out is per admin. The bell lists each hold at once (P96).

**Links**, each on the app's origin with the workspace ID [06b · Emails]:
- Notice: F7 with the email selected, `/w/{workspaceId}/email-agent/quarantine?email={emailId}` [06b · M9].
- Digest: F7's list, `/w/{workspaceId}/email-agent/quarantine` (**proposed**; 06b's M9 row gains it).
- Footer: J2 on this workspace, `/account/notification-preferences?workspace={workspaceId}` [J2 §1].
- A reader who is signed out signs in first and comes back [06b · Emails]. An email released or deleted meanwhile opens F7's "This email isn't held any more" or "Email not found" [F7 §8].

**What it shows of the held email** (approved, M9-Q1, P113; P66): the reasons, the time it arrived, the attachment count with how many are infected, and where it was held; the sender's address as plain text, labelled "From, not verified" when authentication failed. **Never:** the text, the subject, the display name, attachment names, or any link, image or header from it.

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M9: the digest's `h2` is in `text-section-heading`; the header is `EmailHeader` `workspace`, "Sample Telecom", with or without the logo [J20 §4; P65, P84].

**Notice**, in order:
1. Preheader, hidden.
2. Header.
3. Heading, `h1`: O3's title, or the infected title.
4. Paragraphs: what happened and that no tools have run; one sentence per reason, from F7 §8.1; that the text isn't shown.
5. Notice, only for failed authentication (`EmailNotice` `warning`) or an infected attachment (`EmailNotice` `critical`), with F7's banner words.
6. Facts. `FactTable`: From; Received; Why it's held, one line per reason; Attachments; Held. Then the line "Times in {zone} · UTC{offset}".
7. Button. `EmailButton` "Review the email", with the link fallback under it.
8. Footer, `EmailFooter` `standard`: the why line, "Workspace: {name}", the preferences line, "Replies to this email aren't read.", "Sent by CellScribe".

**Digest**, in order:
1. Preheader, hidden.
2. Header.
3. Heading, `h1`: how many more were held.
4. Paragraphs: since when, and that no tools have run; why it is a digest; the infected line, when any is infected.
5. `h2` "By reason" and a `FactTable`: reason, count, most first.
6. `h2` "Latest" and a `FactTable` (a `DigestList`, 05c §5): up to 10 rows, newest first, the time, then "{address} · {first reason}"; then "And {n} more in Quarantine." when there are more; then the line "Times in {zone} · UTC{offset}".
7. Button. `EmailButton` "Review held emails", with the link fallback under it.
8. Footer, as the notice's.

## 5. Components

- The shared parts of 05c §5 (approved, P106): `EmailShell` `standard`, `EmailHeader` `workspace`, `EmailButton`, `FactTable`, `DigestList`, `EmailFooter` `standard`, and `EmailNotice` with `warning` for failed authentication.
- `EmailNotice` `critical` (approved, P106; 05c §5) is for an infected attachment: the `critical-soft` fill, the lead "Infected attachment." in `critical`, the word always written, so colour carries nothing alone. It extends the Dialogs and feedback board's banners, as `warning` does.
- Templates: `packages/emails/emails/quarantine-notice.tsx` (`variant` `held` or `infected`) and `quarantine-digest.tsx`; how the API fills the variants is 05c E-A1. The reason words and sentences sit in `packages/emails/messages/en.json`, namespace `quarantine`, the same words as F7's (M9-Q6).

## 6. Data

Instants are UTC and shown in the workspace's zone, named by the "Times in" line. Counts are tabular.

| Field | Type | Unit | Format | Source (module · table) | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace | `{ id, name, time_zone }` | — | the name in the paragraphs, the subject's end and the footer; the ID in the links | core · `core.workspace` | "North region", Asia/Riyadh; `workspaceIds.northRegion`, the same ID as the web's fixtures |
| Branding | `{ display_name, logo }` | — | `BrandMark`; with no logo, the name alone | delivery · `delivery.branding`, else `core.workspace.operator_name` (P84) [07b · 1] | "Sample Telecom" with a 320 × 80 placeholder logo made in the fixture [J20 §6]; `.nameOnly` |
| Email ID | uuid | — | in the notice's link only | intake · `intake.mail_message.id` [DID · Mail and the agent] | F7's IDs for the rows below |
| Sender address | string, untrusted | — | plain text; control characters escaped as F7 escapes them (M9-Q8); the label "From, not verified" after failed authentication | intake · `intake.mail_message.from_addr` | "oss-scheduler@example.net" |
| Authentication | `passed`, `failed`, `not_checked` | — | picks the label and the warning | intake · `intake.mail_message.auth` [F7 §6] | `failed` on `.authenticationFailed` |
| Received | RFC 3339, UTC | — | "18 Nov 2026 · 06:05"; in digest rows "06:05"; the "Times in" line names the zone | intake · `intake.mail_message.received_at` | 03:05 UTC |
| Reasons | array of F7's codes | — | F7 §8.1's pill words, one line each; the sentences in the paragraphs | intake · the gate verdict on `intake.mail_message`, or the hold after sorting (M9-Q5) | `sender_not_allowed` |
| Held at | `gate`, `sorting` | — | "At the gate", "After sorting" | as F7's `held_at` (F7-Q5) | `gate` |
| Attachments | integer, and how many infected | files | "None", "1", "1 · 1 infected" | intake · `intake.attachment` with its scan result [04b] | 1, none infected |
| Recipients | `{ user_id, email }[]` | — | never shown | core · `core.membership` (workspace admin, current) and `core.app_user.email`; delivery · `delivery.notification_preference` (`quarantine_held`, email, on by default) [07b · 1; J2 §6] | Layla Haddad (`layla.haddad@example.com`) and Ali Example (`ali.example@example.com`, new and fake) |
| Last notice at | RFC 3339, UTC | — | "since the last notice at 06:05" | the digest job (M9-Q4) | 03:05 UTC |
| Held since it | integer | emails | ICU plural | intake · held messages received since the last notice and still held | 3 |
| By reason | `{ reason, count }[]` | emails | most first, then F7's order; counts end-aligned | the same | one each |
| Latest | up to 10 `{ received_at, from_addr, first_reason }` | — | newest first | the same | three rows |
| More | integer | emails | "And {n} more in Quarantine."; left out at 0 | the count less 10 | 0; `.flood` 36 |
| Infected | integer | emails | the infected line; left out at 0 | the same | 0; `.digestWithInfected` 1 |
| Links | absolute `https` URLs | — | the button, the link text, the footer | built by the API from the route patterns (06 Q11) | `https://app.cellscribe.example/w/{workspaceId}/email-agent/quarantine?email={emailId}` |

**Fixtures** (`packages/emails/fixtures/quarantine-notice.fixtures.ts` · `quarantineNoticeFixtures`, all fake, on 18 Nov 2026 against `clockFixtures.referenceMorning`, kept in step with F7's `quarantineFixtures.list`; the package keeps its own copies, since it imports nothing from `apps/web`; the subjects below only name F7's rows, and M9 never shows them) [F7 §6]:
- `.held` (default): "Daily KPI report, North region" from `oss-scheduler@example.net`, 06:05, sender not on the allowlist, 1 attachment, allowed, at the gate: the morning's first hold, so a notice at once.
- `.digest`, sent 07:05: 06:12 `billing@unknown-sender.example`, sender not on the allowlist; 06:40 `field.team@example.com`, attachment too large; 07:02 `planning@example.com`, attachment type not allowed.
- `.digestWithInfected`, sent 08:05: 07:30 `r.engineer@example.com`, infected; 07:48 `accounts@example.org`, authentication failed and sender not on the allowlist.
- `.infected`, `.authenticationFailed` and `.sorting` ("Lunch on Friday?", 08:22): those rows each sent as a notice, to preview the variants; on the morning's timeline they fall in digests.
- `.flood`: 17 Nov 2026, 14:05 to 15:05, 46 still held, 44 from `noc-alerts@example.com` over the sender limit and 2 over the workspace limit, on the fixed seed: 10 rows, then "And 36 more in Quarantine."
- `.nameOnly` (no logo); `.longValues` (a 254-character address, a 120-character name, four reasons, for the size check); `.contentMarkers` (a held email whose subject, display name, attachment names and text each hold a marker string, for test 5).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Review the email | The notice's button, or the link text under it | F7 with `?email=`, the email in its panel; signed out, sign-in first [06b · Emails] | `quarantine.read`; releasing, deleting and allowing as F7 gives them [F7 §1] | none | F7's panel with every check | F7's "This email isn't held any more" or "Email not found"; A8 without `quarantine.read` [F7 §8] |
| Review held emails | The digest's button, or the link text | F7's list | `quarantine.read` | none | F7's list, newest first | as above |
| Notification preferences | The footer link | J2 for this workspace [J2 §1] | signed in | none | J2 opens with "North region" chosen | — |

## 8. States

Each variant changes only the lines named; the rest stay as the notice at the gate.

| Variant | When | Exact copy |
| --- | --- | --- |
| Notice, at the gate | `.held` | Subject "An email was held in quarantine · North region". Preheader "Sender not on the allowlist · 06:05 · No tools have run on it." Heading "An email was held in quarantine". Paragraphs "An email sent to North region's mailbox failed a check, so CellScribe held it before any model read it. No tools have run on it." · "The sender isn't on the allowlist." · "Its text isn't shown here. Open it in Quarantine to see it masked, with every check." Facts "From" · "oss-scheduler@example.net"; "Received" · "18 Nov 2026 · 06:05"; "Why it's held" · "Sender not on the allowlist"; "Attachments" · "1"; "Held" · "At the gate". Zone line "Times in Asia/Riyadh · UTC+03:00". Button "Review the email", then "Or copy this link into your browser:" and the link. Footer "You get this because you're a workspace admin in North region." · "Workspace: North region" · "Choose which emails you get in Notification preferences." (the last two words the link) · "Replies to this email aren't read." · "Sent by CellScribe" |
| Notice, after sorting | `.sorting` | Preheader "No known email type · 08:22 · No tools have run on it." First paragraph "An email sent to North region's mailbox passed the gate, but CellScribe couldn't tell what kind of email it is, so it's held. No tools have run on it." No reason sentence, since the first paragraph says it. "Why it's held" · "No known email type"; "Attachments" · "None"; "Held" · "After sorting" |
| Notice, authentication failed | `.authenticationFailed` | The reason sentence "The sender isn't on the allowlist." The notice, `warning`: "**Authentication failed.** The sender may not be who they claim. Release it only after you've checked with them." [F7 §8.1]. Facts "From, not verified" · "accounts@example.org"; "Why it's held" · "Authentication failed" and "Sender not on the allowlist"; "Attachments" · "None" |
| Notice, infected | `.infected` | Subject "An email with an infected attachment was held · North region". Preheader "Infected attachment · 07:30 · CellScribe won't release it." Heading "An email with an infected attachment was held". No reason sentence. The notice, `critical`: "**Infected attachment.** CellScribe doesn't release an email with an infected attachment. Delete this email and ask the sender for a clean copy." (P66) [F7 §8]. Facts "Why it's held" · "Infected attachment"; "Attachments" · "1 · 1 infected" |
| Digest | `.digest` | Subject "{count, plural, one {1 more email was} other {# more emails were}} held in quarantine · North region", here "3 more emails were held in quarantine · North region". Preheader "Held between 06:05 and 07:05 · No tools have run on them." Heading "3 more emails were held in quarantine". Paragraphs "Since the last notice at 06:05, CellScribe held 3 more emails sent to North region's mailbox. No tools have run on them." · "Quarantine emails come at most once an hour, so this one gathers the rest. Their text isn't shown here." "By reason": "Sender not on the allowlist" · "1"; "Attachment too large" · "1"; "Attachment type not allowed" · "1". "Latest": "07:02" · "planning@example.com · Attachment type not allowed"; "06:40" · "field.team@example.com · Attachment too large"; "06:12" · "billing@unknown-sender.example · Sender not on the allowlist". Zone line "Times in Asia/Riyadh · UTC+03:00". Button "Review held emails", with "Or copy this link into your browser:" and the link. Footer as the notice |
| Digest with an infected email | `.digestWithInfected` | After the paragraphs: "{count, plural, one {1 of them has an infected attachment} other {# of them have an infected attachment}}. CellScribe won't release those." |
| Digest, many | `.flood` | "46 more emails were held in quarantine"; ten rows, then "And 36 more in Quarantine." |
| No logo | `.nameOnly` | The header shows "Sample Telecom" alone |
| No email | An admin's J2 "Quarantine" email is off; a digest's hour ends with nothing still held; the email is released or deleted before the notice is built (**inferred**) | Nothing is sent; the O3 items stay |

Every variant has `lang="en"` and the subject as the document title. "Once an hour" follows M9-Q2's answer.

**Plain-text part**, notice at the gate:

```
Sample Telecom

An email was held in quarantine

An email sent to North region's mailbox failed a check, so CellScribe held it before any model read it. No tools have run on it.

The sender isn't on the allowlist.

Its text isn't shown here. Open it in Quarantine to see it masked, with every check.

From: oss-scheduler@example.net
Received: 18 Nov 2026 · 06:05
Why it's held: Sender not on the allowlist
Attachments: 1
Held: At the gate
Times in Asia/Riyadh · UTC+03:00

Review the email
Or copy this link into your browser:
https://app.cellscribe.example/w/{workspaceId}/email-agent/quarantine?email={emailId}

You get this because you're a workspace admin in North region.
Workspace: North region
Choose which emails you get in Notification preferences: https://app.cellscribe.example/account/notification-preferences?workspace={workspaceId}
Replies to this email aren't read.
Sent by CellScribe
```

**Plain-text part**, digest, from the heading to the button (the header and footer as above):

```
3 more emails were held in quarantine

Since the last notice at 06:05, CellScribe held 3 more emails sent to North region's mailbox. No tools have run on them.

Quarantine emails come at most once an hour, so this one gathers the rest. Their text isn't shown here.

By reason
Sender not on the allowlist: 1
Attachment too large: 1
Attachment type not allowed: 1

Latest
07:02: planning@example.com · Attachment type not allowed
06:40: field.team@example.com · Attachment too large
06:12: billing@unknown-sender.example · Sender not on the allowlist
Times in Asia/Riyadh · UTC+03:00

Review held emails
Or copy this link into your browser:
https://app.cellscribe.example/w/{workspaceId}/email-agent/quarantine
```

A notice's text puts an `EmailNotice` after the paragraphs as its plain words, such as "Infected attachment. CellScribe doesn't release an email with an infected attachment. Delete this email and ask the sender for a clean copy."

**Headers:** `Auto-Submitted: auto-generated` (05c §4), so if an M9 ever reaches a workspace mailbox its gate never answers it and no loop starts [ARCH · Email threats]; no `In-Reply-To` or `References` that point at the held email (**inferred**); no open or click tracking.

## 9. Overlays and emails

- **O3:** each hold is its own `quarantine_held` item, "An email was held in quarantine" · "{reason} · {time}", for everyone with `quarantine.read`, whatever J2 says (P96) [O3 §6.1]. The digest changes email only.
- **M10:** a held daily report also raises the late-report alert after 30 minutes [INV · M10], which stays on for admins (P77).
- **Nothing to the sender:** no M6 and no M7 for a held email; F7's release, allow and delete send nothing [F7 §9].
- **Not M9:** a spike of holds raises a security alert for the CellScribe team [ARCH · Operations]; it is not an email to the workspace.

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
The frame of 05c §2 sets the widths, the padding (24, and 16 under 480), the stacking of the facts, the full-width button, the light-only look and the hand check (05c §6, backlog B30). What is specific to M9:

| Client | Behaviour |
| --- | --- |
| Wide clients, 600 and up | Counts end-aligned; the header's logo and name on one row |
| Narrow clients, under 480 | The header's name wraps under the logo; addresses and links wrap anywhere, so nothing scrolls sideways |
| Dark-mode clients | The logo stays visible (05c E-A3); each reason and warning is a word |
| Images blocked | Nothing is lost: the logo's empty alt keeps the name as the only label, each reason and warning is a word, and the button is HTML |
| Outlook on Windows | The logo's width and height set as attributes so it never scales up |

## 11. Motion

None. An email has no motion.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M9:
- One `h1`; in the digest, `h2` "By reason" and "Latest".
- Layout tables have `role="presentation"`; `FactTable` is a data table with row headers.
- The logo has `alt=""`, since the name is written beside it, as on G2 [G2 §12; J20 §12].
- Link text that makes sense alone: "Review the email", "Review held emails", "Notification preferences"; the link under each button is the full address.
- A reason or a warning is always a word, never a colour: `EmailNotice` writes its lead [05 §3.3].
- The notices' leads on their soft fills are checked with the kit's banners (05 §13).
- The plain-text part starts with the name the header shows, has no preheader, and holds the same words in the same order.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | Each variant renders section 8's copy exactly | "M9 renders each variant's copy" |
| 2 | The plain-text part holds every visible string of the HTML part, in order, and the same URLs | "M9 has a plain-text part with the same words" |
| 3 | With `.flood` and `.longValues` the HTML part stays under Gmail's 102 KB clip; the test fails at 90 KB (05c §4) | "M9 stays under the 102 KB clip" |
| 4 | The notice opens F7 with the workspace ID and `?email=`, the digest F7's list, the footer J2 with `?workspace=`; no other link, no `mailto:`, no remote image, no tracking | "M9 links only to Quarantine and Notification preferences" |
| 5 | With `.contentMarkers`, no marker from the subject, display name, attachment names or text appears in either part | "M9 never shows a held email's content" |
| 6 | The infected variant names the attachment as infected and says CellScribe won't release it; failed authentication shows "From, not verified" and F7's warning | "M9 names an infected attachment and a failed check" |
| 7 | Times read "18 Nov 2026 · 06:05", with one line "Times in Asia/Riyadh · UTC+03:00" after the facts | "M9 names the zone of its times" |
| 8 | Layout tables have `role="presentation"`, the facts are a data table with row headers, the logo's alt is empty, and axe finds no serious violation on the rendered HTML | Playwright: "M9 passes accessibility checks" |
| 9 | Recipients are the workspace's current admins with J2 on, one message each: Layla Haddad and Ali Example; not Muhammad Aziz, a Manager who sees F7; never an address from the held email | pytest in `apps/api`: "M9 goes to workspace admins only, never the sender" |
| 10 | The first hold after a quiet hour sends at once; holds in the next hour send one digest of those still held; an hour with none still held sends nothing; rows stop at 10 | pytest: "M9 sends at once, then one digest an hour" |
| 11 | `Auto-Submitted` is set, and no header points at the held email | pytest: "M9 headers never point at the held email" |
| 12 | Each fixture sends to Mailpit and shows its subject, preheader and both parts | Script: "M9 previews in Mailpit" |
| 13 | The template filled by the API with `.held`'s and `.digest`'s values matches the React render | API contract test, under 05c E-A1: "M9 filled template matches the render" |
| 14 | The copy check passes [MP 6.10] | the rule checks |
| 15 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M9 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M9-Q1 · P113:** the email shows the reasons, the time, the attachment count and the sender's address as plain text; never its display name, subject, text or file names.
- **M9-Q2 · P113:** the first hold goes at once, then at most one digest an hour of what is still held, ten rows at most.
- **M9-Q3 · P106 (section 5):** `EmailNotice` `critical` for an infected attachment, beside `warning`.

**For the architect, at the start of Phase 2 (02c §1):**
**Settled by ADR 0010 (20 Nov 2026):**
- **M9-Q4 · ADR 0010:** accepted as recommended: the holding step enqueues `notify`; a digest job with a dedupe key per workspace and hour.
- **M9-Q5 · ADR 0010 (F7-Q5):** a hold is its own record with a stage (`gate` or `sorting`) and a reason code, which M9 reads.

**For a later step:**
- **M9-Q6 · One list of reason words.** F7 and O3 read the web's `common` namespace (O3-Q8), which `packages/emails` cannot import. Recommendation: a check that both message files hold the same reason keys and words; the codes are fixed with the contract at step 2.5 (F7-Q7).
- **M9-Q7 · The bell during a flood:** every hold is its own O3 item (P96); grouping there is for O3.
- **M9-Q8 · Control characters:** an address's bidirectional and zero-width characters are escaped as F7's are (F7-Q7) before the API fills M9.
**Built in batch 3.7** (27 Nov 2026): `emails/quarantine-notice.tsx`, with the digest as a variant in the same file (P251). No held subject is shown, masked or not (M9-Q1, P113).

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`; the digest is a variant inside `emails/quarantine-notice.tsx`, not a separate file.
