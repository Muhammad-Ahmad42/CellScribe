# Batch 3.1 · code review, first pass

Reviewed 23 Nov 2026 by an independent Opus agent reading the working tree; it ran 252 unit tests and nothing in a browser. Paths are under `apps/web/src/features/` unless noted.

## Blocking

1. **External replies go out unconfirmed.** `waiting-for-you-panel.tsx:44` and `reply-main.tsx:60` post the decision at once. E7 AC6 and F5 AC5 require O6 first (planned in 3.4). `f5-reply.spec.ts:70` asserts the unconfirmed send.
2. **D4's decision reaches no other screen.** `notes-service.mock.ts:72` raises no `approval.decided`, though the approval ID matches E7's, so the rail, D1 and E7 keep 3; E7's approvals do not reach D4 either. The mock's E6 lists ignore the decision (`:49`). `use-worklist-resource.ts:17`, `use-source.ts:23` and `use-reports.ts:24` only `load()`, a no-op on held data, and follow events only while mounted. Approve on D4, press "Open results": E6 still shows "Waiting for you". This also happens live. Fix: emit and follow the event; refetch on mount, as approvals' `openStore` does.
3. **A 412 never recovers.** D4 save (`use-note-edit.ts:70`) and D4 reject (`use-note-reject.ts:78`) do not refresh, so the stale version or hash is resent each time. E7 reject keeps the item captured at opening (`use-reject-opener.ts:14`). F5 is correct. Fix: refresh on 412; read the current item at submit.
4. **28 named acceptance tests do not exist** (see below), besides the pixel matches.

## Should fix

5. `approvals/store/approval-actions.ts:26`: an event that refreshes the list during "Show more" leaves `more.status` at "loading", and the button stays stuck. `approvals-store.ts:65` can also request over the contract's limit of 200.
6. `run-issues-table.tsx:71`: choosing a severity swaps the whole card, toolbar and live region included, for a skeleton; focus is lost. Keep the toolbar mounted.
7. `run-issues-table.tsx:102`: the empty state's "Open the report" links to the same E6 page, not G2.
8. `issue-body.tsx:74`: the cause's "Reject" is enabled and does nothing. Withhold it until O8.
9. `load-view.ts:58,77`: a load being `checking` with no run shows a critical "Load failed. No analysis ran." Branch on the state.
10. Missing shown as a value: `load-card-body.tsx:44` (ring 0, "0 out of 100"); `heatmap-view.ts:31` (no data drawn as normal).
11. `episodes-section.tsx:21`: sparkline days come from `checked_at` minus 24 h in UTC, so an older run gets wrong days and shading. Use the run's day.
12. Double decisions: `use-reply-decision.ts:37` and `use-note-approve.ts:45` re-enable buttons before the reload; a second click gets a false "Someone already decided".
13. `use-note-ticks.ts:26`: two quick ticks send the same If-Match; the second gets 412. Serialise.
14. F5's live announcements are unimplemented: `reply-words.ts:115` loads unused words (AC17).
15. F5's mock ignores the role preset (`reply-regulator.ts:224`): an engineer can approve (AC10).
16. `issues-service.mock.ts:31`: almost any ID shows NR_0412_2; the http twin gives 404. Most E6 and D1 rows open the wrong issue.
17. Editors: no unsaved-changes guard (D4, F5); D4 does not return focus or clear its problem on Cancel (`use-note-edit.ts:77`). O7 drafts (`lib/approvals/reject-drafts.ts`) are memory only, so a sign-in reload loses them (P35).
18. D4: "Go to the note" has copy but is never rendered (D4-Q4); the 409/412 banner is never cleared (`use-note-approve.ts:65`); chart ticks use a fixed step of 10 (`trend-data.ts:7`), so 0.7% is drawn on −5 to 10 and 1,760 users give some 170 lines.
19. D4 and F5 set `document.title` once. E6's `useDocumentTitle` exists because the framework overwrites it. Share it.
20. `useMoreFailure` (`run-issues-table.tsx:30`) depends on a new function each render, so the toast repeats; it omits the cause line. While loading, it announces "8 of 8".
21. E7 and F5 on 403: the button never turns disabled; only 404, 409 and 412 reload.

## Minor

