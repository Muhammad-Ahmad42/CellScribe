# F7 · Quarantine

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F7 · Quarantine [INV · F7] |
| Route | `/w/[workspaceId]/email-agent/quarantine`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F7, Rail areas]. Query: `?email=<emailId>` selects one held email [06b · F7]; the ID is the message's, the same one F3's route takes (inferred) |
| Release | MVP (no flag) [06b · F7] |
| Label | confirmed [INV · F7]. No source endpoint covers quarantine actions [04 §9.3], so the endpoints and most fields are **inferred** and the detail's form is **proposed**; section 6 marks each |
| Can see it | `quarantine.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer [07b · 4]. A care agent or a field engineer gets A8. A held email's text shows masked, and only to those who may release (`quarantine.release`); everyone else sees the sender, the subject (masked the same way), the checks and the attachment names (approved, P66) |
| Can act on it | Release for processing: `quarantine.release` (WA) [07b · 4; INV · Roles]; refused for an email with an infected attachment, where the button is disabled with its reason (approved, P66). Delete after confirming: `quarantine.delete` (WA). Add the sender to the allowlist: `agent_settings.manage` (WA) [06b · F7; INV · J10]. Each email's `allowed_actions` decides per item: `release`, `delete`, `allow_sender` [F3]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. Two models:
- **The page** follows "List and queue · E7 Approvals" [patterns · E7]: the plain header, a list column of item cards, and a side column that holds the selected email in place of E7's "Who approves what" card. Cards suit held emails better than D7's table, since each one carries one to four failed checks.
- **The selected email** follows F5's incoming email card [patterns · F5; board f5-reply-review]: sender, time, subject, body and the gate-check pills, then F5's action row (primary, secondary, a spacer, danger-quiet). Passed checks are neutral pills with a check, as F5 draws them (F5 §2); failed checks are critical pills with the circle and cross, 05 §3.3's "Failed".
- From 1280 the detail sits beside the list; below 1280 it opens as a drawer [05 §6.2], the kit Drawer of the Dialogs and feedback board.
- Boards: `reference/extracted/boards/e7-approvals.html`, `f5-reply-review.html`, `dialogs-and-feedback.html`, `cards.html`. Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `e7-approvals--daylight.png`, `f5-reply-review--midnight.png`, `f5-reply-review--daylight.png`, `dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`, `cards--midnight.png`.

## 3. Purpose, entry points and exits

Show the emails held back before processing, with every check each one failed and what has not run on it, so a workspace admin can release it, add its sender to the allowlist, or delete it [INV · F7].

| Held by | Why | Source |
| --- | --- | --- |
| The gate, in code, before any model | The sender is not on the workspace allowlist · SPF, DKIM or DMARC failed · an attachment's type or size is not allowed · the virus scan found an infected file · an archive goes past the limits on depth, file count or ratio · a per-sender or per-workspace rate limit overflowed | [PLAN · Step by step 2; ARCH · Email threats; 07 §12] |
| Sorting, after the gate | The classifier found no known type: "anything else, or anything suspicious" is held, the admin is told, and no tools run | [PLAN · What it handles; 07 §10] |

- Mail reaches a workspace only after the edge worker forwards it and the hook finds the workspace by its mailbox address; mail for an unknown address reaches no workspace [0009 · C3, C17a]. A message blocked at the gate has no agent run [0009 · C10].
- **Entry points.** F1's quarantined count [INV · F1; 06b · F7]; M9, with `?email=` [06b · Emails]; O3's held-email items [INV · O3]; the Email agent rail item, for someone whose first email agent page is F7 [06b · Rail areas]; the address typed.
- **Exits.** "Open email agent settings" to J10 [06b · J10]; after a release, "Open the email run" to F3 [06b · F3].

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell].

1. **Page header**, plain, as E7: title and Mist line at the start; at the end the tertiary "Open email agent settings" with `chevron-right`, as F5's "Open the email run", shown with `agent_settings.read`. The row 50 high.
2. **Banner slot**: the view-only banner.
3. **Body**, a row that wraps, gap 20, aligned to the top [patterns · E7]:
   - **List column**, `grow-2 basis-detail-main min-w-0`, a stack, gap 12: a head row with the `h2` "Held emails · {total}" (600 16/24) and at its end the Mist 12/16 hint "Times in Asia/Riyadh · UTC+03:00", as F4 and F6 write it; the cards, newest first; a small tertiary "Show more held emails" while `next_cursor` holds.
   - **Detail**, an `aside`, `grow basis-detail-side min-w-0`: one side Card (`py-4 px-card-inline`, gap 14). Worked out: 709 and 395 at 1440; 616 and 348 at 1280.

**4.1 The held-email card**, E7's item card [E7 §4.2]: a Card that wraps, centred, gap 14 × 20, padding 16 × 18.
- IconTile 40 with `shield-alert` (proposed; mapped at step 2.2).
- Text block (`grow basis-approval-text min-w-0 gap-1`): up to two reason Pills (`sm`), then "+{n} more" in Mist; the subject at 600 14/20, a link that selects the email; the meta line, Mist 13/20, tabular: "{address} · {time} · {n} attachments".
- "Why it's held" (`grow-0 shrink basis-approval-why gap-stack-text text-secondary`): the label in `text-label` Mist, then the first reason's sentence (8.1).
- At the end, secondary small "Review", which selects too. The selected card takes the accent border (`border-card-accent`, D4's and F5's *screens* variant) and `aria-current="true"`.
- Release, add and delete live only in the detail, so the admin acts with every check in view (proposed).

**4.2 The detail**, in order:
1. Head: "Held email" (card title) and the small close IconButton (`x`), as the board's drawer draws it.
2. Sender, F5's head with the address first: the address at 600 14/20; under it in Mist, `Shown as "{display name}"` when there is one; the time at the end ("Today 06:05", Mist, tabular). No Avatar: initials from an untrusted name would look like a known person (proposed).
3. The subject, `h3` at 600 15/22; then the held-at line, Mist 13/20 (8.1).
4. Compact banners: authentication failed (warning), infected (critical).
5. "Checks": the gate-check Pills, wrapping at 6; under them, when authentication ran, a Mist mono line such as "SPF softfail · DKIM none · DMARC fail".
6. "Attachments", when there are any: one row each, the name (14/20), "XLSX · 9.8 MB" in Mist, tabular, and the verdict Pill at the end. Text only: no link, no preview, no download.
7. "Message": the text, masked, at 14/22 with its line breaks, then a Mist 12/16 line "Shown as plain text: links don't open and images don't load." Only people who may release see it; for the others the section holds the hidden line of 8.1 (approved, P66).
8. Actions, 14 below a hairline, gap 8, wrapping: primary "Release for processing", secondary "Add the sender to the allowlist", a spacer, danger-quiet "Delete".

With nothing selected the Card holds the panel's empty form (section 8). Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `Card` (accent, side padding), `IconTile`, `Pill` (neutral, critical, warning, outline; `sm`), `Banner` (warning, critical; compact), `Button` (primary, secondary, tertiary, danger-quiet; small), `IconButton` (small), `Drawer`, `Tooltip`, `Toast`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `ViewOnlyBanner`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. O13 has its own spec. No new kit component.
- Shared in the feature with F5 and F3 [F5 §5]: `incoming-email-card.tsx` and `gate-check-pills.tsx`, which gains the failed and not-checked forms; from the kit, `SafeEmailBody` (06 §16; text mode here, F7-Q6; P132).
- `lib/format` gains a byte-size formatter and a middle truncation that keeps a file's extension in view (proposed) [06 §12].
- Code home, feature `email-agent` [06 §2.2]: `components/quarantine-list.tsx`, `held-email-card.tsx`, `held-email-panel.tsx`, `held-email-attachments.tsx`, `held-email-actions.tsx`; `services/quarantine-service.ts` with `.mock.ts` and `.http.ts` (`list`, `get`, `release`, `remove`, `allowSender`); `store/quarantine-store.ts` in the workspace's registry [06 §6.3]; `hooks/use-quarantine.ts`, `use-held-email.ts`; `lib/hold-reasons.ts` (code to copy key, Pill and icon); `lib/quarantine-query.ts` (nuqs). Copy namespace `email-agent`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Held emails | page of held emails | — | cards newest first, 50 a page (proposed) | `GET /v1/workspaces/{ws}/quarantine?limit=50&cursor=` (**inferred**, F7-Q5); cursor paging [DID · Conventions] | `features/email-agent/mocks/quarantine.fixtures.ts` · `quarantineFixtures.list` (eight, below); `.long` (60, on the fixed seed [06 §7]); `.empty` |
| `total` | integer | emails | "Held emails · 8" | the same, `total` (**inferred**, F7-Q7) | 8 |
| `id` | uuid | — | `?email=`; F3's `[emailId]` | `data[].id`, `intake.mail_message.id` [DID · Mail and the agent] | every item |
| `from` | `{ address, display_name }`, untrusted | — | the address at 600; `Shown as "{name}"` in Mist; text only, never a `mailto:` link | `data[].from` (**inferred**; `from_addr` [DID · Mail and the agent]) | "oss-scheduler@example.net"; "accounts@example.org" shown as "Finance team" |
| `subject` | text or null, untrusted | — | one line, truncated with a tooltip [MP 7]; "(No subject)" when null | `data[].subject` (**inferred**), masked by the API with the same code intake uses (approved, P66) | below |
| `received_at` | RFC 3339, UTC | — | "Today 06:05", "Yesterday 21:40", else "16 Nov · 06:05", 24-hour, the zone in the hint, F5's formatter | `data[].received_at` [DID · Mail and the agent] | 03:05 UTC for the report (06:05 local) |
| `held_at` | enum `gate`, `sorting` | — | the held-at line (8.1) | `data[].held_at` (**inferred**, F7-Q5) | `sorting` for "Lunch on Friday?", `gate` for the rest |
| `reasons` | array of codes (8.1) | — | the card's Pills and sentence | `data[].reasons` (**inferred**, from the gate verdict [PLAN · Step by step 2; ARCH · Email threats]) | one each; two on the spoofed email |
| `attachment_count` | integer | files | "{n, plural, one {1 attachment} other {# attachments}}"; left out at 0 | `data[].attachment_count` (inferred) | as below |
| `checks` | `{ allowlist, authentication, attachments, rate_limit }`, each `passed`, `failed` or `not_checked`; `authentication.results { spf, dkim, dmarc }` as the check wrote them | — | the Pills of 8.1; the mono line | `GET /v1/workspaces/{ws}/quarantine/{emailId}` → `checks` (**inferred**; `auth jsonb`, `gate` [DID · Mail and the agent]) | `quarantineFixtures.detail` by ID |
| `attachments` | array `{ name, media_type, size_bytes, verdict, threat_name }`; `verdict` `allowed`, `type_not_allowed`, `too_large`, `infected`, `archive_limits`, `not_checked` | bytes | the name middle-truncated, extension kept; "XLSX · 9.8 MB" (decimal MB, one decimal, proposed); the verdict Pill; "Infected · {threat_name}" | → `attachments` (**inferred**; hash and scan result on `intake.attachment` [04b]) | "KPI_NR_18Nov.xlsx" 9.8 MB allowed; "week46_kpis.zip" infected, "Eicar-Test-Signature"; "cells.xlsm" type not allowed; "site_photos.zip" 74 MB too large; "history_2025.zip" over the archive limits |
| `body_text` | text or null | — | 4.2 item 7; masked phone numbers, IMSIs and names; null, for a reader who may not release, shows the hidden line (8.1) | → `body_text` (**inferred**, F7-Q6), sent only to those who may release (approved, P66) | short fake texts with "[name]" and "[phone number]" in the masked form (approved, P66) |
| `sender_allowed` | boolean | — | after "Add the sender", the line "On the allowlist since {time}" | → `sender_allowed` (**inferred**; `intake.sender_allowlist` [07b · 1]) | false; true after the mock write |
| `status`, `released_by`, `released_at` | enum `held`, `released`; `{ id, name }`; RFC 3339 | — | the not-held state; names only, never a member's email [0009 · C5] | → [07b · 2: `released_by`, `released_at`] | `.releasedElsewhere` ("Ali Example", `meFixtures.secondWorkspaceAdmin`, 08:31) |
| `allowed_actions` | array of `release`, `delete`, `allow_sender`, each with a reason when absent | — | `ActionButton`'s disabled form | → `allowed_actions` [F3]; reasons from `required_roles` or the API (approved, P66) [0009 · C13] | all three for the admin; no `release` on the infected email (approved, P66); no `allow_sender` where the sender is allowed |
| Session | zone, capabilities, flags | — | hint, gates | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` (acts), `.twoWorkspaces` (Manager: view only), `.viewer`, `.careAgent` (A8) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, and new `.quarantineAlreadyHandled` (409) |

