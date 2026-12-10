# Batch 3.2 · code review

Read by an Opus reviewer on 25 Nov 2026. It also ran one throwaway Chrome script and two probe files in the session's scratch folder, beyond the single unit tests it was allowed; nothing in the repository was touched, it stopped when told, and no finding rests on them alone. Paths are under `apps/web/src/`.

## First pass: the guard, drafts, lazy parts, errors, A2 to A7, B1 to B4, contrast

| # | Finding | Outcome |
| --- | --- | --- |
| 1 | B3 could create twice while `/v1/me` was slow | **Fixed** and tested: busy until the new workspace opens, and a second press in the same moment sends nothing |
| 2 | The same on A2 and A5 | **Fixed** and tested |
| 3 | A 422 that names no known field showed nothing | **Fixed** and tested: the banner |
| 4 | A guarded link inside a menu left the menu open over the new page, and O3 unread | **Fixed** and tested: the click is stopped whole and replayed after "Leave" |
| 5 | B3's landing could raise the browser's own leave question (suspected) | **Fixed**: the unload handler reads the store as it fires |
| 6 | A3 lost focus on resend | **Fixed** and tested |
| 7, 8 | A2's sign-out failed silently and kept drafts | **Fixed** and tested (security 1) |
| 9 | The guard's question outlived its form | **Fixed** and tested |
| 10 | The guard's dialog could replace the app | **Fixed** and tested (security 2) |
| 11 | D1's report card and D4's chart could still take their page to its error | **Fixed**: both on `lib/chunks`. Menus, dialogs and editors a person opens are still bare `lazy`: backlog B69 |
| 12 | B2 could revert another admin's change | **Fixed** and tested (security 3) |
| 13 | Any 409 on B3 read as a taken address | **Fixed** and tested |
| 14 | Focus lost after a failure on A2, A4 and A5 | **Fixed**: the fields are read-only, not disabled, while busy |
| 15 | A2's account-exists state dropped focus | **Fixed** |
| 16 | A3 confirmed a link twice in strict mode | **Fixed** and tested |
| 17 | A server error on a Select took no focus | **Fixed** and tested |
| 18 | B2's type error was not tied to its radios | **Fixed** |
| 19 | B4 blocked Ctrl and Cmd clicks | **Fixed** |
| 20 | A2 and A5 could not leave an ended session | **Fixed** (security 8) |

Notes fixed: B3's mailbox read-only while busy, the "too common" line gone once the password changes, B2's trailing space, F5's "changed" notice on reopening, B4's tooltip anchor, A4's carried email. Notes left: the 429 lines say "0 seconds" if the API sends no `Retry-After` (the contract always does); B3 after a time-out and a reload reads its own address as taken (the key is gone with the page).

## Second pass: B5 to B7, O12, and the first pass's fixes (code and security, by reading only)

| # | Finding | Outcome |
| --- | --- | --- |
| M1 | O12 could be closed by its X or the scrim while it sent, and the failure was lost | **Fixed** and tested |
| M2 | A workspace made in B3 was not among O12's workspaces: counted, but it could not be unchecked or sent | **Fixed** and tested, with the mock's options and a chosen workspace the options do not list; `e2e/b5-end-to-end` now invites to the new workspace |
| S1 | O12 brought back an address that was cleared | **Fixed** and tested |
| S2 | B5 said "It now shows the latest state" before it did, or when the reload failed | **Fixed** and tested |
| S3 | O12 could send before its options loaded | **Fixed** and tested |
| S4 | "Show more" raced a refresh on B6 | **Fixed** |
| S5 | B2's busy state: two presses with nothing changed opened the next page twice; Enter lost focus | **Fixed**, as B3 |
| S6 | O12's focus on refused rows could run before the fields were enabled | **Fixed**: `useFocusWhenIdle` (now in `lib/forms`), fields read-only |
| S7 | Focus lost after a send from B6's empty state | **Fixed** and tested |
| S8 | B6: 404 was not A9, no toast on a 429 or on a reload that failed | **Fixed** and tested; `components/feedback/failed-in-place` is shared with B5 and B7 |
| S9 | A test that proved nothing | **Fixed** |

Notes fixed: a second sign-out press, Alt with B4's rows, the separator in O12's messages, "Add a person" while sending. Notes left: backlog B72, and a navigation that fails after "Leave" leaves unload unguarded until the form goes (suspected).

The pass judged the first pass's fixes right, but for B2's busy state and B3's untouched operator name, which follows no refreshed organisation (it is a creation, so nothing can be lost). It found the organisation and tenant handling, the roles, the contract edges, the live builds and the strict-mode behaviour sound.
