# M5 · KPI alert

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02. The shared email frame is in [05c](../05c-email-frame.md), **approved** (P106); this spec gives only what is specific to M5.

## 1. Identity

| | |
| --- | --- |
| ID and name | M5 · KPI alert [INV · M5] |
| Trigger | `alert_check` runs once the day's files load [J12 §3, §8; 07 §7]. For each active rule in J12, it compares the group's daily figure for the KPI with the rule's limit; M5 goes when the figure is past the limit and was not past it at the last check (**proposed**, M5-Q1) |
| Sender | From name "CellScribe" at the deployment's sender address, no `Reply-To` (approved, 05c §4, P106); `notifications@mail.cellscribe.example` in the fixtures |
| Recipients | Every address on the rule's recipient list (J11), approved and internal only in the MVP (approved, P80) [INV · M5]. One message per address (**inferred**, 05c E-A2) |
| Release | MVP, no flag. In V1, with `web_workspace` on, the link opens D2 instead of E6 [06b · Emails, Flags] |
| Label | confirmed [INV · M5; PLAN · Functionality map: "alerts when a cluster crosses a limit"]. The repeat rule is **proposed** (J12-Q5, M5-Q1) |
| Turned off in J2 | Yes, for a member: the "Alerts" row, "When a KPI alert fires" [J2 §6]. An address that belongs to no member can't turn it off; a workspace admin changes the list in J11 (**proposed**, as M4) |

## 2. Reference

No email is drawn. M5 uses the frame of 05c with J20's branding: `EmailHeader` `workspace`, the operator's name and logo through `BrandMark` (approved, P65, P84). The body follows "Result summary · E6 Analysis results" [patterns · E6] in its smallest form, one finding and its facts, worded as J12's rule card and O3's `alert` item word a rule: "{group} · {KPI} below {limit}" [J12 §4; O3 §6.1].

## 3. Purpose, trigger and links

Tell a list, once, that a group's KPI crossed the limit its rule sets, with the value, so someone opens the group's issues [INV · M5, J12].

