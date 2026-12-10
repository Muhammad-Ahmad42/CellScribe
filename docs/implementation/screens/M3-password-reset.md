# M3 · Password reset

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M3.

## 1. Identity

| | |
| --- | --- |
| ID and name | M3 · Password reset [INV · M3] |
| Trigger | A4's "Send the reset link" for an address that has an account; an address with no account gets no email, while A4 shows the same reply either way [INV · A4, M3; A4 §9]. **Phase 3:** nothing is sent; A4 and A5 run on the mock session service, and `packages/emails` previews M3 [A4 §9]. **Once Keycloak serves sign-in (Phase 4):** Keycloak's reset-credentials flow sends it [0009 · C15; 02 · P2] |
| Sender | Keycloak, through the realm's own mail settings, not the API's `send` job [0009 · C15; 07 §12]. From name "CellScribe" at the same address as the API's emails, `notifications@mail.cellscribe.example` in the fixtures, no Reply-To (approved, 05c §4, P106); self-hosted installs document this second mail configuration [0009 · C15] |
| Recipients | The account's own address, the one typed on A4; one recipient (**inferred**) |
| Release | MVP, no flag [INV · M3] |
| Label | inferred [INV · M3]. The lifetime and ending the other sessions are approved (P45; A5-Q1, A5-Q2). The copy is **proposed** and follows A4's and A5's |
| Turned off in J2 | No. J2 does not list it: it belongs to sign-in [J2 §3] |

## 2. Reference

No email is drawn. M3 uses the frame of 05c with its `cellscribe` header: components.md's Logo and the wordmark "CellScribe" [components · Logo]. It names no workspace, since Keycloak sends it for an account (M2-Q1, approved, P107); J20's branding does not apply [J20 §3]. Its words match A4's sent state and A5's expired state (A4 §8, A5 §8), so the lifetime and the next step read the same everywhere.

## 3. Purpose, trigger and links

Give a person who forgot their password a link to set a new one, and say what happens when they do [INV · M3, A5].

- **The link.** In Phase 3 the preview's link opens A5 at `{webAddress}/reset-password/{resetToken}`, with A5's fixture token `reset-valid` [06b · A5, M3]. Once Keycloak serves A5, the link is Keycloak's own, and it opens Keycloak's update-password page in A5's layout; finishing it signs the person in [0009 · C15; A5 §3].
- **No workspace ID**, for the reason M2-Q1 gives.
- **Lifetime.** The link works once, for 60 minutes (P45; A5-Q1). With Keycloak, the realm's lifetime for the reset link is set to 60 minutes (**inferred**; confirmed in Phase 4).
- **Other sessions.** Saving a new password ends every other session (P45; A5-Q2), and the email says so.
- **What the reader finds.** A valid link: A5's form, "Set a new password". An expired, used or unknown one: "This link has expired", with "Send a new link" to A4 [A5 §8].
- **No other link.** No J2 link and no help link (**inferred**).

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M3, in order:
1. **Preheader**, hidden (section 8).
2. **Header.** `EmailHeader` `cellscribe`.
3. **Heading**, `h1`: "Reset your password".
4. **Paragraphs:** the request for this address; the link's lifetime, and that saving signs the person out everywhere else.
5. **No facts table** (**inferred**, as M2), so no "Times in" line.
6. **Button.** `EmailButton` "Set a new password", A5's own title.
7. **Footer.** `EmailFooter` `standard`: the why line, with what to do if they didn't ask and that CellScribe never asks for a password by email; "Replies to this email aren't read."; "Sent by CellScribe". No workspace line (approved, P107) and no preferences line.

## 5. Components

- The shared parts of 05c §5: `EmailShell` `standard`, `EmailHeader` `cellscribe`, `EmailButton`, `EmailFooter` `standard` (no workspace line, no preferences line). `FactTable` is not used. No new part.
- Template: `packages/emails/emails/password-reset.tsx`. Copy in `packages/emails/messages/en.json`, namespace `passwordReset`, ICU (**inferred**).
- **For Keycloak** (**proposed**; Phase 4, backlog B22): the generator of M2 §5 writes the theme's `password-reset` template, HTML and text, in Keycloak's template language (05c §1), and the copy into its message bundle; CI's drift check compares them with the React Email render [0009 · C15].

