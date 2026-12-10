# M10 · Service alert

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M10. Its own decisions are P112.

## 1. Identity

| | |
| --- | --- |
| ID and name | M10 · Service alert [INV · M10] |
| Trigger | One of six kinds (section 3): the daily report 30 minutes late, data health below the workspace threshold, a file that can't be read, AI spend past its budget; from V1, a licence near expiry and a device silent for three days [INV · M10; 02 · N19; ARCH · Operations] |
| Sender | From name "CellScribe" at the deployment's sender address, no `Reply-To` (approved, 05c §4, P106); `notifications@mail.cellscribe.example` in the fixtures |
| Recipients | The workspace's admins (WA) for the workspace kinds [INV · M10; ARCH · Operations]. The licence: the organisation's admins (OA) [ARCH · Operations: "notify the client admin"; J19 §3]. A silent device: the workspace's admins and the device's field engineer [INV · M10; J16 §3]. One message per person (**inferred**, 05c E-A2) |
| Release | MVP, no flag: `report_late`, `data_health_low`, `parse_failed`, `ai_spend_over`. V1: `licence_expiring` under `plans_and_licence` (organisation), `device_silent` under `field` [06b · Flags] |
| Label | confirmed [INV · M10]. The parse failure is part of M10 by decision N19 (accepted). The kind names, the copy and the repeats are approved (M10-Q1, P112) |
| Turned off in J2 | No for workspace admins: J2 shows "Service alerts" locked on, "Always on for workspace admins" (approved, P77) [J2 §6]. The organisation admins' and the field engineer's copies can't be turned off either (**proposed**, M10-Q3, M10-Q4) |

## 2. Reference

No email is drawn. M10 uses the frame of 05c. Workspace kinds carry J20's branding: `EmailHeader` `workspace`, the operator's name and logo (approved, P65, P84). The licence belongs to the organisation, which has no J20 branding, so its header is `EmailHeader` `cellscribe` (05c §3; approved, P106). The body follows "Result summary · E6 Analysis results" [patterns · E6] in its smallest form, one finding and its facts, and takes its words from J21's and E4's banners [J21 §8; E4 §8].

## 3. Purpose, trigger and links

Tell the people who can act that a service CellScribe depends on needs attention, with its first action attached [INV · M10; ARCH · Operations: "every failure that matters raises an alert with its first action attached"].

| Kind | Sent when | To | Link | Repeats (approved, M10-Q1, P112) | Source |
| --- | --- | --- | --- | --- | --- |
| `report_late` | A source's file has not arrived 30 minutes after its usual arrival time; a source with no usual time never alerts (approved, P78) | WA | J21 | Once per source per day; no email when it arrives | [ARCH · Operations; INV · M10; J21 §6] |
| `data_health_low` | The day's data-health score falls below the workspace threshold, set in J6, 0 to 100, default 80 (approved, P73) | WA | E4 for the day's latest load | Once per day; a later load for the day that stays below sends nothing more | [ARCH · Operations, "Ingestion"; INV · M10; J6 §3] |
| `parse_failed` | A file will not parse: no analysis runs, and the admin gets the reason and the row numbers | WA | E4 for the failed load | Once per failed load; a replacement that fails is a new load and sends again | [ARCH · When things go wrong; 02 · N19; 06b · M10] |
| `ai_spend_over` | The day's model spend passes the workspace's daily budget, which CellScribe sets from the plan (approved, P85); non-urgent AI jobs are held | WA | J21 | Once per day; the budget resets at 00:00 in the workspace's zone; never with no budget or "Not metered" [J21 §8] | [ARCH · Operations, "Model spend"; J21 §6] |
| `licence_expiring` (V1) | The licence is within 30 days of its expiry | OA | J19, with the organisation ID | At 30, 7 and 1 days before expiry | [ARCH · Operations, "Certificates and licences"; J19 §3] |
| `device_silent` (V1) | An enrolled device has not reached CellScribe for three days | WA, and the device's field engineer | WA: J16. The field engineer: the field app (M10-Q7) | Once per silence; again only after the device is seen and falls silent again | [ARCH · Operations, "Field sync"; INV · M10; J16 §3] |

