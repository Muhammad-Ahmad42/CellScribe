# M2 · Verify email

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M2.

## 1. Identity

| | |
| --- | --- |
| ID and name | M2 · Verify email [INV · M2] |
| Trigger | An address that is not verified is used to sign in [INV · M2]: after A2's "Create account", and on A1 with the right password [A3 §3]; again on A3's "Resend the link", no sooner than 60 seconds after the last (P45; A3-Q1). **Phase 3:** nothing is sent; A3 runs on the mock session service, and `packages/emails` previews M2 [A3 §3]. **Once Keycloak serves sign-in (Phase 4):** Keycloak's verify-email step sends it [0009 · C15; 02 · P2] |
| Sender | Keycloak, through the realm's own mail settings, not the API's `send` job [0009 · C15; 07 §12]. From name "CellScribe" at the same address as the API's emails, `notifications@mail.cellscribe.example` in the fixtures, no Reply-To (approved, 05c §4, P106); self-hosted installs document this second mail configuration [0009 · C15] |
| Recipients | The address being confirmed, the account's own email; one recipient (**inferred**) |
| Release | MVP, no flag [INV · M2] |
| Label | inferred [INV · M2]: an invitation binds only to a verified address [0007 · B9; 0009 · C4]. The copy is **proposed** and follows A3's |
| Turned off in J2 | No. J2 does not list it: it belongs to sign-in [J2 §3] |

## 2. Reference

No email is drawn. M2 uses the frame of 05c with its `cellscribe` header: components.md's Logo and the wordmark "CellScribe" [components · Logo]. It shows no workspace's branding, since Keycloak sends it for an account, not a workspace (approved, P107); J20's branding does not apply [J20 §3]. Its words match A3's (A3 §8), the page its link opens, so the lifetime and the next step read the same in both.

## 3. Purpose, trigger and links

Let a person confirm they control their email address before it is used to sign in [INV · M2, A3].

- **The link.** In Phase 3 the preview's link opens A3 at `{webAddress}/verify-email?token={token}`, with A3's fixture token `verify-valid` (A3-Q2, settled) [06b · A3, M2]. Once Keycloak serves A3, the link is Keycloak's own action link, and it opens Keycloak's verify-email step in the CellScribe theme, A3's card [0009 · C15; A3 §3].
- **No workspace ID.** An account can belong to several workspaces or none, and Keycloak knows none, so the link carries no workspace ID, against 06b's rule for email links (M2-Q1, approved, P107).
- **Lifetime.** The link works once, for 24 hours (P45; A3-Q2). With Keycloak, the realm's lifetime for the verify link is set to 24 hours (**inferred**; confirmed in Phase 4).
- **What the reader finds.** A valid link: A3's "Email confirmed", then "Continue to CellScribe" goes on with the sign-in that waited, A2 for an invitation. An expired, used or unknown one: "This link can't be used" with "Go to sign in", where signing in sends a new M2 [A3 §8].
- **No other link.** No J2 link and no help link (**inferred**).

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M2, in order:
1. **Preheader**, hidden (section 8).
2. **Header.** `EmailHeader` `cellscribe`.
3. **Heading**, `h1`: "Confirm your email".
4. **Paragraphs:** the address to confirm and what it unlocks; the link's lifetime and what to do once it expires.
5. **No facts table:** one address and one lifetime say it all (**inferred**). With no time shown, there is no "Times in" line.
6. **Button.** `EmailButton` "Confirm your email".
7. **Footer.** `EmailFooter` `standard`: the why line, with what to do if it wasn't them; "Replies to this email aren't read."; "Sent by CellScribe". No workspace line, since none is known (approved, P107), and no preferences line.

## 5. Components

- The shared parts of 05c §5: `EmailShell` `standard`, `EmailHeader` `cellscribe`, `EmailButton`, `EmailFooter` `standard` (no workspace line, no preferences line). `FactTable` is not used. No new part.
- Template: `packages/emails/emails/verify-email.tsx`. Copy in `packages/emails/messages/en.json`, namespace `verifyEmail`, ICU (**inferred**).
- **For Keycloak** (**proposed**; Phase 4, backlog B22): a generator renders the same component with Keycloak's placeholders in place of the values, writes the HTML and text templates of the theme's `email-verification` template in Keycloak's template language (05c §1), and writes the copy into the theme's message bundle, `en` taken from `messages/en.json` [0009 · C15]. CI renders again and fails on any difference: the drift check.

