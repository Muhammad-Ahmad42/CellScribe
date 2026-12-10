# Traceability: screens F to J

Part of the traceability matrix; the method, the IDs and the coverage are in [12-traceability.md](12-traceability.md). One block per spec: the requirements it meets, then its release, roles, kit, endpoints, tables and §13 test titles. Endpoint labels are the specs': **confirmed** when the Database and Interface Design names the method and path, else **inferred** or **proposed**. Tables marked (inferred) are 07b's; "behind its endpoints" means the link comes from 04 §4 and 07b, not from the spec.

## F · Email agent

### F1 · Email agent overview · [F1-email-agent-overview.md](screens/F1-email-agent-overview.md)
- **Traces:** INV-F1 (INV:184) · PLAN-F23, PLAN-EA01, PLAN-EA02, PLAN-EA03, PLAN-EA04, PLAN-EA21, PLAN-EA22, PLAN-SM05, ARCH-O02, ARCH-I06
- **Release, label, roles:** MVP · inferred · sees: `threads.read`, `sources.read` (WA, MG, RV, EN, VW)
- **Kit:** PageHeader, Card, Table, RuleRow, Pill, Button, Link, Banner, StaleBanner, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /mailboxes`, `GET /v1/me`; inferred: `GET /emails/summary`
- **Tables:** named: `agent.release_rule` (inferred), `agent.setting` (inferred); behind its endpoints: `agent.agent_run` (inferred), `intake.attachment`, `intake.mail_message`, `intake.mail_thread`, `intake.mailbox`
- **Tests (13):** F1 counts today's emails in the workspace zone; F1 shows today's outcomes; F1 opens the emails of a type; F1 opens the list behind each outcome; F1 shows the mailbox state; F1 shows the agent level and links to its settings; F1 shows V1 rules only with their flags; F1 shows only what the person may open; F1 keeps the page working when one read fails; F1 shows its empty and stale states; F1 refreshes on live events; F1 at the test widths; F1 passes accessibility checks in both themes

### F2 · Emails · [F2-emails.md](screens/F2-emails.md)
- **Traces:** INV-F2 (INV:185) · PLAN-F01, PLAN-F23, PLAN-EA05, PLAN-EA08, PLAN-EA09, PLAN-EA10, PLAN-EA11, PLAN-EA12, PLAN-EA14, PLAN-EA27, ARCH-W01, ARCH-A01, ARCH-I01
- **Release, label, roles:** MVP · confirmed · sees: `threads.read` (WA, MG, RV, EN, VW) · acts: `threads.read`, `agent_runs.read`, `sources.read`
- **Kit:** PageHeader, Table, Select, Field, IconButton, Button, Pill, Link, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, Card, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /emails`
- **Tables:** named: `agent.agent_run` (inferred), `agent.release_rule` (inferred), `intake.attachment`, `intake.mail_message`, `intake.mail_thread`
- **Tests (13):** F2 lists emails with sender, type, confidence, files and state; F2 pages through emails with the cursor; F2 keeps its filters in the URL; F2 opens filtered from the overview; F2 shows each email state with its detail; F2 shows a dash with its reason for a missing confidence; F2 opens an email run; F2 explains a subject a role cannot open; F2 shows V1 items only with their flags; F2 shows its empty and error states; F2 refreshes rows on live events; F2 shows emails as cards on a phone; F2 passes accessibility checks in both themes

### F3 · Email run · [F3-email-run.md](screens/F3-email-run.md)
- **Traces:** INV-F3 (INV:186) · PLAN-F01, PLAN-F11, PLAN-F12, PLAN-F23, PLAN-F36, PLAN-EA05, PLAN-EA06, PLAN-EA08, PLAN-EA09, PLAN-EA12, PLAN-EA13, PLAN-EA14, PLAN-EA15, PLAN-EA16, PLAN-EA19, PLAN-EA25, PLAN-EA26, PLAN-SM01, ARCH-Q01, ARCH-Q03, ARCH-S11, ARCH-S13, ARCH-S15, ARCH-A01, ARCH-A02, ARCH-A03
- **Release, label, roles:** MVP · confirmed · sees: `agent_runs.read`, `audit.read` (WA, MG, RV, EN, VW) · acts: `agent_runs.rerun`, `approvals.decide.reply`, `approvals.decide.complaint_reply`, `approvals.decide.external_reply`, `approvals.decide.ticket`, `replies.read`
- **Kit:** PageHeader, Breadcrumbs, Card, Avatar, Pill, Confidence, Table, Timeline, RuleRow, Banner, Button, Link, Tooltip, Toast, VisuallyHidden, Skeleton, LoadingState, ErrorState, NotEnoughData, PartialData, WaitingForApproval, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /agent-runs/{id}`, `POST /approvals/{id}/decision`, `GET /audit`, `GET /v1/me`; inferred: `POST /agent-runs/{id}/rerun`, `GET /emails/{id}`
- **Tables:** named: `agent.agent_run` (inferred), `agent.draft` (inferred), `agent.setting` (inferred), `agent.tool_call` (inferred), `delivery.outbound`, `intake.attachment`, `workflow.approval`; behind its endpoints: `audit.event`, `intake.mail_message`, `intake.mail_thread`, `workflow.approver_assignment` (inferred)
- **Tests (16):** F3 shows one email from start to end; F3 composes the steps from the message and the run; F3 moves a step only when an event arrives; F3 sanitises the email before display; F3 shows an email held at the gate; F3 approves and sends a waiting reply; F3 confirms an external send and rejects with a reason; F3 handles a failed decision; F3 runs an email again; F3 shows who must approve and since when; F3 opens the analysis and the data health; F3 shows each outcome; F3 shows only what the person may see; F3 hides V1 parts at release MVP; F3 at the test widths; F3 passes accessibility checks in both themes

### F4 · Processing queue · [F4-processing-queue.md](screens/F4-processing-queue.md)
- **Traces:** INV-F4 (INV:187) · PLAN-F23, PLAN-EA30, ARCH-O03, ARCH-W07
- **Release, label, roles:** MVP · confirmed · sees: `jobs.read` (WA, MG, RV, EN, VW) · acts: `jobs.retry`
- **Kit:** PageHeader, Card, Table, SegmentedControl, Pill, Button, Link, Banner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /events`, `GET /v1/me`; inferred: `GET /jobs`, `GET /jobs/summary`, `POST /jobs/{id}/retry`
- **Tables:** named: `core.job`; behind its endpoints: `core.event_outbox` (inferred)
- **Tests (15):** F4 lists jobs with their step, state and attempts; F4 orders and pages jobs; F4 keeps its state filter in the URL; F4 retries a failed job; F4 handles a failed retry; F4 explains Retry for a role that cannot retry; F4 shows Access denied without jobs.read; F4 opens the page of a job; F4 lists files in progress; F4 follows live job events; F4 marks a long wait; F4 says when live updates pause; F4 shows its empty and error states; F4 at the test widths; F4 passes accessibility checks in both themes

