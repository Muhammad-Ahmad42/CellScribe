# Design cleanup · first pass · 7 Dec 2026

On the user's instruction to remove generic styling and extras, and to improve icons, colour, readability and workflow. Choices: ADR 0026. Nothing is committed.

## Done

- **Skills:** `frontend-design` and `design-cleanup` added to the project.
- **Icons:** the whole app moved from Lucide to Phosphor.
- **Colour:** a neutral base in both themes; green for the main action, blue for links and charts, red and amber for problems.
- **Decoration:** the globe and rail lines are much fainter.
- **Readability:** worklist KPI names no longer wrap to three lines.
- **Consistency:** "Reject" is red on every screen that has it as a quiet button.

## Checks

- Typecheck, lint, token tests and rule checks pass.
- Unit tests: the full run had 3305 passing and 3 failing while the machine was overloaded; those files and the two the pre-stop check named then passed alone (37 of 37). The last two worklist edits came after the full run; the worklist tests were rerun.

## Extras removed (check these)

| Screen | Removed |
| --- | --- |
| Email agent | The second "Open emails" link on "Today by type" (the header button stays). It opened the list filtered to today |
| Email agent | The "Emails" row in "Email agent pages" (the header button stays) |
| Home | The name in the greeting no longer looks like a link |
| Home | The logo-like icon before "Key KPIs" |
| Worklist | The small confidence meter, on screens under 1600 wide; the word and percentage stay |

## Looked at

Home, analysis results, worklist, one issue, approvals and email agent in Midnight; Home and approvals in Daylight; all at 1440, and the worklist also at 1280. Home and the worklist were looked at again after the last fixes.

## Not done

- Other screens were not looked at; apart from the worklist, widths other than 1440 were not checked.
- At 1280 the worklist's Status column is off to the side until you scroll. Not compared with before.
- No browser tests, accessibility scans, size budget or comparison with the design baselines. The six designed screens' baselines no longer match and need recording again once the look is approved.
- Emails (`packages/emails`) and the field app keep the old green palette.
- `docs/design/redesign/README.md` and 05 still describe the old colours and Lucide; ADR 0026 ranks above them until they are rewritten.
- In Daylight the bright green is weak against white (2.5:1) where it is used for small marks. This was so before.

## Left for the next pass

- Many lines are strings joined with "·".
- Home's "Upload files" and "Open today's report" sit disabled at the top when no data has arrived.
- The side rail has 14 items.

# Second pass · readability on every screen · 8 Dec 2026

All screens were photographed and measured at 1440 in Midnight with demo data. Nothing is committed.

## Done

| Screen | Was | Now |
| --- | --- | --- |
| Changes | Names cut to a few letters ("Tilt +…") | Full names |
| Home, Manager overview | Severity hidden off the side of Top issues | Visible |
| Manager overview | Fifth card alone on a second row | One row of five |
| Change verification | Result column off the side | Visible |
| Capacity forecast | Chart labels too small to read | Normal size |
| Processing queue | "When" column cut off | Visible |
| Emails, Sent replies | Subjects cut off; State partly hidden at 1280 | Two lines; visible |
| Integrations, Audit log, Service health, Fault signatures | Last columns or text cut off | Visible, wrapped |
| Home at 1280 | "Mbps" fell to its own line, a chart crossed its card | Even cards |

## Moved or hidden to make room (check these)

Under 1600 wide: the side cards of Home, Manager overview, Changes and the processing queue sit below their list; the forecast's row trend lines and the Emails "Files" column are hidden; change verification shows sample counts under the test. Detail: ADR 0026.

## Checks

- Unit tests 3309 of 3309 (507 files, 164 s), token tests 12 of 12, typecheck, lint and rule checks (8040 files) pass. No tool directives added.
- One test was updated (D10 now holds the sample counts in two places, one shown per width). One test was added (a narrow chart keeps its own width).
- The 12 changed screens were measured at 1440: none scrolls sideways. At 1280 Emails and Sent replies scroll 10 px, which is padding only.
- Pictures: `second-pass-1440-a.png`, `second-pass-1440-b.png` in this folder.

## Decision for you

Buttons a role may not use are shown greyed (Reassign on every row of Team workload, Retry, Replace, Add a document and others).

- (a) Keep as they are.
- (b) Hide the per-row ones where a "View only" line already explains; keep page-level ones greyed. **Recommended.**
- (c) Hide all of them.

## Not done

- Widths under 1280, Daylight beyond three screens, browser tests, accessibility scans, size budget and design baselines.
- The screen specs were not rewritten; ADR 0026 ranks above them.
- Lines joined with "·" are unchanged. The side rail is unchanged: it is already grouped.
- New analysis, Upload files and the deployment page were not seen (the demo role may not open them).

# Third pass · shared parts, aligned rows, shorter pages · 8 Dec 2026