`quarantineFixtures.list`, newest first, all fake and on 18 Nov against `clockFixtures.referenceMorning` (08:40 Asia/Riyadh): "Lunch on Friday?" from `r.engineer@example.com`, 08:22, held after sorting; "Alarm 4471: link down" from `noc-alerts@example.com`, 08:15, over the sender limit; "Payment details changed" from `accounts@example.org`, 07:48, authentication failed (SPF softfail, DKIM none, DMARC fail) and sender not on the allowlist; "Week 46 KPI export" from `r.engineer@example.com`, 07:30, infected; "Cell list for the new cluster" from `planning@example.com`, 07:02, type not allowed; "Site photos" from `field.team@example.com`, 06:40, too large; "Account statement" from `billing@unknown-sender.example`, 06:12, sender not on the allowlist (the row F2 lists as quarantined); "Daily KPI report, North region" from `oss-scheduler@example.net`, 06:05, sender not on the allowlist, its workbook allowed.

**6.1 Writes** (all **inferred**, F7-Q5)
- **Release:** `POST …/quarantine/{emailId}/release` with an `Idempotency-Key` made once per click [06 §6.4] → `202 Accepted` with a job link [DID · Conventions]. The API sets `released_by` and `released_at`, keeps the gate verdict as written [07b · 2], starts the run (an email held after sorting follows F7-Q4) and writes an audit event. F5 and F3 then read "Released from quarantine by {name}" (F5 §6).
- **Delete:** `DELETE …/quarantine/{emailId}` → 204. The raw message and its attachments leave storage; the audit event stays [ARCH · Audit trail].
- **Add the sender:** `POST …/quarantine/{emailId}/allow-sender` with an `Idempotency-Key` → 201 with the entry (`pattern`, `added_by`, `added_at` [07b · 1]), or 200 with the entry already there. The API adds the address the gate checked; the web sends no address. The change is audited, as every J10 change is [INV · J10].
- A write on an email no longer held answers 409 `/problems/quarantine-already-handled`; a deleted or unknown one 404.

