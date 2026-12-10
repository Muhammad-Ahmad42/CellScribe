# O14 · Session ending

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O14 · Session ending [INV · O14] |
| Opened from | The session store, shortly before an idle session ends [INV · O14; 06 §5]. Mounted at the root, over any signed-in page: the app frame's pages and the `(setup)` pages B1 to B4 [C1 §4.3; B1 §9]. Never on A1 to A7, which have no session [A1 §9] |
| URL state | None [06b · O14]. When it runs out, A6 replaces the page with `?returnTo=` the page's path [A6 §3] |
| Release | MVP, no flag [INV · O14; 06b · O14] |
| Label | inferred [INV · O14: "the time left and Stay signed in; unsaved edits are kept"]. The form and copy are drawn [board dialogs-and-feedback]. Silent renewal with the warning kept is decided [0009 · C14; ADR 0005 §8]. The idle time and the warning's lead are approved, P98 [02 · Values no source gives]. The limit form is **proposed** (O14-Q3) |
| Can see it | Anyone signed in |
| Can act on it | Anyone signed in; no capability |

## 2. Reference

Drawn on the Dialogs and feedback board, "Session ending" [board dialogs-and-feedback]:
- A glass dialog in the `alertdialog` role, labelled by its title, laid out as a row: 600 wide, padding 16 × 20, gap 16, centred in its stage. No scrim is drawn.
- A text block: the title "Your session ends in 2:00" in the dialog title style with tabular numerals; under it the Mist 12/16 line "Unsaved edits are kept.".
- The tertiary Button "Sign out", then the primary Button "Stay signed in".

Files: `reference/extracted/boards/dialogs-and-feedback.html`; screenshots `reference/screenshots/dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`. The kit lists it as `SessionEnding`, a `glass` bar `max-w-session-bar` [components · Feedback; 05 §10; 05b §7.4].

## 3. Purpose, entry points and exits

Warn a person who has been away that their session is about to end, let them stay signed in with one action, and tell them that what they typed is kept [INV · O14].

**The session rules** (the idle time, the warning, the one clock and the renewal are approved, P98; the rest is proposed unless marked; O14-Q2):
- **Idle** means a pointer, key, touch or scroll event in a visible CellScribe tab (ADR 0010 · O14-Q2). Background traffic never counts: the event stream, refetches after events, the counts (inferred: otherwise an open tab would never be idle).
- **Idle time** 30 minutes (P98), held in configuration. A self-hosted realm may set its own, as it may set password rules (P45); O14 follows whatever `expiresAt` says.
- **Longest life** 12 hours from sign-in (P121; ADR 0010), whatever the activity. The web tier's session record owns the idle and the maximum clocks; Keycloak's maximum session is set to match.
- **Silent renewal.** While the person is active, the browser sends an "active" mark to the session handler at most once every 60 seconds, and only that mark moves the idle clock. Refreshing a token never extends the session; the stream and background refetches never renew. O14 never shows while the person is active [0009 · C14; ADR 0005 §3; ADR 0010 · O14-Q2].
- **The warning** opens 2 minutes before the end, as the board's "2:00". Once it shows, only "Stay signed in" (or Escape; approved, P98) renews: moving the pointer does not, so the choice is the person's [WCAG 2.2.1].
- **One clock per browser.** Activity in any tab counts; "Stay signed in" in one tab closes O14 in the others; the end shows A6 in all, since they share the session cookie [ADR 0005 §2] (approved, P98). Tabs share times by broadcast, never workspace data [ADR 0004]. The web tier's clock is the authority and signs out at Keycloak on expiry.
- **The time left** is worked out from `expiresAt` against the clock at each tick, so a throttled background tab is right the moment it is seen (inferred).

**Entry.** The store opens O14 when `expiresAt` is 2 minutes away; in Phase 3, the toolbar's "Bring the session's end close" sets it so [06 §13].

