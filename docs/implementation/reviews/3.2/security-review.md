# Batch 3.2 · security review

Read by the security reviewer on 25 Nov 2026 from the working tree; no server or test was run. A second pass, with the code review, follows below. Paths are under `apps/web/src/` unless they say otherwise.

## First pass: A2 to A7, B1 to B4, the guard, the drafts, the contract

Verdict then: not passed, 2 must fix, 10 should fix, nothing critical.

| # | Finding | Outcome |
| --- | --- | --- |
| 1 | A2's "Sign out and continue" bypassed the one sign-out: drafts stayed, and a live build always failed, silently | **Fixed.** `lib/sign-out` takes a target; a failure shows a line (copy proposed); the mock's sign-out clears its viewer |
| 2 | The guard's dialog was bare `lazy` in the root layout: a failed chunk could take the app to `global-error` and stop a sign-out | **Fixed.** It is a chunk of its own; if it cannot load, the browser's own box asks |
| 3 | B2's draft and its save after a 412 could put back another admin's change | **Fixed.** The draft holds only what was changed; untouched fields follow the server; only changed fields are sent |
| 4 | B3's draft was read through the validating schema, so a half-filled one was lost | **Fixed** |
| 5 | `dropAllDrafts` left ended or unreadable text in the tab | **Fixed** |
| 6 | C14 says no fetched data in a draft: one keystroke keeps F5's whole reply or D4's note | **For the user** (P180). B2 and B3 keep changed fields only |
| 7 | The invitation's token travels in `/sign-in?returnTo=…`, a page with a referrer | **Fixed.** A2, A3, A5, A6 and sign-in answer with `Referrer-Policy: no-referrer` (`e2e/scaffold.spec.ts`) |
| 8 | After A5 or an A2 join the app opened by soft navigation, though the person may have changed | **Fixed.** A full load of `/?notice=…`; the start page shows the toast |
| 9 | A2 compared addresses with case | **Fixed** |
| 10 | B2's and B3's mocks answered without the capability, and took a duplicate address | **Fixed** |
| 11 | P47's typed address against ADR 0010's random part: the 409 tells any admin which addresses exist | **For the user** (P181) |
| 12 | Workspace, operator and region names may hold control or direction characters, links or addresses, and appear in M1 and on A2 | **For the user** (P184) |

Notes: the question outliving its form, the 409 read by its type, the silent 422, the 401 on accept and the viewer cookie after sign-out are **fixed**. A3's link can be spent by a mail scanner that runs scripts: for Keycloak's step (Phase 4). Drafts in another tab outlive a sign-out until that tab loads `/v1/me` or 12 hours pass: in ADR 0018. The browser's Back button is covered by the drafts only (06 §10). `account_exists` in the preview: P185.

Found sound: the live build's aliases (no mock, fixture, viewer cookie or common-password list reaches it), passwords and tokens (never in a store, a draft, storage or an error report), `returnTo`, A4's and A7's answers, one accept at a time with its key, the guard's order on sign-out and switch, drafts by user, scope and form, the permission gates, `inert`, problem pointers, and the preview's `security: []` with its limits in the contract.

## Second pass: B5 to B7, O12 and the fixes

Read together with the code review's second pass ([code-review.md](code-review.md)). No security finding of its own: no XSS sink, no address or token in a URL or a title, fixed words only in `?created` and `?notice`, capabilities resolved through the workspace's own organisation, links to other workspaces refused, no mock or `dev/` code in a live build. The two must-fix findings (O12 closing while it sends; a new workspace that could not be invited to) were correctness, and are fixed. Both first-pass must-fix findings are judged right.

**Verdict: passed**, with P180, P181 and P184 for the user.
