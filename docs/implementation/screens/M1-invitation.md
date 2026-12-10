# M1 · Invitation

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M1.

## 1. Identity

| | |
| --- | --- |
| ID and name | M1 · Invitation [INV · M1] |
| Trigger | A new invitation in `core.invitation` [07b · 1]: O12's send, opened from J3 or B6, makes one invitation and one M1 for each workspace chosen (A2-Q5, settled; O12-Q8); J3's "Resend" makes a new token and a new M1, and the earlier link stops working (J3-Q7). An organisation's first admin, invited by `core.provision_organisation` [07b · 3; 02 · P30], gets the first-admin variant (**proposed**, M1-Q3). The `send` job delivers it [07 §12] |
| Sender | As 05c §4: From name "CellScribe" at the deployment's address, `notifications@mail.cellscribe.example` in the fixtures, no Reply-To, `Auto-Submitted: auto-generated` (approved, P106; the provider is backlog B15). Development sends to Mailpit [MP 4] |
| Recipients | The invited address only, `core.invitation.email`; one recipient, never a copy to anyone else (**inferred**) |
| Release | MVP, no flag [INV · M1] |
| Label | confirmed [INV · M1]. The variants, the copy and how the token is made are **inferred** or **proposed**, marked below |
| Turned off in J2 | No. J2 does not list it: it is how a person joins, and the person has no account in the workspace yet [J2 §3] |

## 2. Reference

No email is drawn. M1 uses the frame of 05c with its `cellscribe` header, since it is an account email sent before the person joins; J20's branding is for the workspace emails [J20 §3]. The mark is components.md's Logo (the rounded square in `primary` with three rising bars in `on-primary`) with the wordmark "CellScribe" beside it in `text-wordmark` [components · Logo]. The words follow A2's (A2 §8), so the email and the page it opens read alike.

## 3. Purpose, trigger and links

Tell an invited person who invited them, to which workspace and with which role, and take them to A2 to join [INV · M1, A2].

- **What sends it.** O12's `POST /v1/organisations/{organisationId}/invitations` writes each invitation and, in the same transaction, enqueues a `send` job naming the invitation's ID; job payloads hold IDs only [07 §7]. J3's resend enqueues the same job (**inferred**). Where the raw token is made is M1-Q2.
- **The link** opens A2 at `{webAddress}/invitations/{invitationToken}` [06b · M1]. The token names the invitation, and so its one workspace (A2-Q5), so the link carries no workspace ID, against 06b's rule for email links (problem 1 in the report). Once Keycloak serves A2, the route is 06 Q12.
- **What the reader finds.** A valid token opens A2's new-account or existing-account state; a withdrawn token "This invitation link isn't valid" (P74); an expired one "This invitation has expired"; a used one "This invitation was already used" [A2 §8].
- **Mail scanners.** Opening the link spends nothing: A2 reads the invitation from the page and joins only on a click [A2 §7], so a scanner that opens every link cannot use it up (**inferred**).
- **No other link.** No J2 link, since M1 cannot be turned off, and no help link (**inferred**).

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M1, in order:
1. **Preheader**, hidden (section 8).
2. **Header.** `EmailHeader` `cellscribe`.
3. **Heading**, `h1`: "Join {workspace} on CellScribe".
4. **Paragraphs:** who invited them and with which role; the link's rules.
5. **Facts.** `FactTable`: Organisation (**proposed**, M1-Q1) and Expires, then the "Times in {zone}" line.
6. **Button.** `EmailButton` "Accept the invitation", opening A2.
7. **Footer.** `EmailFooter` `standard`: the why line, with what to do if they didn't expect it; "Workspace: {name}"; "Replies to this email aren't read."; "Sent by CellScribe". No preferences line, since M1 can't be turned off.

## 5. Components

- The shared parts of 05c §5: `EmailShell` `standard`, `EmailHeader` `cellscribe`, `EmailButton`, `FactTable`, `EmailFooter` `standard`. No new part.
- The template is `packages/emails/emails/invitation.tsx`, one component with a `variant` (`invited`, `sent_again`, `first_org_admin`); how the API fills the variants is 05c E-A1. Copy in `packages/emails/messages/en.json`, namespace `invitation`, ICU, so the copy check reads it [06 §12] (**inferred**).
- The Logo image is a PNG drawn from the Logo's paths at twice its size when the package builds (**inferred**; nothing is downloaded), carried inside the message as 05c E-A3 decides.

