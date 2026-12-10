# Decisions raised in step 1C, from group D and E on

The companion to [02-conflicts-and-decisions.md](02-conflicts-and-decisions.md), whose section 12 holds group A to C. One section per group of specs; the IDs continue 02's. Sources use the tags of 02.

## 1. Group D and E

Group D and E (21 screens) was written and reviewed on 20 Nov 2026. As with group A to C, the review sorted each spec's questions four ways:
- decisions for the user;
- questions for the architect;
- items that wait for a later step, or for V1 or V2 planning;
- points the main thread settled against a source or an approved rule. The specs mark these "Settled in the group review", and any of them can be reopened.

Ten of the 21 screens are V1 or V2; their questions for the user wait until that release is planned.

### For the user

The user approved all seven as recommended on 20 Nov 2026 ("Approve all"). The plan was amended to match: 05 §10.1 (P64), 06 §12 (P59), 07 §10 and §12 (P61 to P63), 07b's `issues.label` (P60) and backlog B3 (P58).

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P58 | **Corrections in the reference set (backlog B3).** Two designed boards differ from an approved decision or a main action:<br>· E7 names the "assigned engineer" as the notes approver, where P3 makes it the reviewer;<br>· D1 and E6 link only their first issue row, while "open an issue" is a main action [INV · D1, E6] | (a) B3's generated set applies these corrections too, so the pixel match stays exact. (b) Build the corrections and list their boxes as expected differences. (c) Keep the boards' words and links | (a) |
| P59 | **Naming the time zone on the designed screens.** Master prompt 7 asks for every time with its zone named, but D1, D4, E6, E7 and F5 show none | (a) A tooltip on the page's date or time line, and the zone in its accessible name, with no new visible text. (b) Visible text, which breaks the pixel match. (c) Only in settings | (a), the same on every designed screen |
| P60 | **Who gives cause feedback.** P3 gives it to the Engineer, and `issues.label` is the Engineer's only. D4's board, though, shows Accept and Reject enabled for the note's approver, a Manager | (a) Engineers, Reviewers and Managers may accept or reject a likely cause. (b) Engineers only; the reference persona then sees both buttons disabled | (a) |
| P61 | **A note with a figure held back.** A figure that fails the number check is held back from the text [07 §10] | (a) The note can be approved as it stands. (b) Approve stays disabled, with its reason, until the note is edited or rewritten | (b): nothing goes out with a figure the check refused |
| P62 | **Which issues get a note.** The boards show notes for critical and major issues only | (a) Critical and major issues only; a minor issue shows its facts. (b) Every issue | (a) |
| P63 | **Upload limits (E3).** No source gives them | 50 MB a file and 10 files at a time, with the edge proxy's limit set to match; or other values | Accept: a daily workbook is about 10 MB |
| P64 | **Two kit states for the MVP.** E3's Dropzone drag-over state: the edge in `primary`, the fill in `primary-soft`. E5's failed Timeline step: the dot in `critical-soft`, with the failed icon in `critical` | Approve, or draw them otherwise | Approve both; they use existing tokens |

### For the architect, at the start of Phase 2

These join 02 §12's list, for the same short consultation [MP 9.9]:
- **The analysis run** (E1, E2, E5):
  - one run per day;
  - whether a run over part of a day replaces the day's run;
  - its states, with `cancelled` and `stopping`, and how its steps are built;
  - the run list, with its trigger and scope.
- **The load's grain** (D1, E4). The database design makes a load one file's parse, while D1, E4 and E6 show one score for a day's files. Also: where the expected-file list lives.
- **Approvals** (E6, E7):
  - display text from the API, or structured facts that the web puts into words;
  - teams as approvers, since N3 names "people or lists" while `workflow.approver_assignment` holds a user;
  - care agents, whom P40 lets approve complaint replies but `approvals.read` leaves out;
  - deciding on an item that changed after the list loaded.
- **Shared lists** (D8, E2, E3): where the services for groups, KPIs and uploads live, together with 06 Q20.
- **Uploads** (E3): malware scanning (07 §17, item 6).

### Waiting for V1 or V2 planning

The V1 screens (D2, D3, D5, D6, D8 to D12) and the V2 screens (D13, D14) list their questions in section 13, under "Before the V1 build" or "When V2 is planned". None of them blocks the MVP. Among them:
- **Data questions:**
  - the congestion KPI and the forecast's horizon (D8, with backlog B14);
  - how a verdict's confidence is computed, and how levels are tested on daily data (D10);
  - the knowledge base's file types (D12).
- **Ask** (D11): its tools, its budget, and streaming against the number check.
- **Proposed kit parts:**
  - a table with pinned columns;
  - a heatmap "No data" square, and heatmap row actions;
  - a map panel shared with the field app;
  - TrendChart parts for a projection, a limit and a marker;
  - a cell picker.

### Settled in the group review

**Specs:**
- D4's "All fault signatures" opens D7 with no filter.
- E6 downloads Excel at once and exports a PDF through O9. Its cause cell opens O8, and it honours `?figure=`.
- D7 is read only. Until D2 exists in V1, it lists a rule's latest issues itself.
- D12's third kind of document is "past ticket resolutions": the inventory and the Product plan outrank the database design.
- E2 takes cell names typed in the MVP, since the cell search is V1, and confirms a re-run with a banner, not a new overlay.
- E4's Replace and E5's Cancel confirm with O13's short form. E5's retry uses `analyses.run`.
- E1's day filter uses the browser's own date input. E4's "Alarm data" waits for the `alarms` flag.

