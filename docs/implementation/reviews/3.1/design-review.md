# Batch 3.1 · design review, first look

Reviewed 24 Nov 2026 by the design-reviewer agent on a mock build, after the full round (1,604 unit and 535 browser tests pass; 25 of 26 captures). **FAIL: 12 open failures.** `f5 … approved-and-sent` in Midnight is 0.109 % and not counted: one-level edges, visible only in the diff. Paths are under `apps/web/src/`; WL is `features/worklist/components`, EA is `features/email-agent/components`.

## Fail

| # | Screen, width, theme | Found (rule) | Fix |
| --- | --- | --- | --- |
| 1 | O7, short viewports, both | The dialog ignores `max-h-full` and nothing scrolls. 640×400: the danger button sits at y 423, unreachable. 390×480: its lower 23 px are cut (O7 §10) | `components/overlays/dialog.tsx`: bound the grid row (`grid-rows-[minmax(0,1fr)]`) |
| 2 | D1, E6, D4, E7, F5, 390 and 768 touch | Hit areas are the drawn size: Buttons 32 or 40, Chips 32, segments 30, source links 24 or 28, cell links 18 to 20, checkboxes about 36. Only A1's show-password and the frame grow to 44 (DS5, each §10) | `TOUCH_TARGET` in Button, Chip, SegmentedControl, Tabs, Checkbox and links (coarse pointers only, no 1440 change) |
| 3 | D4, 390 | Chart 316×97, labels about 6 px, three days. Spec §4.3: 196 high, 11/14 labels, first and last day | `components/data-viz/trend-chart.tsx`, `trend-axes.tsx` |
| 4 | E7, 390 | The selected tab is not kept in view: "Decided today" spans 333–476, scrollLeft 0, on load and by arrow key (§10) | `features/approvals/components/approval-tabs.tsx` |
| 5 | E7 390; D1, E6 1440 | Focus rings are clipped. Tabs show one vertical line. Table frames show only the top line (E6 issues: top and bottom). E6's last "Open" loses its bottom | Inset ring in `components/ui/table.tsx:55` and for the scrolling tab list |
| 6 | F5, 1440×900 | Focusing the disabled "Approve and send" scrolls the page, so the tooltip closes: no reason, no `aria-describedby`. Hover works (F5, D4 §12) | `components/ui/action-button.tsx`: a permanent hidden reason, always described |
| 7 | D4 error, all widths | ErrorState is 600 high with Retry at its foot: `basis-detail-main` in a column | `WL/issue-analysis.tsx:76` |
| 8 | F5, partial | Copy lacks "for 17 Nov". Drawn bare on the image, unlike the D1, E6 and D4 banner; its link measures 4.17:1 | `EA/reply-head.tsx:48`, `messages/en/email-agent.json:44` |
| 9 | D4, editing | The number-check banner and "Data used / Not checked" disappear; §4.3 says they stay | `WL/note-card.tsx:84` |
| 10 | E6, 390 | Issue cards are not links and do not lift. "82%" lacks "High ·". The "Not enough data" pill stretches (§10, §11) | `WL/run-issue-card.tsx`, `cause-meter.tsx` |
| 11 | D4, F5, E6 loading | Skeletons are generic blocks, not §8's shapes; D4 has no Evidence or signature shape. CLS on the default load passes (worst 0.069, D4 390) | `WL/issue-skeleton.tsx`, `EA/reply-skeleton.tsx`, the episodes skeleton |
| 12 | Midnight contrast | B48 is due per designed screen; no record in `reviews/3.1`. Enabled text under 4.5:1, below. Axe cannot see these | Record it; fix the built ones; ask the user on the drawn ones |

For 12. **Drawn, so the reference itself fails:** D4 "Critical" header pill 3.35; tinted cards: Mist 4.24 to 4.41, "Open approvals" 4.14 (E6's label 3.70 at 768). **Built:** E7 390 "All types" 3.74; banner links 3.85 (D1 stale, 390) to 4.48; D1 empty line 4.32; O7 placeholder 3.93.

## Minor

- A1: the company button's text enters its padding at 390, spills past the border at 360 and 320.
- F5 editing shows "Reply text" twice (`EA/draft-head.tsx`).
- E6 empty: nested card, with "Open the report" outside it (`WL/run-issues-empty.tsx:24`).
- E7 error: count and chip skeletons keep pulsing.
- P59: D4's tooltip omits "(UTC+03:00)"; D1's and E6's are not keyboard-reachable; D4 puts `aria-label` on a plain span.
- E6, D4: table frames are tab stops when nothing overflows.
- Error pages (E6, D4, F5) have no `h1`.
- Complaint-reply fixtures: "0 of 0 figures match" beside "6 of 6", "External reply: a manager approves", avatar "C(", "Waiting for A manager".
- D1 at MVP announces "1 items".
- F5's HTML email: system font, text flush to its frame, fixed height.

## Notes

- E6 §10's table widths are wrong: the table needs 1057, so it scrolls 75 at 1280, not 16. "Review" clips at 1280 and 1024.
- Literals: `aspect-[640/196]` twice, `text-[color:revert]`, and an inline-size token as iframe height.
- Held figures leave "fell to in the same hours" (as specified).
- D4 empty shows NR_0412_2's impact counts.
- O8, so cause Reject and E6's cause button, is batch 3.3.

## Coverage

Checked on all: 1440, 1280, 1024, 768, 390; both themes; solid surfaces; reduced transparency and motion. Axe found no serious or critical violation in any captured state. No sideways scroll. Rule 9 holds. A1 passed with one minor; D1 failed on 2, 5, 12; E6 on 2, 5, 10, 11, 12; D4 on 2, 3, 7, 9, 11, 12; E7 on 2, 4, 5, 12; F5 on 2, 6, 8, 11; O7 on 1, 12. `data-current`, the disabled secondary on glass and the `relative` tab list look right.

**Not checked:** kit additivity against a baseline; screen-reader output; right-to-left; real devices; live events, the group filter and conflict writes beyond O7 on D4; computed values against `tokens.json` one by one; A1's video and unverified, disabled or locked redirects; E7's decision-failure toasts; every state in Daylight.