## 6. Data

| Field | Type | Unit | Format | Source | Fixture |
| --- | --- | --- | --- | --- | --- |
| Address to confirm | string, email | — | as typed at sign-up; the recipient's own address may show [0009 · C5] | Phase 3: the fixture. Keycloak: the user's email | `packages/emails/fixtures/verify-email.fixtures.ts` · `verifyEmailFixtures.default`: "sara.nasser@example.com", A2's new account and A3's `verificationPending` |
| Link | absolute `https` URL | — | in the button and as text under it | Phase 3: `{webAddress}/verify-email?token=verify-valid`. Keycloak: its action link | `.default`; `.expiredLink` uses `verify-expired`, to preview A3's cannot-use state |
| Lifetime | integer | minutes | "24 hours" | Phase 3: the fixture. Keycloak: the realm's link lifetime (M2-Q3) | 1440 |

- **No time and no zone.** Keycloak gives a lifetime, not an expiry instant, and an account has no single workspace whose zone could name it, so M2 shows a duration only (**inferred**).
- **No name.** M2 greets no one: it needs only the address, and Keycloak's user record may not hold the display name A2 asks for (**inferred**).
- **Placeholders to Keycloak** (**proposed**; the names are checked against the Keycloak documentation in Phase 4):

| Value | React Email prop | In the Keycloak theme |
| --- | --- | --- |
| Link | `link` | the action link Keycloak passes to the template |
| Lifetime | `linkLifetime` | the link's lifetime Keycloak passes, in the bundle's words (M2-Q3) |
| Address | `email` | the user's email |
| Copy | message keys under `verifyEmail` | the theme's message bundle; the subject in Keycloak's own subject key for this email |

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Confirm your email | The button, or the link text under it | Phase 3: opens A3 with the token, which confirms the address. Keycloak: opens its verify-email step | Holding the email; a valid, unused link | none | A3's "Email confirmed", with "Continue to CellScribe" [A3 §8] | A3's "This link can't be used", with "Go to sign in" [A3 §8] |

## 8. States

| Variant | When | Exact copy |
| --- | --- | --- |
| Default | any trigger in section 1 | Subject "Confirm your email for CellScribe". Preheader "The link works once, for 24 hours." Heading "Confirm your email". Paragraphs "Confirm that sara.nasser@example.com is your address to finish signing in to CellScribe." · "The link works once, for 24 hours. If it has expired, sign in to get a new one." Button "Confirm your email", then "Or copy this link into your browser:" and the link. Footer "You get this because this address was used to sign in to CellScribe or to accept an invitation. If that wasn't you, you can ignore this email: nothing changes unless the link is opened." · "Replies to this email aren't read." · "Sent by CellScribe" |
| Sent again | A3's "Resend the link" | The same email with a new link (**inferred**: Keycloak sends the same template). Whether the earlier link keeps working is M2-Q5; the copy promises nothing about it, as A3 does |
| No email | Phase 3; an address already verified; from V1, an address a company identity provider vouches for (M2-Q6) | Nothing is sent. A3 never opens for a verified address [A3 §3] |

Every send has `lang="en"` and the subject as the document title. "Sign in to get a new one" is A3's own line for an expired link [A3 §8].

**Plain-text part:**

```
CellScribe

Confirm your email

Confirm that sara.nasser@example.com is your address to finish signing in to CellScribe.

The link works once, for 24 hours. If it has expired, sign in to get a new one.

Confirm your email
Or copy this link into your browser:
https://app.cellscribe.example/verify-email?token=verify-valid

You get this because this address was used to sign in to CellScribe or to accept an invitation. If that wasn't you, you can ignore this email: nothing changes unless the link is opened.
Replies to this email aren't read.
Sent by CellScribe
```

**Headers:** `Auto-Submitted: auto-generated` where Keycloak's mail settings allow it (M2-Q2, 05c §4); no open or click tracking (**proposed**).

## 9. Overlays and emails