- Ungated or reasonless: "All fault signatures", the action library; "See what is missing" is hidden, not disabled; Review; "Open the email run"; E6's impact dash.
- E7: a live "Reports" chip sets an unparsed `?type=` (`use-approval-view.ts:21`).
- F5: timeline and author times lack `time` elements and the zone; the partial line drops the day; "the" and " or " are hard-coded.
- E6: PDF downloads instead of opening O9; the cause cell is not a button.
- `checked_at` is read only by D1's card and item 11.

## Architecture and shared files

- No feature imports another; sizes pass. Three approvals UI files import `../services` (constants only).
- Duplicates for `lib` or `components`: `PartError` ×3, `SeverityPill` ×2, `reasonLabelOf` ×2, `fillWords`/`fillTemplate`, zone and minute clocks, source hooks ×2. `worklist/lib/format-figures.ts` repeats `lib/format` and differs: `waitedText` can say "0 min".
- No clobbering found in the shared files.

## Tests that promise more than they check, and tests that are missing

**Missing.** D1: worklist link, top issues, reduced motion. E6: ranking, severity, group, show all, opens D4, V1 link, live decision. D4: impact, figure source, cause feedback, ticks, partial/stale/superseded, signatures, live. E7: O6. F5: O6, crumbs, email run, live decisions. O7: placement, opener results, drawer, keyboard, widths, axe.

| Test | What it actually checks |
| --- | --- |
| A1 "…wrong password and MVP" | never opens MVP |
| D1 "the rail and E7 agree" | never opens E7 |
| D1 "refreshes one card per live event" | compares event arrays; emits nothing |
| D1 "keeps the page working…" | no other card; Retry unpressed |
| D1 "places its regions" | 3 boxes; no header or Top issues |
| D1 "hides the V1 cards" | not y 367/1124 or "Open results" |
| D1 "five widths" | no phone cards or grids |
| D1 "…with its reason" (Upload); line test | reason, tooltip unread |
| D1, E7 axe | wait for `networkidle`; mocks use no network |
| E6 widths and axe | await "Summary", which the skeleton also has |
| E6 "keeps working when one part fails" | only the run read; no part fails |
| E6 "shows the report's state" | sent and none only |
| E6 "downloads and exports" | no export |
| E6 "empty states" | stat lines only |
| E6 "each note state" | no Rejected/Expired; no notes table |
| D4 "marks Analyses" | no `aria-current` or E1 link |
| D4 "edits…keeps the text" | store only; second If-Match unchecked (hides 3) |
| D4 unit "rejects through O7" | renders a fixture |
| D4 "each decided note" | approved only |
| D4/F5 held figure | disabled reason unread |
| E7 "opens each item type's page" | 3 of 9; two expect no `?from=` |
| E7 "tab and type in the URL" | reads `?tab=`; no write or type |
| E7 "follows live events" | decided only; no focus check |
| E7 "handles a failed decision" | copy only; no reload |
| E7 "empty states" | one of three panels |
| E7 "hides V1/V2 types" | no rows, rules or O6 |
| E7/F5 approve | D1 (and, for F5, E7) unchecked |
| F5 "a role cannot take" | Manager only |
| F5 "reviews internal and complaint replies" | only the external 404 |
| F5 "loading, error, access denied…" | no loading, denied or Retry |
| F5 "edits…on a conflict" | no conflict; a second test covers 412, not If-Match |
| F5 "failed decision" | no 404 or reload |
| F5 "send state" | banner only; no steps or live move |
| F5 "each figure's source" | one link |
| E7/F5 "by keyboard" | no focus after a decision |
| O7 "closes on Cancel…" | Cancel never clicked |
| O7 "keeps what was typed" | no reopen or clear |
| O7 "handles a failed rejection" | mapping only |
| O7 "each subject type" | 4 of 6; no chips |

Spec errors found on the way: E7 AC2's cards 2 and 3 are 144 high (the third at y 575) in the corrected reference, so the test is right; D4 AC8's If-Match contradicts the content-hash contract.

**Not read:** kit internals (no baseline to judge additivity); CSS, generated fixtures, copy against the specs line by line, `lib/forms` tests, the contract beyond parameters and enums; nothing in a browser.
