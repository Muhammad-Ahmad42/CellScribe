> Converted from `CellScribe — Screen Inventory and Page Map.docx` (sha256 `078f3eba76243c03…`) by `scripts/sources/docx_to_markdown.py`. Do not edit by hand; run the script again.

# CellScribe — Screen Inventory and Page Map

Nov 18, 2026

## Summary

CellScribe needs 89 screens: 53 in the MVP, 31 in V1 and 5 in V2. Six more are waiting for your decision; approving all of them would make 95. On top of the screens come 16 overlays (dialogs, drawers and panels) and 10 emails that CellScribe sends. Every screen also has its loading, empty and error states; these are versions of the screen, not extra screens.

| Release | Screens | What it covers |
| --- | --- | --- |
| MVP | 53 | Sign-in, onboarding, the app frame, the analysis flow, the email agent, approvals, reports, workspaces and administration |
| V1 | 31 | The web workspace (worklist, cell page, network health), changes and verification, Ask, the knowledge base, manager pages, the field app, single sign-on, integrations, plans and licence |
| V2 | 5 | Energy-saving advisor, change proposals, the field investigation kit |
| Waiting for a decision | 6 | Landing page, product overview, self sign-up, cases, MSP portfolio, model quality |
| Overlays | 16 | Plus global search, waiting for a decision |
| Emails CellScribe sends | 10 | From the invitation to service alerts |

Groups A to K follow the master instruction. The page map and the page-by-page tables below show what each screen holds.

![Counted from the screen tables in this doc · groups A to K](media/screen-inventory-and-page-map/image1.png)

Counted from the screen tables in this doc · groups A to K

A group drawn as one solid bar is complete in the MVP; the lighter segments arrive in V1 and V2.

## Sources, labels and counting rules

Every screen below is traced to a source document, or marked as a decision for you to make.

Sources reviewed:

- Product functionality plan and email-triggered agent: 41 functions (15 MVP, 20 V1, 6 V2), the seven email types and the release rules
- System architecture: roles, sign-in, workspace isolation, the field app and security
- Database and interface design: the site map, interface notes and the field app outline
- The requirements documents and decks supplied at the start
- The design master instruction and the green reference image

| Label | Meaning |
| --- | --- |
| Confirmed | Named in the plan, the architecture or the interface design |
| Inferred | Not named, but a confirmed function cannot work without it (for example, accepting an invitation) |
| Decision | Not in the sources; designed only after you approve it |

Counting rules:

1. A screen is a page with its own address, or a full-screen step in a flow.
2. Tabs inside a page belong to that page and are listed with it.
3. Dialogs, drawers, panels and menus are overlays, counted separately.
4. Loading, empty, error, permission and offline views are states of a screen. Full-page system pages (session expired, access denied, not found) count as screens.
5. A screen used in two flows is counted once. Onboarding reuses the upload, mapping and data health screens.
6. Each screen is tagged with the first release in which it appears.

## Roles

The architecture defines eight roles and one machine identity. Each role decides which pages appear in the navigation and which buttons work. An MSP gets a separate workspace for each operator, and a person can hold different roles in different workspaces.

| Role | Can | Cannot | Main pages |
| --- | --- | --- | --- |
| Organisation admin | Manage workspaces, users, single sign-on, billing and licence | Approve replies, unless also a manager | Workspaces, users, single sign-on, plans, licence |
| Workspace admin | Set up data sources, recipient lists, thresholds and the action library | Approve their own changes to recipient lists | Settings, email agent settings, quarantine |
| Manager | Approve external replies and compliance packs; see everything in the workspace | Change data sources | Manager overview, approvals, compliance packs, reports |
| Reviewer | Approve, edit or reject notes, P1 tickets and change drafts | Manage users | Approvals, issue analysis, reply review |
| Engineer | Triage the worklist, edit notes, run analyses, ask questions | Release anything that leaves the company | Home, worklist, cell page, analyses, Ask |
| Field engineer | Run field sessions; see assigned cells and visits | Use the web admin area | Field app |
| Care agent | See and answer assigned complaints | See the full KPI store | Complaints |
| Viewer | Read everything in the workspace | Change anything | Read-only versions of every page |
| Integration key | Use only the scopes it was granted, such as reading issues or writing tickets | Sign in to the interface | None; managed under Integrations |

