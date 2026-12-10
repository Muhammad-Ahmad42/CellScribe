# M4 · Scheduled report

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M4.

## 1. Identity

| | |
| --- | --- |
| ID and name | M4 · Scheduled report [INV · M4] |
| Trigger | A schedule in J12 comes due: the scheduler enqueues `schedule_due`, then `report` builds and `send` delivers [07 §7; J12 §3]. Daily at its local time (07:00 in the fixtures), weekly on its weekday, monthly on its day from the 1st to the 28th (approved, P81). Under M4-Q1 (approved, P111; O10-Q6), also an on-demand report from O10 sent to a list once built |
| Sender | From name "CellScribe" at the deployment's sender address, set with backlog B15; no `Reply-To` (approved, 05c §4, P106). `notifications@mail.cellscribe.example` in the fixtures (**proposed**). The V2 white-label's sender name and domain are not built [DID · White-label] |
| Recipients | Every address on the schedule's recipient list (J11), approved and internal only in the MVP (approved, P80) [INV · M4]. One message per address, so no address shows another's (**inferred**, 05c E-A2) |
| Release | MVP, no flag. External lists wait for `external_sends` in V1 (M4-Q9) |
| Label | confirmed [INV · M4; PLAN · Functionality map, "Schedules and alert rules", "Reports"] |
| Turned off in J2 | Yes, for a member: the "Reports" row [J2 §6]. An address that belongs to no member can't turn it off; a workspace admin changes the list in J11 (**proposed**) |

## 2. Reference

No email is drawn. M4 uses the frame of 05c with J20's branding: `EmailHeader` `workspace`, the operator's name and logo through `BrandMark` (approved, P65, P84). The body follows "Result summary · E6 Analysis results" [patterns · E6] in its smallest form: the headline counts of E6's and G2's stat cards, and the first rows of E6's issues table, five as on D1's Top issues card [board e6-analysis-results; board d1-home]. It summarises the report and does not repeat it: the report is attached, and G2 shows it [INV · M4, G2].

## 3. Purpose, trigger and links

Deliver a built report to its list at the schedule's time, with the files attached and a short summary of what needs attention [INV · M4; PLAN · Functionality map].

- **What a report covers** (approved, P81): a daily report the day before; a weekly one the seven days before it goes out; a monthly one the previous calendar month [J12 §8].
- **Formats.** The schedule's `formats`, Excel, PDF or both, and its `pdf_theme`, light unless dark is chosen [J12 §6; 02 · S9, I10].
- **The daily reply and the 07:00 report** (approved, P81, J12-Q3). The agent's daily reply (M6) answers the OSS email in its thread once the run ends, to J10's approved internal list, with unapproved notes marked "pending review" [02 · N1]. M4 goes at the schedule's time to the schedule's list, with the files. Both go out; the lists may differ, and a person on both gets both. M4's subject never starts with "Re:", so the two never thread together (inferred).
- **Held reports.** When a report waits for approval (which ones wait is O10-Q4 and G1-Q1, for the architect), nothing goes at the schedule's time: M8 goes to the approver, G1 and G2 show "Waiting for review", and M4 goes once the report is approved, through its decision job [07 §11; G2 §8, §9; INV · E7]. Rejected or expired: no M4, and G2 says "Nothing was sent." [G2 §8].
- **Partial data.** With files missing at the schedule's time, the report waits up to a set time, then goes out marked partial ("3 of 4 files") [ARCH · When things go wrong]. Where the expected-file list lives and how long it waits is J12-Q4 (architect). M4 never goes out empty (J12-Q4's recommendation): with no report to send, the list gets nothing (M4-Q2, approved, P111).
- **Links.** One button, "Open the report", opens G2, `/w/[workspaceId]/reports/[reportId]` [06b · Emails]. A member's footer links J2, `/account/notification-preferences?workspace=[workspaceId]` [06b · J2; J2 §1]. Every link carries the workspace ID; a reader who is signed out signs in first and comes back [06b · Emails; F1]. The API builds the links from the route patterns (06 Q11).

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M4, top to bottom:

1. **Header**: `EmailHeader` `workspace`, "Sample Telecom", with or without the logo [J20 §4].
2. **Heading**, `h1`: "Daily KPI report for 17 Nov 2026".
3. **Summary**, a paragraph: the issue counts and what is attached.
4. **Partial notice**, only when partial: `EmailNotice` `warning` (section 5).
5. **Top issues**: `h2` "Top issues, ranked by impact" in `text-section-heading`, then `EmailIssueList` with up to five rows and, when there are more, one line in `text-meta`. With no issue, this part is left out.
6. **Facts**: `FactTable`: Period, Covers, Data health, Episodes, Notes, Attached, Built; then the line "Times in {zone} · UTC{offset}".
7. **Button**: `EmailButton` "Open the report", with the link fallback under it.
8. **Schedule line**, `text-meta`, `text-muted`: the schedule, or for an on-demand report its period.
9. **Footer**: `EmailFooter` `standard`: the why line; "Workspace: {name}"; the preferences line for a member; "Replies to this email aren't read."; "Sent by CellScribe".

## 5. Components

- **Shared parts** (05c §5, approved, P106): `EmailShell` `standard`, `EmailHeader` `workspace`, `EmailButton`, `FactTable` `numeric`, `EmailFooter` `standard`, `EmailNotice` `warning` and `EmailIssueList`.
- **Used here as follows:**
  - `EmailIssueList`. Ranked issues as stacked rows that read the same at any width and in Outlook. Each row, 12 apart: line 1, the rank, the cell (600) and the severity word in `text-body`; line 2, the KPI with its value against normal; line 3, the impact count and the likely cause with its confidence, both in `text-secondary`. No variants. Severity is a word in its status colour, never colour alone: "Critical" in `critical`, "Major" in `warning`, "Minor" in `text-muted` [05 §3.3]. It extends the Tables board's phone rows and D1's Top issues card [board tables · On a phone; board d1-home]. If the API assembles variants, it is a row fragment the API repeats (05c E-A1).
  - `EmailNotice` `warning`: a `warning-soft` cell padded 12 × 16, the lead "Partial data." in `warning` and 600, the word always written; the email form of the `PartialData` strip [05 §10].
- Template `packages/emails/emails/scheduled-report.tsx`, one component with a `kind` prop (`daily`, `weekly`, `monthly`, `on_demand`) and the variant props of section 8; copy in `packages/emails/messages/en.json`, namespace `scheduledReport`.

## 6. Data

Instants are UTC and shown in the workspace's zone, named once by the zone line; days are `YYYY-MM-DD` in that zone [06 §12]. A missing figure is "—" with its reason, never 0 [components · Table].

