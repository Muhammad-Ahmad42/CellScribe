# A6 · Session expired

## 1. Identity

| | |
| --- | --- |
| ID and name | A6 · Session expired |
| Route | `/session-expired`, with `?returnTo=<path>`. Group `(auth)`; stays in Next.js when A1 to A5 and A7 move to the Keycloak theme [06b · A6; 02 · P2]. The route is inferred [06b · Rules] |
| Release | MVP (no flag) [INV · A6; 06b · A6] |
| Label | inferred (the inventory tags it "MVP · inferred"). Its entry points, its purpose and the `returnTo` rule are confirmed [INV · A6; ADR 0005 §8; 06 §5, §6.2]. The reason split, the draft note and the copy are inferred or proposed, as marked below |
| Can see it | anyone (public) [06b · A6]. It needs no session, since the session has ended |
| Can act on it | anyone. "Sign in again" needs no capability |

## 2. Reference

Not designed. It follows "Sign-in and setup · A1 Sign in" [patterns · A1; board a1-sign-in]: a card on the image ground, centred, the logo with the title and a line, an error banner when needed, one full-width primary button 44 high, and the footer row. Screenshots of the model: `reference/screenshots/a1-sign-in--midnight.png` and `reference/screenshots/a1-sign-in--daylight.png`.

## 3. Purpose, entry points and exits

Say why the person was signed out and which page they were on, and let them sign in again and return to it [INV · A6].

Entry points [ADR 0005 §8; 06 §5, §6.2]:
- O14 runs out. The session store moves to `expired` at `expiresAt`.
- The session reaches its longest life, 12 hours from sign-in (P121; ADR 0010 · O14-Q3). The store moves to `expired` with the reason `limit`, at `limitAt`.
- Any call answers 401. The interceptor moves the session store to `expired` (`AppError.kind` is `session`), on a page's main data or on an action.
- The event stream closes for good and the session check fails.
- A development shortcut: the toolbar's "End the session" action [06 §13; MP 12].

The app replaces the current page with `/session-expired?returnTo=<path>`. The path is the page the person was on, with its query string.

Exit: "Sign in again" opens sign-in (A1) with the same `returnTo`, and after sign-in the person returns to that page [06b · A1, A6]. Without a valid `returnTo` the person lands on the start page, through `/` [06 §3.3].

## 4. Layout

Same as A1, as drawn [patterns · A1], in the `(auth)` layout on the ambient ground [06 §3.1]:

| Part | Rule |
| --- | --- |
| Page | A column on the image; `main` centres the card, padding 48 block and 20 inline (16 inline below 768, as A1) |
| Card | `Card`, `max-w-sign-in-card` (420), padding 32, gap 22, radius 20 |
| Footer | One centred row of 12/16 muted text and links, 24 from the bottom |

Card, in order:
1. Header, centred, gap 14: `Logo` lg (48), then the title (`h1`, 600 20/28) and one 14/20 muted line with the reason.
2. Error banner, only when starting sign-in fails.
3. The page row, only when `returnTo` is valid: a 12/16 label "Page you were on", the page title at 14/20 and below it the address at 13/20 muted, truncated with a tooltip.
4. A compact info `Banner` with the draft note (section 8).
5. `Button` primary, lg, block, 44 high: "Sign in again". Below it a muted 12/16 line: "You'll come back to this page." Shown only when the page row is.

Footer: the same three items as A1: "Invitation only: ask your workspace admin for access", "Service status" and "Privacy". Their destinations are set in the A1 spec.

## 5. Components

Kit components: `Card`, `Logo` (lg), `Button` (primary, lg, block, touch), `Banner` (info, critical, compact), `Link`, `Tooltip` [components · Cards, Buttons, Feedback]. `AmbientBackground` comes from the `(auth)` layout [05 §10].

The frame and card are A1's `AuthShell` and `AuthCard`, approved (P57). New components: none.

## 6. Data