## Release scope check

The master instruction and the plan agree on most of the release scope; five points differ, and the inventory follows the plan on each until you decide. The plan's 41 functions set the release of every screen.

| Topic | Master instruction | Plan and architecture | Used in this inventory |
| --- | --- | --- | --- |
| Impact-ranked worklist | MVP | The ranking is MVP and reaches people in the daily report and email; the worklist page is part of the V1 web workspace | Worklist page V1 (decision 1) |
| Field app | V1, with checklists and photo capture | Radio view, tests and change validation are V1; checklists, photos, phone-sensor azimuth and tilt, and the lighter iOS app are the V2 investigation kit | Split V1 and V2 |
| MSP view | MSP overview and a cross-workspace summary | A separate workspace per operator; the application cannot read across workspaces | Workspace list and access only; portfolio view is decision 4 |
| Public pages and sign-up | Landing page, product overview, sign-up | Not mentioned; users are added to workspaces with roles | Invitation only; public pages are decisions 2 and 3 |
| SFTP and scheduled pulls | Not named | The plan lists them in MVP intake; the architecture says uploads first, SFTP later | Uploads and mailbox in MVP; SFTP is decision 8 |

Where the two agree:

- MVP: intake, data health, per-cell baselines, fault signatures, likely cause with confidence, grounded notes, the action library, the email agent, approval and feedback, workspaces and roles, the audit trail, reports, schedules and alert rules.
- V1: multi-vendor mapping, site and topology data, alarms and configuration, neighbour and handover analysis, what changed, capacity forecast, fix verification, the compliance pack, the knowledge base, Ask CellScribe, single sign-on, ticketing, chat channels, API access, self-hosted installs, plans and licence keys.
- V2: anomaly detection, the energy-saving advisor, change proposals, drive-test data and white-label.

## Page map

Sign-in and first-time setup lead into the app frame, and its main navigation opens every area of the web app. Settings split three ways: the workspace's own settings, the organisation's (workspaces, people, sign-in, plans and licence), and each person's account under the user menu. The field app runs on the phone and receives the visits planned on the web.

![CellScribe page map · 89 screens in 17 areas](media/screen-inventory-and-page-map/image2.png)

CellScribe page map · 89 screens in 17 areas

## A to C · Sign-in, onboarding and the app frame

Groups A to C hold 17 screens, all in the MVP: 9 for signing in, 7 for first-time setup, and the app frame that wraps every page. Three public pages wait for a decision.

### A. Public pages and sign-in · 9 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| A1 | Sign in | Logo and product name, email and password, the error area; the company single sign-on button arrives in V1 | Sign in, reset the password | MVP · confirmed |
| A2 | Accept invitation | Who invited you, the workspace and your role; name and password, with the password rules | Join the workspace | MVP · inferred |
| A3 | Verify email | The address the link went to, a resend timer, then the confirmation | Resend, continue | MVP · inferred |
| A4 | Forgot password | Email field; the same reply whether or not the address exists | Send the reset link | MVP · inferred |
| A5 | Reset password | New password twice, rules checked as you type, a version for an expired link | Save and sign in | MVP · inferred |
| A6 | Session expired | Why you were signed out and the page you were on | Sign in again and return | MVP · inferred |
| A7 | Sign-in failed | Disabled or locked account, failed company sign-in, a reference code for support | Try again, contact the admin | MVP · inferred |
| A8 | Access denied | The page or workspace you tried, the role it needs, who your admin is | Request access, switch workspace | MVP · inferred |
| A9 | Page not found | The address you tried | Go to Home | MVP · inferred |

Waiting for a decision: a public landing page, a product overview page, and self sign-up. The sources add people to workspaces by invitation, so sign-up is designed as invitation-only until you decide otherwise.

### B. First-time setup · 7 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| B1 | Welcome | Greeting and the setup steps ahead | Start setup | MVP · inferred |
| B2 | Organisation details | Organisation name, type (operator or MSP), country | Continue | MVP · inferred |
| B3 | Create workspace | Operator name, region, time zone, the workspace mailbox address | Create the workspace | MVP · confirmed |
| B4 | Choose workspace | The workspaces you belong to, your role in each, the last one visited | Open a workspace | MVP · inferred |
| B5 | Setup checklist | Each step and its state: connect data, upload a first file, check data health, set the schedule, review the action library, invite the team | Resume a step, skip an optional one | MVP · inferred |
| B6 | Invite your team | Email, role and workspace on each row, checked per address | Send invitations | MVP · inferred |
| B7 | Setup complete | What is now running (mailbox, schedule) and when the first report arrives | Go to Home | MVP · inferred |