### F5 · Reply review · [F5-reply-review.md](screens/F5-reply-review.md)
- **Traces:** INV-F5 (INV:188) · PLAN-F19, PLAN-F23, PLAN-F25, PLAN-X05, PLAN-EA07, PLAN-EA17, PLAN-EA18, PLAN-EA23, PLAN-EA25, PLAN-EA26, PLAN-EA31, ARCH-Q08, ARCH-S13, ARCH-S14, ARCH-O05, ARCH-W06, ARCH-W08, ARCH-A01
- **Release, label, roles:** MVP · confirmed · sees: `replies.read` (WA, MG, RV, EN, VW) · acts: `approvals.decide.reply`, `approvals.decide.complaint_reply`, `approvals.decide.external_reply`, `replies.edit`, `agent_runs.read`
- **Kit:** PageHeader, Breadcrumbs, Card, Avatar, Pill, Banner, Button, FigureLink, SourceLink, FigureSourceRow, Timeline, Field, Textarea, Table, Toast, Tooltip, VisuallyHidden, Skeleton, LoadingState, ErrorState, PartialData, WaitingForApproval, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `GET /v1/me`; inferred: `GET /replies/{id}`, `PATCH /replies/{id}`
- **Tables:** named: `agent.draft` (inferred), `ai.number_check`, `delivery.outbound`, `intake.mail_message`, `workflow.approval`; behind its endpoints: `workflow.approver_assignment` (inferred)
- **Tests (23):** F5 matches the reference at 1440 in both themes (V1); F5 places its regions as measured; F5 reviews internal and complaint replies at release MVP; F5 approves and sends a reply; F5 confirms an external send with O6; F5 opens each figure's source rows; F5 holds back a reply whose figure fails the number check; F5 edits the reply and keeps the text on a conflict; F5 rejects a reply through O7; F5 explains the actions a role cannot take; F5 shows who must approve and since when; F5 handles a failed decision; F5 sanitises the incoming email before display; F5 shows its breadcrumbs and marks Email agent; F5 opens the email run; F5 shows the send state; F5 follows live decisions; F5 marks partial data, the fallback and missing causes; F5 shows loading, error, access denied and not found; F5 names the time zone without new visible text; F5 at the test widths; F5 works by keyboard; F5 passes accessibility checks in both themes

### F6 · Sent replies · [F6-sent-replies.md](screens/F6-sent-replies.md)
- **Traces:** INV-F6 (INV:189) · PLAN-F23, PLAN-EA07, PLAN-EA19, PLAN-EA28, ARCH-S08
- **Release, label, roles:** MVP · confirmed · sees: `replies.read` (WA, MG, RV, EN, VW) · acts: `replies.read`, `agent_runs.read`
- **Kit:** PageHeader, Button, SegmentedControl, Chip, IconButton, Table, Pill, Link, Tooltip, Toast, StaleBanner, Skeleton, LoadingState, EmptyState, ErrorState, Card, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /replies`, `GET /replies/export`
- **Tables:** named: `delivery.outbound`, `intake.mail_thread`, `workflow.approval`; behind its endpoints: `agent.draft` (inferred)
- **Tests (15):** F6 lists sent replies with recipients, approver and thread; F6 pages through replies with the cursor; F6 keeps its filters in the URL; F6 shows who released each reply; F6 opens a reply and its email run; F6 exports the filtered list as CSV; F6 neutralises formulas in the export; F6 hides external replies at release MVP; F6 shows its empty and error states; F6 handles a failed export; F6 shows Access denied without replies.read; F6 shows a care agent only their complaints' replies (P150); F6 explains Email run for a role that cannot open runs; F6 at the test widths; F6 passes accessibility checks in both themes

### F7 · Quarantine · [F7-quarantine.md](screens/F7-quarantine.md)
- **Traces:** INV-F7 (INV:190) · PLAN-F23, PLAN-EA11, PLAN-EA13, PLAN-EA25, PLAN-EA28, PLAN-EA29, ARCH-S08, ARCH-S11, ARCH-S12, ARCH-S16, ARCH-O10
- **Release, label, roles:** MVP · confirmed · sees: `quarantine.read`, `quarantine.release` (WA, MG, RV, EN, VW) · acts: `quarantine.release`, `quarantine.delete`, `agent_settings.manage`
- **Kit:** PageHeader, Card, IconTile, Pill, Banner, Button, IconButton, Drawer, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, ViewOnlyBanner, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /quarantine`, `GET /quarantine/{id}`, `DELETE /quarantine/{id}`, `POST /quarantine/{id}/allow-sender`, `POST /quarantine/{id}/release`
- **Tables:** named: `intake.attachment`, `intake.mail_message`, `intake.sender_allowlist` (inferred)
- **Tests (17):** F7 lists held emails with their reasons; F7 opens a held email from its link; F7 shows each gate check as icon and word; F7 says what has and has not run on a held email; F7 renders held mail as inert text; F7 never opens a held attachment; F7 releases a held email; F7 adds the sender to the allowlist; F7 deletes a held email after confirming; F7 refuses to release an infected email; F7 handles a failed action; F7 shows view only and Access denied; F7 shows its empty and error states; F7 keeps held content out of titles and reports; F7 at the test widths; F7 passes accessibility checks in both themes; F7 shows held text masked and only to those who may release