A6 reads no workspace data. It runs without `/v1/me`, since the session has ended, and it reads nothing from workspace storage [ADR 0004; 06 §1].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Session status | `"expired"` | — | Read from the session store's `status`. Opened by address while the session is still valid, A6 sends the person on to `returnTo`, or to `/` without one (inferred: the reason it gives would be false) | None. The session store at the root (`lib/session`); Phase 3: `lib/session/session-service.mock.ts` through the toolbar's "End the session" action | `sessionFixtures.expiredIdle`, `sessionFixtures.expiredLimit`, `sessionFixtures.expiredLost` in `lib/session/mocks/session.fixtures.ts` (inferred location: `lib/` never imports a feature [06 §2.3]) |
| Reason | `"idle"`, `"limit"` or `"lost"` | — | `idle`: O14 ran out. `limit`: the 12-hour longest life ended (**decision**, P121). `lost`: a 401, or the stream closed and the check failed. **Inferred**: "why you were signed out" cannot be told without it. It is held in the session store beside `status`, and the store shape is 06 Q7's | Session store | the two fixtures above |
| `returnTo` | string, a same-origin path | — | The query value. Valid when it starts with one `/`, has no scheme, host, `//`, backslash or control character, and does not point to `/sign-in`, `/session-expired` or `/sign-in-failed`, as A1's check. The check is one function in `lib/navigation`, shared with A1 (**inferred**). An invalid or missing value is treated as absent, silently | URL | `?returnTo=/w/ws_01/approvals` in the scenarios |
| Page title | text | — | The `title` of the navigation entry that matches the path [06 §3.2]. No match: the row shows the address only | `config/navigation.ts` | none |
| Address | text | — | The path, no more than the path and query keys already in `returnTo`, 13/20 muted, one line, truncated with a tooltip [MP 7] | URL | none |

Times: none shown, so no time zone is named. Missing data: the page row is omitted, never replaced with a placeholder.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Sign in again | Click or Enter on the primary button | Phase 3: opens `/sign-in?returnTo=<valid returnTo>`. Phase 6: starts the sign-in through the session handler (06 §3.1, path not named); returning from it lands on `returnTo` [ADR 0005 §1, §8] | anyone | none | The page changes; the button shows `aria-busy` while the handler answers | Critical banner (section 8). The person stays on A6 and nothing is lost |
| Open Service status or Privacy | Click on a footer link | As set in the A1 spec | anyone | none | — | — |

Opening A6 clears nothing. Drafts follow ADR 0009 C14 (section 8).

## 8. States

Scenarios come from the toolbar (06 §7, §13). A6 has no data fetch, so only the scenarios below change it.

| State | When | Exact copy |
| --- | --- | --- |
| Default, idle | Reason `idle` (O14 ran out) | Title "You were signed out". Line "Your session ended because you were away for a while." |
| Default, limit | Reason `limit` (12 hours since sign-in) | Title "You were signed out". Line "Your session reached its 12-hour limit, so it signed you out. Sign in again to carry on." |
| Default, lost | Reason `lost` (401, or stream closed and check failed) | Title "You were signed out". Line "CellScribe could not confirm your session, so it signed you out." |
| Page row | `returnTo` is valid | Label "Page you were on". Value "{page title}" and the address. Help under the button "You'll come back to this page." |
| Draft note (info banner) | Always shown. It says no more than C14 gives (**proposed copy**) | "Text you typed and had not saved is kept in this tab for a short time. It comes back if you sign in as the same person. Files you were uploading are not kept." |
| Empty | No valid `returnTo` | The page row, its help line and the sentence about returning are left out. Button unchanged. Sign-in leads to the start page |
| Loading | The button after a click | The button shows its spinner and `aria-busy`; label unchanged |
| Error | Starting sign-in fails, or the network is down (the web has no offline state [06 §9]) | Critical banner. Title "Couldn't start sign-in". Line "Nothing was lost. Try again." Reference line, if the answer has a trace ID: "Reference {traceId}" |
| Validation | `returnTo` is not a same-origin path | Nothing is shown. The value is dropped, as for Empty |
| Not applicable | No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Success | Anyone may open it; it holds no data and no approval; the page is left on success |

Drafts, said once [ADR 0009 C14; 06 §5]: unsent drafts are tab-scoped. They hold only what the user typed, are keyed by user, workspace and form, have a size cap and a short lifetime, and are discarded if a different user signs in. A session that ends is not a sign-out, so they stay. They are cleared on sign-out, workspace switch and save. The banner promises no more than that, and gives no duration or size because no source sets them (open question A6-2).

The idle time (30 minutes, P98) and the longest life (12 hours, P121) are held in configuration and owned by the web tier's session record (ADR 0010). Only the `limit` copy names a number, and it reads the configured value.

## 9. Overlays and emails

None opened. O14 leads here when it runs out. No email.

## 10. Responsive behaviour