Setup reuses four screens instead of copying them: data sources (J7), upload (E3), file mapping (J8) and data health (E4). Site and cell import (J9) joins in V1. The empty workspace is a state of Home (D1).

### C. App frame · 1 screen

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| C1 | App frame | Navigation with the areas the role may use; a top bar with the workspace switcher, breadcrumbs, notifications, help and the user menu with the light or dark theme. Icons only on laptops, a menu sheet on tablets, a bottom bar on phones | Navigate, switch workspace, open notifications | MVP · confirmed |

## D and E · Engineer pages and the analysis flow

Groups D and E hold 21 screens: 10 in the MVP, 9 in V1 and 2 in V2. In the MVP the engineer works from the report, the email and the review pages; the full web workspace arrives in V1.

### D. Engineer pages · 14 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| D1 | Home | MVP: today's load and its data-health score, the latest report, approvals waiting for you. V1 adds the top issues, KPI cards with trends and a network health summary | Open the report, review approvals, open an issue | MVP · inferred |
| D2 | Worklist | Issues ranked by users or attempts affected. Columns: cell, KPI, now against normal, 14-day trend, likely cause and confidence, impact, severity, status. Network-wide drops folded into one episode row | Sort, filter, select, open, assign or watch in bulk | V1 · confirmed |
| D3 | Episode | A network-wide drop as one episode: start and end, the cells and KPIs affected, the likely shared cause | Open a cell, add to the report | V1 · confirmed |
| D4 | Issue analysis | One cell, one KPI, one day. What happened (the KPI against the cell's own baseline), how serious (impact, severity), likely causes with confidence, evidence for and against with its source rows, the fault signature that fired, the grounded note with its number check, actions from the library | Approve, edit or reject the note; accept or reject the cause with a reason | MVP · confirmed |
| D5 | Cell page | Tabs: Overview (site, band, sector, group); KPIs and baseline (by hour and weekday against the learned normal); Issues and causes (history with engineers' verdicts); Neighbours and handover; What changed; Capacity | Switch KPI and period, show as a table, open an issue | V1 · confirmed |
| D6 | Network health | Cluster heatmap (cells by day against each cell's normal) and a map of sites and sectors coloured by state | Switch view, pick a group, open a cell | V1 · confirmed |
| D7 | Fault signatures | The multi-KPI rules for capacity, interference, coverage, mobility, accessibility, retainability, transport and power: the KPIs each rule reads and how often it fired | Open the issues a rule raised | MVP · inferred |
| D8 | Capacity forecast | Cells by weeks until congestion and the trend behind it; next-hour risk once hourly data flows | Filter by group, open a cell | V1 · confirmed |
| D9 | Changes | Registered changes, from the change email or the workspace: what, where, when, the verification window, the verdict state | Register a change, open its verification | V1 · confirmed |
| D10 | Change verification | Before and after per KPI and per cell, the pass or fail verdict with its confidence, how it was compared | Accept the verdict, run it again | V1 · confirmed |
| D11 | Ask CellScribe | Plain-language questions answered by tools that query the data, with the rows cited and how sure the answer is | Ask, open a cited row, add the answer to a note | V1 · confirmed |
| D12 | Knowledge base | The client's procedures, vendor parameter guides and past ticket resolutions, with where each was cited | Search, add a document, open a citation | V1 · confirmed |
| D13 | Energy-saving advisor | Low-traffic windows and sleep-mode candidates, each with its KPI guardrails | Review a candidate, send it for approval | V2 · confirmed |
| D14 | Change proposal | A drafted parameter change and its rollback; nothing is pushed to the network | Approve or reject | V2 · confirmed |

Cases waits for a decision: the interface design has a Cases area, but the plan has no case function and opens tickets in the client's system in V1. Anomaly detection (V2) adds a filter to the worklist and a section to the cell page, not a new page.

### E. Analysis flow · 7 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| E1 | Analyses | Every run, whether scheduled, from an email or started by hand: its files, data-health score, issues found and state | Open a run, start one | MVP · inferred |
| E2 | Start analysis | Choose an existing load or new files; the scope (cells, group, dates) and the KPIs | Continue to upload or run | MVP · inferred |
| E3 | Upload files | Drop area for CSV or XLSX files, a row per file with progress, type and size checks; duplicates refused | Upload, remove a file | MVP · confirmed |
| E4 | Data health check | The data-health score; "/0", NIL, outages, missing cell-days, late or duplicate files, per file and per cell | Continue, exclude cells, replace a file | MVP · confirmed |
| E5 | Analysis progress | The real steps: read the files, check data health, compare with baselines, match fault signatures, rank by impact, find likely causes, write notes, check every number; each step's state and a reason when one fails | Cancel, retry a failed step | MVP · inferred |
| E6 | Analysis results | The issues found, ranked; episodes; causes and notes waiting for review with their number checks; the report | Open an issue, open the report | MVP · confirmed |
| E7 | Approvals | Everything waiting for the signed-in person: notes, replies, complaint replies, external replies and compliance packs (V1), P1 tickets (V1), change drafts (V2); who must approve and why | Approve, edit, reject with a reason | MVP · confirmed |

Every page that shows a note keeps two things apart: facts computed and checked by code, and sentences written by the model. A note shows its number check, its "Data used" and "Not checked" lines, and "not enough data" when the files cannot support a claim.

## F and G · Email agent and reports

Groups F and G hold 11 screens: 10 in the MVP and 1 in V1. Every email agent screen shows what the agent may do on its own and what waits for a named approver.

### F. Email agent · 8 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| F1 | Email agent overview | Today's emails by type (scheduled KPI report, analysis request, customer complaint, alarm or outage notice, change completed, management or regulator request, unknown); how many went out automatically, wait for approval, were quarantined or failed; the mailbox state and the autonomy level | Open a list | MVP · inferred |
| F2 | Emails | Every email: sender, type and confidence, attachments, state (processing, sent, waiting, quarantined, failed, asked the sender, handed to a person) | Filter, open | MVP · confirmed |
| F3 | Email run | One email from start to end: the message and attachments; the gate checks (sender allowlist, sender authentication, file type and size, virus scan); type and confidence; extracted cells, dates, KPIs and places; the read-only tools run; the draft and its number check; the release rule applied; delivery; audit entries | Approve or reject when waiting, run again, open the analysis | MVP · confirmed |
| F4 | Processing queue | Jobs running and waiting, the step each one is on, files in progress | Open a job, retry a failed one | MVP · confirmed |
| F5 | Reply review | The draft reply in its thread, the recipients, the release rule that applies (for example "external: a manager approves"), every figure linked to its source rows | Approve and send, edit, reject with a reason | MVP · confirmed |
| F6 | Sent replies | Replies sent automatically or after approval, with recipients, approver and thread | Open, export the list | MVP · confirmed |
| F7 | Quarantine | Emails held back: sender not on the allowlist, failed authentication, a disallowed or infected attachment, anything suspicious; no tools have run on them | Release for processing, add the sender to the allowlist, delete after confirming | MVP · confirmed |
| F8 | Complaints | Complaints assigned to the care agent: names and numbers masked, place and time matched to serving cells, KPI and outage checks, a plain-language draft | Edit the reply, send it to the care lead for approval | MVP · confirmed |

The release rules on these screens follow the plan. Routine internal replies go out automatically; external replies, complaint replies, P1 tickets and network changes wait for a named approver. In the MVP the agent works at the observe and advise levels; acting with approval arrives in V1. The agent's audit history is a filter of the audit log (J14), not a separate page.

### G. Reports · 3 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| G1 | Reports | Every report (daily, weekly, monthly, on demand) with its period, groups, data-health score and state: ready, generating or failed | Filter, open, create a report | MVP · confirmed |
| G2 | Report preview | The report as sent: one sheet per KPI plus episodes, the data-health score, the operator's branding | Download as Excel or PDF | MVP · confirmed |
| G3 | Compliance packs | Regulator KPIs against their thresholds (for example 99% availability), the cells pulling the average down, the cover note | Edit the cover note, send it for the manager's approval | V1 · confirmed |

Report schedules live under Settings (J12), so they are not counted twice.

## H to J · Manager, workspaces and administration

Groups H to J hold 26 screens: 16 in the MVP and 10 in V1. Two more wait for a decision: an MSP portfolio view and a model quality page.

### H. Manager · 3 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| H1 | Manager overview | Workspace health: availability against target, critical and warning issues, users and attempts affected, 14-day trends, the top issues, what waits for the manager's approval | Open an issue, approve, open a compliance pack | V1 · inferred |
| H2 | Team workload | Open issues, notes and approvals per engineer, how long each has waited, approval turnaround | Reassign, open a person's queue | V1 · inferred |
| H3 | Operations | Emails handled by type, replies sent automatically against those approved, reports delivered on time, the data-health trend | Change the period | V1 · inferred |

In the MVP, managers get summaries by email and approve from Approvals (E7); these pages arrive with the V1 web workspace. Team workload needs assignment data, which arrives with ticketing in V1.

### I. Workspaces and MSP · 2 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| I1 | Workspaces | Each operator workspace: name, region, people, today's load state, plan or licence | Create a workspace, open its settings | MVP · confirmed |
| I2 | Workspace access | Who holds which role in which workspace | Add a person, change a role, remove access after confirming | MVP · confirmed |

The workspace name stays in the top bar on every page, and switching workspaces reloads the whole page, so nothing from one operator carries into another. The cross-workspace MSP portfolio waits for a decision, because the architecture does not let the application read across workspaces.

### J. Administration and settings · 21 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| J1 | Profile | Name, email, language, theme, how you sign in | Save, change the password | MVP · inferred |
| J2 | Notification preferences | Which events reach you (approvals, alerts, reports, quarantine) and how: email, plus chat channels in V1 | Save | MVP · inferred |
| J3 | Users | Everyone in the organisation, their workspaces and roles, invitation state | Invite, resend, deactivate after confirming | MVP · confirmed |
| J4 | Roles and permissions | What each of the eight roles can and cannot do | View | MVP · confirmed |
| J5 | Single sign-on | Company sign-in settings and the mapping from directory groups to roles | Test, save | V1 · confirmed |
| J6 | Workspace settings | Name, operator, time zone, thresholds | Save | MVP · confirmed |
| J7 | Data sources | The watched mailbox, uploads, and later SFTP and scheduled pulls; the last file and state of each | Connect, test, pause | MVP · confirmed |
| J8 | File formats and mapping | How the columns of the client's files map to the KPI model, and the KPI formulas; the vendor counter dictionary in V1 | Map a column, test on the last file | MVP · inferred |
| J9 | Sites and cells | Cell to site, cluster and region, with coordinates, azimuth, band and neighbour lists | Import, correct a row | V1 · confirmed |
| J10 | Email agent settings | Sender allowlist, allowed file types and sizes, the confidence below which the agent asks the sender, the release rule for each email type, the autonomy level | Save; every change goes to the audit log | MVP · confirmed |
| J11 | Recipient lists | Internal and external lists, their members, the schedules that use them | Create, edit; another admin approves the change | MVP · confirmed |
| J12 | Schedules and alert rules | Daily report time, weekly and monthly schedules, alerts when a group crosses a limit | Create, edit, pause | MVP · confirmed |
| J13 | Action library | Actions per cause with parameter hints, written with the client's senior engineer | Add, edit, retire | MVP · confirmed |
| J14 | Audit log | Every input file, rule and model version, prompt, output, approval and admin action, in an unbroken chain | Filter, export | MVP · confirmed |
| J15 | Integrations | Ticketing, chat channels, and API keys for the operator's own agent platform, each with its scopes | Connect, create or revoke a key | V1 · confirmed |
| J16 | Devices | Field devices registered with a one-time code, their owner, when each was last seen | Issue a code, revoke a device (its data is wiped) | V1 · confirmed |
| J17 | Deployment and model | For self-hosted installs: the version, the open-weight model in use, available updates | View versions | V1 · confirmed |
| J18 | Plans and usage | Subscription plan, feature limits, cell-count metering, invoices, card payment | Change plan, download an invoice | V1 · confirmed |
| J19 | Licence | The signed licence file: cell limit, features, expiry; it works offline | Upload a new licence | V1 · confirmed |
| J20 | Branding | The operator's name and logo on reports in the MVP; the full white-label (name, logo and colours on the workspace, reports and field app) in V2 | Upload a logo, preview a report | MVP · confirmed |
| J21 | Service health and support | Whether the mailbox is connected, when the last report arrived against its usual time, the processing queue, the data-health trend and AI spend against the workspace budget; support access, which the admin grants time-limited and read-only, with every use audited; from V1, the diagnostic bundle for self-hosted installs | Grant or end support access, download the diagnostic bundle | MVP · confirmed |

## K · Field app and field planning

Group K holds 14 screens, 12 in the phone app and 2 on the web: 11 arrive in V1 and 3 in V2. The Android app carries the radio view and the tests. The lighter iOS app arrives in V2 without the radio view.

### Phone app · 12 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| K1 | Sign in and register | Sign in, then the one-time code that binds the phone to the person; data on the phone is encrypted | Sign in, enter the code | V1 · confirmed |
| K2 | Today | Assigned visits in order, with time, site and reason; the sync state | Open a visit | V1 · confirmed |
| K3 | Visit | The site and its cells, the change or complaint behind the visit, the test points or route | Start the tests | V1 · confirmed |
| K4 | Radio view | Serving and neighbour cells, live: PCI, band, RSRP, RSRQ, SINR (Android only) | Pause, mark a point | V1 · confirmed |
| K5 | Run tests | Download, upload, latency and web tests at points or along a route, with live progress | Start, stop | V1 · confirmed |
| K6 | Test result | Results per point or route, with the radio readings taken at the same moment | Save, run again | V1 · confirmed |
| K7 | Change validation | The same tests at the same points after a change, merged with the before-and-after KPIs into one pass or fail verdict | Run the validation, view the verdict | V1 · confirmed |
| K8 | Sync queue | Results waiting on the phone, upload progress, failed items | Retry, sync now | V1 · confirmed |
| K9 | Settings | Theme (light is easier to read in sunlight), units, account, device | Sign out | V1 · inferred |
| K10 | Visit checklist | Checklists for site and complaint visits | Tick items, add a note | V2 · confirmed |
| K11 | Photos | Photos tied to the visit and to checklist items | Take, retake, attach | V2 · confirmed |
| K12 | Azimuth and tilt | Estimates from the phone's sensors beside the cell's planned values | Measure, save | V2 · confirmed |

The phone app is built for one hand outdoors: 48 px touch targets, large readings, and every action works offline and syncs later.

### Field planning on the web · 2 screens

| # | Screen | What it holds | Main actions | Scope |
| --- | --- | --- | --- | --- |
| K13 | Field visits | Visits by day and engineer: site, reason, state, sessions synced; test points proposed around a registered change | Plan a visit, assign it, open a session | V1 · confirmed |
| K14 | Field session | One session's points or route on a map, its results, and the validation verdict when there is one | Download the results, open the change | V1 · confirmed |

## Overlays, emails and states

Overlays open on top of a page and close back to it, so they are counted apart from the screens: there are 16, plus global search, which waits for a decision. CellScribe also sends 10 emails, and every screen carries the same set of states.

### Overlays · 16

| # | Overlay | Opens from | What it holds | Scope |
| --- | --- | --- | --- | --- |
| O1 | Workspace switcher | The top bar | The workspaces this person can open, the current one marked; choosing another reloads the page | MVP · confirmed |
| O2 | User menu | The top bar | Name and role, Profile (J1), Notification preferences (J2), light or dark theme, sign out | MVP · inferred |
| O3 | Notifications | The top bar | Approvals waiting, alerts, reports sent, finished analyses and emails held in quarantine; each opens its page | MVP · confirmed |
| O4 | Help and support | The top bar | Help for the current page, how to reach support, a link to Service health (J21) | MVP · inferred |
| O5 | Figure source | Any number in a note (D4, E6, F5, G2) | The computed fact behind the number: the KPI, cells, period, formula and input file | MVP · confirmed |
| O6 | Confirm external send | Reply review (F5), Approvals (E7) | The recipients, the reply exactly as it will arrive, its attachments, and a clear note that it leaves the company | MVP · confirmed |
| O7 | Reject with reason | Approvals (E7), Reply review (F5) | A short list of reasons and a note; the reason is stored and retrains the models | MVP · confirmed |
| O8 | Cause feedback | Issue analysis (D4), Analysis results (E6) | Accept the likely cause, or reject it and choose the right one | MVP · confirmed |
| O9 | Export | Report preview (G2), Analysis results (E6) | Excel or PDF, and light or dark for a PDF | MVP · confirmed |
| O10 | New report | Reports (G1) | Period, cells or groups, KPIs, recipients and an optional schedule | MVP · confirmed |
| O11 | Upload progress | Upload files (E3) | Each file's progress and checks; it stays open while the person keeps working | MVP · confirmed |
| O12 | Invite people | Users (J3), Invite your team (B6) | Email addresses, with a role and workspaces for each person | MVP · confirmed |
| O13 | Confirm destructive action | Deactivate a user (J3), remove access (I2), revoke a device (J16) or a key (J15) | What will be lost; the name typed to confirm anything that cannot be undone | MVP · inferred |
| O14 | Session ending | Any page, shortly before an idle session ends | The time left and Stay signed in; unsaved edits are kept | MVP · inferred |
| O15 | Filters | Worklist (D2), Network health (D6) | Group, band, severity, KPI, cause and period | V1 · inferred |
| O16 | Issue preview | Worklist (D2), Network health (D6) | An issue's cause, impact and evidence at a glance, without leaving the list or map | V1 · inferred |

Global search waits for decision 7: the brief asks for it only if it is supported, and no source names it.

### Emails CellScribe sends · 10

| # | Email | Sent to | When | Scope |
| --- | --- | --- | --- | --- |
| M1 | Invitation | The person invited | An admin invites them from Users (J3) or setup (B6); the link opens Accept invitation (A2) | MVP · confirmed |
| M2 | Verify email | The owner of the address | Before an address is used to sign in (A3) | MVP · inferred |
| M3 | Password reset | The person who asked | From Forgot password (A4); the link opens Reset password (A5) | MVP · inferred |
| M4 | Scheduled report | The recipient lists (J11) | At the times set in Schedules (J12), with the Excel or PDF attached | MVP · confirmed |
| M5 | KPI alert | The recipient list on the rule | A group crosses a limit set in the alert rules (J12) | MVP · confirmed |
| M6 | Agent reply | The sender, in the same thread | When a run finishes: at once for routine internal replies, after approval for external replies, complaints, P1 tickets and changes | MVP · confirmed |
| M7 | Clarifying question | The sender | The agent's confidence in what an email asks falls below the level set in Email agent settings (J10) | MVP · confirmed |
| M8 | Approval request | The person who must approve | A reply, ticket or change waits in Approvals (E7) | MVP · inferred |
| M9 | Quarantine notice | The workspace admin, never the sender | An email is held in Quarantine (F7) | MVP · inferred |
| M10 | Service alert | The workspace admin; for a silent device, its field engineer | The daily report is 30 minutes late, data health falls below the workspace threshold, or AI spend passes its budget; from V1, a licence near expiry or a device silent for three days | MVP · confirmed |

Each email names its workspace and links straight to the page it concerns.

### States every screen carries

| State | When it shows | What the person sees |
| --- | --- | --- |
| Loading | The page is fetching or computing | A skeleton in the page's own layout; long jobs show their steps (E5) |
| Empty | Nothing exists yet, or nothing matches the filters | One line on why, and the one action that fills it |
| Error | A request or a job failed | What failed, whether anything was lost, and a retry; the rest of the page keeps working |
| No permission | The role does not allow a page or an action | Access denied (A8) for a page; an action stays visible but disabled, with the reason |
| Partial data | Some inputs are missing for the period, such as alarm data | The data-health strip names what is missing and which conclusions it limits |
| Not enough data | The data cannot support a cause or a number | The note says "not enough data" instead of guessing |
| Stale | Data is older than expected, such as a late daily report | When the data last arrived, marked amber; the admin gets a service alert (M10) |
| Waiting for approval | A reply, ticket or change is held | Who must approve and since when; nothing leaves until it is approved |
| Offline | The field app has no signal | Results stay on the phone, up to seven days of sessions, and the sync queue (K8) shows what is waiting |
| Validation | A form field is missing or wrong | The message sits under the field and says how to fix it; nothing typed is lost |
| Success | An action finished | A short confirmation and the next step, such as "Reply sent" with a link to the thread |

Status colours are red, amber and green, always with a word or an icon beside them. Brand green never stands in for a status, so a critical problem never looks calm.

## Decisions needed and corrections

Eleven decisions are open. Five of them would add six screens, taking the total to 95; one adds an overlay; the other five settle a release or a rule. Each comes with a recommendation drawn from the sources. The corrections the current design needs follow.

### Decisions

| # | Decision | Why it is open | Recommendation | What it changes |
| --- | --- | --- | --- | --- |
| 1 | Worklist page in the MVP or V1 | The brief puts the worklist in the MVP; the plan ranks issues in the MVP and delivers the worklist page with the V1 web workspace | Follow the plan: in the MVP, the ranked issues reach engineers in the daily report and on Home (D1) | Bringing it forward moves the Worklist (D2) and its filters (O15) into the MVP |
| 2 | Landing page and product overview | In the brief; not in the sources | Keep them on the product's own website; the app opens on Sign in (A1) | 2 screens |
| 3 | Self sign-up | In the brief; the sources add people to workspaces by invitation, each with a role | Invitation only | 1 screen |
| 4 | MSP portfolio view | The brief asks for a summary across workspaces; the application cannot read across workspaces | Leave it out: the MSP moves between workspaces with the switcher (O1). A portfolio needs its own architecture and security review first | 1 screen |
| 5 | Cases | The interface design has a Cases area; the plan has no case function and opens tickets in the client's own system from V1 | Leave it out, so work is tracked in one place: the client's tickets | 1 screen |
| 6 | Model quality page | Every release is tested against a fixed set of cell-days labelled by senior engineers; no source shows the results to clients | Keep the results internal and review this in V1 | 1 screen |
| 7 | Global search | The brief asks for it only if supported; no source names it | Add it in V1 with the web workspace, searching the current workspace only: cells, sites, issues and emails | 1 overlay |
| 8 | SFTP and scheduled pulls in the MVP | The plan lists them in MVP intake; the architecture adds them after uploads and the mailbox | Decide with the first pilot: if its reports already arrive by email, add them later | A section of Data sources (J7) |
| 9 | How confidence is shown | The plan gives every likely cause a confidence, but not its form | A word (high, medium or low) with the percentage beside it, using cut-offs agreed with your senior engineers | Issue analysis (D4), Analysis results (E6), Reply review (F5) and reports |
| 10 | Default theme for PDF reports | Reports export to PDF; the app has light and dark themes | Light by default, because it prints cleanly; dark on request | Export (O9) |
| 11 | White-label scope | The plan gives partners their own name, logo and colours in V2 | Partners change the name, logo and main colour across the workspace, reports, emails and field app; status colours stay fixed | Branding (J20) |

### Corrections to the current design

The screens designed so far cover part of this inventory. These changes come in with the Phase 2 foundation and the Phase 3 and 4 screens.

| # | Today | Correct | Where |
| --- | --- | --- | --- |
| 1 | Bright green on white | The approved palette: Pearl, Ink, Forest, Sage, Jade, Mint Glass and Deep Moss. The green reference guides chart highlights and soft tints only | Every screen, from the Phase 2 foundation |
| 2 | Every agent reply waits for approval | Routine internal replies go out at once; external replies, complaints, P1 tickets and changes wait for approval | Reply review (F5), Approvals (E7), Email agent settings (J10) |
| 3 | Four roles on the members screen | Eight roles plus integration keys | Users (J3), Roles and permissions (J4) |
| 4 | The field checklist shown in V1 | Checklists, photos, and azimuth and tilt are V2 | K10 to K12 |
| 5 | A Cases screen | Waits for decision 5 | Removed until approved |
| 6 | Areas not yet designed | Sign-in and setup (A, B), the analysis flow (E1 to E6), most email agent pages (F), manager pages (H), workspaces (I), profile, single sign-on, devices, integrations, deployment, branding and service health (J), and most of the field app (K) | Phases 3 and 4 |

### Next step

Approve this inventory and the decisions above. Phase 2 then sets the design foundation in the approved palette (tokens, type, spacing, glass, buttons, cards, tables, inputs, dialogs and navigation) and comes back to you for approval before any screen is redrawn.