On the user's instruction: reuse the same buttons and fields, line up sizes in a row, and let long content scroll inside its card instead of making the page long. Nothing is committed.

## Long pages (1440 × 900, height in px)

| Screen | Was | Now |
| --- | --- | --- |
| Organisation roles | 8594 | 1421 |
| Sent replies | 4408 | 912 |
| Changes | 3934 | 1310 |
| Episode | 2780 | 1309 |
| Capacity forecast | 2700 | 936 |
| Emails | 2528 | 912 |
| Reports | 2392 | 912 |
| Analyses | 2387 | 912 |
| Short settings pages | 1245 | 941 |

- A table with a fixed header now scrolls inside its own card (from tablet width up); quarantine and complaints lists do too.
- The settings menu stays in place and scrolls on its own, keeping the current item in view.
- Fixed on the way: hidden screen-reader labels in lower rows stretched the page into empty space.

## Rows and sizes

- View toggles are 40 high, the same as the dropdowns beside them.
- Equal card heights on Progress and Capacity forecast.
- Aligned: Home's report buttons, Team workload's "Open worklist", the recipient-list link in email agent settings, the "Next" column on Schedules.
- Change verification: the gap above "How it was compared" is gone.

## Shared parts

| Part | Used for |
| --- | --- |
| `TextButton` (new) | Names and figures that open something, in 7 places |
| `SelectBox` (new) | Every row and card checkbox |
| `ScrollList` (new) | Long lists that scroll in their card |
| `IconButton` | Remove on the chosen cells of a field visit |

- "Pause" and "Resume" are the same button style everywhere (schedules, alert rules, mailbox).
- Form fields already used the shared field and dropdown; the only hand-built inputs left are two file pickers.

## Checks

- Unit tests 3309 of 3309 (507 files), token tests 12 of 12, typecheck, lint and rule checks (8043 files) pass. No tool directives added.
- At 1440 with scrollbars shown, only the report preview scrolls sideways (it did before this pass).
- Pictures: `third-pass-emails-1440.png`, `third-pass-schedules-1440.png` in this folder.

## Problems that remain

- At 1280, 11 screens have a table that scrolls sideways inside its card (19 to 186 px): worklist, report preview, episode, roles, analysis results, email agent, compliance packs, capacity forecast, audit log, email detail, issue (B91). The second pass measured mainly at 1440 and with scrollbars hidden, so it did not show these; the new in-card scrollbar adds about 15 px on long lists.
- Workspace access still stacks "Change role" over "Remove access": side by side would cut email addresses.
- Detail pages (issue, email, change, service health) are still longer than one screen. They are separate sections, not lists.

## Not done

- Widths under 1280, Daylight, browser tests, accessibility scans, size budget and design baselines.

## Decisions for you

- The 1280 tables (B91): (a) fix them next, hiding or wrapping the least needed column on each, **recommended**; (b) leave them.
- Greyed buttons (second pass, above): still open.

Both were taken as recommended on 8 Dec 2026; see the fourth pass.

# Fourth pass · tables at 1280, greyed row buttons · 8 Dec 2026

On the user's "do the recommended". Nothing is committed.

## Sideways scroll

At 1280 and 1440, with scrollbars shown, nothing scrolls sideways: 64 screens, then 27 tabs and view toggles.

- The 11 screens of B91: tight columns wrap; the report's sheet tabs wrap onto a second line.
- Four more found on second tabs, which earlier passes did not open: the cell page's "Issues and causes", Approvals "Waiting for others" and "Decided today", and the report's "Episodes" sheet.

## Moved or hidden to make room (check these)

| Where | Change |
| --- | --- |
| Worklist, table under 1040 wide (so at 1280, not at 1440) | The "14 days" trend column is hidden; the likely cause sits over its confidence |
| Report preview, analysis results | All four figure cards are in one row (one was alone on a second) |
| Every figure card | The number sits right under its label, so numbers line up across a row |

## Row buttons under "View only"

Rows no longer draw a button the role may not use: team workload (Reassign), processing queue (Retry), approvals (Approve, Reject), schedules and alert rules (Pause, Resume), action library (Edit, Retire), the sender allowlist (Remove). Page-level buttons and forms stay greyed with their reason. Held emails, complaints and compliance packs are unchanged: they have one set of buttons, not one per row.

## Checks

- Unit tests 3311 of 3311 (508 files), token tests 12 of 12, typecheck, lint and rule checks (8047 files) pass. No tool directives added.
- Five tests that expected greyed row buttons now expect none. Two tests were added for the new switch (`HideWithheld`).
- Pictures: `fourth-pass-worklist-1280.png`, `fourth-pass-view-only-1280.png` in this folder.

## Not done

- Widths under 1280, Daylight, browser tests, accessibility scans, size budget and design baselines.
- The screen specs still say these row buttons show greyed; ADR 0026 ranks above them until they are rewritten.