**6.2 Untrusted content: shown, never run, logged** [MP 6.9; PLAN · Guardrails]
- **Shown:** the sender's address and display name, the subject, the time, the checks with their raw results, attachment names, types, sizes, verdicts and the scanner's name for a threat, the text, masked and only to those who may release (approved, P66), and who released it. Each untrusted string is React text inside `bdi`; bidirectional and zero-width control characters arrive escaped from the API (proposed), so a name with a right-to-left override (U+202E) before "fdp.exe" cannot pass for a PDF.
- **Never:** HTML rendering (F7-Q6); a remote image, font or style; an active link (links are text, with no `href`); opening, previewing or downloading an attachment; the raw source or headers beyond the checks. The page's content security policy blocks remote loads as a second layer [06 §16].
- **Logged:** each release, deletion and allowlist addition writes an audit event: actor, action, message ID, hold reasons; never the text. Nothing from a held email reaches the console, error reports or analytics: reports carry the trace ID and the route pattern, not the query [07 §15; 0009 · C16]. The document title never holds a subject or sender. Nothing goes to browser storage [ADR 0004].

**6.3 Mocks, live updates, scenarios.** A mock write changes the in-memory list: the card leaves, `total` falls, and the event of F7-Q7 is raised so F1's count follows [06 §7]. The store follows that event and `reset` (07 §8 names no quarantine event); a new held email joins the top. Scenarios: default `.list`; empty; error (503); slow; no permission (403). Partial and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Review | A card's subject, or "Review" | Sets `?email=`, pushing a history entry, so Back closes the panel (inferred); loads the detail | `quarantine.read` | none | The detail shows; the card is marked | The detail's error state |
| Close | The close button, Escape in the drawer, Back | Clears `?email=` | `quarantine.read` | none | Focus returns to the card's subject | — |
| Release for processing | Primary in the detail | 6.1; the email leaves the list and goes on to sorting, or to a person when held after sorting (F7-Q4) | `release` in `allowed_actions` (`quarantine.release`); never allowed for an email with an infected attachment (approved, P66) | none | Toast "Email released · {address}" with "Open the email run" (`agent_runs.read`) | Section 8 |
| Add the sender to the allowlist | Secondary in the detail, while `allow_sender` holds | 6.1. Later mail from the address still needs SPF, DKIM and DMARC [PLAN · Step by step 2]; this email stays held | `allow_sender` (`agent_settings.manage`) | none | Toast "Sender added to the allowlist · {address}" with "Release this email" when `release` holds; the line "On the allowlist since {time}" | Section 8 |
| Delete | Danger-quiet in the detail | O13 (section 9), then 6.1; the card leaves | `delete` (`quarantine.delete`) | O13 (F7-Q2) | Toast "Email deleted · {address}" | Section 8 |
| Show more held emails | Small tertiary under the cards | The next 50 join the end | `quarantine.read` | none | Focus stays | Alert toast "Couldn't load more held emails" with "Retry" |
| Open email agent settings | Tertiary in the header | Opens J10 | `agent_settings.read` | none | J10 opens | — |
| Retry | An error state's "Retry" | Loads that part again | as the part | none | The part fills | The error stays, with its reference |