**Plan:**
- 05: D4's number check.
- 06:
  - Q20 adds O8;
  - a stale scenario;
  - a 409 row.
- 06b:
  - query parameters and entry points;
  - O13's openers;
  - proposed flags `hourly_data` and `alarms` (V1) and `anomaly_detection` (V2).
- 07: the event list.
- 07b: `ai.action` gets an owner and a reference; `net.cell` gets `sector`; `jobs.retry` loses E5.
- Patterns: E6's severity control.
- Backlog: B14 grows.

### Found in the sources and the reference

- **Baseline window:** D4's board says 8 weeks, the database design 28 days; this goes with N6.
- **Runs:**
  - a run holds one day, but the inventory gives E2 "dates";
  - the run status has no cancelled value, yet E5 has Cancel.
- **Tables board** (the worklist's model):
  - at 1440 its "Likely cause" cells overlap "Impact";
  - it draws "Download as Excel" and "Add to report", which the inventory's D2 row does not name;
  - it pages "1 of 13", where the database design pages by cursor.
- **E7's board:**
  - its banner says the agent "drafts and you decide" at Advise, while its side card sends routine internal replies on their own (S4);
  - its rejection reasons differ ("cause is wrong" against "Wrong cause or wording"). Both are for O7's spec.
- **Glass board:** its step pills carry no icon, against 05's icon-and-word rule.

## 2. Group F and G

The user approved all six decisions below as recommended on 20 Nov 2026 ("Approve all"); P67's third rule is deviation D3 in 02 §10.

Group F and G (11 screens) was written and reviewed on 20 Nov 2026, sorted as group D and E was. Its last designed screen, F5, quotes every line of text on its boards. G3 is V1; its questions wait for V1 planning.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P65 | **Two kit additions.** F5's timeline gets a "stopped" step for a rejected or expired reply (`bg-surface-3 text-text-muted`, with `x` or `clock`). G2 gets `BrandMark`, the operator's logo and name, which needs one new value: a 160 px width cap for the logo | Approve, or draw them otherwise | Approve both |
| P66 | **Quarantine safety (F7).** Two rules no source sets:<br>· an email with an infected attachment is never released; the admin deletes it and asks for a clean copy;<br>· a held email has not been masked yet, so its text shows masked, and only to people who may release it | Accept both, or (for the first) release the email without the infected file | Accept both |
| P67 | **Complaint handling (F8).** Three rules:<br>· J10 names the care agents who take complaints, and new ones are assigned in turn; with nobody named, the draft goes straight to approval;<br>· names, numbers and IMSIs are masked with no way back, while the place shows as written, since matching needs it;<br>· a rejected reply returns to the care agent with its reason. The System Architecture closes such a run, which would leave the customer unanswered | Accept all, or change any one | Accept all; the third is recorded as a deviation |
| P68 | **Exporting sent replies (F6).** No source says what "export the list" produces | A CSV of the matching replies, with recipients masked as on screen, under `replies.read`, and an audit entry for each export; or another format | Accept |
| P69 | **The agent level's wording.** E7's board says that at Advise "it drafts and you decide", while its side card and S4 send routine internal replies on their own | (a) F1 and E7 say: "routine internal replies go out on their own; the rest wait for the named approver", with E7's banner corrected in B3's reference set, as P58 does. (b) Keep the board's words | (a) |
| P70 | **Who learns of a hand-over (F3).** The agent hands some emails to a person [02 · N2], but no source names who | (a) A notification to the workspace admins in O3, which opens F3. (b) Nobody; F2 shows the state | (a) |

### For the architect, at the start of Phase 2

These join the lists of 02 §12 and §1 above:
- **Jobs (F4).** Job states and times, the job kinds F4 lists, and whether a manual retry resets the attempt count.
- **The email agent's reads (F1 to F3, F5, F6).**
  - One row per email or per thread (the source lists threads).
  - A composed reply read, with a reply ID that stays the same across draft versions.
  - "Run again" against the source's one run per inbound email.
  - The missing link from an agent run to an analysis run.
  - The summary and sent-reply reads, and whether an export streams or runs as a job.
- **Sanitising and held mail.** The API and the web both sanitise email HTML (F5), and the gate's held mail shows as plain text only (F7), which changes 06 §16's plan for F7.
- **Care agents.** They approve complaint replies (P40) but hold neither `approvals.read` nor `replies.read`. This joins E7's question.
- **Quarantine and complaints (F7, F8).**
  - How an email held after sorting is marked, since the gate holds only pass and quarantine.
  - How a complaint is stored, with a `waiting_on` reason for the care agent's turn, since C10 has approval and jobs only.
  - KPI figures returned only to those who may read KPIs.
- **Reports (G1, G2).** Report states against runs, and one structured report from which the Excel, the PDF and the preview are all built.

### Settled in the group review

**Specs:**
- F5's type confidence stays a percentage, as drawn; I9 covers likely causes.
- F6 masks the recipients of complaint replies, as F8 masks complaints.
- F4 lists running and waiting jobs only.
- F7 deletes with O13's short form, so nobody types an address taken from untrusted mail, and releases an email held after sorting to a person (N2).
- F8:
  - "passed to engineering" is a verdict and a view, since cases are out (P8) and tickets are V1;
  - engineers see per-cell figures when they may read KPIs.
- F2 keeps the inventory's seven states.
- A held report can be approved or rejected on G2, since E7's Review opens it there, and a failed report has no rebuild action in the MVP.
- Shared code moves under P39: the day filter (E1, G1) to `components/ui`, the run label to `lib/`, and the email body component takes 06 §16's name, `SafeEmailBody`.

**Plan:**
- 03: the daily reply follows N1.
- 04b: report kinds; the agent tables move to the `agent` schema under P22.
- 05: F5's neutral gate checks.
- 06b: G2's and F2's parameters and entry points, and F3 as an opener of O6 and O7.
- 07: events for replies and failed reports.

### Found in the sources and the plan

- **Two slips in the main thread's briefs, both caught by the writers:**
  - the MVP's branding is the operator's name and logo only, with colours in V2 [INV · J20; I11];
  - P27's accepted answer adds a minimal site upload, so complaints match by place as well as by name.
- **The email model.** The source keeps one run per inbound email and lists threads, while F2 and F3 work per email and offer "run again".
- **E7's decided-today board** answers a South region request inside North region's workspace, against the plan's guardrails. The fixtures leave it out.
- **Fixture consistency** (set in the group's cleanup):
  - F6 names the North region team where the Tables board and D1 name the Optimisation team;
  - D4 and E7 name the same problem fixtures differently.

## 3. Group H, I and J

The user approved all fifteen decisions below as recommended on 20 Nov 2026 ("Approve all"); P80 and P81 are deviations D4 and D5 in 02 §10.

Group H to J (26 screens: 16 MVP, 10 V1) was written and reviewed on 20 Nov 2026, sorted as the earlier groups were. None of its screens is designed: each follows the pattern boards, and every quote from the Inputs, Cards, Dialogs, Navigation and Tables boards was checked against their text. The V1 screens (H1 to H3, J5, J9, J15 to J19) keep their questions under "Before the V1 build"; none blocks the MVP.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P71 | **The settings menu and page layout** (C1 §4.4, every settings page). The menu is a 240 column from 1024 and a disclosure Button below. Each page puts the menu first, then a content column holding the page header, the banner slot and the body, 20 apart; the content column takes the rest of main, 864 at 1440 | Approve; or also cap form pages at 720, which needs a new width token | Approve, with no cap |
| P72 | **Who changes a workspace's name, region and time zone** (J6, I1). The Inputs board leaves the name editable and marks the time zone "Set by your organisation admin."; 07b gave all three to the organisation admin; nothing changes the region after B3 | (a) J6 holds them all: the workspace admin changes the name, operator and region; the time zone stays the organisation admin's, read only for others with the board's line; I1 has no edit form. A new zone applies to files from then on, and days already loaded keep their dates.<br>(b) As 07b: the organisation admin changes all three on J6 | (a) |
| P73 | **Workspace thresholds (J6):**<br>· the data-health threshold is set here, 0 to 100, default 80;<br>· the stale limit is set here, 24 to 72 hours, default 26 (N17);<br>· the Workspace ID shows read only, for support;<br>· a KPI target or alarm level may be empty (no limit), stays within 0 to 100 for a percentage, and the alarm sits on the worse side of the target | Accept all, or change any | Accept all |
| P74 | **People and access (I1, I2, J3):**<br>· I1 shows the operator's name under each workspace, and "Add me as its admin" needs no confirmation (it is recorded on both chains);<br>· I2 adds people already in the organisation with a form on the page, sends new people to J3, and lists current access only;<br>· J3 has People and Invitations tabs; "Withdraw" ends a waiting invitation after O13's short form; "Reactivate" turns an account back on with no confirmation, and its access is given again on I2; since nothing is then lost for good, "Deactivate" confirms with O13's short form | Accept all, or change any | Accept all |
| P75 | **A second organisation admin inside the product** (J3; backlog B27). In the MVP the CellScribe team adds one (P51) | (a) From V1, an organisation admin makes someone already in the organisation an organisation admin, or removes one, in J3: O13, a fresh MFA check, the organisation's chain; never yourself, never the last one.<br>(b) The same, approved by a second organisation admin.<br>(c) Always the CellScribe team | (a) |
| P76 | **Who may open Roles and permissions (J4).** 07b gives it to organisation admins only, while 06b lists A8 as an entry point, and most people A8 stops are not organisation admins | (a) Organisation admins only; A8's entry point goes.<br>(b) Everyone in the organisation, read only: the table holds no workspace data, and A8 adds "See what each role can do" | (b) |
| P77 | **Your account (J1, J2):**<br>· the name can change, the work email cannot;<br>· theme and solid surfaces apply at once, outside Save;<br>· J2 lists approvals, alerts, reports and quarantine; finished analyses show in the bell only, since no email carries them;<br>· service alerts (M10) stay on for workspace admins: they see a fifth row, "Service alerts", with a locked switch and "Always on for workspace admins", since a missed parse failure stops the daily report | Accept all; or let every row be turned off | Accept all |
| P78 | **Data sources and mapping (J7, J8):**<br>· pausing the mailbox keeps arriving mail and loads nothing until it resumes, then loads in order;<br>· the admin sets the usual arrival time; with none set there is no late alert;<br>· a site upload adds or updates rows by site code and cell name and deletes nothing; it takes CSV or XLSX up to 50 MB, with J7's columns;<br>· once a mapping is fixed, "Load {file}" loads the last failed file again;<br>· columns that match no KPI are ignored, since custom KPIs are an add-on;<br>· "Better when", "Kind" and "Weighted by" can change under `kpis.manage`, never the unit;<br>· J8's mapping rules | Accept all, or change any | Accept all |
| P79 | **Email agent values and release rules (J10).** No source sets the values (02 §6):<br>· the confidence floor starts at 70 %, set from 50 to 95 % in steps of 5;<br>· attachments up to 25 MB by default, 50 MB at most (P63);<br>· archives at most 50 files, 2 levels deep, 100 times their size, fixed by CellScribe | Release rules: (a) they only tighten: a reviewer-first switch on the KPI report and analysis request types, the other five fixed by S4 and N2.<br>(b) A rule per type, the API refusing anything looser than S4.<br>(c) Reviewer first on the daily reply only (N1) | The values as proposed, and (a) |
| P80 | **Recipient lists (J11):**<br>· the External kind waits for `external_sends` (V1), since nothing in the MVP sends outside the company (N2);<br>· the author may withdraw a waiting change (`withdrawn` joins its states);<br>· in a workspace with one admin, a list change waits for a second workspace admin: J11 says so, and B5's "Invite the team" step suggests one. Until then a schedule cannot use a new list | Accept all; or, for the last, let the organisation admin approve when not the author, which needs a path into the workspace [0009 · C4] | Accept all |
| P81 | **Schedules (J12):**<br>· a daily report covers the day before, a weekly one the seven days before it goes out, a monthly one the previous calendar month, sent on a day from the 1st to the 28th, at any local time;<br>· no "Weekdays only" in the MVP, though the Inputs board draws it: no source names it, and weekends differ by country;<br>· the agent's daily reply and the 07:00 scheduled report both go out | Accept all; or add "Weekdays only", with the weekend set in J6 | Accept all |
| P82 | **Action library (J13):**<br>· retiring is final, after O13's short form; to use an action again, add it anew;<br>· hints use a fixed list of the plan's five parameters: tilt, power, handover offsets, load balancing and carrier aggregation;<br>· titles are plain text, the same on every issue | Accept all; or add "Bring back", or fill titles from the issue's facts | Accept all |
| P83 | **Audit log (J14):**<br>· a broken chain shows a critical banner naming the first broken event and repairs nothing; the workspace admins are told in O3, and the CellScribe team through a new security alert;<br>· the export holds the display columns with each event's hashes and no prompt or output text, so a file cannot outlast the 90-day rule;<br>· seven kinds: input files, steps and tool calls, rules and models, prompts and outputs, approvals, admin actions, support access | Accept all; or a banner only; or an export with the raw fields that recompute each hash | Accept all |
| P84 | **Branding (J20):**<br>· the name on reports is its own value, starting as the operator name;<br>· a logo is PNG or JPEG, at most 2 MB, at least 80 px high, and never SVG in the MVP, since SVG can carry scripts;<br>· "Remove the logo", after O13's short form, goes back to the name alone;<br>· the preview is a report head on the page, as G2 draws it (this answers G2-Q7) | Accept all, or change any | Accept all |
| P85 | **Service health and support (J21).** No source sets the AI budget's value, currency or owner; the target is model spend under 2 % of the subscription:<br>· CellScribe sets a daily budget per workspace from its plan, shown read only in the subscription's currency; a self-hosted install with its own model shows "Not metered";<br>· support access lasts 24 hours by default, or 3 or 7 days, with a reason of 10 to 500 characters, one active grant per support person, and an extension counting from now;<br>· J21 shows M10's three alerts; model errors stay with the CellScribe team; ending access needs no confirmation;<br>· the admin tells the support person in their own ticket, since no email names a grant | Accept all; or let the admin set the budget in J6 | Accept all; the budget's value is set with the pilot's terms (02 §8) |

### For the architect, at the start of Phase 2

These join the lists of 02 §12, §1 and §2 above:
- **Organisation reads and tenancy (I1, I2, J3, J4).**
  - The capability and route for `core.assign_workspace_admin`.
  - The organisation's workspace list, with counts for workspaces the admin is not a member of [0009 · C6].
  - Reading an organisation's memberships, which the membership policy limits to the current workspace.
  - Refusing to end or demote a workspace's last admin.
  - What deactivation is while one realm serves every organisation (J3-Q5), and who counts as "in the organisation" for `core.shares_org_with`.
  - The role table read, its locale, and the release that decides its rows; under P76 (b), what carries "everyone in the organisation" (`roles.read` for every role, or a check through `core.shares_org_with`), so the settings menu shows J4 to every member (J4-Q5).
  - Whether "Reactivate" turns the Keycloak account back on when deactivation turned it off (J3-Q5).
- **Names of support people (J14, J21).** C5 returns names of members only and support users are hidden from others, so the audit log and J21's grantee list need a definer function that 07b §3 does not list.
- **Your account (J1, J2).** Where the password form lives while Keycloak serves sign-in; whether a changed password ends other sessions; never keeping a password in a draft; notification preferences per workspace or per account; the bell lists every event, whatever the preferences.
- **Workspace settings and data (J6 to J8).** A zone change and stored days; one settings write that checks each field against its capability; sources and mailboxes in one read; the source test and the draft mapping test as jobs, and where the last result is kept; one map per source or shared maps; what a formula change recomputes.
- **The email agent and lists (J10 to J12).**
  - Teams as approvers (joins E7-Q3).
  - J10's writes across three modules, and three gaps in 07b: the care agents' turn order (P67), the version of the file rules, and how a list is created.
  - Whether a note's reviewer is a pool or a rotation.
  - Showing list addresses against C5.
  - Late files and the expected-file list for the 07:00 report.
- **Library, audit and service health (J13, J14, J20, J21).**
  - Notes keep the version of each action they list; the cause and library reads.
  - The chain check as a job, and its anchor once a year is archived; whether the export streams or runs as a job (joins F6).
  - C8's batched deletion for a shorter retention, against "audit events are never edited".
  - One composed health read.
  - Support grants: choosing the grantee, renewal, how support reaches the web, a fresh MFA check to grant, and the reference on the organisation's chain.
  - Storing a logo, re-encoding it and stripping its metadata.

### Settled in the group review

**Specs:**
- Every settings page follows P71's layout. J11, J12 and J14 open an item in the kit Drawer at every width, since the content column leaves no room for a side card.
- J6 shows the full Workspace ID; the board's "ws_019a8c3e" is sample text.
- J14 accepts both `?actor=agent` (06b) and `?actor=agent:{runId}` (F3).
- G2's report head moves to `components/ui` under P39, since J20 shows it as its preview.
- The agent's budgets and link allowlist (`agent.setting`) are CellScribe's fixed values in the MVP; no screen edits them.
- `self_hosted` is set for the organisation; J21 reads it through its workspace's organisation [0009 · C12].
- Fixtures:
  - the usual arrival time stays 06:00 in every spec, so the 07:00 report follows the file; the Dialogs board's 07:00 is sample text;
  - B7's last email moves to 08:38, before the fixture clock;
  - F7's release is by "Ali Example", the second workspace admin, since "Sam Example" is F8's care agent.
- Three specs named the E7 pattern "Lists and queues"; patterns.md calls it "List and queue".
- The cleanup set the content column's gap to 20 in I1, I2, J3 and J10 to J12; gave H2's table E7's 680 minimum (`min-w-approval-table`), since 720 has no token; and dropped H2's and H3's "the rail remembers" entry, since the rail's Manager item opens H1.

**Plan:**
- C1 §4.4: the page layout (P71).
- 06 §16: images from `blob:`, for J20's preview.
- 06b: the H to J rows gain their parameters and entry points; O7 and O13 gain their new openers; `self_hosted` gets its scope.
- 07 §8: `settings.changed`, `recipient_list.changed` and `schedule.changed`.
- 07b:
  - `core.workspace` gains `operator_name` and `region`, with the thresholds in `settings`;
  - `core.membership` gains `version`;
  - schedules and alert rules gain `paused_by`, and schedules `pdf_theme`;
  - a release rule holds the daily reply's list.
- Backlog: B28 and B29.

### Found in the sources and the plan

- **Who changes a workspace's details.** 07b, the Inputs board and the inventory disagree (P72).
- **No source sets the AI budget** that M10 and the Operations table compare against (P85).
- **The Inputs board draws "Weekdays only"**, which no source names (P81).
- **D4's board names a "Radio" family**, which is not one of the eight families of `analysis.fault_signature`. It joins backlog B14.
- **04 says engineers read sources**, while 07b gives `sources.read` to every Reader; the specs follow 07b.
- **`audit.org_event`** is written by B2, B3, I1, I2 and J3, but no screen reads it. J14 shows the workspace's chain only (backlog B28).
- **Assigned reviewers.** E7 says "the assigned reviewer approves" a note, but no source says how a reviewer is assigned (architect, above).

## 4. Group K

The user approved all nine decisions below as recommended on 20 Nov 2026 ("Approve all"); P91 is deviation D6 in 02 §10.

Group K (14 screens: 9 V1 and 3 V2 in the field app, 2 V1 on the web) was written and reviewed on 20 Nov 2026. The user asked for the field app's sign-in plan to be made for React Native with Expo, so the main thread first wrote the field app plan, [06c](06c-field-app.md): its stack checked against the Expo SDK 58 documentation and recorded in ADR 0006, its routes, its offline data path, and the sign-in and enrolment that K1 specifies. Every K screen is V1 or V2, so each spec's own questions wait under "Before the V1 build" or "When V2 is planned"; none blocks the MVP. The decisions below set the field app plan's direction now.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P86 | **Sign-in and enrolment (06c §5, K1).** The person signs in through Keycloak in the phone's own browser, with PKCE, so the app never sees a password, then types the one-time code from J16. The phone makes a device token and the API keeps only its hash; no answer ever carries it. The token and the database key sit in Keystore-backed storage, local data is encrypted with SQLCipher, and only a revocation wipes the phone | Approve, or change any part | Approve |
| P87 | **Reaching a self-hosted server (FA-1)** | (a) "Use another server" on K1 takes the install's address and reads its public field settings.<br>(b) One app build per client | (a) |
| P88 | **Workspaces on one phone (FA-2)** | (a) One per phone in V1; enrolling in another replaces it, after syncing.<br>(b) Several, each with its own token, with a switch on K2 | (a) |
| P89 | **Signing out with results waiting (FA-3)** | (a) Blocked until they sync, with "Sync now"; a phone that can never sync is removed on J16.<br>(b) Allowed after O13's long form | (a) |
| P90 | **A screen lock to enrol (FA-4)** | (a) K1 refuses a phone with no screen lock, and says why.<br>(b) No check | (a) |
| P91 | **The phone's look (FA-5)** | (a) Daylight by default, for sunlight; no glass, blur or background image; Midnight in K9.<br>(b) The web's Midnight glass | (a) |
| P92 | **The lowest Android version (FA-6)** | (a) Android 10, the first with NR signal metrics.<br>(b) Older phones, with LTE readings only | (a) |
| P93 | **The app's identity (FA-7).** The package name and link scheme use the company's reverse domain | Name the domain, or keep the placeholder `cellscribe-field` until Phase 7 | Keep the placeholder until the domain is named |
| P94 | **Styling on the phone (FA-16).** ADR 0008 asks for a Tailwind approach on the phone, chosen when Phase 7 is planned. On 20 Nov 2026 NativeWind 5, on Tailwind 4, is a release candidate; NativeWind 4.2.7, on Tailwind 3, is stable | (a) NativeWind 5 with the web's Tailwind 4 and `packages/tokens`, if stable when Phase 7 starts; NativeWind 4 if not.<br>(b) The token theme object through `StyleSheet`, which would change ADR 0008 | (a) |

### For the architect, at the start of Phase 2

These join the lists of 02 §12 and §1 to §3 above:
- **The phone's identity (06c §5).**
  - The device token: its lifetime and idle limit, rotation, and proof of possession with a Keystore key; whatever the answer, only a revocation wipes (FA-8).
  - The public field settings read (FA-9).
  - Whether ending a membership or deactivating a person revokes their phones (FA-10).
  - The lookup of a code's workspace by its hash, a definer function beside `field.device_lookup` (FA-17).
  - The Keycloak client's settings (K1-Q6), servers with a private certificate authority (K1-Q10), and the fields of `/v1/devices/me` (K9-Q7).
- **Sync and offline.** Background sync (FA-11); the sync protocol and what "Synced" means (FA-12, K6-Q6, K8-Q1, K8-Q6); offline map tiles (FA-15, K3-Q7); over-the-air updates and air-gapped installs (FA-13).
- **Field data.**
  - A visit's kind and reason, now that cases are gone (P8; K13-Q6).
  - Where test points are kept (K13-Q7).
  - What a field engineer may read of the issues, changes and complaints behind an assigned visit, and the verdict (K3-Q5, K7-Q1).
  - An "assigned only" limit on `field_sessions.read`.
  - A planned change's time before it happens, against `done_at NOT NULL` (K7-Q3).
  - Which session a verdict's field result joins (K14-Q5).
  - The web's visit and session reads (K13-Q9, K14-Q4).
  - Reassigning a visit already on a phone (K13-Q8).
- **Telephony and tests.**
  - Naming cells from their identities (K4-Q3).
  - Location while the screen is off without the background permission (K4-Q5).
  - Whether the tests run in Kotlin or JavaScript, and the speed-test session token (K5-Q8, FA-14).
  - The web test's page beside LibreSpeed, which ships unmodified (K5-Q9).

### Settled in the group review

**Specs:**
- One set of visits for every K spec, on 18 Nov 2026 for Hamza Qureshi:
  - Site 0412 at 09:30, the open issue on NR_0412_2, 3 points, its cells with PCIs 225 to 227;
  - Site 0388 at 11:00, a complaint at Canal Street, 2 points (F8 serves Harbour Road from Site 0412's cells, so the visit uses F8's Canal Street);
  - Site 0174 at 14:00, the validation of CR-2291, "X2 link repaired on ring R-12", at 4 points, as D10's field result.
- K7 §6 holds Site 0174's four-point figures, since D10's `verificationWithField` named no values; D10 and K14 point at it. The change's 23 cells include NR_0174_1 to NR_0174_3 and Site 0412's cells (D9's seeded fixture).
- The standard test runs four tests: download, upload, latency and the web page load, as the Product plan, D10 and K14 have them.
- The phone is a Pixel 8 on Android 14 with the app at 1.2.0, as J16's fixture.
- K3's button reads "Start the tests", the inventory's words, not the wireframe's "Start session".
- Two later clocks join the clock fixtures: `afternoon` (18 Nov 2026 15:00) and `afterWindow` (21 Nov 2026 08:40), for validation scenarios.
- The sync state that several screens read, and its fixtures, live in `lib/sync`.
- K1 follows 06c §5.2 as amended in review: the phone makes the token, no answer carries it, and the key and database come before the token.
- K4 shows its iOS state instead of being hidden. Speed tests with no data connection record "No connection" while radio recording carries on, and K3 says so.
- Proposed phone kit: `Reading`, `ActionBar`, `SyncStatus`, the phone form of `MapPanel`, the Input's `code` variant, and the state-pill map; `PhotoTile` in V2.
- D10-Q10 is answered: "Plan a field visit" opens K13 with `?change=`.

**Plan:**
- 06c written, then amended with the writers' findings: access changed, the Wi-Fi switch on K8, the sync state in `lib/sync`, the finish write, offline tiles, the enrolment order and token, the three-way guard, NativeWind under ADR 0008, `expo-application`, the speed-test token in secure storage, the web test, the iOS state, and `.device.ts` services.
- ADR 0006 records the field app's versions; 00-README and 06b point to 06c.

### Found in the sources and the plan

- **The order of sign-in and code.** The DID enrols with the code before single sign-on; the inventory signs in first, and wins (02 · N9).
- **Missing data.** No web endpoint plans or assigns a visit, or reads or exports a session. No table holds test points, checklists or azimuth estimates, and `net.cell` holds no planned tilt (V2).
- **A visit's origin.** The DID links a visit to a case or a change, and cases are out of the build (P8), so a complaint or an issue behind a visit has no column.
- **A planned change.** `done_at` is NOT NULL, yet a baseline is recorded before a planned change happens.
- **The wireframe and the inventory.** The wireframe names "Start session" and puts "Finish visit" and photos on the results screen; the inventory gives K6 only "Save, run again" and puts photos in V2.
- **iOS scope.** The Product plan, its field section and the DID each describe the iPhone app differently.
- **No visit report.** The Product plan attaches a visit report to the ticket, and no screen shows one.
- **Data saver.** The DID's settings name a "data saver" that no other source has.
- **The Navigation board's field sketch** shows other visits (09:30 Site 0412 after a change; 13:00 Site 0388 complaint route); it is sample text.

## 5. Overlays

The user approved all eleven decisions below as recommended on 20 Nov 2026 ("Approve all"); P100 extends backlog B3's corrected reference set.

The 16 overlays (14 MVP, O15 and O16 in V1) were written and reviewed on 20 Nov 2026. O7 is drawn: its spec quotes every line of the three reject dialogs on the D4, E7 and F5 boards. The others follow the Dialogs, Navigation, Glass, Cards and Inputs boards, and each holds a table of its openers taken from their own specs. O6 shows nothing in the MVP, since external sends arrive with V1 (N2). O15 and O16 keep their questions for V1.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P95 | **The frame's menus (O1, O2):**<br>· the workspace switcher offers a search from 8 workspaces (B4 stays a plain list);<br>· with no membership, the workspace button names the organisation, with its first letter as the mark;<br>· the theme reads "Light", "Dark", as the Glass board draws it, and J1 follows;<br>· two kit additions: `SearchMenu` (a search above a menu list) and a Menu `switch` item for "Solid surfaces" | Accept all, or change any | Accept all |
| P96 | **Notifications (O3):**<br>· approvals go to whoever must approve; alerts, sent reports, finished analyses and held emails to everyone who may open the item's page; admin-only kinds to workspace admins;<br>· service alerts show in workspace admins' bell (P77);<br>· 20 a page with "Show older", unread first, " · Decided" and "No longer available" | Accept all, or change any | Accept all |
| P97 | **Help and support (O4).** No source gives a support contact:<br>· a `supportUrl` in the public deployment settings, with outside links opening in a new tab;<br>· six help texts O4 proposes for E2 to E5, J1 and J2 | Accept, or name the contact another way | Accept |
| P98 | **Session ending (O14):** 30 minutes idle; the warning 2 minutes before; one clock across tabs; once the warning shows, only "Stay signed in" or Escape renews | Accept, or other times | Accept |
| P99 | **Figure source (O5):**<br>· a 560 dialog for every opener, since E6 and a shared address have no figure to anchor a panel to (the Cards board draws it inside the note);<br>· no download of the original file: O5 names it with its hash and load, and links to E4 | Accept both; or the in-note panel where it fits | Accept both |
| P100 | **Reject with reason (O7):**<br>· one reason list for a note: D4's four, plus "Not a real issue", which the plan's false-alarm count needs; the three drawn lists differ, so B3's reference set is regenerated for D4, E7 and F5, as P58 did;<br>· over J11's drawer, the drawer keeps its fill without blur (P56);<br>· a note of at most 500 characters, required with "Other", and the other small rules of O7 | Accept all; or keep each board's own list | Accept all |
| P101 | **Cause feedback (O8):**<br>· "Not sure yet" is offered, so nobody guesses a label;<br>· rejecting the leading cause adds a label only; the note changes through O7;<br>· the person who gave a verdict is named | Accept all, or change any | Accept all |
| P102 | **Confirm destructive action (O13):**<br>· F7's Delete keeps the short form (settled with group F and G), so nobody types an address taken from untrusted mail;<br>· the typed label reads "Type {value} to confirm", as the board draws it, and J15 and J16 adopt it;<br>· the safe button reads "Keep {thing}" where the thing has a short name, else "Cancel"; typed names match ignoring case; focus starts on the safe button; the scrim does not close it; on phones the buttons stack with the main one last | Accept all, or change any | Accept all |
| P103 | **New report (O10):**<br>· no role holds both `reports.create` and `schedules.manage`; the workspace admin gains `reports.create`, and the schedule part needs `schedules.manage`, disabled with its reason for others;<br>· the longest period is 92 days;<br>· O10 is a drawer that reuses J12's schedule fields, and G1 says so | Accept all; or a new `schedules.create` for engineers and managers; or no schedule in O10 | Accept all |
| P104 | **Upload progress (O11):**<br>· collapsed while E3 is on screen and expanded elsewhere; Close hides it until the next upload, and a file that fails meanwhile raises a toast with "Show uploads";<br>· a new kit part, `DockedPanel`: a non-modal glass panel docked in a corner, with existing tokens only | Accept both; or hide O11 on E3 | Accept both |
| P105 | **Invite people (O12):**<br>· someone already in the organisation but not in the chosen workspace is invited like anyone else (I2 still adds them directly, P74);<br>· at most 20 people per send | Accept both, or change either | Accept both |

### For the architect, at the start of Phase 2

These join the lists of 02 §12 and §1 to §4 above:
- **Where shared overlays live** (06 Q20, now naming O5, O6, O7, O8, O10, O11, O15 and O16).
- **Notifications (O3).** The read builds each item's text, link and current state at read time through the owning module's checks; which job writes the rows, and whether an opt-out still writes them (J2-Q4); the `notification.read` event; keeping them 30 days.
- **The session (O14).** What counts as activity, since the event stream passes the forwarder and would keep an idle tab alive (ADR 0005); one clock across tabs; the session's longest life and a third A6 reason, `limit` (06 Q7).
- **Figures (O5).** Reading one fact, with the API's own check, since an address can carry any fact ID; facts packets in the retention table; 410 or a note for removed data.
- **Approvals (O6, O7).** The outgoing preview read; where a reason code is stored and which rejections feed a model; where the reason list comes from.
- **Labels (O8).** The label model; the cause list's home ("Shared lists").
- **Reports and uploads (O9 to O11).** A PDF made at once or as a job; one write for a report and its schedule; which reports wait for approval (joins G1-Q1); malware scanning as a step O11 shows.
- **Invitations (O12).** An all-or-nothing batch; drafts on organisation pages (06 Q25); one options read with I2; a deactivated person's address (J3-Q5).

### Settled in the group review

**Specs:**
- O11's host is the workspace layout, as C1 §4.3 says; my brief had said the root.
- The 412 problem fixture is `problemFixtures.contentChanged` everywhere; J6, J7, J8 and J20 rename theirs.
- NR_0412_2's impact is D4's: 4,812 failed of 9,930 attempts, in every fixture; the pattern boards' "2,140 attempts" is sample text, and E6's units (failed, users, drops) are D2's too. The cause shares are D4's (82, 14 and 4 %).
- The 17 Nov load holds both `KPI_NR_17Nov.xlsx` (E4) and `kpi_daily_17nov.csv`, which D4's designed board cites; O5 names the file each fact came from.
- The email-format message is the Inputs board's: "Enter a full address, like name@example.com"; J11 adopts it.
- On phones, stacked dialog buttons put the main one last; O8 follows O6, O7, O13, O9 and O12.
- Disabled reasons read "Needs the {roles} role.", as D4; D2 follows.
- F5's source lines each pass their own fact ID, as D4's do; F3's figures link to O5, since every number links to its evidence [DID · UX principles].
- E3 hands its upload announcements to O11; J2-Q6 (O3's footer link) is settled, since the Navigation board draws it; B6's two "Q2" items are renumbered; D11's normal is built over its 28 days, not one file.
- The unread dot uses `primary`, not the board's `--forest` alias; the Glass board's "Muhammad Ahmad · Reviewer" and the Navigation board's notification times are sample text.

**Plan:**
- 05 §10: the dialog widths name DS2. 06 Q20 names every shared overlay. 07 §8 gains `notification.created` and `notification.read`. 07b keeps a rejection's `reason_code`. C1 lets a popover that holds prose use `aria-haspopup="dialog"`.
- 06b's O rows gain the openers the specs name (O6: G3; O7: G2, G3, D14; O13: K9's phone sheet), and O15's filters are listed per opener.

### Found in the sources and the plan

- **Three reason lists** for rejecting a note on the E7, D4 and Dialogs boards, none with "not a real issue" (P100).
- **No role could add a schedule from O10** under 07b (P103).
- **No support contact** in any source (P97).
- **The drawer's width** is 360 on the Dialogs board and 480 on the Spacing board and in 05b (O16-Q1, V1).
- **"Against" is red in the Dialogs board's drawer** and grey on D4; red stays for critical (O16-Q4, V1).
- **The KPI file's name** differs between the Cards board and D4's board (settled above).
- **No email** covers an on-demand report sent to a list (O10-Q6, with the email specs).