| Field | Type | Unit | Format | Source (module · table) | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace | `{ id, name }` | — | the subject's end and the footer, "North region"; the ID in the links | core · `core.workspace` | "North region"; `workspaceIds.northRegion` |
| Zone | IANA name | — | "Times in Asia/Riyadh · UTC+03:00" | core · `core.workspace.time_zone` | "Asia/Riyadh" |
| Branding | `{ display_name, logo }`, as the report was built | — | `BrandMark`; with no logo, the name alone | delivery · `delivery.branding`, kept on the report [07b · 1; G2 §6]; the logo's carriage is 05c E-A3 | "Sample Telecom", a 320 × 80 placeholder made in the fixture [J20 §6]; `.noLogo` |
| Report | `{ id, title, kind, period { from, to } }` | — | subject "{title} · {workspace}"; heading "Daily KPI report for 17 Nov 2026", "Weekly KPI report for 9 to 15 Nov 2026", "Monthly KPI report for October 2026" | delivery · `delivery.report`, its own kind and period [02 · N16; 07b · 2] | "Daily KPI report · 17 Nov" (`reportsFixtures.latestDaily`'s values) |
| Scope | `{ all }`, groups `{ id, name }[]` or `cell_count`; KPI slots or all | cells | "All cells · all KPIs"; "North cluster · all KPIs"; "12 cells · 3 KPIs" | the report's `scope` [G1 §6] | all cells, all KPIs |
| Counts | `{ issues, critical, major, minor, episodes, episode_cells, approved_notes, pending_notes }` | issues; episodes; cells; notes | section 8; a zero part is left out, as E6 | the report's `counts` [G2 §6] | 31; 4, 11, 16; 2, 32; 9, 6 |
| Data health | `health_score` 0 to 100; `cells { reported, expected }` for a day | points of 100; cells | "92 of 100 · 956 of 956 cells reported"; a period shows the score alone (**proposed**) | the report [PLAN · Functionality map: a score on every report; Reply format] | 92; 956 of 956 |
| Partial | `{ files_loaded, files_expected }` for a day, `{ days_partial, days }` for a period, or null | files; days | the notice and the subject's end | the report's `partial` [G1 §6; ARCH · When things go wrong] | `.partialDay`: 15 Nov, 3 of 4 files, 84 of 100, 717 of 956 cells (**proposed**); `.partialWeek`: 2 of 7 days |
| Top issues | up to five `{ rank, cell_name, kpi_name, value, normal, unit, impact_count, impact_unit, likely_cause { name, confidence_word, confidence_pct } or not_enough_data, severity }` | the KPI's unit; `failed`, `users`, `drops` | section 8; impact as a count with its word, never the score [02 · N14]; the confidence word from the API [02 · I9] | analysis · `analysis.issue`, `analysis.cause`, read through the report (**inferred** from the reply's "Top issues" [PLAN · Reply format]) | the first five rows of E6's `issuesFixtures.run17Nov` [E6 §6] |
| Built | RFC 3339, UTC | — | "18 Nov 2026 · 06:44" | the report's `built_at` [G2 §6] | 03:44 UTC |
| Attachments | `[{ file_name, media_type, size_bytes }]`; `pdf_theme` | bytes | "Excel and PDF", "Excel", "PDF", "PDF, dark"; no size shown | the schedule's `formats` and `pdf_theme` [07b · 1]; the files from object storage [04 §4] | `daily-kpi-report-north-region-2026-11-17.xlsx` and `.pdf`, light (names **proposed**) |
| Schedule | `{ name, cadence, at_local, weekday, month_day }`, or null on demand | — | the schedule line, J12's wording [J12 §8] | delivery · `delivery.schedule` [07b · 1] | "Daily KPI report", every day at 07:00 (`schedulesFixtures.northRegion`) |
| List | `{ id, name }` | — | the footer's first line | delivery · `delivery.recipient_list` [07b · 2] | "Optimisation team" |
| Recipient | `{ address, member }` | — | picks the footer; never shown | delivery · `delivery.recipient_list_member`, matched to a current member by address (**inferred**, 05c E-A2) | `muhammad.aziz@example.com` (a member); `noc.shift@operator.example` (not a member) [J11 §6] |
| Links | absolute `https` URLs | — | the button, the link text, the footer | built by the API from the route patterns (06 Q11) and the deployment's web address | `https://app.cellscribe.example/w/{northRegionId}/reports/{reportId}` |
| Sent | one row per message | — | not shown | delivery · `delivery.outbound` [04b] | — |