### F8 · Complaints · [F8-complaints.md](screens/F8-complaints.md)
- **Traces:** INV-F8 (INV:191) · PLAN-F23, PLAN-F25, PLAN-EA07, PLAN-EA28, ARCH-S08
- **Release, label, roles:** MVP · confirmed · sees: `complaints.read` (WA, MG, RV, EN, VW, CA) · acts: `complaints.reply`, `agent_runs.read`
- **Kit:** PageHeader, Breadcrumbs, Card, IconTile, RuleRow, Avatar, Pill, Banner, Button, Field, Textarea, Timeline, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, ViewOnlyBanner, PartialData, StaleBanner, NotEnoughData, WaitingForApproval, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /complaints`, `GET /complaints/{id}`, `POST /complaints/{id}/send-for-approval`, `PATCH /replies/{id}`
- **Tables:** named: `agent.draft` (inferred), `workflow.approval`; behind its endpoints: `agent.agent_run` (inferred), `delivery.outbound`
- **Tests (18):** F8 lists the complaints assigned to the care agent; F8 opens a complaint from its link; F8 shows the masked complaint as text; F8 shows the place, the cells and the checks; F8 shows figures only when the API sends them; F8 marks partial data and not enough data; F8 edits the reply and checks its figures; F8 sends a reply for approval; F8 handles a failed save or send; F8 shows view only and the review link; F8 hides complaints not assigned to the care agent; F8 shows the real checking steps; F8 shows its outcome states; F8 shows its empty and error states; F8 keeps complaint details out of titles and reports; F8 at the test widths; F8 passes accessibility checks in both themes; F8 returns a rejected reply and handles a complaint nobody takes

## G · Reports

### G1 · Reports · [G1-reports.md](screens/G1-reports.md)
- **Traces:** INV-G1 (INV:199) · PLAN-F28, PLAN-SM07, ARCH-O01
- **Release, label, roles:** MVP · confirmed · sees: `reports.read` (WA, MG, RV, EN, VW) · acts: `reports.read`, `reports.create`, `schedules.read`, `compliance_packs.read`
- **Kit:** PageHeader, Button, SegmentedControl, Chip, IconButton, Table, Pill, Link, Tooltip, StaleBanner, Toast, Skeleton, LoadingState, EmptyState, ErrorState, Card, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /reports`, `GET /v1/me`
- **Tables:** named: `delivery.schedule` (inferred); behind its endpoints: `delivery.report`
- **Tests (15):** G1 lists reports with their period, groups, data health and state; G1 pages through reports with the cursor; G1 keeps its filters in the URL; G1 opens a report preview from its title; G1 opens New report and shows the new report; G1 explains Create a report for a role that cannot create; G1 shows Access denied without reports.read; G1 shows each report state; G1 shows a dash with its reason and the partial mark; G1 shows the stale banner; G1 shows its empty and error states; G1 refreshes rows on live report events; G1 links to schedules, and to compliance packs only in V1; G1 at the test widths; G1 passes accessibility checks in both themes

### G2 · Report preview · [G2-report-preview.md](screens/G2-report-preview.md)
- **Traces:** INV-G2 (INV:200) · PLAN-F03, PLAN-F19, PLAN-F25, PLAN-F28, PLAN-X05, PLAN-X07, ARCH-Q08, ARCH-S03, ARCH-W02, ARCH-W03, ARCH-W05, ARCH-W08
- **Release, label, roles:** MVP · confirmed · sees: `reports.read` (WA, MG, RV, EN, VW) · acts: `reports.read`, `issues.read`, `loads.read`, `analyses.read`, `jobs.read`, `approvals.read`
- **Kit:** PageHeader, Breadcrumbs, Banner, WaitingForApproval, PartialData, Card, Table, Tabs, RankBadge, Confidence, Pill, FigureLink, Button, Tooltip, Toast, VisuallyHidden, Skeleton, LoadingState, EmptyState, ErrorState, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /reports/{id}`, `GET /reports/{id}/file`, `GET /v1/me`; inferred: `GET /reports/{id}/sheets/{id}`
- **Tables:** named: `delivery.branding` (inferred), `delivery.report`
- **Tests (16):** G2 shows the report's header, state and summary; G2 switches sheets through the address; G2 draws each cell type as the report was sent; G2 scrolls a wide sheet inside its frame; G2 loads more rows with the cursor; G2 opens the figure source from a note; G2 shows the operator's name and logo; G2 downloads Excel and exports a PDF; G2 shows each send state; G2 decides on a held report; G2 marks partial data; G2 follows live report events; G2 keeps working when one sheet fails; G2 shows its empty sheets; G2 at the test widths; G2 passes accessibility checks in both themes

### G3 · Compliance packs · [G3-compliance-packs.md](screens/G3-compliance-packs.md)
- **Traces:** INV-G3 (INV:201) · PLAN-F16, PLAN-EA10
- **Release, label, roles:** V1 · confirmed · sees: `compliance_packs.read` (WA, MG, RV, EN, VW) · acts: `compliance_packs.edit`, `approvals.decide.compliance_pack`
- **Kit:** PageHeader, Breadcrumbs, Card, SegmentedControl, Table, Pill, Button, Textarea, Field, Banner, StaleBanner, ViewOnlyBanner, Link, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `PATCH /notes/{id}`, `GET /reports`, `GET /reports/{id}`, `GET /v1/me`; inferred: `POST /reports/{id}/approval`, `GET /reports/{id}/cells`
- **Tables:** named: `delivery.report`, `kpi.definition`, `workflow.approval`; behind its endpoints: `ai.facts_packet`, `ai.note`, `ai.number_check`, `workflow.approver_assignment` (inferred)
- **Tests (17):** G3 selects a pack through the URL; G3 shows each KPI against its threshold; G3 marks a KPI below its threshold; G3 pages through the cells; G3 blocks a note with a held-back figure; G3 edits the cover note and keeps the text on a conflict; G3 sends a pack for approval; G3 approves a pack through O6; G3 rejects a pack with a reason; G3 handles a failed decision; G3 shows each pack state; G3 follows live approval events; G3 is hidden with its flag off; G3 shows Access denied without compliance_packs.read; G3 shows its empty and error states; G3 at the test widths; G3 passes accessibility checks in both themes

## H · Manager

### H1 · Manager overview · [H1-manager-overview.md](screens/H1-manager-overview.md)
- **Traces:** INV-H1 (INV:213) · PLAN-F16
- **Release, label, roles:** V1 · inferred · sees: `manager_views.read`, `issues.read`, `approvals.read` (MG, VW, WA, RV, EN) · acts: `issues.read`, `compliance_packs.read`
- **Kit:** PageHeader, Card, Table, Sparkline, SegmentedControl, Pill, Confidence, Button, Banner, StaleBanner, ViewOnlyBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate
- **Endpoints:** confirmed: `GET /approvals`, `POST /approvals/{id}/decision`, `GET /issues`; inferred: `GET /manager/overview`
- **Tables:** behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`, `delivery.outbound`, `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (13):** H1 is absent when manager pages are off; H1 shows health figures with units and dashes; H1 offers a table view of the trends; H1 lists the top issues and opens each one; H1 approves a note from the side card; H1 asks O6 before sending an external reply; H1 is view only for a viewer; H1 shows only the cards the person may see; H1 keeps the page working when one card fails; H1 shows partial, stale, empty and not enough data; H1 refreshes one card per live event; H1 at the test widths; H1 passes accessibility checks in both themes

### H2 · Team workload · [H2-team-workload.md](screens/H2-team-workload.md)
- **Traces:** INV-H2 (INV:214) · PLAN-F26, PLAN-SM03
- **Release, label, roles:** V1 · inferred · sees: `manager_views.read`, `issues.read` (MG, VW, WA, RV, EN) · acts: `issues.read`, `issues.triage`
- **Kit:** PageHeader, Breadcrumbs, Card, Table, Menu, Pill, Button, Banner, StaleBanner, ViewOnlyBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate
- **Endpoints:** confirmed: `PATCH /issues/{id}`; inferred: `GET /assignees`, `GET /manager/workload`, `GET /manager/workload/{id}/queue`
- **Tables:** named: `workflow.approval`, `workflow.issue_state`; behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`, `core.membership`, `delivery.outbound`
- **Tests (13):** H2 shows each person's workload; H2 shows a dash for missing turnaround; H2 opens one queue at a time; H2 disables reassign without permission; H2 reassigns an issue; H2 handles a changed issue; H2 sorts by one column; H2 is view only for a viewer; H2 shows its data states; H2 keeps the page working when the queue fails; H2 is absent when manager pages are off; H2 at the test widths; H2 passes accessibility checks in both themes