**Exits.**
- "Stay signed in": the page as it was, focus back where it was.
- "Sign out": A1, after the unsaved-changes guard [A1 §3].
- Time runs out: A6 with reason `idle`: "You were signed out" · "Your session ended because you were away for a while." At the 12-hour limit, reason `limit`: "Your session reached its 12-hour limit, so it signed you out. Sign in again to carry on." [A6 §8]. Drafts are kept in the tab under P35 and come back after the same person signs in [0009 · C14; A6 §8].

## 4. Layout

**Kind and size.** A modal `Dialog` in the `alertdialog` role, drawn as the bar: `glass rounded-lg flex flex-row items-center gap-4 py-4 px-card-inline w-full max-w-session-bar` (600; padding 16 × 20 as drawn) [05 §10; 05b §7.4]. Centred in the viewport inside `p-dialog-viewport` (20), at `z-(--z-dialog)` and rendered after every other layer, so it sits above an open dialog; the Demo data badge stays above it [C1 §4.3].
- **No scrim**, as drawn (inferred): the page stays visible and is inert while O14 is open.
- **Parts:** a text block `flex-1 min-w-0 flex flex-col`: the title in `text-dialog-title tabular-nums`, the line in `text-meta text-text-muted`; then the tertiary `Button` "Sign out"; then the primary `Button` "Stay signed in".
- **Blur budget.** At most two blurred layers [MP 6.12]. While O14 is open, every other floating layer (an open dialog, O11, a drawer, the glass top bar) keeps its fill without its blur, P56's rule applied (inferred). A menu or popover open when O14 appears closes, as the dialog takes focus.
- Daylight, reduced transparency and solid surfaces: the bar turns solid, with the same geometry [05 §7].

## 5. Components