**Fixtures**, `packages/emails/fixtures/scheduled-report.fixtures.ts` · `scheduledReportFixtures`, all fake, on `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh); the package keeps its own copies, since it imports nothing from `apps/web`:
- `.daily` (default); `.weekly` ("Weekly KPI report · week 46", 9 to 15 Nov, 90 of 100, Mondays at 07:00, Excel [G1 §6; J12 §6]; counts 74: 9, 25, 40, **proposed**); `.monthly` ("Monthly KPI report · October 2026", 91 of 100, the 1st at 07:00, PDF; counts 62: 7, 21, 34, **proposed**); `.onDemand` (O10's "On-demand report · 11 to 17 Nov", North cluster, to RAN optimisation, Excel [O10 §6]).
- `.partialDay`; `.partialWeek`; `.excelOnly`; `.pdfDark`; `.noIssues`; `.fewIssues` (three); `.notEnoughData` (NR_0107_2, "1,204 drops", as row 5 [D1 §6; board e6-analysis-results]); `.noLogo`; `.notMember`; `.tooLarge`; `.longNames` (five rows with 40-character names and a 120-character workspace name, for the size check).

**Filling.** Each value HTML-escaped in the HTML part and as is in the text part; links built by the API from IDs, never from typed text (**inferred**) [MP 4 · Emails].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open the report | The button, or the link as text | G2 for the report; signed out, sign-in first, then G2 [06b · Emails] | `reports.read` (Readers) | none | G2 opens | Without `reports.read`, A8; an address with no account stops at A1; a report removed after its retention, A9 [DID · Retention] |
| Open an attachment | The mail client's attachment | The Excel or PDF file | none: it travels with the email | none | the file opens | the mail client's own |
| Notification preferences | The footer link, members only | J2 on this workspace [J2 §1] | signed in | none | J2 with the "Reports" row | — |

## 8. States

Each variant changes only the lines named; the rest stay as the default.

| Variant | When | Exact copy |
| --- | --- | --- |
| Default, daily | a daily schedule sends a built report | Subject "Daily KPI report · 17 Nov · North region". Preheader "31 issues, 4 of them critical. Data health 92 of 100. Excel and PDF attached." Heading "Daily KPI report for 17 Nov 2026". Summary "31 issues on 17 Nov: 4 critical, 11 major and 16 minor. The full report is attached as Excel and PDF." `h2` "Top issues, ranked by impact". Rows: "1. NR_0412_2 · Critical" / "PSCell change success 51.5% vs 74.5% normal" / "4,812 failed · Likely cause: Transport · High · 82%"; "2. NR_0415_1 · Critical" / "Downlink throughput 22 Mbps vs 58 Mbps normal" / "4,130 users · Likely cause: Transport · High · 71%"; "3. NR_0412_1 · Critical" / "PSCell change success 58.2% vs 75.1% normal" / "3,940 failed · Likely cause: Transport · High · 79%"; "4. NR_0413_3 · Critical" / "SgNB addition success 88.4% vs 97.6% normal" / "2,615 failed · Likely cause: Transport · High · 76%"; "5. NR_0291_3 · Major" / "Downlink throughput 38 Mbps vs 61 Mbps normal" / "3,380 users · Likely cause: Capacity · Medium · 64%" [board e6-analysis-results; board d1-home]. Line "Showing 5 of 31. The rest are in the attached report." Facts "Period" · "17 Nov 2026"; "Covers" · "All cells · all KPIs"; "Data health" · "92 of 100 · 956 of 956 cells reported"; "Episodes" · "2 network-wide, 32 cells"; "Notes" · "9 approved · 6 pending review"; "Attached" · "Excel and PDF"; "Built" · "18 Nov 2026 · 06:44". Zone line "Times in Asia/Riyadh · UTC+03:00". Button "Open the report"; "Or copy this link into your browser:" and the link. Schedule line "Sent on the schedule Daily KPI report, every day at 07:00." Footer "You get this because your address is on the Optimisation team list in North region." · "Workspace: North region" · "Choose which emails you get in Notification preferences." (the link on "Notification preferences") · "Replies to this email aren't read." · "Sent by CellScribe" |
| Confidence words | rows 2 to 4 | "High" for 71, 79 and 76 % is the fixture's word until I9's cut-offs are agreed; the API sends the word [02 · I9] |
| Not enough data | an issue with no likely cause | Line 3 reads "1,204 drops · Likely cause: not enough data" [board d1-home; INV · E] |
| Fewer than five | the report holds one to four issues | All rows show; no "Showing" line |
| No issues | the report holds none | Preheader "No issues. Data health 92 of 100. Excel and PDF attached." Summary "No issues on 17 Nov. All 956 cells stayed within their normal range. The full report is attached as Excel and PDF." [G2 §8]. No top issues part. "Episodes" · "None"; "Notes" · "None written" |
| Weekly | a weekly schedule | Subject "Weekly KPI report · week 46 · North region". Preheader "74 issues, 9 of them critical. Data health 90 of 100. Excel attached." Heading "Weekly KPI report for 9 to 15 Nov 2026". Summary "74 issues from 9 to 15 Nov: 9 critical, 25 major and 40 minor. The full report is attached as Excel." "Period" · "9 to 15 Nov 2026"; "Data health" · "90 of 100". Schedule line "Sent on the schedule Weekly KPI report, every Monday at 07:00." |
| Monthly | a monthly schedule | Subject "Monthly KPI report · October 2026 · North region". Preheader "62 issues, 7 of them critical. Data health 91 of 100. PDF attached." Heading "Monthly KPI report for October 2026". Summary "62 issues in October 2026: 7 critical, 21 major and 34 minor. The full report is attached as PDF." "Period" · "1 to 31 Oct 2026"; "Data health" · "91 of 100". Schedule line "Sent on the schedule Monthly KPI report, on the 1st of each month at 07:00." |
| On demand (M4-Q1) | O10 built a report for a list | Subject "On-demand report · 11 to 17 Nov · North region". Heading "On-demand report for 11 to 17 Nov 2026". "Covers" · "North cluster · all KPIs"; "Attached" · "Excel". Schedule line "Built on demand for 11 to 17 Nov 2026." Footer list "RAN optimisation" |
| Partial, a day | the report went out marked partial | Subject "Daily KPI report · 15 Nov · North region · partial data". Preheader "Partial data: 3 of 4 files loaded. 27 issues, 3 of them critical." (counts **proposed**). Notice "**Partial data.** 3 of 4 files loaded for 15 Nov; the ranking may change." [G2 §8]. "Data health" · "84 of 100 · 717 of 956 cells reported · 3 of 4 files" |
| Partial, a period | a weekly or monthly report with partial days | The subject ends "· partial data". Notice "**Partial data.** 2 of 7 days had missing files; the ranking may change." [G2 §8, proposed there] |
| Excel only; PDF dark | the schedule's formats | "…attached as Excel." and "Attached" · "Excel"; "Attached" · "PDF, dark" |
| Too large (M4-Q5) | the files pass the attachment limit (10 MB together, approved, P111) | The summary's second sentence "The files are too large to attach. Download them from the report." "Attached" · "Not attached: over 10 MB" |
| No logo | J20 holds no logo | The header shows "Sample Telecom" alone |
| Not a member | the address matches no member | Footer "You get this because your address is on the Optimisation team list in North region." · "Workspace: North region" · "To stop these emails, ask a workspace admin of North region to change the list." (in place of the preferences line) · "Replies to this email aren't read." · "Sent by CellScribe" |
| Not sent | held for approval, rejected, expired, the build failed, the schedule is paused, a delivery that failed three times | Nothing goes to the list. Held: M8 to the approver. The rest show on G1 and G2 ("Waiting for review", "Rejected", "Expired", "Build failed", "Not sent") [G1 §8; G2 §8]; a failed delivery retries with backoff first [ARCH · When things go wrong]; who is told after the third failure is 05c E-A4 |

Every variant has `lang="en"`, the subject as the document title, and the footer lines of 05c §3 item 8.

**Plain-text part**, default (the same words as the HTML, in order: the brand name on the first line, the name the header shows, and no preheader):

```
Sample Telecom