## 6. Data

| Field | Type | Unit | Format | Source (module · table) | Fixture |
| --- | --- | --- | --- | --- | --- |
| Recipient address | string, email | — | as stored, in the paragraph and the footer; the recipient's own address may show [0009 · C5] | core · `core.invitation.email` | `invitationEmailFixtures.invited`: "sara.nasser@example.com" |
| Inviter | string | — | display name, never an address [0009 · C5] | core · `core.app_user.display_name` through `invited_by`; the read is M1-Q4 | "Layla Haddad" |
| Workspace | `{ name, time_zone }` | — | the name as set in B3 or J6 | core · `core.workspace` | "North region", Asia/Riyadh |
| Organisation | string | — | as named in B2 | core · `core.organisation.name` (**proposed**, M1-Q1) | "Sample Telecom" |
| Role | string | — | display text in `en`, never compared [0009 · C13] | core · `core.invitation.role` | "Engineer" |
| Expires | RFC 3339, UTC | — | "25 Nov 2026 · 08:40", in the workspace's zone, which the line "Times in Asia/Riyadh · UTC+03:00" names [05 §4.3; 05c §3] | core · `core.invitation.expires_at`, the send plus 7 days (P45) | 05:40 UTC on 25 Nov 2026 |
| Lifetime | integer | days | "7 days" | P45's value (**inferred**: a constant in `core/`) | 7 |
| Link | absolute `https` URL | — | in the button and as text under it | the token from the `send` job (M1-Q2); the web address from the deployment's settings (**inferred**) | `https://app.cellscribe.example/invitations/inv-new`, A2's `invitationNew` |
| Variant | enum `invited`, `sent_again`, `first_org_admin` | — | picks the copy of section 8 | the `send` job's payload (**inferred**) | `.invited`, `.sentAgain`, `.firstOrgAdmin` |

**Fixtures**, `packages/emails/fixtures/invitation.fixtures.ts` · `invitationEmailFixtures`, all fake, against `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh), with A2's and J3's values; the package keeps its own copies, since it imports nothing from `apps/web`:
- `.invited`: Layla Haddad invites `sara.nasser@example.com` to North region as Engineer, sent 08:40, expiring 25 Nov 2026 · 08:40; token `inv-new` [A2 §6; J3 §6.2].
- `.existingAccount`: Layla Haddad invites `muhammad.aziz@example.com` to South region as Viewer; token `inv-existing`; the same copy.
- `.sentAgain`: `.invited` resent at 08:40 with a new token, `inv-new`, so its preview opens A2's new-account state.
- `.firstOrgAdmin` (**proposed**, M1-Q3): `layla.haddad@example.com` as Sample Telecom's first admin; no workspace yet, so the expiry is in UTC, named by the times line, as J3 §6 does with no membership.
- `.longNames`: a 120-character workspace and organisation name, for wrapping and the size check.

**Filling.** The API fills each value escaped: HTML-escaped in the HTML part, as is in the text part; links are built by the API from IDs and the token, never from typed text (**inferred**) [MP 4 · Emails].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Accept the invitation | The button, or the link text under it | Opens A2 with the token | Holding the email; A2's own rules then apply [A2 §1] | none | A2 shows who invited them, the workspace and the role | A2's expired, used or not-valid state, with its copy [A2 §8] |

Withdrawing (J3, P74) sends nothing: the link then opens A2's not-valid state. Deactivating a person withdraws their waiting invitations and sends nothing [J3 §9].

## 8. States

Each variant changes only the lines named; the rest stay as Invited.

| Variant | When | Exact copy |
| --- | --- | --- |
| Invited | O12 creates the invitation | Subject "Layla Haddad invited you to North region on CellScribe". Preheader "Join as Engineer. The link works until 25 Nov 2026." Heading "Join North region on CellScribe". Paragraphs "Layla Haddad invited you to North region as Engineer. CellScribe is where your team works on KPI analysis and reports." · "The link works once, for 7 days, and only for sara.nasser@example.com. If you're new to CellScribe, you'll choose your name and a password first." Facts "Organisation" · "Sample Telecom"; "Expires" · "25 Nov 2026 · 08:40"; then "Times in Asia/Riyadh · UTC+03:00". Button "Accept the invitation", then "Or copy this link into your browser:" and the link. Footer "You get this because Layla Haddad invited sara.nasser@example.com to North region. If you didn't expect it, you can ignore this email: the invitation ends on its own on 25 Nov 2026." · "Workspace: North region" · "Replies to this email aren't read." · "Sent by CellScribe" |
| Sent again | J3's Resend | Subject "Your invitation to North region on CellScribe, sent again". Preheader "Use this link: the earlier one no longer works." Second paragraph "This replaces the earlier invitation, whose link no longer works. The new link works once, for 7 days, and only for sara.nasser@example.com. If you're new to CellScribe, you'll choose your name and a password first." The new expiry in the facts and the footer |
| First organisation admin (**proposed**, M1-Q3) | `core.provision_organisation` | Subject "Set up Sample Telecom on CellScribe". Preheader "You're its organisation admin. The link works until 25 Nov 2026." Heading "Set up Sample Telecom on CellScribe". Paragraphs "You're invited as the organisation admin of Sample Telecom. You'll create its first workspace and invite your team." · "The link works once, for 7 days, and only for layla.haddad@example.com. If you're new to CellScribe, you'll choose your name and a password first." Facts "Organisation" · "Sample Telecom"; "Expires" · "25 Nov 2026 · 05:40"; then "Times in UTC · UTC+00:00". Footer "You get this because layla.haddad@example.com was named as Sample Telecom's first admin. If you didn't expect it, you can ignore this email: the invitation ends on its own on 25 Nov 2026." · "Organisation: Sample Telecom" (in place of the workspace line, since none exists yet) · "Replies to this email aren't read." · "Sent by CellScribe" |
| No email | A row of O12 fails its checks (all or nothing, O12-Q3); an invitation is withdrawn, expired or used | Nothing is sent. A send that fails retries with backoff [07 §12]; who is told of a send that fails for good is 05c E-A4 |

Every variant has `lang="en"` and the subject as the document title.

**Plain-text part**, Invited (every variant changes the same lines):

```
CellScribe