### H3 · Operations · [H3-operations.md](screens/H3-operations.md)
- **Traces:** INV-H3 (INV:215) · PLAN-SM05
- **Release, label, roles:** V1 · inferred · sees: `manager_views.read`, `threads.read`, `replies.read` (MG, VW, WA, RV, EN) · acts: `manager_views.read`
- **Kit:** PageHeader, Breadcrumbs, Card, RuleRow, Table, SegmentedControl, TrendChart, Sparkline, Pill, Button, Banner, StaleBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, SectionBoundary
- **Endpoints:** inferred: `GET /manager/operations`
- **Tables:** behind its endpoints: `analysis.issue`, `delivery.outbound`, `workflow.approval`
- **Tests (13):** H3 defaults to 14 days; H3 changes the period; H3 ignores an unknown period; H3 shows the period's figures; H3 lists emails by type; H3 offers a table view of data health; H3 explains a late report; H3 hides links without permission; H3 shows its data states; H3 is absent when manager pages are off; H3 keeps the last period after a failed change; H3 at the test widths; H3 passes accessibility checks in both themes

## I · Workspaces

### I1 · Workspaces · [I1-workspaces.md](screens/I1-workspaces.md)
- **Traces:** INV-I1 (INV:223) · PLAN-F35, PLAN-F39, ARCH-Q09, ARCH-S02
- **Release, label, roles:** MVP · confirmed · sees: `workspaces.read` (OA) · acts: `workspaces.manage`, `members.manage`, `core.assign_workspace_admin`, `settings.read`
- **Kit:** PageHeader, SettingsMenu, Card, Table, Pill, Button, Banner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}`, `GET /v1/organisations/{id}/workspaces`, `POST /v1/organisations/{id}/workspaces/{id}/admins`
- **Tables:** named: `core.workspace`; behind its endpoints: `core.membership`, `core.organisation`, `intake.mailbox`
- **Tests (14):** I1 lists the organisation's workspaces; I1 shows no load for a workspace the admin is not a member of; I1 shows a Pill for every load state; I1 adds the admin to a workspace as its admin; I1 handles a failed admin assignment; I1 opens create workspace and workspace access; I1 flags a workspace with no admin; I1 keeps the list when one load fails; I1 shows the plan column only in V1; I1 shows its states; I1 shows Access denied without workspaces.read; I1 sits in the organisation frame; I1 at the test widths; I1 passes accessibility checks in both themes

### I2 · Workspace access · [I2-workspace-access.md](screens/I2-workspace-access.md)
- **Traces:** INV-I2 (INV:224) · PLAN-F35
- **Release, label, roles:** MVP · confirmed · sees: `members.manage` (OA) · acts: `members.manage`
- **Kit:** PageHeader, SettingsMenu, Card, Field, Select, Table, Pill, Button, Banner, Tooltip, Toast, Link, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}/memberships`, `POST /v1/organisations/{id}/memberships`, `GET /v1/organisations/{id}/memberships/candidates`, `GET /v1/organisations/{id}/memberships/options`, `PATCH /v1/organisations/{id}/memberships/{id}`, `POST /v1/organisations/{id}/memberships/{id}/end`
- **Tables:** behind its endpoints: `core.membership`
- **Tests (13):** I2 lists who holds which role in each workspace; I2 keeps the workspace filter in the URL; I2 adds a person to a workspace; I2 offers the roles the API lists; I2 changes a role and handles a conflict; I2 removes access after confirming; I2 keeps a workspace's last admin; I2 warns before you remove your own access; I2 shows its states; I2 shows Access denied without members.manage; I2 shows roles as display text; I2 at the test widths; I2 passes accessibility checks in both themes

## J · Administration and settings

### J1 · Profile · [J1-profile.md](screens/J1-profile.md)
- **Traces:** INV-J1 (INV:232) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: anyone signed in
- **Kit:** PageHeader, Card, Field, Input, Select, Switch, SegmentedControl, Button, IconButton, Banner, Toast, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, ActionButton, Gate, PasswordRules, SettingsMenu
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `PATCH /v1/me`, `POST /v1/me/password`
- **Tables:** behind its endpoints: `core.app_user`, `core.feature_flag`, `core.membership`, `core.org_admin`, `core.workspace`
- **Tests (13):** J1 shows the profile with its help text; J1 saves the name and updates the avatar; J1 shows each field message under its field; J1 keeps typed values after a server error; J1 keeps the theme per browser; J1 turns on solid surfaces; J1 checks the new password against the rules; J1 shows a wrong current password under its field; J1 guards unsaved changes; J1 shows company sign-in at V1 only; J1 shows the last workspace's rail; J1 at the test widths; J1 passes accessibility checks in both themes

