# ADR 0018 · Sign-in and setup (batch 3.2)

- **Status:** accepted by the user on 26 Nov 2026, with the batch 3.2 report and P177 to P188 as recommended (02c §12; `reviews/3.2/report.md`).
- **Scope:** the first fixes (B57, B61, B64, B65's limit, B66, P161, P162, P171, P174), A2 to A7, A8 and A9 checked, B1 to B7, and O12 (P176). The user said "go" on 25 Nov 2026. No new package.

## Decisions

1. **The guard is one gate under the root layout.** A form says `useUnsaved(dirty)`; the store counts the forms that hold input. The gate catches a click on a link to another page in the capture phase at the document, before Next or a menu sees it, stops it whole, asks, and replays the same click after "Leave", so a menu closes and an item is marked read as it would have been. A link that is gone by then is opened by its path. The browser's unload reads the store as it fires. Forms' own buttons, O1, O2 and O14 ask through `useConfirmLeave()`. A question closes as "Stay" when the form it is about is gone or clean. Its dialog is a chunk of its own, and the browser's box asks if it cannot load.
2. **Back is not guarded.** The App Router gives no way to hold it. The draft is what protects the text (P179).
3. **Drafts are a tab's session storage** (P35, 0009 · C14), one list under one key, per user, scope and form: 12 hours, 64 K characters together, the oldest first out (P179). A form reads its draft through a plain schema of its own. B2, B3 and O12 keep only what the person changed; D4's note and F5's reply keep their text (P180). Signing out, switching, saving and sending clear them; another person's are dropped when `/v1/me` arrives. A draft in another tab outlives a sign-out until that tab loads `/v1/me` or the 12 hours pass.
4. **One sign-out.** `lib/sign-out` runs the guard, the session store, then a full load of A1, or of A2's own page for "Sign out and continue". O2, O14, B1 to B4 and A2 use it.
5. **After A2 and A5 the app opens by a full load**, as after A1, since the person may have changed. The start page takes `?notice=joined` or `?notice=passwordSaved`, fixed words only, and shows the toast.
6. **A page a link opens sends no referrer.** A2, A3, A5, A6 and sign-in (which carries `returnTo`) answer with `Referrer-Policy: no-referrer`; a token never enters a title, a store, a draft or an error report.
7. **The sign-in cards are drawn by the server**, each in its own chunk (`next/dynamic`), since the card is the whole page: a page without script still shows it. The parts of the framed pages stay on `lib/chunks`, each failing for itself (B64), with D1's report card and D4's chart moved there too.
8. **A form stays busy until it has left.** After a success the next page is on its way, and a second press must not create, accept or save twice. Fields are read-only while busy, not disabled, so focus stays; a refused field takes focus once the form is idle (`useFocusWhenIdle`).
9. **Only what the person changed is sent.** B2 compares with the newest organisation, and fields nobody touched follow it, so saving after a 412 reverts no one's change.
10. **What Radix hides behind a menu is inert too** (`useInertBehind`, B66): nothing hidden can take focus.
11. **Contrast on the Midnight image** (P161, P174; values P178). The tinted card, the pressed chip, the placeholder and D4's header pill take colours the image does not show through; text drawn on the image takes `ground-text`, five soft Night shadows, which a filled control takes off again (`plain-text`). `scripts/design/ground-contrast.mjs` measures every text at four widths with the pulse at its peak. The references follow (P177).
12. **Created workspaces survive a full load in mock builds only**, kept by `dev/toolbar` (06d L8 bans session storage elsewhere), so B3 to Home runs on fixtures.
13. **The contract** gains the organisation, the workspace creation, the setup and its steps, and the invitations (lists, sends, the options, the preview and the accept): 9 paths and 27 schemas, additive; the points no source decides are P181 to P185.
14. **`AppError` carries the problem's `type` and the errors' `codes`**, so a form tells two conflicts apart and words its own messages; `fields` is filled on 409 too.
15. **The web app's modules are marked as having no side effects** (P187), CSS and the Zod setup excepted, so a page loads only the client parts it uses from a feature's one entry. A module that must run for its effect joins the list in `apps/web/package.json`.
16. **A dialog taller than the window scrolls as a whole, at every width**; O12's rows keep 160 px while no banner shows, and its banner stands above the actions.

## Approved with the report, 26 Nov 2026

- **P177, P178:** the corrected references draw the ground in a layer of their own, as the app does; the contrast values stand. P160's recorded exception is no longer needed.
- **P179, P180:** the guard's words and behaviour and the drafts' life and size stand; D4's note and F5's reply keep their whole text as a draft.
- **P181, P182, P184, P185:** with the API in Phase 4 (backlog B74, B75): the typed mailbox address with a per-person limit of tries, an invitation's "Join {organisation}" state, the rule for names typed by an admin, and the refused mailbox names.
- **P183, P186, P187:** the contract's additions, the choices where the specs were silent and the no-side-effects mark stand.
- **P188:** the budget allows 305 KB for the signed-out sign-in pages until Phase 4's measure (B63); the icon tables are split in batch 3.3 (B73).

## Consequences

- A new form calls `useUnsaved` and, when it keeps input across pages, `useDraft` with a schema that accepts a half-filled form.
- A new page a link opens joins `LINK_PAGES` in `next.config.ts`.
- A batch that builds a screen with data adds its route to `scripts/checks/data-routes.json`; B5, B6 and B7 are there.
- Menus, dialogs and editors a person opens are still bare `lazy` (backlog B69).