- **Routes** [06b · Emails]: J21 `/w/[workspaceId]/settings/service-health`; E4 `/w/[workspaceId]/analyses/loads/[loadId]`; J19 `/org/[organisationId]/licence`; J16 `/w/[workspaceId]/settings/devices`. Every link carries the workspace ID, or the organisation ID for J19; a reader who is signed out signs in first and comes back [06b · Emails; F1]. The API builds the links from the route patterns (06 Q11).
- **Who sends.** `expected_report_check` for a late file [07 §7]; the `load` job's result for data health and a parse failure; the model gateway's spend meter [07 §10]; in V1 the licence check, daily and offline [J19 §3], and a field sync sweep. Each enqueues the send with one dedupe key per kind and period (**inferred** [07 §7]; M10-Q5). With several sources, each source's late file is its own alert (inferred).
- **Not M10's.** The stale state (26 hours, N17) has no email of its own: a late file has already alerted [INV · States] (inferred). J21's `mailbox_disconnected` and `jobs_waiting` stay on J21 and in O3 (M10-Q2). Model errors stay with the CellScribe team (approved, P85).
- **The morning emails.** A late or unreadable file is why M4 may go out partial or not at all, and why M5 may wait [M4 §3; M5 §3].

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M10, top to bottom:

1. **Header**: `EmailHeader` `workspace`, "Sample Telecom", with or without the logo; for the licence, `EmailHeader` `cellscribe`.
2. **Heading**, `h1`: what happened, in one line.
3. **Paragraphs**, one or two: what it means and the first action, in J21's or E4's words.
4. **Facts**: `FactTable` `numeric`, per kind (section 8); for `parse_failed`, up to five rejected rows follow as fact rows, then one `text-meta` line for the rest; then the line "Times in {zone} · UTC{offset}".
5. **Button**: `EmailButton` with the kind's action, with the link fallback under it.
6. **Footer**: `EmailFooter` `standard`: the why line, which also says why the alert stays on; "Workspace: {name}" (for the licence "Organisation: {name}", since it has no workspace; open, 05c); "Replies to this email aren't read."; "Sent by CellScribe". No preferences line (P77).

## 5. Components

- Shared parts (05c §5, approved, P106): `EmailShell` `standard`, `EmailHeader` (`workspace` or `cellscribe`), `EmailButton`, `FactTable` `numeric`, `EmailFooter` `standard` (no preferences line). Nothing new.
- Template `packages/emails/emails/service-alert.tsx`, one component with a `kind` prop and an `audience` prop (`workspace_admin`, `org_admin`, `field_engineer`); copy in `packages/emails/messages/en.json`, namespace `serviceAlert`.

## 6. Data

Instants are UTC and shown in the workspace's zone, named once by the zone line; days are `YYYY-MM-DD` in that zone [06 §12]. The licence's dates show in UTC, with the line "Dates in UTC", since it belongs to the organisation, as M1's first-admin variant does (**proposed**, M10-Q3) [M1 §8].