- After a release or a deletion, the panel closes and focus moves to the next card's subject, else the previous one's, else the list's heading.
- A busy button shows its loading form and the panel's other actions are disabled, so one click sends one request. A disabled action stays focusable (`aria-disabled`) with its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the list loads | Title "Quarantine". Line "Emails held back before processing. No tools have run on them." Header link "Open email agent settings". Head "Held emails · 8", hint "Times in Asia/Riyadh · UTC+03:00". Card label "Why it's held". Button "Review". Footer "Show more held emails" | default |
| Panel, nothing selected | no `?email=` | In the Card: "Choose an email" · "Its checks, attachments and message show here." | default |
| Loading | first load | Three cards in skeleton (a 40 tile, a 24 pill, 20 and 12-high lines, a 32 button) and the panel's (a 20 line, a 16 line, four 24 pills, three 14 lines); `aria-busy="true"` on each | slow |
| Empty | nothing held | In the list: "No emails held" · "Emails that fail a check before processing wait here for a workspace admin." The panel is not shown | empty |
| Error | the list fails | ErrorState "Couldn't load held emails" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry" | error |
| Error, panel | the detail fails | In the panel: "Couldn't load this email" · the cause line and "Nothing was lost." · "Retry"; the list keeps working | error for one part |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Not held | `?email=` names a released email | In the panel: "This email isn't held any more" · "{name} released it at {time}." · "Open the email run" | `.releasedElsewhere` |
| Not found | `?email=` unknown or deleted (404) | In the panel: "Email not found" · "It may have been deleted, or the link is wrong." | `problemFixtures.notFound` |
| View only | none of the three action capabilities | ViewOnlyBanner: "**View only.** Ask your admin for a role that can release or delete held emails." Actions disabled with their reasons | `meFixtures.twoWorkspaces`, `.viewer` |
| No permission | no `quarantine.read`, or 403 on the list | A8 in place [06 §3.3] | no permission |
| Action not allowed | an action missing from `allowed_actions` | The button disabled with the API's reason, such as "Workspace admins release held emails" from `required_roles`; infected (approved, P66; Release only): "CellScribe doesn't release an email with an infected attachment."; already allowed: "The sender is on the allowlist." | `.detail` infected |
| Action failed | a write fails | Alert toast "Couldn't release the email. The request timed out." (or "delete the email", "add the sender") with "Retry", the same key. 403: "You don't have access to release held emails." and `/v1/me` refreshes. 429: "Too many requests. Try again in {seconds} seconds." | error, then an action |
| Already handled | 409 | Status toast "Already handled: someone released or deleted this email. The list is up to date."; the list and the panel reload | `problemFixtures.quarantineAlreadyHandled` |
| Text hidden | the person may not release (approved, P66) | In the "Message" section only: "Only people who can release held emails see the message." The subject shows masked | `meFixtures.twoWorkspaces`, `.viewer` |
| Success | a write is done | The toasts of section 7 | default, then an action |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Validation, Offline | F7 shows no KPI figures, no approval and no form; held emails carry their own times, not data age; offline is the field app's [06 §9] | partial and stale behave as default |

