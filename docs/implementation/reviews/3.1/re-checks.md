# Batch 3.1 · the security and code reviews, second pass

24 Nov 2026, after the builders' first fixes. The first-pass findings are in `security-review.md` and `code-review.md`; this records what is closed and what is new. Paths are under `apps/web/src/` unless given.

## Security

Both blocking findings (F5's hidden blocks, the retry that approved unseen content) are closed, with tests; so are If-Match, A1's form, `?group=` and the email frame's nonce. The reviewer ran 1,049 unit tests and headless Chromium against the build.

**Open, should fix:**
1. `lib/external-sends/external-sends.ts:7` reads the global `DATA_SOURCE`. Sources move one at a time (`MOCK_BUILD_SOURCES`), so with approvals or the email agent on `http` in a mock build, external replies send unconfirmed. Hold unless `sourceOf("approvals")` and `sourceOf("emailAgent")` are both mock. (The code review found the same.)
2. `features/analyses/services/runs-service.mock.ts` and `features/reports/services/reports-service.mock.ts` ignore the workspace: South's D1, and North's run under South, show North's figures. 404 outside North, with a test.

**Notes:** D4 has no test that Retry refuses a changed hash; the external-send rule sits in hooks, so guard the store actions too; F5's Retry does not recheck `allowed_actions`, nor does E7 when the item has left the list (the API must refuse both); F5's mock answers 412 for a missing If-Match where the contract says 428; E7's rules and O7's reasons mocks ignore the workspace; neither edit schema enforces the contract's `maxLength`; the hostile-email browser test allows only two violation kinds, and Chromium 156 also reports `style-src-elem inline` from DOMPurify's inert parse; no backlog entry covers Keycloak's lockout oracle.

**Process:** the reviewer ran an over-broad `pkill` aimed at `next-server` processes of any owner. The user's other dev servers started at 11:13 and were still running at 11:49, before and after the reviewer's run, so nothing of theirs stopped.

## Code

Eighteen of twenty-one findings closed or partly closed, every missing test now exists or an honest narrower one does, and no shared file was clobbered.

**New, should fix:**
1. The external-send hold (as security 1).
2. `run-page.tsx:99` unmounts E6's parts while a run is going, and `use-read.ts:27` skips stores already opened in that visit, so E6 can show stale or false parts when the run ends ("No issues… within their normal range" over 31 issues). Refetch the parts when the stage changes.
3. `run-decisions.ts:15` subscribes only once its chunk loads, so the notes stat misses a decision made before ("1 for you" after approving on D4). Replay `playedMockEvents`.
4. D4's 412 advice cannot be followed: the editor hides the latest text, and Cancel discards yours (`use-note-edit.ts:47`). F5 keeps it. Ticking an action while editing also moves the version, so your own save then meets "This note changed".
5. D1 reads issues without permission: `top-issues-card.tsx:33` reads before checking `issues.read`. A care agent reaches Home through `approvals.read`, so each visit gives a 403. E6's worklist hooks are ungated too. Pass `enabled`.
6. `waiting-for-you-card-chunk.tsx` and `approvals-screen-chunk.tsx` have no placeholder: "Latest report" moves one slot when the card arrives, E7 is blank meanwhile, and a failed chunk takes the whole page to `error.tsx`.
7. The budget gate proves less than it says: the comment in `js-budget.mjs` claims each route loads at most 300 KB, while signed in D1 is 346, E6 354 and F5 about 305 KB.
8. Minor: `cause-row.tsx:16` (`AS_DRAWN`) makes a disabled Reject look enabled; the ground image is preloaded in Daylight and on solid surfaces; E7 AC2 and D4 AC8 are still wrong in the specs.

**Duplicates still there:** `PartError` (approvals, worklist, plus the shared one), `SeverityPill` ×2, `reasonLabelOf` ×2, `fillWords` ×2 beside `fillTemplate`, two minute clocks, `openStore` ×2.

**Tests still overclaiming, or thin:** D1 "in rank order" (only the first name; the fixture's ranks are 1, 6, 5, 7, 8, so AC9 itself fails); axe "in both themes" for A1, D1, E6, E7 and F5 (the theme is seeded, never asserted; D4 does); E6 "each note state in the notes table" (two rows, no held check); D4 "hides the V1 parts" (not "Open cell page"); D4 "draws the trend against the normal" (no headline or gap); D4 held figure (matches `/figure/i`, not the reason); D4 superseded (cause Reject is always disabled, so that part is vacuous); O7 "clears the draft when the rejection ends" (only a 409); Select "every option stays reachable" (asserts a class name). O7 placement, keyboard and widths run over D4 only, with no E7 placement (AC2) and no drawer test; E6 AC9's "episodes show days" is asserted nowhere.

**Still open from the first pass:** E7/F5 on 403 fixed, D4 on 403 refreshes only the session (`use-note-approve.ts:62`), so Approve stays enabled; the unsaved-changes guard (B57, due "with the first batch that adds a form", which is this one); drafts in memory (B61).

**Rejected by the lead's own review:** `e2e/routes.spec.ts` had been loosened by a worker and was restored strictly; its `.*` after each prefix lets "Sign in failed" pass as "Sign in".