The page follows A1's card layout: 48 block padding, and 20 inline from 768 and 16 below [A1 · section 10; 02 · DS4]. The 28/24/16 page padding is for app pages [02 · DS4]. Touch targets are already 44; footer links grow their hit area to 44 for coarse pointers [02 · DS5].

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | Card 420 wide, centred. Test widths 1440 and 1280 |
| Laptop, 1024 to 1279 | Same |
| Tablet, 768 to 1023 | Same |
| Phone, under 768 | Card fills the width minus 16 each side; the logo, title and button keep their sizes. Footer links wrap, centred. The ambient background shows its poster alone [06 §11]. Test width 390 |

## 11. Motion

- None of its own. Button hover and press use `--dur-fast`; the loading icon uses `animate-spinner` [05 §8].
- The ambient background belongs to the `(auth)` layout: poster first, paused for reduced motion, hidden tabs and data saver [06 §11].
- Reduced motion: no change here; the background stays on its poster. There is no list stagger.

## 12. Accessibility

- Landmarks: `main` holds a `section` labelled by the `h1`, as in A1; the footer is `footer`.
- Focus moves to the `h1` (`tabindex="-1"`) when the app replaces a page with A6, so a screen reader hears the reason first. The `h1` shows no ring for programmatic focus; every other control shows `--focus-ring`.
- Tab order: the Sign in again button, then the footer links.
- The error banner is `role="alert"`. No other live region is needed.
- Document title "Session expired · CellScribe" from the navigation entry.
- Contrast: AA in Midnight and Daylight. Solid surfaces and reduced transparency: the card becomes solid, with no blur (P43). The info banner keeps its icon and a word, not colour alone.

## 13. Acceptance criteria, tests and open questions

Acceptance criteria and tests:

| # | Criterion | Test |
| --- | --- | --- |
| 1 | A 401 on a page's main data replaces the page with A6 and keeps `returnTo` | "A6 opens on a 401 with the page you were on" |
| 2 | O14 running out shows A6 with the idle copy | "A6 shows the idle reason after O14 runs out" |
| 3 | A stream that closes and fails the session check shows the lost copy | "A6 shows the lost reason when the stream closes and the check fails" |
| 4 | A valid `returnTo` shows the page title and the address, and the button leads to sign-in with the same `returnTo` | "A6 shows the page you were on and returns to it" |
| 5 | `//host`, `https://host`, `/\host` and `javascript:` are dropped; the page row is left out | "A6 ignores a returnTo that is not a same-origin path" |
| 6 | The draft note is always shown and gives no duration | "A6 tells the person what happens to unsaved work" |
| 7 | A draft kept before the expiry is back after the same user signs in, and gone after a different user signs in | "A6 flow keeps a draft for the same user and drops it for another" |
| 8 | Focus lands on the `h1` when A6 replaces a page | "A6 moves focus to the heading" |
| 9 | A failure to start sign-in shows the critical banner and keeps the page | "A6 shows an error when sign-in cannot start" |
| 10 | No axe violation (serious or critical) in both themes at 1440 and 390 | "A6 passes accessibility checks in both themes" |
| 11 | The five widths show no overflow; the card is 420 at most | "A6 holds its layout at the test widths" |
| 12 | Opened with a valid session, A6 sends the person on to `returnTo`, or to `/` without one | "A6 sends a signed-in person on to the page" |
| 13 | The reason `limit` shows the 12-hour copy | "A6 shows the limit reason after 12 hours" |

Open questions, none for the user:
- **A6-2 · Draft lifetime and size cap.** C14 names a short lifetime and a size cap but gives no value. They are set where the drafts store is specified, at step 2.5; the copy names neither.
- **A6-4 · The `reason` field.** Part of the session store's shape, settled with 06 Q7 at step 2.5. It now holds `idle`, `limit` and `lost`.

Settled by ADR 0010 (20 Nov 2026):
- **A6 · O14-Q3 · ADR 0010:** the session's longest life is 12 hours from sign-in (P121); A6 gains the reason `limit`; Keycloak's maximum session is set to match.

Settled in the group review (main thread, 19 Nov 2026):
- A6-1: "Sign in again" opens A1 with `returnTo` in Phase 3; once Keycloak serves sign-in, it starts the session handler's sign-in instead [02 · P2; ADR 0005].
- A6-3: opened with a valid session, A6 sends the person on (section 6).
- A6-5: the draft note always shows, so A6 reads no workspace storage [06 §5].

**Built in batch 3.2** (25 Nov 2026):

- The page answers with `Referrer-Policy: no-referrer`, since `returnTo` can carry a token's path.