**8.1 Reasons and checks** (proposed copy; icons mapped at step 2.2)

| Code | Pill (critical, `circle-x`, unless named) | "Why it's held" sentence |
| --- | --- | --- |
| `sender_not_allowed` | "Sender not on the allowlist" | "The sender isn't on the allowlist." |
| `authentication_failed` | "Authentication failed" | "It failed sender authentication, so the sender may not be who they claim." |
| `type_not_allowed` · `too_large` | "Attachment type not allowed" · "Attachment too large" | "An attachment's type isn't allowed." · "An attachment is over the size limit." |
| `infected` | "Infected attachment" | "The virus scan found an infected attachment." |
| `archive_limits` | "Archive over the limits" | "An archive is nested too deep, holds too many files or unpacks too large." |
| `sender_limit` · `workspace_limit` | "Over the sender limit" · "Over the workspace limit" | "Too many emails came from this sender at once." · "Too many emails came for this workspace at once." |
| `unknown_type` | warning, `triangle-alert`: "No known email type" | "CellScribe couldn't tell what kind of email this is." |
| `scan_unavailable` | warning, `triangle-alert`: "Not scanned" | "The virus scan couldn't run on an attachment for a day." |

- Passed checks, neutral with `check` (F5's words): "Sender on the allowlist", "Sender authenticated", "No attachments" or "{n, plural, one {1 attachment checked} other {# attachments checked}}", "Within the limits". Not checked: outline with the dashed circle, "Authentication not checked", "Not scanned".
- Held-at line: gate, "Held at the gate, before any model read it. No tools have run on it."; sorting, "Held after sorting: it passed the gate, but CellScribe couldn't tell what kind of email it is. No tools have run on it."
- Banners: "**Authentication failed.** The sender may not be who they claim. Release it only after you've checked with them." (warning); "**Infected attachment.** Delete this email and ask the sender for a clean copy." (critical).
- Hidden text (approved, P66): "Only people who can release held emails see the message."

## 9. Overlays and emails

- **O13 Confirm destructive action** [INV · O13; 06b · O13]: "Delete" opens it, in its short form (F7-Q2), passed the title "Delete this email?", the body "The email from {address} and its attachments are removed from CellScribe. This can't be undone. The audit log keeps a record that you deleted it.", and the buttons "Keep the email" and "Delete email". On confirm the page sends the delete; on cancel, focus returns to "Delete".
- The frame's O1 to O4, and O14 at the root [C1]. O4's help (proposed): "Emails that fail a check before processing wait here. Nothing has run on them. A workspace admin can release one, add its sender to the allowlist, or delete it."
- **Emails.** M9 tells the workspace admin, never the sender, when an email is held, and links here with `?email=` [INV · M9; 06b · Emails]. F7 sends nothing: a release, an addition or a deletion sends no email, and nothing goes to the sender.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: list and detail side by side; the card's blocks wrap as E7's do |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. The list takes the main width; a selection opens the detail in the Drawer from the inline end (`w-drawer`, `glass`), with the scrim; the drawer scrolls on its own |
| Tablet, 768 to 1023 | Menu sheet, padding 24; as laptop; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. A card: the tile and the text on the first row, then "Why it's held", then "Review" at full width. The drawer takes the full width and height; its actions stack, each at full width, Delete last |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise [C1] | Fade |
| Detail beside the list | a selection | Content swaps at once | The same |
| Drawer | open and close, below 1280 | Slides from the inline end at `--dur-panel`, `ease-enter`, as P55 sets for sheets; the scrim fades with it | Fade |
| A handled email | leaves | Removed at once; the cards close up without motion | The same |
| Busy button, toasts, O13 | a write | Spinner icon; toasts slide in and out; O13 the dialog preset | Still icon; fade; fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- `h1` "Quarantine"; document title "Quarantine · CellScribe", never with a subject or sender. `h2` "Held emails"; the cards are a list of `article`s, each labelled by its subject; the selected one has `aria-current="true"`.
- Names keep the visible label first [WCAG 2.5.3]: the subject link "{subject}, from {address}"; "Review the email from {address}"; "Delete the email from {address}"; close "Close the email". Pills read as words, never colour alone [MP 6.11].
- From 1280 the detail is an `aside` named "Held email". Below, the Drawer is a `role="dialog"` with `aria-modal="true"`, named "Held email": focus moves to its heading, is trapped inside, Escape closes, and focus returns to the card's subject.
- The message is a region named "Message", never announced live. The mono line reads as words ("SPF softfail").
- Live region: one polite `role="status"`; a new held email is announced once: "{n, plural, one {1 new held email} other {# new held emails}}". Toasts use `role="status"`, failures `role="alert"`.
- Keyboard order: the header link, each card's subject then "Review", "Show more held emails", then the detail: close, the actions. `--focus-ring` on each; AA in both themes; surfaces solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The list shows each held email newest first with its reason Pills, address, time, attachment count and first reason's sentence | "F7 lists held emails with their reasons" |
| 2 | `?email=` opens that email from a shared link or M9; Back closes it | Playwright: "F7 opens a held email from its link" |
| 3 | The detail shows every check: passed as neutral with a check, failed as critical with a cross, not checked as outline | "F7 shows each gate check as icon and word" |
| 4 | The held-at line says "before any model read it" for a gate hold, and names sorting for an unknown type | "F7 says what has and has not run on a held email" |
| 5 | A held email with a script, an inline handler, a remote image, a link and an RTL override renders no element of its own: text only, no request leaves the page, the override shows escaped | Playwright: "F7 renders held mail as inert text" |
| 6 | An attachment row has no link, preview or download, and keeps its extension in view when truncated | "F7 never opens a held attachment" |
| 7 | Release sends one request with an `Idempotency-Key`; the card leaves, the toast offers the email run, focus moves to the next card | Playwright: "F7 releases a held email" |
| 8 | Add the sender sends no address; the toast offers "Release this email"; the email stays held | "F7 adds the sender to the allowlist" |
| 9 | Delete opens O13 and sends nothing until it confirms; cancel returns focus to Delete | Playwright: "F7 deletes a held email after confirming" |
| 10 | On the infected email Release is disabled, focusable, with its reason | "F7 refuses to release an infected email" |
| 11 | 409, 404, 403 and 429 on a write give the copy of section 8; the list reloads after 409 | "F7 handles a failed action" |
| 12 | Without the action capabilities the view-only banner shows and every action is disabled with its reason; without `quarantine.read`, A8 | "F7 shows view only and Access denied" |
| 13 | Empty, list error, panel error, not held and not found show their copy | "F7 shows its empty and error states" |
| 14 | No subject, sender or text appears in the document title, the URL, the console or an error report | "F7 keeps held content out of titles and reports" |
| 15 | 1440 and 1280 side by side; 1024 and 768 a drawer that traps focus; 390 full width | Playwright: "F7 at the test widths" |
| 16 | No serious or critical axe violation in both themes, with the panel and with the drawer open | Playwright: "F7 passes accessibility checks in both themes" |
| 17 | A held email's text shows masked to a person who may release, and as the hidden line to a reader who may not; the subject is masked for both | "F7 shows held text masked and only to those who may release" |

**Approved by the user on 20 Nov 2026 (02b §2):**
- **F7-Q1 · P66:** an email with an infected attachment is never released; a held email's text shows masked, only to those who may release it.

**For the architect (02b §2):**
- **F7-Q5 · The quarantine resource** (joins "Quarantine and complaints": how a held-after-sorting email is marked). No source endpoint exists [04 §9.3]. (a) The list, read, release, delete and allow-sender of 6.1, by message ID, the API taking the address the gate checked. (b) Actions on `/threads/{id}` and J10's allowlist. Recommendation: (a). With it: how an email held after sorting is marked, since `gate` holds only pass and quarantine and the run has no quarantined state [DID · Mail and the agent; 07b · 2]; and what a release does with an attachment that failed its type, size or archive check: (i) the email goes on and that file is never parsed, or (ii) the file goes on too. Recommendation: (i).
**Settled by ADR 0010 (20 Nov 2026):**

- **F7-Q5 · ADR 0010:** (a) and (i); a hold is its own record (stage `gate` or `sorting`, a reason code, who released or deleted it).
- **F7-Q6 · ADR 0010:** (b) for F7; held mail shows as text only, no HTML reaches the page.

**For a later step:**
- **F7-Q7 · Contract** (step 2.5): `total`, `held_at`, the reason and verdict codes, `threat_name`, `sender_allowed`, a quarantine event for F1, O3 and this page (07 §8 names none), the 409 type, and the escaping of control characters.
- **F7-Q8 · Step 2.2:** the icons `shield-alert`, `circle-x`, `check`, `triangle-alert`, `x` and the dashed circle.

**Settled in the group review (main thread, 20 Nov 2026):**
- **F7-Q2 · How Delete confirms:** Delete confirms with O13's short form.
- **F7-Q4 · Releasing an email held after sorting:** it hands the email to a person, and no tools run (N2).

**Built in batch 3.4** (26 Nov 2026):

- The held message is masked plain text in a `pre`, never HTML (P66). Release is withheld when any attachment is infected (P211).
- Delete confirms through O13 with one key (P213). The allow-sender toast names the pattern added; what it may add is P227. A live event for quarantine is P220.