### J2 · Notification preferences · [J2-notification-preferences.md](screens/J2-notification-preferences.md)
- **Traces:** INV-J2 (INV:233) · PLAN-F30, ARCH-I13, ARCH-I14
- **Release, label, roles:** MVP · inferred · sees: anyone signed in
- **Kit:** PageHeader, Card, RuleRow, Switch, Select, Field, Button, Banner, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, SettingsMenu
- **Endpoints:** inferred: `GET /notification-preferences`
- **Tables:** named: `delivery.notification_preference` (inferred)
- **Tests (12):** J2 shows the four events with their choices; J2 saves the preferences; J2 hides events the person cannot receive; J2 keeps the changes after a failed save; J2 guards unsaved changes; J2 switches the workspace being edited; J2 shows chat at V1 only; J2 handles a person with no workspace; J2 reaches every state; J2 at the test widths; J2 passes accessibility checks in both themes; J2 locks service alerts for workspace admins

### J3 · Users · [J3-users.md](screens/J3-users.md)
- **Traces:** INV-J3 (INV:234) · PLAN-F35
- **Release, label, roles:** MVP · confirmed · sees: `users.manage` (OA) · acts: `users.manage`
- **Kit:** PageHeader, SettingsMenu, Tabs, Card, Table, Pill, Button, Tooltip, Toast, Banner, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}/invitations`, `POST /v1/organisations/{id}/invitations/{id}/resend`, `POST /v1/organisations/{id}/invitations/{id}/withdraw`, `GET /v1/organisations/{id}/users`, `POST /v1/organisations/{id}/users/{id}/deactivate`, `POST /v1/organisations/{id}/users/{id}/reactivate`
- **Tables:** named: `core.app_user`, `core.org_admin`; behind its endpoints: `core.invitation` (inferred), `core.membership`
- **Tests (14):** J3 lists everyone in the organisation with their roles; J3 lists the organisation's invitations with their state; J3 keeps its tab in the URL; J3 invites people and shows the new invitations; J3 resends an invitation; J3 deactivates an account after confirming; J3 reactivates an account and withdraws an invitation; J3 explains why an account can't be deactivated; J3 deactivated account reaches A7 disabled; J3 keeps emails behind member administration; J3 shows its states; J3 shows Access denied without users.manage; J3 at the test widths; J3 passes accessibility checks in both themes

### J4 · Roles and permissions · [J4-roles-and-permissions.md](screens/J4-roles-and-permissions.md)
- **Traces:** INV-J4 (INV:235) · PLAN-F35
- **Release, label, roles:** MVP · confirmed · sees: everyone in the organisation (P76)
- **Kit:** PageHeader, SettingsMenu, Card, RuleRow, Table, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, ResourceView, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}/roles`
- **Tables:** none
- **Tests (11):** J4 shows what each role can and cannot do; J4 renders the API's permission table; J4 shows roles as the API names them; J4 shows the step 1C grants from the fixture; J4 shows V1 rows only when their release is on; J4 names every access cell; J4 shows its states; J4 opens for everyone in the organisation; J4 fixtures use only registry capabilities; J4 at the test widths; J4 passes accessibility checks in both themes

### J5 · Single sign-on · [J5-single-sign-on.md](screens/J5-single-sign-on.md)
- **Traces:** INV-J5 (INV:236) · PLAN-F35, ARCH-S01, ARCH-S06, ARCH-I16
- **Release, label, roles:** V1 · confirmed · sees: `sso.manage` (OA) · acts: `sso.manage`
- **Kit:** PageHeader, SettingsMenu, Card, Field, Input, Select, Switch, Table, Button, IconButton, Banner, Pill, Tooltip, Toast, Skeleton, LoadingState, ErrorState, ViewOnlyBanner, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** inferred: `GET /v1/organisations/{id}/sso`, `PUT /v1/organisations/{id}/sso`, `POST /v1/organisations/{id}/sso/test`
- **Tables:** none
- **Tests (10):** J5 is not found with the flag off; J5 shows Access denied without sso.manage; J5 loads the settings and hides the secret; J5 tests the connection and shows the result; J5 validates and saves; J5 adds and removes mappings; J5 warns about unsaved changes; J5 shows its states; J5 shows mappings as cards on a phone; J5 passes accessibility checks in both themes

### J6 · Workspace settings · [J6-workspace-settings.md](screens/J6-workspace-settings.md)
- **Traces:** INV-J6 (INV:237) · PLAN-F03, ARCH-S10, ARCH-O04
- **Release, label, roles:** MVP · confirmed · sees: `settings.read` (WA, MG, RV, EN, VW) · acts: `settings.manage`, `workspaces.manage`, `kpis.manage`
- **Kit:** PageHeader, Card, Field, Input, Select, Table, Button, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, SectionBoundary, SettingsMenu
- **Endpoints:** confirmed: `GET /kpis`, `PATCH /kpis/{id}`, `GET /v1/me`; inferred: `GET /settings`, `PATCH /settings`
- **Tables:** named: `core.workspace`; behind its endpoints: `kpi.definition`
- **Tests (12):** J6 shows the workspace settings with their help text; J6 locks the time zone to the organisation admin; J6 is view only without a write capability; J6 shows each field message under its field; J6 saves only the parts that changed; J6 renames the workspace in the top bar; J6 warns before a time zone change; J6 handles a conflict and a partial save; J6 shows the empty KPI table; J6 guards unsaved changes; J6 at the test widths; J6 passes accessibility checks in both themes

### J7 · Data sources · [J7-data-sources.md](screens/J7-data-sources.md)
- **Traces:** INV-J7 (INV:238) · PLAN-F01, PLAN-F05, PLAN-EA01, PLAN-EA02, PLAN-EA03, PLAN-EA04, ARCH-S06, ARCH-O01, ARCH-I01, ARCH-I05, ARCH-I06, ARCH-I07, ARCH-I08, ARCH-I09
- **Release, label, roles:** MVP · confirmed · sees: `sources.read` (WA, MG, RV, EN, VW) · acts: `sources.manage`, `cells.manage`, `agent_settings.read`, `loads.read`, `files.upload`, `service_health.read`
- **Kit:** PageHeader, Card, IconTile, RuleRow, Pill, Button, IconButton, Dropzone, Progress, Table, Input, Banner, StaleBanner, Toast, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, ActionButton, Gate, SettingsMenu
- **Endpoints:** confirmed: `GET /sources`, `PATCH /sources/{id}`, `POST /sources/{id}/test`, `POST /topology-imports`, `GET /v1/me`; inferred: `GET /topology-imports`, `GET /topology-imports/{id}`
- **Tables:** named: `intake.mailbox`, `intake.source`, `net.cell`; behind its endpoints: `kpi.column_map`, `net.cell_group`, `net.group_member`, `net.site`
- **Tests (12):** J7 lists the mailbox and uploads with their state; J7 shows each source state; J7 copies the mailbox address; J7 tests a source on its last file; J7 pauses and resumes the mailbox; J7 links to the allowlist and the mapping; J7 imports the site list; J7 hands the site list to J9 at V1; J7 shows Back to setup when opened from the checklist; J7 shows its stale, partial and error states; J7 explains the actions a role cannot take; J7 passes accessibility checks in both themes