Daily KPI report for 17 Nov 2026

31 issues on 17 Nov: 4 critical, 11 major and 16 minor. The full report is attached as Excel and PDF.

Top issues, ranked by impact
1. NR_0412_2 · Critical
   PSCell change success 51.5% vs 74.5% normal
   4,812 failed · Likely cause: Transport · High · 82%
2. NR_0415_1 · Critical
   Downlink throughput 22 Mbps vs 58 Mbps normal
   4,130 users · Likely cause: Transport · High · 71%
3. NR_0412_1 · Critical
   PSCell change success 58.2% vs 75.1% normal
   3,940 failed · Likely cause: Transport · High · 79%
4. NR_0413_3 · Critical
   SgNB addition success 88.4% vs 97.6% normal
   2,615 failed · Likely cause: Transport · High · 76%
5. NR_0291_3 · Major
   Downlink throughput 38 Mbps vs 61 Mbps normal
   3,380 users · Likely cause: Capacity · Medium · 64%
Showing 5 of 31. The rest are in the attached report.

Period: 17 Nov 2026
Covers: All cells · all KPIs
Data health: 92 of 100 · 956 of 956 cells reported
Episodes: 2 network-wide, 32 cells
Notes: 9 approved · 6 pending review
Attached: Excel and PDF
Built: 18 Nov 2026 · 06:44
Times in Asia/Riyadh · UTC+03:00