| Field | Type | Unit | Format | Source (module · table) | Fixture |
| --- | --- | --- | --- | --- | --- |
| Kind | enum of section 3 | — | picks the part | the alert set J21 reads, with `parse_failed`, `licence_expiring` and `device_silent` added (**proposed**, M10-Q9) | each fixture below |
| Workspace | `{ id, name }` | — | the subject's end, the footer; the ID in the links | core · `core.workspace` | "North region"; `workspaceIds.northRegion` |
| Zone | IANA name | — | "Times in Asia/Riyadh · UTC+03:00" | core · `core.workspace.time_zone` | "Asia/Riyadh" |
| Organisation (licence) | `{ id, name }` | — | the subject's end, the footer | core · `core.organisation` | "Sample Telecom" [B2 §6] |
| Branding | `{ display_name, logo }` | — | `BrandMark` | delivery · `delivery.branding`; the logo's carriage is 05c E-A3 | "Sample Telecom", placeholder logo; `.noLogo` |
| Recipients | `{ user_id, email }[]` | — | not shown | core · `core.membership` (current WA, or the device's owner) and `core.app_user.email`; for the licence the organisation's admins (05c E-A5) [07b · 4] | the workspace admins of M9's fixtures, Layla Haddad and Ali Example [M9 §6] |
| Late file | `{ source_label, usual_at, alert_after, last_arrived_at, mailbox_address }` | — | "OSS daily KPI report"; "06:00"; "17 Nov 2026 · 06:12" | intake · `intake.source` (the usual arrival time [07b · 2]) and its last file | J21's `serviceHealthFixtures.reportLate`, sent at 06:30: usual 06:00, last 17 Nov 06:12, `kpi-reports@mail.cellscribe.example` [J21 §6] |
| Data health | `{ day, score, threshold, load_id, scored_at }` | points of 100 | "74 of 100"; "80" | intake · `intake.load`; the threshold in `core.workspace.settings` [07b · 2; J6 §6] | J21's `.healthLow`: 17 Nov, 74, 80; E4's `loadsFixtures.belowThreshold`; scored 03:20 UTC (**proposed**) |
| Failed file | `{ file_name, received_at, load_id, rows_rejected, reason, rejects [{ row, column, reason }] }`, at most five rejects | rows | "214"; "Row 418" · "Date: The date can't be read" | intake · `intake.load` and its rejected rows [DID · Endpoints: "load status with rejected rows"] | E4's `loadsFixtures.failed`: KPI_NR_17Nov.xlsx, 03:12 UTC, 214 rows; the five rows **proposed** with E4's reason words [E4 §6]; `.parseFailedFile`: "No column is mapped to the cell name." [J8 §8] |
| AI spend | `{ spent, budget, currency, held_jobs, passed_at, resets_at }` | the currency named | "USD 5.62", the ISO code before the amount, two decimals (approved, P85) | ai · `ai.model_call` costs against the budget [04b; ARCH · Operations] | J21's `.overBudget`: USD 5.62 of USD 5.00, 2 jobs held, resets 00:00; passed 05:12 UTC (**proposed**) |
| Licence (V1) | `{ licensed_to, expires_at, grace_days, read_only_from }` | days | "10 Dec 2026"; "22"; "30 days" | commercial · the licence in force [J19 §6] | J19's `licenceExpiring`: expires 10 Dec 2026, 22 days on, grace 30 days; read-only from 9 Jan 2027 |
| Device (V1) | `{ owner { id, display_name }, model, os, app_version, last_seen_at }` | days | "Pixel 8 · Android 14 · app 1.2.0"; "15 Nov 2026 · 08:20" | field · `field.device`; `last_seen_at` waits for J16-Q2 | J16's `devicesSilent`: owner "Usman Example", last seen 05:20 UTC on 15 Nov (both **proposed**), J16's Pixel 8 |
| Links | absolute `https` URLs | — | the button, its link text | built by the API (06 Q11) | `https://app.cellscribe.example/w/{northRegionId}/settings/service-health` |

**Fixtures**, `packages/emails/fixtures/service-alert.fixtures.ts` · `serviceAlertFixtures`, all fake, on `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh): `.reportLate`, `.healthLow`, `.parseFailedRows`, `.parseFailedFile`, `.overBudget`, `.licenceExpiring`, `.deviceSilentAdmin`, `.deviceSilentEngineer`, `.noLogo`, `.longValues` (a 120-character file name and a 254-character mailbox address). Each renders at its send time, except the licence, which renders at the fixture clock with J19's 22 days left. They match O3's `.serviceAlerts` and J21's variants [O3 §6.2; J21 §6].

**Filling.** Values escaped, links built by the API from IDs (**inferred**). A file name comes from an upload or a mailbox, so it is escaped like any value.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open service health | The button (late file, AI spend) | J21; signed out, sign-in first | `service_health.read` (WA) | none | J21 opens with the alert's banner [J21 §8] | A8 for anyone else |
| Open data health | The button (data health, parse failure) | E4 for the load | `loads.read` (Readers) | none | E4 opens with its banner [E4 §8] | A8; A9 for a load past retention |
| Open the licence (V1) | The button | J19 for the organisation | `licence.read` (OA) | none | J19 opens with "Expires soon" [J19 §8] | A9 with `plans_and_licence` off [J19 §1] |
| Open devices (V1) | The button, workspace admins | J16 | `devices.read` | none | J16 opens with its silent banner [J16 §8] | A8 |
| Open the field app (V1) | The button, the field engineer | The app's Sync tab, K8 (M10-Q7) | the phone's enrolment | none | K8 opens | Without the app, the link's page names the app |

## 8. States

Each kind's part replaces the heading, paragraphs, facts and button; the frame stays. Footer lines by audience (each ends "Replies to this email aren't read." · "Sent by CellScribe"; none has a preferences line):
- **Workspace admins:** "You get this because you're a workspace admin in North region. Service alerts stay on for workspace admins." · "Workspace: North region".
- **Organisation admins:** "You get this because you're an organisation admin of Sample Telecom. Licence alerts stay on for organisation admins." · "Organisation: Sample Telecom" (open, 05c).
- **The field engineer:** "You get this because this phone is enrolled to you in North region." · "Workspace: North region".

Every part ends its facts with the line "Times in Asia/Riyadh · UTC+03:00" (the licence: "Dates in UTC"), and its button with "Or copy this link into your browser:" and the link.

| Kind | When | Exact copy |
| --- | --- | --- |
| `report_late` | 30 minutes after the usual time | Subject "The daily report is late · North region". Preheader "Nothing from OSS daily KPI report yet. It usually arrives by 06:00." Heading "The daily report is 30 minutes late". Paragraphs "Today's file from OSS daily KPI report usually arrives by 06:00 and hasn't come yet. Check the OSS schedule and the mailbox." [ARCH · Operations; J21 §8] · "The analysis starts when the file arrives." Facts "Source" · "OSS daily KPI report"; "Usual time" · "06:00"; "Alert after" · "06:30"; "Last file" · "17 Nov 2026 · 06:12"; "Mailbox" · "kpi-reports@mail.cellscribe.example". Button "Open service health" |
| `data_health_low` | the day's score falls below the threshold | Subject "Data health is below your threshold · North region". Preheader "17 Nov scored 74 of 100, against your threshold of 80." Heading "Data health for 17 Nov is 74, below your threshold of 80" [J21 §8]. Paragraph "Check what is missing before you rely on the notes." [J21 §8]. Facts "Day" · "17 Nov 2026"; "Data health" · "74 of 100"; "Threshold" · "80, set in Workspace settings"; "Checked" · "18 Nov 2026 · 06:20". Button "Open data health" |
| `parse_failed`, rows | rows were rejected | Subject "A file couldn't be read · North region". Preheader "KPI_NR_17Nov.xlsx: 214 rows were rejected, so no analysis runs on it." Heading "KPI_NR_17Nov.xlsx couldn't be read" [E4 §8]. Paragraph "214 rows were rejected, so no analysis runs on this file. Fix the rows or the column mapping, then replace the file." [E4 §8]. Facts "File" · "KPI_NR_17Nov.xlsx"; "Received" · "18 Nov 2026 · 06:12"; "Rejected rows" · "214"; "Row 12" · "Cell name: The cell isn't in this workspace's cell list"; "Row 418" · "Date: The date can't be read"; "Row 977" · "Cell name: The same cell and day appear twice"; "Row 1,204" · "Date: The date is outside the file's period"; "Row 1,866" · "Cell name: The cell isn't in this workspace's cell list". Line "And 209 more rows. Data health lists them all." Button "Open data health" |
| `parse_failed`, file | the file can't be read at all | Subject as above. Preheader "KPI_NR_17Nov.xlsx: no column is mapped to the cell name." Heading "KPI_NR_17Nov.xlsx couldn't be read". Paragraph "No column is mapped to the cell name. Fix the column mapping, then replace the file." Facts "File" · "KPI_NR_17Nov.xlsx"; "Received" · "18 Nov 2026 · 06:12"; "Reason" · "No column is mapped to the cell name." [J8 §8]. Button "Open data health" |
| `ai_spend_over` | the day's spend passes the budget | Subject "AI spend passed today's budget · North region". Preheader "USD 5.62 of USD 5.00 so far today. Non-urgent AI jobs are held until 00:00." Heading "AI spend passed today's budget". Paragraphs "North region has spent USD 5.62 of its USD 5.00 daily budget. Non-urgent AI jobs are held until 00:00, when the budget resets." [J21 §8] · "CellScribe sets this budget from your plan." (P85). Facts "Spent today" · "USD 5.62"; "Daily budget" · "USD 5.00"; "Jobs held" · "2"; "Passed at" · "18 Nov 2026 · 08:12"; "Budget resets" · "19 Nov 2026 · 00:00". Button "Open service health" |
| `licence_expiring` (V1) | 30, 7 and 1 days before expiry | Subject "Your licence expires on 10 Dec 2026 · Sample Telecom". Preheader "22 days left. Upload a renewed licence before then." Heading "Your licence expires on 10 Dec 2026". Paragraphs "Upload a renewed licence before then." [J19 §8] · "After it expires, CellScribe keeps working for a 30-day grace period, then becomes read-only. Your data is kept." [ARCH · Licence signing; J19 §3]. Facts "Licensed to" · "Sample Telecom"; "Expires" · "10 Dec 2026"; "Days left" · "22"; "Grace period" · "30 days"; "Read-only from" · "9 Jan 2027". Zone line "Dates in UTC". Button "Open the licence". Header `cellscribe` |
| `device_silent` (V1), workspace admins | three days without contact | Subject "A phone has been silent for 3 days · North region". Preheader "Usman Example's Pixel 8 last reached CellScribe on 15 Nov · 08:20." Heading "Usman Example's phone hasn't reached CellScribe for 3 days". Paragraph "Data on it may be missing. Usman Example has been told too." [J16 §8]. Facts "Owner" · "Usman Example"; "Phone" · "Pixel 8 · Android 14 · app 1.2.0"; "Last seen" · "15 Nov 2026 · 08:20". Button "Open devices" |
| `device_silent` (V1), the field engineer | the same, to the device's owner | Subject "Your phone hasn't reached CellScribe for 3 days · North region". Preheader "Open the field app with a connection so your results sync." Heading "Your phone hasn't reached CellScribe for 3 days". Paragraph "Your Pixel 8 last reached CellScribe on 15 Nov 2026 · 08:20. Open the field app with a connection so your results sync. The phone keeps up to seven days of sessions." [INV · States, Offline]. Facts "Phone" · "Pixel 8 · Android 14 · app 1.2.0"; "Last seen" · "15 Nov 2026 · 08:20". Button "Open the field app" |
| No logo | J20 holds no logo | The header shows "Sample Telecom" alone |
| Not sent | a source with no usual time; a file on time; a day or load already told; no budget, or "Not metered" (V1); a V1 kind with its flag off | No email. J21 and O3 show what still holds [J21 §8; O3 §6.1] |

Every kind has `lang="en"`, the subject as the document title, and the footer lines of 05c §3 item 8.

**Plain-text part**, `report_late` to a workspace admin (the same words as the HTML, in order: the brand name on the first line, the name the header shows, and no preheader):

```
Sample Telecom

The daily report is 30 minutes late

Today's file from OSS daily KPI report usually arrives by 06:00 and hasn't come yet. Check the OSS schedule and the mailbox.

The analysis starts when the file arrives.

Source: OSS daily KPI report
Usual time: 06:00
Alert after: 06:30
Last file: 17 Nov 2026 · 06:12
Mailbox: kpi-reports@mail.cellscribe.example
Times in Asia/Riyadh · UTC+03:00

Open service health
Or copy this link into your browser:
https://app.cellscribe.example/w/{northRegionId}/settings/service-health

You get this because you're a workspace admin in North region. Service alerts stay on for workspace admins.
Workspace: North region
Replies to this email aren't read.
Sent by CellScribe
```

The licence's text starts with "CellScribe". The other kinds change the same lines as their HTML; a rejected row reads "Row 418: Date: The date can't be read".

**Headers** (05c §4): `Auto-Submitted: auto-generated` [ARCH · Email threats]; no `Reply-To`; no open or click tracking (**proposed**).

## 9. Overlays and emails

- **O3:** the `service_alert` item for workspace admins, whatever J2 says (approved, P96, P77): "The daily report is late", "Data health is below your threshold", "AI spend passed today's budget"; in V1 "The licence expires" and "A phone has been silent for 3 days" [O3 §6.1]. `parse_failed` has no O3 title yet: "A file couldn't be read" (**proposed**, M10-Q9). The organisation admins' licence alert has no O3 home (05c E-A5).
- **J21** shows the same alerts as banners while they hold [J21 §8].
- **M4** and **M5** may go out partial or wait because of what M10 reports. **M9** covers a held daily report; the late alert then follows after 30 minutes [M9 §9].

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
The frame of 05c §2 sets the widths, the padding (24, and 16 under 480), the stacking of the facts, the full-width button, the light-only look and the hand check (05c §6, backlog B30). What is specific to M10:

| Client | Behaviour |
| --- | --- |
| Narrow, under 480 | A long file name or mailbox address wraps anywhere. A client that ignores media queries keeps the wide layout |
| Images blocked | Only the logo is an image; the name or the wordmark beside it is text; the button is HTML |

## 11. Motion

None. No animated image, no CSS animation or transition and no video; nothing to reduce.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M10:
- One `h1`; the rest is paragraphs and facts. Layout tables have `role="presentation"`; `FactTable` is a data table with row headers.
- The operator's logo and CellScribe's Logo both have `alt=""`, since the name or the wordmark beside each is text [J20 §12].
- Link text that makes sense alone: "Open service health", "Open data health", "Open the licence", "Open devices", "Open the field app".
- Every state is in words; no icon or colour carries it alone [05 §3.3].
- The plain-text part starts with the brand name, has no preheader, and carries every word.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | Each kind renders section 8's subject, preheader, heading, paragraphs, facts, zone line and button exactly | "M10 renders each kind of service alert" |
| 2 | The text part holds the same words as the HTML, in the same order, the header and preheader aside, with the same URLs | "M10 text part matches its HTML" |
| 3 | Each kind's link opens its page: J21, E4 with the load ID, J19 with the organisation ID, J16; every `href` is `https` on the web address under `/w/{workspaceId}/` or `/org/{organisationId}/`; no other link | "M10 links open the page each kind names" |
| 4 | A workspace admin's footer says service alerts stay on and holds no preferences line; the organisation admins' and the field engineer's footers hold their lines | "M10 shows the right footer for each audience" |
| 5 | The licence shows `EmailHeader` `cellscribe` and "Dates in UTC"; workspace kinds show the operator's mark | "M10 brands workspace alerts with the operator" |
| 6 | A parse failure lists at most five rejected rows and counts the rest | "M10 lists the first rejected rows" |
| 7 | The HTML of every fixture is under 102 KB, Gmail's clip, and the test fails at 90 KB (05c §4); no member's address appears | "M10 stays under Gmail's clip" |
| 8 | `lang`, one `h1`, `role="presentation"` on every layout table, the facts as a data table with row headers, `alt` empty on every logo | "M10 meets the email accessibility rules" |
| 9 | Each kind sends once per its period of section 3, never twice for one dedupe key, to current workspace admins only; a V1 kind sends nothing with its flag off | pytest in `apps/api`: "M10 sends each alert once per period" |
| 10 | The preview script delivers every fixture to Mailpit with both parts | Integration, with `infra/`: "M10 previews in Mailpit" |
| 11 | The copy check finds no forbidden word in the message file | the rule checks |
| 12 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M10 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M10-Q1 · P112 (section 3):** each kind goes once per occurrence: once per source and day, per day, per failed load, per day, at 30, 7 and 1 days, and once per silence; no "cleared" email.
- **M10-Q2 · P112:** a disconnected mailbox and long job waits stay on J21 and in the bell; a disconnected mailbox reaches the admins as a late file once one is due.
- **M10-Q3 · P112 (V1):** the licence alert goes to the organisation's admins only, with CellScribe's mark and dates in UTC, at 30, 7 and 1 days, and can't be turned off. Whether the expiry day and the read-only day also send is not decided by P112; it stays with J19-Q6 at V1 planning.
- **M10-Q4 · P112 (V1):** a silent device goes to the workspace admins and its field engineer, once per silence; the field engineer can't turn it off.

**For the architect, at the start of Phase 2 (02c §1):**
**Settled by ADR 0010 (20 Nov 2026):**
- **M10-Q5 · ADR 0010:** dedupe keys are prefixed by kind and scope; the load key carries an hour bucket.
- **M10-Q6 · ADR 0010 (P126):** held: AI notes for reports, bulk re-runs, summaries; not held: classification, extraction, reviewer drafts. At 120 % of the budget all AI calls stop until the next day or a raised budget. The email gives the count only; whether the 120 % stop has its own M10 kind is not answered (**open**: M10 keeps six kinds, P112).
- **M10-Q7 · ADR 0010:** accepted; an `https` app link on the web's domain; it waits for P93's domain.
- **E-A5 · ADR 0010:** the licence alert is mail plus a banner; its `delivery.outbound` row has a null workspace with the organisation set, visible to organisation admins.
- **M10-Q8 · Who counts at send time:** current WA memberships only; never support people, nor an organisation admin with no membership, as M9 [M9 §1].

**For a later step:**
- **M10-Q9 · Contract (step 2.5):** one alert-kind enum shared by M10, J21's `alerts[].kind` and O3's `service_alert`, adding `parse_failed`, `licence_expiring` and `device_silent`, with each kind's `params`; O3's title for `parse_failed` is "A file couldn't be read" (O3 §6.1).
- **M10-Q10 · J16-Q2:** `field.device` holds no "last seen", which `device_silent` needs.
- **M10-Q11 · Self-hosted mail (V1):** service alerts go through the install's own mail server; air-gapped mode blocks outbound connections [ARCH · The self-hosted bundle], so M10 needs a local relay there or reaches admins through J21 and O3 only.

**Built in batch 3.7** (27 Nov 2026): `emails/service-alert.tsx`, all six kinds and 10 fixtures; the licence alert uses the CellScribe header and "Dates in UTC". "And {n} more rows" sits under the facts. The field app link waits for M10-Q7.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