### J8 · File formats and mapping · [J8-file-formats-and-mapping.md](screens/J8-file-formats-and-mapping.md)
- **Traces:** INV-J8 (INV:239) · PLAN-F02, ARCH-O04, ARCH-W04
- **Release, label, roles:** MVP · inferred · sees: `sources.read` (WA, MG, RV, EN, VW) · acts: `sources.manage`, `kpis.manage`, `files.upload`
- **Kit:** PageHeader, Card, Table, Tabs, SegmentedControl, Select, Pill, Button, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, SectionBoundary, SettingsMenu
- **Endpoints:** confirmed: `GET /kpis`, `PATCH /kpis/{id}`, `GET /sources`, `PATCH /sources/{id}`, `POST /sources/{id}/test`, `GET /v1/me`; inferred: `POST /files/{id}/loads`, `GET /sources/{id}/column-map`
- **Tables:** behind its endpoints: `intake.load`, `intake.source`, `kpi.column_map`, `kpi.definition`
- **Tests (12):** J8 switches sources through the address; J8 lists the columns of the last file with their state; J8 maps a column and checks the mapping rules; J8 tests a draft mapping on the last file; J8 saves the mapping and the formulas; J8 explains each KPI formula; J8 fixes a file that couldn't be read; J8 is view only without sources.manage; J8 returns to setup and guards unsaved changes; J8 shows its conflict and error states; J8 at the test widths; J8 passes accessibility checks in both themes

### J9 · Sites and cells · [J9-sites-and-cells.md](screens/J9-sites-and-cells.md)
- **Traces:** INV-J9 (INV:240) · PLAN-F05, ARCH-I05
- **Release, label, roles:** V1 · confirmed · sees: `cells.read`, `cells.read` (WA, MG, RV, EN, VW, FE) · acts: `cells.manage`
- **Kit:** PageHeader, SettingsMenu, Card, Table, Input, Select, Field, Dropzone, Drawer, Button, IconButton, Pill, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, ResourceView
- **Endpoints:** confirmed: `GET /cells`, `GET /cells/{id}`, `POST /topology-imports`, `GET /v1/me`; inferred: `PATCH /cells/{id}`
- **Tables:** named: `net.cell`, `net.cell_group`, `net.neighbour`; behind its endpoints: `net.alarm`, `net.config_change`, `net.group_member`, `net.site`
- **Tests (11):** J9 is not found with the flag off; J9 lists the cells; J9 filters through the address; J9 tells zero from missing; J9 explains the disabled actions; J9 imports a file and shows its result; J9 corrects a row; J9 shows Access denied to a field engineer; J9 shows its states; J9 shows cards on a phone; J9 passes accessibility checks in both themes

### J10 · Email agent settings · [J10-email-agent-settings.md](screens/J10-email-agent-settings.md)
- **Traces:** INV-J10 (INV:241) · PLAN-F23, PLAN-F25, PLAN-F36, PLAN-EA05, PLAN-EA13, PLAN-EA14, PLAN-EA18, PLAN-EA21, PLAN-EA22, PLAN-EA23, PLAN-EA26, ARCH-S11, ARCH-S12
- **Release, label, roles:** MVP · confirmed · sees: `agent_settings.read` (WA, MG, RV, EN, VW) · acts: `agent_settings.manage`, `approvers.manage`, `quarantine.read`, `audit.read`
- **Kit:** PageHeader, SettingsMenu, Tabs, Card, RuleRow, Field, Input, Select, Switch, Checkbox, Table, Pill, Button, IconButton, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /agent-settings`, `PATCH /agent-settings`, `GET /approvers`, `PUT /approvers`, `GET /approvers/candidates`, `GET /file-rules`, `PUT /file-rules`, `GET /sender-allowlist`, `POST /sender-allowlist`, `DELETE /sender-allowlist/{id}`
- **Tables:** named: `agent.release_rule` (inferred), `agent.setting` (inferred), `intake.file_rule` (inferred), `intake.sender_allowlist` (inferred), `workflow.approver_assignment` (inferred)
- **Tests (17):** J10 shows the agent levels for the release; J10 saves the agent settings with If-Match; J10 offers the confidence floor; J10 shows release rules and the reviewer-first switch; J10 names approvers per item type; J10 shows list changes as another admin's; J10 names the care agents who take complaints; J10 adds and removes allowlist senders; J10 shows a sender added from quarantine; J10 saves the attachment rules; J10 keeps typed values after a failed save; J10 guards unsaved changes; J10 keeps its tab in the URL; J10 shows view only and Access denied; J10 shows its loading, error and empty states; J10 at the test widths; J10 passes accessibility checks in both themes

### J11 · Recipient lists · [J11-recipient-lists.md](screens/J11-recipient-lists.md)
- **Traces:** INV-J11 (INV:242) · PLAN-F25, PLAN-EA25, ARCH-S14
- **Release, label, roles:** MVP · confirmed · sees: `recipient_lists.read` (WA, MG, RV, EN, VW) · acts: `recipient_lists.manage`, `approvals.decide.recipient_list_change`, `schedules.read`
- **Kit:** PageHeader, SettingsMenu, Card, IconTile, Pill, Button, IconButton, Drawer, Field, Input, Checkbox, Table, Banner, WaitingForApproval, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `GET /v1/me`; inferred: `GET /recipient-list-changes/{id}`, `POST /recipient-list-changes/{id}/withdraw`, `GET /recipient-lists`, `POST /recipient-lists`, `GET /recipient-lists/{id}`, `POST /recipient-lists/{id}/changes`
- **Tables:** named: `delivery.recipient_list`, `delivery.recipient_list_change` (inferred), `delivery.recipient_list_member` (inferred); behind its endpoints: `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (15):** J11 lists recipient lists with what uses them; J11 opens a list and a waiting change from their links; J11 sends a list change for approval; J11 stops an author approving their own change; J11 approves another admin's change; J11 rejects a change with a reason; J11 checks the list form; J11 handles a failed change or decision; J11 allows one waiting change per list; J11 says when no one else can approve; J11 shows external lists from V1; J11 shows view only and Access denied; J11 shows its empty and error states; J11 at the test widths; J11 passes accessibility checks in both themes