## 6. Data

| Field | Type | Unit | Format | Source | Fixture |
| --- | --- | --- | --- | --- | --- |
| Account address | string, email | — | as stored; the recipient's own address may show [0009 · C5] | Phase 3: the fixture. Keycloak: the user's email | `packages/emails/fixtures/password-reset.fixtures.ts` · `passwordResetFixtures.default`: "muhammad.aziz@example.com", A5's `resetLinkValid` |
| Link | absolute `https` URL | — | in the button and as text under it | Phase 3: `{webAddress}/reset-password/reset-valid`. Keycloak: its own link | `.default`; `.expiredLink` uses `reset-expired`, to preview A5's expired state |
| Lifetime | integer | minutes | "60 minutes" | Phase 3: the fixture, as A4's and A5's `resetLinkLifetime`. Keycloak: the realm's link lifetime (M3-Q2) | 60 |

- **No time, no zone and no name**, for the reasons M2 §6 gives: Keycloak passes a lifetime, the account has no single workspace, and M3 needs only the address (**inferred**).
- **Placeholders to Keycloak** (**proposed**; checked against the Keycloak documentation in Phase 4): `link` to the link Keycloak passes; `linkLifetime` to the lifetime, in the bundle's words (M3-Q2); `email` to the user's email; the copy keys under `passwordReset` to the theme's message bundle, the subject in Keycloak's own subject key for this email.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Set a new password | The button, or the link text under it | Phase 3: opens A5 with the token. Keycloak: opens its update-password page | Holding the email; a valid, unused link | none | A5's form; after saving, the start page with the toast "New password saved" [A5 §8] | A5's "This link has expired", with "Send a new link" [A5 §8] |

## 8. States

| Variant | When | Exact copy |
| --- | --- | --- |
| Default | A4's request for an address with an account | Subject "Reset your CellScribe password". Preheader "The link works once, for 60 minutes." Heading "Reset your password". Paragraphs "We got a request to reset the password for muhammad.aziz@example.com. Open the link to choose a new one." · "The link works once, for 60 minutes. When you save a new password, you're signed out of CellScribe everywhere else." Button "Set a new password", then "Or copy this link into your browser:" and the link. Footer "You get this because a password reset was asked for this address on CellScribe. If you didn't ask, you can ignore this email: your password stays the same. CellScribe never asks for your password by email." · "Replies to this email aren't read." · "Sent by CellScribe" |
| Asked again | A4 used again, as from A5's "Send a new link" | The same email with a new link (**inferred**: Keycloak sends the same template). Whether the earlier link keeps working is M3-Q5 |
| No email | Phase 3; an address with no account [A4 §9]; a disabled account, or from V1 an account that signs in only through a company identity provider (M3-Q4) | Nothing is sent. A4 shows the same sent state, so nobody learns whether the address has an account [A4 §6] |

Every send has `lang="en"` and the subject as the document title. "Signed out everywhere else" is P45's rule that a reset ends the person's other sessions (A5-Q2). "CellScribe never asks for your password by email" is approved (M3-Q1, P107), so a phishing email that asks for one stands out.

**Plain-text part:**

```
CellScribe

Reset your password

We got a request to reset the password for muhammad.aziz@example.com. Open the link to choose a new one.

The link works once, for 60 minutes. When you save a new password, you're signed out of CellScribe everywhere else.

Set a new password
Or copy this link into your browser:
https://app.cellscribe.example/reset-password/reset-valid

You get this because a password reset was asked for this address on CellScribe. If you didn't ask, you can ignore this email: your password stays the same. CellScribe never asks for your password by email.
Replies to this email aren't read.
Sent by CellScribe
```

**Headers:** `Auto-Submitted: auto-generated` where Keycloak's mail settings allow it (M2-Q2, 05c §4); no open or click tracking (**proposed**).

## 9. Overlays and emails