- Kit [components; 05 §10]: `Dialog` (the `alertdialog` form), `Button` (tertiary, primary), `VisuallyHidden`, `Toast`. No new component.
- Icons: none of its own; `circle-x` for the renew failure, proposed for the step 2.2 mapping [05 §9].
- Code home: a kit composition [06 §2.2]: `components/feedback/session-ending.tsx`, mounted by the root layout, driven by the session store in `lib/session`: `status`, `expiresAt`, `limitAt`, and the actions `renew`, `signOut` and `recordActivity` [06 §5]. The activity tracker and the tab clock live in `lib/session` (inferred). It imports no service: the store does [06 §2.3]. Copy namespace `shell`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Expires at | RFC 3339, UTC | — | not shown; drives the warning | the session store's `expiresAt` [06 §5]; Phase 3 the mock session service; Phase 6 the session status handler and an expiry header on forwarded answers (06 Q7) | `lib/session/mocks/session.fixtures.ts` · `sessionFixtures.ready` (30 minutes ahead), `.endingSoon` (2:00 left; proposed) |
| Limit at | RFC 3339, UTC | — | not shown; picks the limit form when it falls inside the warning | the session's longest life, 12 hours from sign-in (P121); from a status handler that never renews it, with an expiry header (ADR 0010 · O14-Q3) | `.endingAtLimit` (proposed) |
| Time left | seconds | — | "m:ss": "2:00", "1:05", "0:09"; tabular | computed from `expiresAt` and the clock | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (08:40; ends 08:42) |
| Warning lead | 120 | seconds | — | `config/session.ts` (approved, P98); the idle time itself is the realm's | none: configuration |
| Reason at the end | `idle` or `limit` | — | A6's idle copy, or A6's limit copy | the store, beside `status` [A6 §6] | `sessionFixtures.expiredIdle`, `.expiredLimit` |
| Unsaved input | drafts | — | the line's promise | the drafts store under P35: kept when the session ends, cleared on sign-out [0009 · C14] | — |
| Error | `AppError` | seconds | the renew failure | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.unavailable` |

- **Phase 3.** The mock session service sets `expiresAt` to the last activity plus 30 minutes; the toolbar's "Bring the session's end close" sets it 2 minutes ahead, and "End the session" ends it at once [06 §5, §13].
- No time of day is shown, so no zone is named.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Stay signed in | The primary, which has focus on open; Enter; Escape (proposed) | The store's `renew` through the session handler [0009 · C14; ADR 0005 §8]; `expiresAt` moves on; O14 closes in every tab; focus returns to the element that had it, or to `main` when that element is gone | anyone signed in | none | O14 closes; the status "You're still signed in." | Network, time-out or 5xx: the line becomes the failure line (section 8), the count goes on and the primary stays the retry. A 401: A6 with reason `lost` [A6 §8] |
| Sign out | The tertiary | The shared unsaved-changes guard when a form holds input, since signing out clears drafts [06 §10; 0009 · C14] (inferred); then the store's `signOut` and A1, as O2 does | anyone signed in | the guard only | A1 shows | Alert toast "Couldn't sign you out. Try again." with "Retry" (O2's) |
| Let it run out | The count reaches 0:00 | The store moves to `expired` with reason `idle`, or `limit` at the longest life; A6 replaces the page with `returnTo` | — | none | A6's idle copy | — |
| Keep working (limit form) | The primary of the limit form | Closes O14 without renewing; the session still ends at its limit (P121) | anyone signed in | none | O14 closes | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Counting | 2:00 or less left | Title "Your session ends in 2:00", counting down each second. Line "Unsaved edits are kept." Buttons "Sign out", "Stay signed in" [board dialogs-and-feedback] | `sessionFixtures.endingSoon` |
| Renewing | after "Stay signed in" | The primary in its loading form, its label kept; the status says "Keeping you signed in" | slow |
| Renew failed | the renew fails | `circle-x` in `critical` and the line "Couldn't keep you signed in. The request timed out. Try again." (06 §9's cause line; "The connection dropped." or "The server ran into a problem." for the others). The count goes on | error |
| At the limit | the session reaches its 12-hour life within the warning | Title "Your session ends in {m:ss}". Line "This session has reached its 12-hour limit. Sign in again when it ends; unsaved edits are kept." Buttons "Sign out", "Keep working" | `sessionFixtures.endingAtLimit` |
| Ended | 0:00 | A6 replaces the page [A6 §8] | `sessionFixtures.expiredIdle` |
| Renewed elsewhere | "Stay signed in" in another tab | O14 closes here too, with no announcement | two tabs |
| Not applicable | Loading, Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation | O14 reads only the session store and holds no data or form; a lost connection shows as the renew failure [06 §9] | — |

## 9. Overlays and emails

- O14 opens over any overlay and opens none itself; the unsaved-changes guard on "Sign out" is a form rule [06 §10]. Open menus and popovers (O1 to O4) close when it opens; an open dialog stays under it (inferred).
- It leads to A6 or A1. No email is sent.

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | The 600 bar, centred, in one row |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; the bar keeps 600 inside the 20 viewport padding. Buttons grow their hit area to 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The full width inside the 20 viewport padding (350 at 390), centred. The text block on top; under it the two buttons stacked at full width, the main one last, as O9 stacks its actions [O9 §10; 02b §5] |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42).

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| The bar | Opens | Scale 0.98 to 1 with a fade at `--dur-panel`, `ease-enter` (the Dialogs preset; no scrim) | Fade |
| The bar | Closes | Fade at `--dur-panel`, `ease-exit` | Fade |
| The count | Each second | The digits change in place, tabular, with no motion | The same |
| Busy primary | Renewing | Its icon spins (`animate-spinner`) | A still icon; the status says it |

## 12. Accessibility

- **Role.** `role="alertdialog"`, `aria-modal="true"`, labelled by the title and described by the line [board dialogs-and-feedback]. Opening is announced once, with both; the changing title is not read again.
- **Focus.** On open, focus moves to "Stay signed in", the safe choice. Focus is trapped and the page behind is inert. On close, focus returns to where it was, or to `main` [C1 §12].
- **Keyboard.** Tab moves between "Sign out" and "Stay signed in"; Enter or Space acts; Escape stays signed in (approved, P98), since the person is clearly there.
- **Live region.** One polite `role="status"` (`VisuallyHidden`) says "1 minute left." at 1:00 and "30 seconds left." at 0:30, and "You're still signed in." after a renewal; nothing each second. The renew failure line is `role="alert"`.
- **Timing.** Two minutes and one simple action meet WCAG 2.2.1 Timing Adjustable. The count uses tabular numerals, so the bar does not shift [05 §4.3].
- **Contrast and preferences.** AA in both themes; Mist on glass keeps 5.2:1 [05 §7]. Solid under reduced transparency or solid surfaces. `focus-visible:focus-ring` on both buttons.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With 2:00 left, O14 opens over the page with the board's copy, and focus is on "Stay signed in" | "O14 opens two minutes before the session ends" |
| 2 | The count follows `expiresAt` and the clock, also after the tab was hidden | "O14 counts down from the session's end" |
| 3 | "Stay signed in" renews once, closes O14 and returns focus; Escape does the same | "O14 keeps the person signed in" |
| 4 | A failed renewal shows the failure line and keeps counting; a 401 shows A6 with the lost copy | "O14 reports a failed renewal" |
| 5 | Reaching 0:00 shows A6 with the idle copy and `returnTo`; a typed draft comes back after signing in as the same person | Playwright: "O14 to A6 and back keeps the draft" |
| 6 | "Sign out" with a form holding input raises the guard first, then shows A1 | Playwright: "O14 signs out after the unsaved-changes guard" |
| 7 | Activity in one tab keeps O14 closed in another; "Stay signed in" in one closes it in both | Playwright: "O14 shares one clock across tabs" |
| 8 | The event stream and background refetches alone never keep a session from ending | "O14 ignores background traffic as activity" |
| 9 | O14 opens above an open dialog, which keeps its fill without blur; open menus close | Playwright: "O14 opens above other overlays within the blur budget" |
| 10 | The status announces "1 minute left." and "30 seconds left." once each | "O14 announces the time left sparingly" |
| 11 | At the limit, the limit form shows and "Keep working" closes it without renewing | "O14 shows the session's time limit" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; at 390 the buttons stack, the main one last | Playwright: "O14 at the test widths" |
| 13 | No serious or critical axe violation in both themes, counting and with the failure line | Playwright: "O14 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O14-Q1 · P98:** 30 minutes idle; the warning 2 minutes before; one clock across tabs; once the warning shows, only "Stay signed in" or Escape renews. A self-hosted realm may still set its own times.

**Settled by ADR 0010 (20 Nov 2026):**

- **O14-Q2 · ADR 0010:** activity is a pointer, key, touch or scroll event in a visible tab; the browser sends an "active" mark at most once per 60 s; the idle clock lives in the web tier's session record and moves only on that mark; refreshing a token never extends the session; tabs share times by broadcast; the web tier's clock signs out at Keycloak on expiry. P98 stands.
- **O14-Q3 · ADR 0010 (P121):** the session's longest life is 12 hours from sign-in; `limitAt` comes from a status handler that never renews, with an expiry header; A6 gains the reason `limit`; Keycloak's maximum session is set to match.

**For a later step:**

- **O14-Q4 · Phase 4:** the realm's idle and maximum times, checked against the Keycloak documentation and recorded in an ADR.
- **O14-Q5 · Step 2.5:** the session handler's renew route and the `active` mark, beside 06 §3.1's sign-in, callback, sign-out and status; the fixtures `.endingSoon` and `.endingAtLimit`.

**Built in batch 3.2** (25 Nov 2026):

- "Sign out" asks first when a form holds input ("Sign out without saving?", P179); "Stay" returns to the warning.