- **What is compared.** The group's daily figure for the KPI on the checked day, against the rule's `operator` (`below` or `above`) and `threshold`, in the KPI's unit [07b · 1; J12 §6]. The figure is the KPI's aggregation over the group's cells (**inferred** [DID · Endpoints: `GET /groups/{id}/series`]; M5-Q5). A day with no figure is missing, never 0, and sends nothing [components · Table].
- **The repeat rule** (**proposed**, J12-Q5's recommendation, M5-Q1):
  - once per crossing: M5 goes on the first checked day the group is past the limit;
  - it goes again only after a later check finds the group back inside the limit, and a check after that finds it past again;
  - no email when the group comes back;
  - a day with no figure leaves the state as it was;
  - pausing a rule keeps its state, so resuming sends nothing for a crossing already told;
  - changing the rule's group, KPI, condition or limit starts it afresh.
- **Partial data** (**proposed**, M5-Q2). The check runs once the day's files have loaded, or once the partial wait of J12-Q4 ends; on a partial day the email says so, and the figure may move when the last file arrives.
- **Links.**
  - MVP: "Open the analysis" opens E6 for the run of the checked day, filtered to the group: `/w/[workspaceId]/analyses/[runId]?group=[groupId]` [06b · Emails; 06 Q16]. E6 filters its table and counts to the group, and its summary stays the run's, which answers E6-Q8 [E6 §8].
  - V1, `web_workspace` on: "Open the worklist" opens D2 with the group: `/w/[workspaceId]/issues?group=[groupId]&day=[day]` [06b · Emails; D2 §1]. `day` is **proposed** (M5-Q7), so a later click still shows the checked day.
  - A member's footer links J2, `/account/notification-preferences?workspace=[workspaceId]`.
  - Every link carries the workspace ID; a reader who is signed out signs in first and comes back [06b · Emails; F1].

## 4. Layout

The frame of 05c (§2 and §3). What is specific to M5, top to bottom:

1. **Header**: `EmailHeader` `workspace`, "Sample Telecom", with or without the logo [J20 §4].
2. **Heading**, `h1`: the crossing in one line.
3. **Paragraph**: the value, the day and the limit.
4. **Partial notice**, only on a partial day: `EmailNotice` `warning`.
5. **Facts**: `FactTable` `numeric`: Group, KPI, Value on the day, Limit, Checked; then the line "Times in {zone} · UTC{offset}".
6. **Button**: `EmailButton` "Open the analysis" (MVP) or "Open the worklist" (V1), with the link fallback under it.
7. **Repeat line**, `text-meta`, `text-muted`: when the alert comes again.
8. **Footer**: `EmailFooter` `standard`: the why line; "Workspace: {name}"; the preferences line for a member; "Replies to this email aren't read."; "Sent by CellScribe".

## 5. Components

- Shared parts (05c §5, approved, P106): `EmailShell` `standard`, `EmailHeader` `workspace`, `EmailButton`, `FactTable` `numeric`, `EmailFooter` `standard`, and `EmailNotice` `warning` for a partial day. Nothing else new.
- Template `packages/emails/emails/kpi-alert.tsx`, one component with `direction` (`below`, `above`), `partial` and `link` (`analysis`, `worklist`) props; copy in `packages/emails/messages/en.json`, namespace `kpiAlert`.

## 6. Data

Instants are UTC and shown in the workspace's zone, named once by the zone line; days are `YYYY-MM-DD` in that zone [06 §12].

| Field | Type | Unit | Format | Source (module · table) | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace | `{ id, name }` | — | the footer; the ID in the links | core · `core.workspace` | "North region"; `workspaceIds.northRegion` |
| Zone | IANA name | — | "Times in Asia/Riyadh · UTC+03:00" | core · `core.workspace.time_zone` | "Asia/Riyadh" |
| Branding | `{ display_name, logo }` | — | `BrandMark` | delivery · `delivery.branding` [07b · 1]; the logo's carriage is 05c E-A3 | "Sample Telecom", placeholder logo; `.noLogo` |
| Rule | `{ id, group { id, name, cell_count }, kpi { slot, name, unit }, operator, threshold }` | the KPI's unit | "below 70%", "above 2%", as J12; the limit as set, at most two decimals, no trailing zeros | delivery · `delivery.alert_rule` [07b · 1] | `alertRulesFixtures.northRegion`'s first: North cluster (214 cells), PSCell change success (%), below, 70 [J12 §6; E1 §4] |
| Figure | `{ day, value, unit }` | the KPI's unit | "66.8%", the KPI's own decimals (M5-Q8) | normalisation · the group's daily figure (**inferred**, M5-Q5) | 17 Nov 2026, 66.8 (**proposed**) |
| Checked | RFC 3339, UTC | — | "18 Nov 2026 · 06:45" | the `alert_check` job's time; the rule's `last_fired_at` [07b · 1] | 03:45 UTC [J12 §6] |
| Run | `{ id, day }` | — | the MVP link | analysis · `analysis.run`, the run of the checked day | `runsFixtures.day17Nov` (finished 06:38) [E6 §6] |
| Partial | `{ files_loaded, files_expected }` or null | files | the notice | the day's load state [E4 §6; ARCH · When things go wrong] | `.partial`: 3 of 4 files |
| List | `{ id, name }` | — | the footer's first line | delivery · `delivery.recipient_list` | "RAN optimisation" [J12 §6] |
| Recipient | `{ address, member }` | — | picks the footer; never shown | delivery · `delivery.recipient_list_member`, matched to a member (**inferred**, 05c E-A2) | `zara.example@example.com` (a member, **proposed**); `ran.optimisation@operator.example` (not a member) [J11 §6] |
| Flags | `web_workspace` | — | picks the link and the button | `core.feature_flag` [07b · 2] | off; `.worklistV1` on |
| Links | absolute `https` URLs | — | the button, its link text, the footer | built by the API from the route patterns (06 Q11) | `https://app.cellscribe.example/w/{northRegionId}/analyses/{runId}?group={groupId}` |

**Fixtures**, `packages/emails/fixtures/kpi-alert.fixtures.ts` · `kpiAlertFixtures`, all fake, on `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh):
- `.below` (default): North cluster, PSCell change success, 66.8 % against 70 %, to RAN optimisation, checked 06:45: the alert O3 shows [O3 §6.2].
- `.above`: South cluster, 188 cells, call drop rate 2.4 % against 2 %, to the Optimisation team, checked 06:45 (the cell count and value **proposed**).
- `.partial`; `.worklistV1`; `.noLogo`; `.notMember`.

**Filling.** Values escaped, links built by the API from IDs (**inferred**).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open the analysis (MVP) | The button, or the link as text | E6 for the run, with `?group=`; signed out, sign-in first [06b · Emails] | `analyses.read` (Readers) | none | E6 opens with the group chip "Group · North cluster" [E6 §8] | Without `analyses.read`, A8; an address with no account stops at A1; a run that no longer exists, A9 |
| Open the worklist (V1) | The same, with `web_workspace` on | D2 with `?group=` and `?day=` | `issues.read` | none | D2 opens filtered | As above |
| Notification preferences | The footer link, members only | J2 on this workspace | signed in | none | J2 with the "Alerts" row | — |

## 8. States

Each variant changes only the lines named.

| Variant | When | Exact copy |
| --- | --- | --- |
| Default, below | a group falls below its limit | Subject "KPI alert · North cluster · PSCell change success 66.8%, below 70%". Preheader "Checked once the 17 Nov files loaded. Open the analysis for the group's issues." Heading "PSCell change success in North cluster fell below 70%". Paragraph "North cluster's PSCell change success was 66.8% on 17 Nov 2026, below the rule's limit of 70%." Facts "Group" · "North cluster · 214 cells"; "KPI" · "PSCell change success"; "Value on 17 Nov 2026" · "66.8%"; "Limit" · "Alert when it falls below 70%"; "Checked" · "18 Nov 2026 · 06:45". Zone line "Times in Asia/Riyadh · UTC+03:00". Button "Open the analysis"; "Or copy this link into your browser:" and the link. Repeat line "CellScribe sends this alert once for each crossing. It comes again only after North cluster's PSCell change success is back at 70% or above, then falls below it." Footer "You get this because your address is on the RAN optimisation list in North region." · "Workspace: North region" · "Choose which emails you get in Notification preferences." (the link on "Notification preferences") · "Replies to this email aren't read." · "Sent by CellScribe" |
| Above | a group rises above its limit | Subject "KPI alert · South cluster · Call drop rate 2.4%, above 2%". Heading "Call drop rate in South cluster rose above 2%". Paragraph "South cluster's call drop rate was 2.4% on 17 Nov 2026, above the rule's limit of 2%." "Group" · "South cluster · 188 cells"; "KPI" · "Call drop rate"; "Value on 17 Nov 2026" · "2.4%"; "Limit" · "Alert when it rises above 2%". Repeat line "CellScribe sends this alert once for each crossing. It comes again only after South cluster's call drop rate is back at 2% or below, then rises above it." Footer list "Optimisation team" |
| Partial day (M5-Q2) | the day's files are partial | Preheader "Partial data: 3 of 4 files loaded. Open the analysis for the group's issues." Notice "**Partial data.** 3 of 4 files loaded for 17 Nov; the figure may change." |
| Worklist (V1) | `web_workspace` on | Preheader "Checked once the 17 Nov files loaded. Open the worklist for the group's issues." Button "Open the worklist" |
| No logo | J20 holds no logo | The header shows "Sample Telecom" alone |
| Not a member | the address matches no member | Footer "You get this because your address is on the RAN optimisation list in North region." · "Workspace: North region" · "To stop these emails, ask a workspace admin of North region to change the list." (in place of the preferences line) · "Replies to this email aren't read." · "Sent by CellScribe" |
| Not sent | the rule is paused; the group was already past at the last check; the day has no figure; the run failed; the group or KPI is gone | No email. J12 keeps "Last sent" as it was [J12 §8]; a failed run shows on E1 and D1 |

Every variant has `lang="en"`, the subject as the document title, and the footer lines of 05c §3 item 8.

**Plain-text part**, default (the same words as the HTML, in order: the brand name on the first line, the name the header shows, and no preheader):

```
Sample Telecom

PSCell change success in North cluster fell below 70%

North cluster's PSCell change success was 66.8% on 17 Nov 2026, below the rule's limit of 70%.

Group: North cluster · 214 cells
KPI: PSCell change success
Value on 17 Nov 2026: 66.8%
Limit: Alert when it falls below 70%
Checked: 18 Nov 2026 · 06:45
Times in Asia/Riyadh · UTC+03:00

Open the analysis
Or copy this link into your browser:
https://app.cellscribe.example/w/{northRegionId}/analyses/{runId}?group={groupId}

CellScribe sends this alert once for each crossing. It comes again only after North cluster's PSCell change success is back at 70% or above, then falls below it.

You get this because your address is on the RAN optimisation list in North region.
Workspace: North region
Choose which emails you get in Notification preferences: https://app.cellscribe.example/account/notification-preferences?workspace={northRegionId}
Replies to this email aren't read.
Sent by CellScribe
```

The other variants change the same lines as their HTML.

**Headers** (05c §4): `Auto-Submitted: auto-generated` [ARCH · Email threats]; no `Reply-To`; no open or click tracking (**proposed**).

## 9. Overlays and emails

- **O3:** the `alert` item, "KPI alert · North cluster" · "PSCell change success below 70% · 06:45", opening the same E6 address, for everyone who may open E6 (`analyses.read`), whatever J2 says (approved, P96) [O3 §6.1, §6.2].
- **M4 Scheduled report** may reach the same list the same morning; nothing merges them.
- **M10 Service alert** tells the workspace admins when the day's data is late, low or unreadable, which is when M5 may wait or send nothing.
- J12 shows the rule's "Last sent" from the same send [J12 §8].

## 10. Responsive behaviour

| Client | Behaviour |
| --- | --- |
The frame of 05c §2 sets the widths, the padding (24, and 16 under 480), the stacking of the facts, the full-width button, the light-only look and the hand check (05c §6, backlog B30). What is specific to M5:

| Client | Behaviour |
| --- | --- |
| Narrow, under 480 | The link wraps anywhere. A client that ignores media queries keeps the wide layout |
| Dark-mode clients | The notice's lead word stays written, so a forced inversion loses nothing |
| Images blocked | Only the logo is an image; the name beside it is text; the button is HTML |

## 11. Motion

None. No animated image, no CSS animation or transition and no video; nothing to reduce.

## 12. Accessibility

The frame of 05c gives the shared rules. What is specific to M5:
- One `h1`; the rest is paragraphs and facts. Layout tables have `role="presentation"`; `FactTable` is a data table with row headers.
- The logo has `alt=""`, since the name beside it says "Sample Telecom" [J20 §12].
- Link text that makes sense alone: "Open the analysis" or "Open the worklist", and "Notification preferences".
- The direction is a word, "below" or "above", never a colour or an arrow; the value and the limit are words in the heading and the facts.
- The plain-text part starts with the brand name, has no preheader, and carries every word.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest in `packages/emails` unless marked) |
| --- | --- | --- |
| 1 | The default renders section 8's copy exactly, naming the group, the KPI, the limit and the value in the subject, the heading and the facts | "M5 renders the alert with its group, KPI, limit and value" |
| 2 | The text part holds the same words as the HTML, in the same order, the header and preheader aside, with the same URLs | "M5 text part matches its HTML" |
| 3 | Above, partial, worklist, no logo and not a member render their lines | "M5 renders each variant" |
| 4 | With `web_workspace` off the link opens E6 with the run and `?group=`; on, D2 with `?group=` and `?day=`; every `href` is `https` on the web address, or J2; no other link | "M5 links carry the workspace ID and the group" |
| 5 | The HTML of every fixture is under 102 KB, Gmail's clip; the test fails at 90 KB (05c §4) | "M5 stays under Gmail's clip" |
| 6 | No list address appears in the body | "M5 shows no member's address" |
| 7 | One crossing sends one alert per address; a second day still past sends none; back inside then past again sends one; a day with no figure changes nothing; a pause keeps the state; an edited limit starts afresh | pytest in `apps/api`: "M5 sends once per crossing" |
| 8 | `lang`, one `h1`, `role="presentation"` on every layout table, the facts as a data table with row headers, `alt` empty on the logo | "M5 meets the email accessibility rules" |
| 9 | The preview script delivers every fixture to Mailpit with both parts | Integration, with `infra/`: "M5 previews in Mailpit" |
| 10 | The copy check finds no forbidden word in the message file | the rule checks |
| 11 | Under 480 the facts stack and the button takes the full width, as 05c §2 sets | "M5 renders its narrow form" [05c §6] |

The frame's questions are 05c §7 (E-A1 to E-A5) and P106 (approved).

**Approved by the user on 20 Nov 2026 (02c §1):**
- **M5-Q1 · P111 (J12-Q5):** an alert goes once per crossing, and again only after the group comes back inside the limit and crosses again; no email when it comes back; a pause keeps the state; an edit starts afresh.
- **M5-Q2 · P111:** on a partial day the check waits until the day's files load or J12-Q4's wait ends, and the email says "partial". A late file that moves the figure back inside sends nothing; the next check sees it inside.

**Settled by ADR 0010 (20 Nov 2026):**
- **M5-Q3 · ADR 0010:** the alert fires only on crossing from not past to past; a day with no figure changes nothing; the crossing state is kept on the rule.
- **M5-Q4 · ADR 0010:** accepted; the link names the run of the checked day.
- **M5-Q5 · ADR 0010:** a group has no figure when fewer than 50 % of its cells report; the day is then left out.

**For a later step:**
- **M5-Q6 · Contract (step 2.5):** the alert's send payload; the `alert` notification's `params` [O3 §6.1]; an event for a fired alert, which 07 §8 does not name.
- **M5-Q7 · V1, D2's link:** `?day=` beside `?group=` (**proposed** here; 06b names `?group=` only).
- **M5-Q8 · The value's decimals:** the KPI's own display rule from the catalogue, one decimal in the fixtures, fixed with the contract.
- **E6-Q8** is answered by this spec: E6 filters its table and counts to the group, and its summary stays the run's.

**Built in batch 3.7** (27 Nov 2026): `emails/kpi-alert.tsx`, 6 fixtures. The partial notice writes its word (P250). A non-member's stop line takes the preferences line's place in the footer.

**Corrected by P250** (27 Nov 2026): the partial-data notice writes its word first, as 05c §3 says: "Warning: Partial data. …" in the text part, with the word shown in the HTML notice.

**Corrected by P251** (27 Nov 2026): fixtures live in `packages/emails/fixtures/<email>.ts`.