- **Before it:** A1's "Forgot password?" opens A4, which asks for M3 [A4 §3]; A5's expired state sends the person back to A4.
- **After it:** A5 saves the password, ends every other session and signs the person in [A5 §7].
- **M2** is the other account email Keycloak sends [0009 · C15]. No email confirms a changed password: no source names one (**inferred**).
- **O3:** no item. The request comes before any session, and M3 belongs to no workspace.

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
| Wide clients, 600 and up | The frame of 05c §2; the button its own width |
| Narrow clients, under 480 | The frame of 05c §2 (padding 16, full-width button); the address and the link wrap anywhere, so nothing scrolls sideways |
| Images blocked | The wordmark is text beside the Logo, so the header still reads; the button is HTML. How Keycloak carries the Logo is M2-Q7 |

Dark-mode clients and Outlook on Windows follow 05c §2 and §6 (hand check, backlog B30).

## 11. Motion

None. An email has no motion.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M3:
- With Keycloak, `lang` and `dir` come from the person's locale, English at launch [DID · Localisation] (**inferred**).
- Layout tables have `role="presentation"`.
- The Logo has `alt=""`, since the wordmark beside it says "CellScribe" [J20 §12].
- The button reads "Set a new password", which makes sense alone; the link under it is the full address.
- The plain-text part starts with "CellScribe", has no preheader, and holds the same words in the same order.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | The render shows section 8's copy exactly: subject, preheader, heading, paragraphs, button and footer | "M3 renders its copy" |
| 2 | The plain-text part holds every visible string of the HTML part, in order, and the same URL | "M3 has a plain-text part with the same words" |
| 3 | The HTML part stays under Gmail's 102 KB clip; the test fails at 90 KB (05c §4) | "M3 stays under the 102 KB clip" |
| 4 | The only link is the reset link, in the button and as text; in Phase 3 it opens `/reset-password/reset-valid`; no `mailto:`, no tracking parameter | "M3 links only to Reset password" |
| 5 | The lifetime reads "60 minutes" in M3, in A4's sent note and in A5's expired line, from the same approved value (P45) | "M3, A4 and A5 promise the same lifetime" |
| 6 | The email says that saving a new password signs the person out everywhere else | "M3 says the other sessions end" |
| 7 | Layout tables have `role="presentation"`, the Logo's alt is empty, and axe finds no serious violation on the rendered HTML | Playwright: "M3 passes accessibility checks" |
| 8 | The fixture sends to Mailpit and shows its subject, preheader and both parts | Script: "M3 previews in Mailpit" |
| 9 | Phase 4: the generated Keycloak theme matches the React render; a request for an address with no account delivers nothing to Mailpit | CI: "M3 Keycloak theme has no drift"; integration: "M3 is not sent for an unknown address" |
| 10 | The copy check passes [MP 6.10] | the rule checks |
| 11 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M3 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M3-Q1 · P107:** M3 keeps the line "CellScribe never asks for your password by email."
- Answered or asked elsewhere: the lifetime and the other sessions are P45; naming no workspace is M2-Q1 (P107).

**For the architect, at the start of Phase 2 (02c §1):** none of its own; C15 settles who sends M3.

**For a later step (Phase 4, with backlog B22):**
- **M3-Q2 · The lifetime's words.** Keycloak may format 60 minutes as "1 hour", while A4, A5 and M3 say "60 minutes". Recommendation: the bundle's sentence takes the lifetime in minutes, as M2-Q3 does in hours. The generator itself is M2-Q2.
- **M3-Q3 · Ending the other sessions.** If Keycloak's update-password page offers a choice about other devices, the theme keeps it on and does not show it, since P45 makes it always so.
- **M3-Q4 · Accounts that get no M3:** a deactivated account (J3-Q5) and, from V1, one that signs in only through a company identity provider (J5). Recommendation: no email for either, with A4's same reply; checked against Keycloak's behaviour.
- **M3-Q5 · Earlier links and mail scanners:** whether Keycloak's earlier reset links keep working after a new request, and whether a scanner that opens the link uses it up. In Phase 3, A5 only reads the link on load and saves on a click [A5 §7], so a scanner spends nothing.

**Built in batch 3.7** (27 Nov 2026): `emails/password-reset.tsx`; fixtures `default` and `expiredLink`. Keycloak's own theme follows in Phase 4 (B22). Criterion 5 (the same lifetime as A4 and A5) is not tested here.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