Join North region on CellScribe

Layla Haddad invited you to North region as Engineer. CellScribe is where your team works on KPI analysis and reports.

The link works once, for 7 days, and only for sara.nasser@example.com. If you're new to CellScribe, you'll choose your name and a password first.

Organisation: Sample Telecom
Expires: 25 Nov 2026 · 08:40
Times in Asia/Riyadh · UTC+03:00

Accept the invitation
Or copy this link into your browser:
https://app.cellscribe.example/invitations/inv-new

You get this because Layla Haddad invited sara.nasser@example.com to North region. If you didn't expect it, you can ignore this email: the invitation ends on its own on 25 Nov 2026.
Workspace: North region
Replies to this email aren't read.
Sent by CellScribe
```

**Headers:** `Auto-Submitted: auto-generated` (05c §4), so out-of-office replies stay quiet and a workspace mailbox that receives it never answers it [ARCH · Email threats]; no open or click tracking at the provider, so every link is the app's own (**proposed**).

## 9. Overlays and emails

- **Before it:** O12 sends the invitations [O12 §9]; J3 resends and withdraws them [J3 §9].
- **After it:** A2's "Create account" leads to A3, which sends M2 [A2 §9]; M2's link brings the person back to A2 to join.
- **No reminder** before an invitation expires, and no email when one is withdrawn: no source names either (**inferred**).
- **O3:** no item. The person invited has no account in the workspace yet, and no source tells the inviter when someone joins; J3 and B6 show "Joined" [B6 §8].

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
The frame of 05c §2 sets the widths, the padding (24, and 16 under 480), the stacking and the light-only look; the hand check in real clients is 05c §6 and backlog B30. What is specific to M1:

| Client | Behaviour |
| --- | --- |
| Wide clients, 600 and up | The facts in two columns, the label column 40 % |
| Narrow clients, under 480 | The facts stack, label over value; the button takes the full width; long names and the link wrap anywhere, so nothing scrolls sideways |
| Images blocked | Only the Logo is an image; the wordmark "CellScribe" is text beside it, so the header still reads; the button is HTML |

## 11. Motion

None. An email has no motion.

## 12. Accessibility

The frame of 05c gives the shared rules (`lang`, `dir`, one `h1`, contrast, reading order). What is specific to M1:
- Layout tables have `role="presentation"`; `FactTable` is a data table with row headers.
- The Logo has `alt=""`, since the wordmark beside it says "CellScribe" [J20 §12].
- The button reads "Accept the invitation", which makes sense alone; the link under it is the full address.
- The plain-text part starts with "CellScribe", has no preheader, and holds the same words in the same order.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | Each variant renders section 8's copy exactly: subject, preheader, heading, paragraphs, facts, button and footer | "M1 renders each variant's copy" |
| 2 | The plain-text part holds every visible string of the HTML part, in order, and the same URL | "M1 has a plain-text part with the same words" |
| 3 | With `.longNames` the HTML part stays under Gmail's 102 KB clip; the test fails at 90 KB (05c §4) | "M1 stays under the 102 KB clip" |
| 4 | Every link is `https` on the app's origin and opens `/invitations/{token}`; no `mailto:`, no tracking parameter, no other link | "M1 links only to Accept invitation" |
| 5 | The expiry reads "25 Nov 2026 · 08:40" with one line "Times in Asia/Riyadh · UTC+03:00" after the facts; the first-admin variant names UTC | "M1 names the zone of its expiry" |
| 6 | Layout tables have `role="presentation"`, the facts are a data table with row headers, the Logo's alt is empty, and axe finds no serious violation on the rendered HTML | Playwright: "M1 passes accessibility checks" |
| 7 | One M1 per invitation, so two workspaces give two emails; a resend sends a new one whose token replaces the old, and the old link opens A2's not-valid state | pytest in `apps/api`: "M1 goes once per invitation and a resend replaces the link" |
| 8 | A withdrawn invitation sends nothing | pytest: "M1 is not sent for a withdrawn invitation" |
| 9 | Each fixture sends to Mailpit and shows its subject, preheader and both parts | Script: "M1 previews in Mailpit" |
| 10 | The template filled by the API with `.invited`'s values matches the React render | API contract test, under 05c E-A1: "M1 filled template matches the render" |
| 11 | The copy check passes [MP 6.10] | the rule checks |
| 12 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M1 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M1-Q1 · P107:** the email names the organisation as well as the workspace (the "Organisation" fact), so the person can tell the invitation is genuine before opening the link.

**For the architect, at the start of Phase 2 (02c §1):**
**Settled by ADR 0010 (20 Nov 2026):**
- **M1-Q2 · ADR 0010:** (a); the `send` job asks for a fresh token just before it renders; a retried send makes a new token, so only the latest link works.
- **M1-Q3 · ADR 0010:** workspace and role are nullable by kind (an organisation-admin invitation has neither); acceptance is audited on the organisation chain.
- **M1-Q4 · ADR 0010 (07 §17 item 7):** the inviter's name comes from a second narrow definer function shared with A2's preview.
- **E-A4 · ADR 0010:** after a third failed send, M1 tells the inviter and J3 shows "Couldn't send"; a hard bounce goes on a workspace-scoped suppression list.
- **M1-Q3 · The first organisation admin's invitation.** `core.provision_organisation(name, first_admin_email)` invites an admin with no workspace [07b · 3], while `core.invitation` names one workspace and a workspace role, and A2 reads "Join {workspace}"; B1 says the first admin joins through M1 and A2 [B1 §3]. (a) `core.invitation` gains an organisation-admin kind with no workspace; M1 sends its first-admin variant; A2 gains a state that leads to B1. (b) A separate table for organisation-admin invitations. (c) The operator tool uses Keycloak's own account email instead of M1. Recommendation: (a).
- Filling the template and the logo in mail are 05c E-A1 and E-A3.

**For a later step:**
- **M1-Q5 · 06 Q12 (Phase 4):** the route M1's link opens once Keycloak serves A2.
- **M1-Q6 · J3-Q7 (contract, step 2.5):** a resend keeps `invited_by`, so the email names the first inviter even when another admin resends. Recommendation: keep it.
- **M1-Q7 · Rate limits:** M1's limits per organisation and per address, set with the pilot [07 §5; O12-Q2].
- **M1-Q8 · J3 and a failed send:** whether J3 shows "Couldn't send" depends on 05c E-A4 (recording sends); decide with the contract.

**Built in batch 3.7** (27 Nov 2026): `emails/invitation.tsx`, with the frame's shared parts; 5 fixtures. The header logo is `cid:cellscribe-logo` (P254).

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