Open the report
Or copy this link into your browser:
https://app.cellscribe.example/w/{northRegionId}/reports/{reportId}

Sent on the schedule Daily KPI report, every day at 07:00.

You get this because your address is on the Optimisation team list in North region.
Workspace: North region
Choose which emails you get in Notification preferences: https://app.cellscribe.example/account/notification-preferences?workspace={northRegionId}
Replies to this email aren't read.
Sent by CellScribe
```

The other variants change the same lines as their HTML; a partial report's text puts "Partial data. 3 of 4 files loaded for 15 Nov; the ranking may change." after the summary.

**Headers** (05c §4): `Auto-Submitted: auto-generated`, so out-of-office replies stay quiet and a list that holds a CellScribe mailbox never feeds its gate [ARCH · Email threats]; no `Reply-To`; no open or click tracking (**proposed**). The attachments are ordinary MIME parts, Excel first.

## 9. Overlays and emails

- **M8 Approval request** goes to the approver while a report is held; M4 follows the approval [INV · M8; 07 §11].
- **M6 Agent reply** carries the daily reply in the OSS thread; both go out (P81).
- **M10 Service alert** tells the workspace admins when the day's file is late or can't be read, which is why the report may go partial or not at all [INV · M10; 02 · N19].
- **M5 KPI alert** may reach the same list the same morning; nothing merges them.
- **O3:** the `report_sent` item, "Daily report sent" · "Optimisation team · 07:00", for everyone who may open G2, whatever J2 says (P96) [O3 §6.1].

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
The frame of 05c §2 sets the widths, the padding (24, and 16 under 480), the stacking of the facts, the full-width button, the light-only look and the hand check (05c §6, backlog B30). What is specific to M4:

| Client | Behaviour |
| --- | --- |
| Narrow, under 480 | Issue rows wrap within their lines; long names and the link wrap anywhere. A client that ignores media queries keeps the wide layout, which still reads |
| Dark-mode clients | The notice keeps its lead word and severity stays a word, so a forced inversion loses nothing |
| Images blocked | Only the logo is an image, and the name beside it is text; severity and partial data are words; the button is HTML |
| Outlook on Windows | The issue list as one table row per issue |

## 11. Motion

None. No animated image, no CSS animation or transition and no video; nothing to reduce.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M4:
- One `h1`, one `h2` ("Top issues, ranked by impact").
- The issue list is a layout table with `role="presentation"`, so a reader hears each row in order: rank, cell, severity, KPI, value, impact, cause. `FactTable` is a data table with row headers.
- The logo has `alt=""`, since the name beside it says "Sample Telecom" [J20 §12; G2 §12].
- Link text that makes sense alone: "Open the report" and "Notification preferences".
- The severity words in `critical` and `warning` on white pass AA for body text, and each is a word, never colour alone [05 §3.3]; the notice's lead in `warning` on `warning-soft` passes AA too.
- The plain-text part starts with the brand name, has no preheader, and carries every word.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | The default renders section 8's subject, preheader, heading, summary, five issue rows, the "Showing" line, the seven facts, the zone line, the button, the schedule line and the footer exactly | "M4 renders the daily report with its top issues and facts" |
| 2 | The text part holds the same words as the HTML, in the same order, the header and preheader aside, with the same URLs | "M4 text part matches its HTML" |
| 3 | Each variant of section 8 renders its lines: weekly, monthly, on demand, partial for a day and a period, no issues, fewer than five, not enough data, Excel only, PDF dark, too large, no logo, not a member | "M4 renders each variant" |
| 4 | With `.longNames` the HTML is under Gmail's 102 KB clip; the test fails at 90 KB (05c §4) | "M4 stays under Gmail's clip" |
| 5 | Every `href` is `https` on the web address: G2 under `/w/{workspaceId}/`, or J2 with `?workspace=`; no `mailto:`, no tracking parameter, no other link | "M4 links only to the report and J2" |
| 6 | No list address appears in the body | "M4 shows no member's address" |
| 7 | A partial report says so in the subject, the notice and the facts | "M4 marks partial data" |
| 8 | `lang`, one `h1`, `role="presentation"` on every layout table, the facts as a data table with row headers, `alt` empty on the logo; severity and partial data in words | "M4 meets the email accessibility rules" |
| 9 | One message per address on the list; a held report sends nothing until approved; a paused schedule sends nothing | pytest in `apps/api`: "M4 goes once per address, after approval when held" |
| 10 | The preview script delivers every fixture to Mailpit with both parts and the attachments | Integration, with `infra/`: "M4 previews in Mailpit" |
| 11 | The copy check finds no forbidden word in the message file | the rule checks |
| 12 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M4 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M4-Q1 · P111 (O10-Q6):** an on-demand report sent to a list from O10 uses M4's template, the subject the report's title and the schedule line "Built on demand for {period}."; J2's "Reports" line then reads "When a report is sent to your list".
- **M4-Q2 · P111:** when no report can be built at its time (no file, a file that couldn't be read, a failed build), nothing goes to the list, and G2 and O3 say why.
- **M4-Q3 · P111:** a late file after a partial send sends no second email; G2 marks "Data changed after sending" and the next report covers the day.
- **M4-Q4 · P111:** five top issues in the email, as D1's card; the rest are in the report.
- **M4-Q5 · P111:** attachments up to 10 MB for the files together; over that they stay in G2, the email carries a link only and says so. Check against the provider's limit with B15.

**For the architect, at the start of Phase 2 (02c §1):**
**Settled by ADR 0010 (20 Nov 2026):**
- **M4-Q6 · ADR 0010 (P123):** J10's reviewer-first switch holds every report sent to a list. When a held scheduled report expires is P110's (24 hours).
- **M4-Q7 · ADR 0010 (E4-Q3):** the schedule names the sources it waits for and the wait (90 minutes by default, 0 to 360).
- **E-A1 · ADR 0010:** parts assembled by the API with an auto-escaping, sandboxed template engine; a drift test renders every variant on both sides.
- **E-A2 · ADR 0010 (P125):** one message and one `delivery.outbound` row per address; a member's opt-out of report emails drops them from the list's send.
- **E-A4 · ADR 0010:** after a third failed send, the report is `failed` at stage `send`; a hard bounce goes on a workspace-scoped suppression list.

**For a later step:**
- **M4-Q8 · Contract (step 2.5):** the send payload of section 6, `top_issues` on the report, the attachment names, and `delivery.outbound`'s columns.
- **M4-Q9 · V1, external lists:** whether every scheduled send to an external list waits for a manager, as anything that leaves the company does [ARCH · Security, Roles; 02 · N2].
- **M4-Q10 · A `List-Unsubscribe` header** for large providers' bulk-sender rules, pointing at J2; with the provider (B15).
- J20 §9 asked whether M4 carries the logo: it does, in the header (section 4).

**Built in batch 3.7** (27 Nov 2026): `emails/scheduled-report.tsx`, all 15 variants; the daily text part is tested word for word. The partial notice writes its word, "Warning: Partial data. …" (P250). A non-member's stop line takes the preferences line's place in the footer.

**Corrected by P250** (27 Nov 2026): the partial-data notice writes its word first, as 05c §3 says: "Warning: Partial data. …" in the text part, with the word shown in the HTML notice.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