### J12 · Schedules and alert rules · [J12-schedules-and-alert-rules.md](screens/J12-schedules-and-alert-rules.md)
- **Traces:** INV-J12 (INV:243) · PLAN-F24
- **Release, label, roles:** MVP · confirmed · sees: `schedules.read` (WA, MG, RV, EN, VW) · acts: `schedules.manage`, `reports.read`, `recipient_lists.read`, `settings.manage`
- **Kit:** PageHeader, SettingsMenu, Tabs, Card, IconTile, Pill, Button, IconButton, Link, Drawer, Field, Input, Select, Checkbox, SegmentedControl, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /kpis`, `GET /v1/me`; inferred: `GET /alert-rules`, `GET /groups`, `GET /schedules`, `POST /schedules`, `PATCH /schedules/{id}`, `POST /schedules/{id}/pause`
- **Tables:** named: `delivery.alert_rule` (inferred), `delivery.report`, `delivery.schedule` (inferred); behind its endpoints: `kpi.definition`, `net.cell_group`, `net.group_member`
- **Tests (16):** J12 lists schedules with their next time; J12 lists alert rules with their limits; J12 keeps its tab in the URL; J12 creates the daily schedule; J12 shows the fields for each cadence; J12 checks the schedule and alert rule forms; J12 pauses and resumes a schedule; J12 explains missing groups and lists; J12 offers approved internal lists only; J12 returns to setup after creating a schedule; J12 handles a failed save; J12 updates the last report on report.sent; J12 shows view only and Access denied; J12 shows its empty and error states; J12 at the test widths; J12 passes accessibility checks in both themes

### J13 · Action library · [J13-action-library.md](screens/J13-action-library.md)
- **Traces:** INV-J13 (INV:244) · PLAN-F20
- **Release, label, roles:** MVP · confirmed · sees: `library_actions.read` (WA, MG, RV, EN, VW) · acts: `library_actions.manage`, `settings.manage`
- **Kit:** PageHeader, Card, Chip, Switch, Field, Input, Select, Button, IconButton, Pill, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary, SettingsMenu
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /causes`, `GET /library-actions`, `POST /library-actions`, `PATCH /library-actions/{id}`, `POST /library-actions/{id}/retire`
- **Tables:** named: `ai.action` (inferred)
- **Tests (14):** J13 groups actions by cause; J13 shows an action as the note shows it; J13 adds an action; J13 saves an edit and keeps input after a conflict; J13 retires an action after confirming; J13 validates the action form; J13 keeps its filters in the URL; J13 is view only without manage; J13 shows Access denied without library_actions.read; J13 shows Back to setup when opened from the checklist; J13 shows its loading, empty and error states; J13 keeps actions whose cause left the list; J13 at the test widths; J13 passes accessibility checks in both themes

### J14 · Audit log · [J14-audit-log.md](screens/J14-audit-log.md)
- **Traces:** INV-J14 (INV:245) · PLAN-F36, PLAN-EA19, PLAN-SM01, ARCH-S09, ARCH-S17, ARCH-O10, ARCH-I17
- **Release, label, roles:** MVP · confirmed · sees: `audit.read` (WA, MG, VW) · acts: `audit.read`, `audit.verify`
- **Kit:** PageHeader, Card, RuleRow, Pill, Table, Chip, Select, Button, IconButton, Drawer, Scrim, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary, SettingsMenu
- **Endpoints:** confirmed: `GET /audit`, `POST /audit/verify`, `GET /events`, `GET /v1/me`; inferred: `GET /audit/chain`, `GET /audit/export`, `GET /audit/{id}`
- **Tables:** behind its endpoints: `audit.event`, `core.event_outbox` (inferred)
- **Tests (13):** J14 lists audit events newest first; J14 opens the agent's history from F3; J14 keeps its filters in the URL; J14 opens an event in the drawer; J14 follows the prompt retention rule; J14 checks the chain and shows the result; J14 explains the check for a role that cannot run it; J14 shows Access denied without audit.read; J14 exports the filtered events as CSV; J14 shows its empty and error states; J14 shows a dash with its reason; J14 at the test widths; J14 passes accessibility checks in both themes

### J15 · Integrations · [J15-integrations.md](screens/J15-integrations.md)
- **Traces:** INV-J15 (INV:246) · PLAN-F26, PLAN-F30, PLAN-F31, PLAN-EA08, ARCH-S06, ARCH-I10, ARCH-I11, ARCH-I12, ARCH-I13, ARCH-I14, ARCH-I15, ARCH-I23
- **Release, label, roles:** V1 · confirmed · sees: `integrations.read`, `api_keys.manage` (WA, MG, RV, EN, VW) · acts: `integrations.manage`, `api_keys.manage`
- **Kit:** PageHeader, SettingsMenu, Card, IconTile, Table, Input, Select, Field, Checkbox, Button, IconButton, Pill, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /api-keys`, `POST /api-keys`, `DELETE /api-keys/{id}`, `GET /integrations`, `POST /integrations`, `POST /integrations/{id}/test`, `GET /v1/me`; inferred: `GET /api-keys/scopes`
- **Tables:** named: `core.api_key`
- **Tests (11):** J15 is not found with the flag off; J15 tests a connection; J15 connects a tool and hides the secret; J15 shows a new key once; J15 revokes a key after confirming; J15 respects the capabilities; J15 validates the new key; J15 isolates a failing section; J15 shows its states; J15 shows keys as cards on a phone; J15 passes accessibility checks in both themes

### J16 · Devices · [J16-devices.md](screens/J16-devices.md)
- **Traces:** INV-J16 (INV:247) · PLAN-F32, PLAN-FA09, ARCH-S19, ARCH-O09
- **Release, label, roles:** V1 · confirmed · sees: `devices.read` (WA, MG, RV, EN, VW) · acts: `devices.manage`
- **Kit:** PageHeader, SettingsMenu, Card, Table, Select, Field, Button, IconButton, Pill, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate, ResourceView
- **Endpoints:** confirmed: `GET /members`, `GET /v1/me`; inferred: `POST /device-codes`, `GET /devices`, `DELETE /devices/{id}`
- **Tables:** named: `field.device`; behind its endpoints: `core.app_user`, `core.membership`
- **Tests (10):** J16 is not found with the flag off; J16 lists the devices; J16 flags silent devices; J16 tells never seen from silent; J16 shows a new code once; J16 revokes a device after confirming; J16 explains the disabled actions; J16 shows its states; J16 shows cards on a phone; J16 passes accessibility checks in both themes

### J17 · Deployment and model · [J17-deployment-and-model.md](screens/J17-deployment-and-model.md)
- **Traces:** INV-J17 (INV:248) · PLAN-F37, PLAN-SB01, ARCH-S09, ARCH-I18
- **Release, label, roles:** V1 · confirmed · sees: `deployments.read` (OA) · acts: `service_health.read`
- **Kit:** PageHeader, Card, RuleRow, Table, Pill, Banner, StaleBanner, Button, Tooltip, Link, Skeleton, LoadingState, EmptyState, ErrorState, Gate, ActionButton
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}/deployment`
- **Tables:** none
- **Tests (10):** J17 is not found with the flag off; J17 shows access denied without the capability; J17 shows the install; J17 lists updates and the up-to-date line; J17 explains the air-gapped mode; J17 shows the stale banner; J17 explains the disabled service health link; J17 shows its states; J17 adapts at 1024 and 390; J17 passes accessibility checks in both themes