- **Before it:** A2's "Create account" opens A3, which sends M2; A1 sends a person whose address is not verified to A3 [A2 §9; A3 §9]. M1 is often the first email, M2 the second.
- **After it:** A3 confirms the address; "Continue to CellScribe" goes back to A2 to join, or on to the sign-in that waited [A3 §7].
- **M3** is the other account email Keycloak sends [0009 · C15].
- **O3:** no item. The person has no session yet, and M2 belongs to no workspace.

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
| Wide clients, 600 and up | The frame of 05c §2; the button its own width |
| Narrow clients, under 480 | The frame of 05c §2 (padding 16, full-width button); the address and the link wrap anywhere, so nothing scrolls sideways |
| Images blocked | The wordmark is text beside the Logo, so the header still reads; the button is HTML. How Keycloak's email carries the Logo is M2-Q7 |

Dark-mode clients and Outlook on Windows follow 05c §2 and §6 (hand check, backlog B30).

## 11. Motion

None. An email has no motion.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M2:
- With Keycloak, `lang` and `dir` come from the person's locale, English at launch [DID · Localisation] (**inferred**).
- Layout tables have `role="presentation"`.
- The Logo has `alt=""`, since the wordmark beside it says "CellScribe" [J20 §12].
- The button reads "Confirm your email", which makes sense alone; the link under it is the full address.
- The plain-text part starts with "CellScribe", has no preheader, and holds the same words in the same order.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | The render shows section 8's copy exactly: subject, preheader, heading, paragraphs, button and footer | "M2 renders its copy" |
| 2 | The plain-text part holds every visible string of the HTML part, in order, and the same URL | "M2 has a plain-text part with the same words" |
| 3 | The HTML part stays under Gmail's 102 KB clip; the test fails at 90 KB (05c §4) | "M2 stays under the 102 KB clip" |
| 4 | The only link is the verify link, in the button and as text; in Phase 3 it opens `/verify-email?token=verify-valid`; no `mailto:`, no tracking parameter | "M2 links only to Verify email" |
| 5 | The lifetime reads "24 hours" in M2 and in A3's waiting note, from the same approved value (P45) | "M2 and A3 promise the same lifetime" |
| 6 | Layout tables have `role="presentation"`, the Logo's alt is empty, and axe finds no serious violation on the rendered HTML | Playwright: "M2 passes accessibility checks" |
| 7 | The fixture sends to Mailpit and shows its subject, preheader and both parts | Script: "M2 previews in Mailpit" |
| 8 | Phase 4: the generated Keycloak theme matches the React render, and a sign-up in the development realm delivers it to Mailpit | CI: "M2 Keycloak theme has no drift"; integration: "M2 from Keycloak arrives in Mailpit" |
| 9 | The copy check passes [MP 6.10] | the rule checks |
| 10 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M2 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M2-Q1 · P107:** M2 and M3 name no workspace and carry no workspace ID, since Keycloak sends them for an account that may have several or none; the footer says why the person gets the email. This is a deviation from the inventory's "each email names its workspace" (D7 in 02 §10).

**Settled by ADR 0010 (20 Nov 2026):** none of its own; C15 settles who sends M2. M2-Q2: the wording is accepted. M2-Q4: verification confirms on a click; earlier links follow Keycloak's own behaviour, and the copy promises nothing about them. Keycloak's emails (M2, M3 and the password-change notice of J1-Q2) carry the logo's name as text only.

**For a later step (Phase 4, with backlog B22):**
- **M2-Q2 · The theme generator:** the placeholders mapped to Keycloak's variables, the copy to the message bundle's keys, how the HTML template escapes values, the `Auto-Submitted` header, and the drift check, all against the Keycloak documentation [0009 · C15].
- **M2-Q3 · The lifetime's words.** Keycloak may format 1,440 minutes as "1 day", while A3 and M2 say "24 hours". Recommendation: the bundle's sentence takes the lifetime in hours, so both read "24 hours".
- **M2-Q4 · Mail scanners.** A scanner that opens every link could use up a single-use link. In Phase 3, A3 confirms when its page loads [A3 §6]. Recommendation: once Keycloak serves A3, confirm on a click if Keycloak allows it.
- **M2-Q5 · Earlier links after a resend:** whether Keycloak's earlier verify links keep working until they expire.
- **M2-Q6 · Company sign-in (J5, V1):** whether a person whose identity provider vouches for the address skips M2.
- **M2-Q7 · The Logo in Keycloak's emails:** an image the theme serves, or one carried inside the email (with 05c E-A3).

**Built in batch 3.7** (27 Nov 2026): `emails/verify-email.tsx`; fixtures `default` and `expiredLink`. Keycloak's own theme follows in Phase 4 (B22). Criterion 5 (the same lifetime as A3) is not tested here.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