### J18 · Plans and usage · [J18-plans-and-usage.md](screens/J18-plans-and-usage.md)
- **Traces:** INV-J18 (INV:249) · PLAN-F39, PLAN-SB02, PLAN-SB03, PLAN-SB08, ARCH-A06, ARCH-I22
- **Release, label, roles:** V1 · confirmed · sees: `usage.read` (OA) · acts: `billing.manage`
- **Kit:** PageHeader, Card, RuleRow, Table, Select, Field, Progress, Pill, Banner, Button, Toast, Tooltip, Link, Skeleton, LoadingState, EmptyState, ErrorState, Gate, ActionButton
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}/invoices`, `GET /v1/organisations/{id}/invoices/{id}/download`, `POST /v1/organisations/{id}/payment-method/session`, `GET /v1/organisations/{id}/subscription`, `POST /v1/organisations/{id}/subscription/change`, `GET /v1/organisations/{id}/usage`
- **Tables:** named: `commercial.plan`, `commercial.subscription`, `commercial.usage_day`
- **Tests (13):** J18 is not found with the flag off; J18 shows access denied without the capability; J18 shows the plan; J18 shows usage by period through the address; J18 tells zero from missing; J18 changes the plan; J18 hands payment to the hosted page; J18 handles the return from the payment page; J18 downloads an invoice; J18 explains the disabled actions; J18 shows its states; J18 adapts at 1024 and 390; J18 passes accessibility checks in both themes

### J19 · Licence · [J19-licence.md](screens/J19-licence.md)
- **Traces:** INV-J19 (INV:250) · PLAN-F40, PLAN-SB02, PLAN-SB04, ARCH-S18, ARCH-O08, ARCH-A06
- **Release, label, roles:** V1 · confirmed · sees: `licence.read` (OA) · acts: `licence.manage`
- **Kit:** PageHeader, Card, RuleRow, Pill, Banner, Dropzone, Field, Button, IconButton, Toast, Tooltip, Link, Skeleton, LoadingState, EmptyState, ErrorState, Gate, ActionButton
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}/licence`, `POST /v1/organisations/{id}/licence`
- **Tables:** behind its endpoints: `commercial.licence`
- **Tests (11):** J19 is not found with the flag off; J19 shows access denied without the capability; J19 shows the licence; J19 warns before and after expiry; J19 tells a missing limit from zero; J19 validates the chosen file; J19 installs a licence and shows rejections; J19 explains the disabled upload; J19 accepts an upload when read-only; J19 shows its states; J19 passes accessibility checks in both themes

### J20 · Branding · [J20-branding.md](screens/J20-branding.md)
- **Traces:** INV-J20 (INV:251) · PLAN-F28, PLAN-F41, PLAN-SB07
- **Release, label, roles:** MVP · confirmed · sees: `branding.read` (WA, MG, RV, EN, VW) · acts: `branding.manage`
- **Kit:** PageHeader, Card, Field, Input, Dropzone, RuleRow, Button, IconButton, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, ActionButton, Gate, BrandMark, SettingsMenu
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /branding`, `PATCH /branding`, `POST /branding/logo`, `DELETE /branding/logo`
- **Tables:** named: `delivery.branding` (inferred)
- **Tests (12):** J20 shows the branding and its preview; J20 shows the name alone with no logo; J20 previews changes before saving; J20 refuses a logo that breaks the rules; J20 saves the logo and the name; J20 caps a wide logo at 160 pixels; J20 removes the logo after confirming; J20 keeps changes when a save fails; J20 is view only without branding.manage; J20 shows only the MVP branding; J20 at the test widths; J20 passes accessibility checks in both themes

### J21 · Service health and support · [J21-service-health-and-support.md](screens/J21-service-health-and-support.md)
- **Traces:** INV-J21 (INV:252) · PLAN-F37, PLAN-EA29, PLAN-EA30, PLAN-SB01, PLAN-SM07, ARCH-Q06, ARCH-Q10, ARCH-O01, ARCH-O02, ARCH-O03, ARCH-O06, ARCH-O11, ARCH-W09, ARCH-I17
- **Release, label, roles:** MVP · confirmed · sees: `service_health.read` (WA) · acts: `support_grants.manage`, `diagnostics.download`, `audit.read`
- **Kit:** PageHeader, Card, RuleRow, Pill, Progress, TrendChart, Table, Select, Textarea, SegmentedControl, Field, Button, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, ActionButton, Gate, SectionBoundary, SettingsMenu
- **Endpoints:** confirmed: `GET /events`, `GET /v1/me`; inferred: `GET /diagnostic-bundle`, `GET /service-health`, `GET /support-grants`, `POST /support-grants`, `POST /support-grants/{id}/end`, `POST /support-grants/{id}/extend`, `GET /support-staff`
- **Tables:** named: `ai.model_call`, `core.support_grant` (inferred), `intake.source`; behind its endpoints: `core.app_user`, `core.event_outbox` (inferred), `core.job`, `intake.mailbox`
- **Tests (14):** J21 shows the health of the workspace; J21 shows each active alert; J21 shows the data-health trend; J21 keeps working when one part fails; J21 grants support access; J21 validates the grant form; J21 extends and ends support access; J21 claims nothing when a support write fails; J21 opens a grant's use in the audit log; J21 shows Access denied to a manager; J21 shows the self-hosted parts only with their flag; J21 shows its loading and error states; J21 at the test widths; J21 passes accessibility checks in both themes
