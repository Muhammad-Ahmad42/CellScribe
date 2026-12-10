# Traceability: screens A to E

Part of the traceability matrix; the method, the IDs and the coverage are in [12-traceability.md](12-traceability.md). One block per spec: the requirements it meets, then its release, roles, kit, endpoints, tables and §13 test titles. Endpoint labels are the specs': **confirmed** when the Database and Interface Design names the method and path, else **inferred** or **proposed**. Tables marked (inferred) are 07b's; "behind its endpoints" means the link comes from 04 §4 and 07b, not from the spec.

## A · Sign-in and system pages

### A1 · Sign in · [A1-sign-in.md](screens/A1-sign-in.md)
- **Traces:** INV-A1 (INV:105) · ARCH-S01, ARCH-I16
- **Release, label, roles:** MVP · confirmed · sees: anyone signed out
- **Kit:** AmbientBackground, Card, Logo, Field, Input, IconButton, Button, Banner, Link, AuthShell, AuthCard, Divider
- **Endpoints:** none in the API: Keycloak's browser flow; Phase 3 uses `signIn` on the mock session service (inferred)
- **Tables:** none
- **Tests (16):** A1 matches the reference at 1440 in Midnight and Daylight (V1); A1 wrong-password state matches the reference; A1 at 1280, 1024, 768 and 390; A1 signs in and returns to the page asked for; A1 drops a returnTo that leaves the origin; A1 sends a disabled or locked account to A7; A1 sends an unverified address to A3; A1 shows the wrong-password message and keeps the email; A1 gives the same message for an unknown email; A1 hides company sign-in when single_sign_on is off; A1 validates the email and password fields; A1 show-password toggle; A1 credential fields carry autocomplete; A1 shows the unavailable banner and sends one request; A1 has no serious accessibility violations; A1 respects reduced motion

### A2 · Accept invitation · [A2-accept-invitation.md](screens/A2-accept-invitation.md)
- **Traces:** INV-A2 (INV:106) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: the invitation's holder
- **Kit:** AmbientBackground, Card, Logo, Field, Input, IconButton, Button, Banner, Skeleton, Toast, AuthShell, AuthCard
- **Endpoints:** inferred: `POST /v1/invitations/accept`, `POST /v1/invitations/preview`
- **Tables:** named: `core.invitation` (inferred)
- **Tests (10):** A2 shows who invited you, the workspace and the role; A2 checks the password rules as you type; A2 maps each invitation problem to its state; A2 shows the expired, used and not-valid states; A2 shows the load error and retries; A2 to A3: a new person creates an account, confirms the email and joins; A2 sends an existing account through A1 and back; A2 asks a person signed in as someone else to sign out; A2 has no serious accessibility violations; A2 at 1440, 1280, 1024, 768 and 390

### A3 · Verify email · [A3-verify-email.md](screens/A3-verify-email.md)
- **Traces:** INV-A3 (INV:107) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: a person whose address waits on a check
- **Kit:** AmbientBackground, Card, Logo, Button, Link, Banner, Skeleton, AuthShell, AuthCard
- **Endpoints:** none in the API: Keycloak's verify-email step; Phase 3 uses `verificationStatus` on the mock session service
- **Tables:** none
- **Tests (9):** A3 counts down before a resend; A3 waits for Retry-After after a 429; A3 confirms a valid link; A3 refuses an expired or unknown link; A3 with nothing waiting opens A1; A3 shows the unavailable states; A3 announces the resend once; A3 has no serious accessibility violations; A3 at 1440, 1280, 1024, 768 and 390

### A4 · Forgot password · [A4-forgot-password.md](screens/A4-forgot-password.md)
- **Traces:** INV-A4 (INV:108) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: anyone
- **Kit:** AmbientBackground, Card, Logo, Field, Input, Button, Link, Banner, AuthShell, AuthCard
- **Endpoints:** none in the API: Keycloak's reset-credentials flow; Phase 3 uses the mock session service
- **Tables:** none
- **Tests (8):** A4 gives the same reply whether or not the address exists; A4 carries the email from A1; A4 validates the address; A4 sends one request; A4 shows the unavailable banner; A4 to A5: reset the password and sign in; A4 has no serious accessibility violations; A4 at 1440, 1280, 1024, 768 and 390

### A5 · Reset password · [A5-reset-password.md](screens/A5-reset-password.md)
- **Traces:** INV-A5 (INV:109) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: the reset link's holder
- **Kit:** AmbientBackground, Card, Logo, Field, Input, IconButton, Button, Link, Banner, Skeleton, Toast, AuthShell, AuthCard, PasswordRules
- **Endpoints:** none in the API: Keycloak's update-password form and M3's link
- **Tables:** none
- **Tests (8):** A5 checks the rules as you type; A5 refuses a common password and keeps the fields; A5 shows the expired-link state; A5 sends one request; A5 shows the unavailable states; A5 password fields carry autocomplete; A5 has no serious accessibility violations; A5 at 1440, 1280, 1024, 768 and 390

### A6 · Session expired · [A6-session-expired.md](screens/A6-session-expired.md)
- **Traces:** INV-A6 (INV:110) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: anyone
- **Kit:** Card, Logo, Button, Banner, Link, Tooltip, AmbientBackground, AuthShell, AuthCard
- **Endpoints:** none: the session store's status and reason (ADR 0005)
- **Tables:** none
- **Tests (12):** A6 opens on a 401 with the page you were on; A6 shows the idle reason after O14 runs out; A6 shows the lost reason when the stream closes and the check fails; A6 shows the page you were on and returns to it; A6 ignores a returnTo that is not a same-origin path; A6 tells the person what happens to unsaved work; A6 flow keeps a draft for the same user and drops it for another; A6 moves focus to the heading; A6 shows an error when sign-in cannot start; A6 passes accessibility checks in both themes; A6 holds its layout at the test widths; A6 sends a signed-in person on to the page

### A7 · Sign-in failed · [A7-sign-in-failed.md](screens/A7-sign-in-failed.md)
- **Traces:** INV-A7 (INV:111) · ARCH-S01, ARCH-O10
- **Release, label, roles:** MVP · inferred · sees: anyone
- **Kit:** AmbientBackground, Card, Logo, Field, Input, Button, AuthShell, AuthCard
- **Endpoints:** none in the API: Keycloak's outcome and brute-force detection
- **Tables:** none
- **Tests (6):** A7 shows the copy for each reason; A7 shows only a well-formed reference; A7 treats an unknown reason as a general failure; A7 buttons open A1; A7 has no serious accessibility violations; A7 at 1440, 1280, 1024, 768 and 390

### A8 · Access denied · [A8-access-denied.md](screens/A8-access-denied.md)
- **Traces:** INV-A8 (INV:112) · PLAN-F35
- **Release, label, roles:** MVP · inferred · sees: anyone refused a page
- **Kit:** Card, Button, Link, Tooltip, LoadingState, EmptyState, IconTile, NoPermission
- **Endpoints:** confirmed: `GET /v1/me`
- **Tables:** none
- **Tests (13):** A8 shows in place for a route the capabilities do not allow; A8 shows on a 403 for the page's main data; A8 names the roles it needs; A8 falls back when roles are missing; A8 shows required roles as text without comparing them; A8 shows at the root for a person with no membership; A8 does not show for a non-member workspace; A8 switches workspace through B4; A8 moves focus to the heading; A8 is not used for a disabled action; A8 passes accessibility checks in both themes; A8 offers sign out when there is no membership; A8 links to roles and permissions

### A9 · Page not found · [A9-page-not-found.md](screens/A9-page-not-found.md)
- **Traces:** INV-A9 (INV:113)
- **Release, label, roles:** MVP · inferred · sees: anyone
- **Kit:** Card, Button, Logo, Tooltip, Link, EmptyState, IconTile
- **Endpoints:** confirmed: `GET /v1/me`
- **Tables:** none
- **Tests (14):** A9 shows the address that was tried; A9 shows for a workspace that is not a membership; A9 shows for an organisation the person is not in; A9 shows for a route whose flag is off; A9 shows on a 404 for the page's main data; A9 leaves the query string out of the address; A9 goes to the start page of the last workspace; A9 falls back to the first workspace; A9 go to home with no membership; A9 signed out shows the card layout; A9 sends a signed-in route to sign-in when signed out; A9 moves focus to the heading; A9 passes accessibility checks in both themes; A9 offers the workspace list with several memberships

## B · First-time setup

### B1 · Welcome · [B1-welcome.md](screens/B1-welcome.md)
- **Traces:** INV-B1 (INV:121) · PLAN-F35
- **Release, label, roles:** MVP · inferred · sees: `organisations.manage` (OA) · acts: `organisations.manage`
- **Kit:** Card, Logo, Timeline, Button, Banner, Skeleton, ErrorState, AmbientBackground
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /v1/organisations/{id}`
- **Tables:** behind its endpoints: `core.organisation`
- **Tests (8):** B1 greets the admin and names the organisation; B1 lists the three setup steps with the first current; B1 opens Organisation details from Start setup; B1 opens from the root for a first admin; B1 shows Access denied without organisations.manage; B1 signs out to Sign in; B1 shows the error state and retries; B1 passes accessibility checks in both themes

### B2 · Organisation details · [B2-organisation-details.md](screens/B2-organisation-details.md)
- **Traces:** INV-B2 (INV:122) · PLAN-F35
- **Release, label, roles:** MVP · inferred · sees: `organisations.manage` (OA) · acts: `organisations.manage`
- **Kit:** Card, Logo, Field, Input, Checkbox, Select, Button, Banner, Toast, Skeleton, ErrorState, AuthShell, AuthCard
- **Endpoints:** inferred: `GET /v1/organisations/{id}`, `PATCH /v1/organisations/{id}`
- **Tables:** named: `audit.org_event` (inferred); behind its endpoints: `core.organisation`
- **Tests (11):** B2 fills the provisioned name and leaves type and country empty; B2 shows each required message under its field; B2 checks the length of the organisation name; B2 maps server errors to their fields; B2 keeps the typed values after a server error; B2 keeps the input after a conflict; B2 saves the details and opens Create workspace; B2 skips the save when nothing changed; B2 guards unsaved changes on Back; B2 passes accessibility checks in both themes; B2 saves from the settings menu without the step line

### B3 · Create workspace · [B3-create-workspace.md](screens/B3-create-workspace.md)
- **Traces:** INV-B3 (INV:123) · PLAN-F35, PLAN-EA01, ARCH-S10, ARCH-I06
- **Release, label, roles:** MVP · confirmed · sees: `workspaces.manage` (OA) · acts: `workspaces.manage`
- **Kit:** Card, Logo, Field, Input, Select, Button, Banner, Toast, Skeleton, ErrorState, AuthShell, AuthCard
- **Endpoints:** inferred: `GET /v1/organisations/{id}`, `POST /v1/organisations/{id}/workspaces`
- **Tables:** behind its endpoints: `core.organisation`, `core.workspace`, `intake.mailbox`
- **Tests (12):** B3 shows the five fields with their help text; B3 explains workspaces for an MSP; B3 lists time zones with their offset and picks the browser's zone; B3 previews the whole mailbox address; B3 shows each field message under its field; B3 keeps the typed values after the address is taken; B3 keeps the typed values after a server error; B3 retries with the same idempotency key; B3 opens the new workspace's checklist after creating it; B3 returns to Workspaces when opened from there; B3 shows Access denied without workspaces.manage; B3 passes accessibility checks in both themes

### B4 · Choose workspace · [B4-choose-workspace.md](screens/B4-choose-workspace.md)
- **Traces:** INV-B4 (INV:124) · PLAN-F35, ARCH-Q09, ARCH-S02
- **Release, label, roles:** MVP · inferred · sees: anyone signed in
- **Kit:** Card, Logo, Button, Pill, Link, Tooltip, LoadingState, Skeleton, ErrorState, EmptyState, Banner, WorkspaceButton, AuthShell, AuthCard, ChoiceRow
- **Endpoints:** confirmed: `GET /v1/me`
- **Tables:** none
- **Tests (12):** B4 lists the workspaces and the role in each; B4 marks the last workspace visited; B4 opens a workspace at its start route; B4 lists memberships only; B4 shows a single workspace without redirecting; B4 empty state for a person with no membership; B4 shows loading and error states; B4 returns after session expiry; B4 shows the role as display text; B4 opens from the switcher, access denied and page not found; B4 holds its layout at the test widths; B4 passes accessibility checks in both themes

### B5 · Setup checklist · [B5-setup-checklist.md](screens/B5-setup-checklist.md)
- **Traces:** INV-B5 (INV:125) · PLAN-F01, PLAN-F24
- **Release, label, roles:** MVP · inferred · sees: `settings.manage` (WA) · acts: `settings.manage`
- **Kit:** PageHeader, Card, IconTile, RuleRow, Pill, Button, IconButton, Tooltip, Banner, Toast, Skeleton, LoadingState, ErrorState, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /setup`, `PATCH /setup/steps/{id}`
- **Tables:** behind its endpoints: `core.invitation` (inferred), `delivery.schedule` (inferred), `intake.load`, `intake.source`
- **Tests (12):** B5 lists the six setup steps in order with their state; B5 shows Import sites and cells only with the V1 flag; B5 opens each step's page; B5 skips an optional step and offers Undo; B5 disables Finish setup until the required steps are done; B5 explains a step the role cannot open; B5 shows the ready banner once after creating the workspace; B5 copies the mailbox address; B5 marks steps it could not check; B5 shows the error state and retries; B5 reloads after a conflict; B5 passes accessibility checks in both themes

### B6 · Invite your team · [B6-invite-your-team.md](screens/B6-invite-your-team.md)
- **Traces:** INV-B6 (INV:126) · PLAN-F35
- **Release, label, roles:** MVP · inferred · sees: `users.manage` (OA) · acts: `users.manage`, `settings.manage`
- **Kit:** PageHeader, Breadcrumbs, Card, Table, VisuallyHidden, Pill, Tooltip, Button, Toast, Skeleton, LoadingState, EmptyState, ErrorState, ActionButton
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /invitations`
- **Tables:** behind its endpoints: `core.invitation` (inferred)
- **Tests (10):** B6 lists this workspace's invitations with their state; B6 shows a pill for every invitation state; B6 opens Invite people with this workspace on the row; B6 shows new invitations first after sending; B6 shows the empty state with Invite people; B6 shows the error state and retries; B6 shows Access denied without users.manage; B6 loads the next page of invitations; B6 shows invitations as cards on a phone; B6 passes accessibility checks in both themes

### B7 · Setup complete · [B7-setup-complete.md](screens/B7-setup-complete.md)
- **Traces:** INV-B7 (INV:127) · PLAN-F24, PLAN-EA01
- **Release, label, roles:** MVP · inferred · sees: `settings.manage` (WA) · acts: `loads.read`, `reports.read`, `approvals.read`, `issues.read`, `settings.manage`, `sources.read`
- **Kit:** PageHeader, Breadcrumbs, Card, Pill, Banner, Button, Skeleton, LoadingState, EmptyState, ErrorState
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /setup`
- **Tables:** named: `delivery.schedule` (inferred); behind its endpoints: `core.invitation` (inferred), `intake.load`, `intake.source`
- **Tests (11):** B7 shows the mailbox with its state; B7 shows the schedule in plain words; B7 names the workspace time zone beside the first report time; B7 opens Home from Go to Home; B7 shows the open optional steps; B7 sends an unfinished setup back to the checklist; B7 explains a disconnected mailbox; B7 marks a part it could not read; B7 shows the error state and retries; B7 shows Access denied without settings.manage; B7 passes accessibility checks in both themes

## C · App frame

### C1 · App frame · [C1-app-frame.md](screens/C1-app-frame.md)
- **Traces:** INV-C1 (INV:135) · PLAN-F35, PLAN-EA27, PLAN-SB02, ARCH-Q09, ARCH-S02
- **Release, label, roles:** MVP · confirmed · sees: anyone signed in
- **Kit:** AppShell, Rail, NavItem, NavCount, TopBar, WorkspaceButton, BottomBar, Sheet, Scrim, IconButton, Avatar, Logo, Tooltip, Pill, Card, Button, ErrorState, LoadingState, Skeleton, VisuallyHidden, SkipLink, SettingsMenu
- **Endpoints:** confirmed: `GET /approvals`, `GET /events`, `GET /v1/me`; inferred: `GET /approvals/count`, `GET /notifications/unread-count`
- **Tables:** named: `delivery.notification` (inferred); behind its endpoints: `core.event_outbox` (inferred), `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (42):** the shell diff at 1440 in both themes (`scripts/reference/capture-shell.mjs`); C1 places the rail, top bar and main as measured; C1 hides rail items the role may not open; C1 hides rail items whose flag is off; C1 opens an area at its first entry the person may open; C1 marks the current area; C1 shows the approvals count; C1 refreshes and announces the approvals count on live events; C1 shows a dash when a count fails; C1 names the bell with the unread count; C1 switches layout at 1280, 1024 and 768; C1 menu sheet traps focus and returns it on close; C1 bottom bar keeps the rest in More; C1 bottom bar gives More the current pill for a page in its sheet (P153); C1 skip link moves focus to the main content; C1 exposes banner, navigation and main landmarks; C1 animates the page change without moving the frame; C1 slides the current pill between rail items; C1 keeps navigation working when a page fails; C1 renders access denied and not found inside the frame; C1 shows its loading and error states; C1 turns surfaces solid for reduced transparency and solid surfaces; C1 never stacks more than two blurred layers; C1 updates the rail when a membership changes; C1 shows Settings as current on organisation and account pages; C1 settings menu lists only the pages the person may open; C1 grows touch targets to 44 on coarse pointers; C1 passes accessibility checks in both themes at the test widths; C1 leaves the Demo data badge clear of frame controls; C1 shows live updates paused after the stream drops; C1 grows main from 1600 and centres it; C1 lines the top bar's row up with main from 1600; C1 keeps the drawn top bar below 1600; C1 names a cut workspace in a tooltip on hover and on focus; C1 shows no tooltip for a workspace name that fits; C1 names a cut area on the phone in a tooltip; C1 keeps the first press on a trigger whose tooltip is still loading; P157 the ground's dots pulse in steps, by opacity alone; P157 the pulse stops under reduced motion and leaves the ground plain; P157 there is no pulse off the image ground; P157 there is no pulse outside the app frame; P157 each glow sits on its dot as the image is fitted

## D · Engineer pages

### D1 · Home · [D1-home.md](screens/D1-home.md)
- **Traces:** INV-D1 (INV:145) · PLAN-F03, PLAN-F08, PLAN-F28, PLAN-F29, ARCH-O04
- **Release, label, roles:** MVP · inferred · sees: `loads.read`, `reports.read`, `approvals.read` (WA, MG, RV, EN, VW)
- **Kit:** PageHeader, Card, Button, Pill, Confidence, Table, Sparkline, HealthRing, Heatmap, IconTile, Banner, StaleBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate
- **Endpoints:** confirmed: `GET /approvals`, `GET /issues`, `GET /loads`, `GET /reports`, `GET /reports/{id}/file`, `GET /v1/me`; inferred: `GET /approvals/summary`, `GET /kpis/summary`, `GET /network-health`
- **Tables:** named: `delivery.schedule` (inferred); behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`, `delivery.report`, `intake.load`, `intake.reject`, `kpi.baseline`, `kpi.cell_day`, `net.site`, `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (17):** D1 matches the reference at 1440 in both themes (V1); D1 places its regions as measured; D1 hides the V1 cards at release MVP; D1 opens the worklist from Top issues in V1; D1 shows only the cards the person may see; D1 keeps the page working when one card fails; D1 shows the empty workspace by capability; D1 shows partial and stale data; D1 lists the top issues in rank order and opens each one; D1, the rail and E7 agree on the approvals count; D1 downloads the latest report; D1 header greets and dates in the workspace zone; D1 shows the run's state on Today's load; D1 refreshes one card per live event; D1 at the test widths; D1 respects reduced motion; D1 passes accessibility checks in both themes

### D2 · Worklist · [D2-worklist.md](screens/D2-worklist.md)
- **Traces:** INV-D2 (INV:146) · PLAN-F08, PLAN-F14, PLAN-F29, PLAN-X01, PLAN-X04, ARCH-Q04
- **Release, label, roles:** V1 · confirmed · sees: `issues.read` (WA, MG, RV, EN, VW) · acts: `issues.read`, `issues.triage`
- **Kit:** PageHeader, IconButton, Button, Menu, Input, Chip, SegmentedControl, Card, Table, Checkbox, RankBadge, Link, Sparkline, Confidence, Pill, Tooltip, Kbd, BulkBar, Toast, Banner, StaleBanner, PartialData, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /issues`, `PATCH /issues/{id}`, `GET /v1/me`; inferred: `GET /assignees`, `GET /fault-signatures/{id}`, `GET /runs`
- **Tables:** named: `analysis.episode_group` (inferred), `workflow.issue_state`; behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.fault_signature` (inferred), `analysis.issue`, `analysis.run`, `core.job`, `core.membership`
- **Tests (17):** D2 is not found with the flag off; D2 lists the day's issues ranked by impact; D2 folds a network-wide drop into one episode row; D2 never shows a missing value as zero; D2 restores its view from the address; D2 adds and removes filters; D2 moves through the worklist with j, k and o; D2 previews an issue without leaving the list; D2 selects rows for bulk actions; D2 assigns and watches issues in bulk; D2 reports a partly failed bulk action; D2 explains a triage action the role cannot take; D2 shows its states; D2 pages through the worklist; D2 shows issue cards on a phone; D2 keeps the focused row in view; D2 passes accessibility checks in both themes

### D3 · Episode · [D3-episode.md](screens/D3-episode.md)
- **Traces:** INV-D3 (INV:147) · PLAN-F08, PLAN-F29
- **Release, label, roles:** V1 · confirmed · sees: `issues.read` (WA, MG, RV, EN, VW) · acts: `issues.read`, `cells.read`, `analyses.read`
- **Kit:** PageHeader, Breadcrumbs, Pill, Button, Card, Select, SegmentedControl, TrendChart, Table, Link, Confidence, Tooltip, Banner, StaleBanner, PartialData, NotEnoughData, ErrorState, LoadingState, Skeleton, VisuallyHidden, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /issues`, `GET /v1/me`; inferred: `GET /episodes/{id}`, `GET /episodes/{id}/series`
- **Tables:** named: `analysis.episode_group` (inferred); behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`
- **Tests (11):** D3 is not found with the flag off; D3 shows the episode's start, end, cells and KPIs; D3 shows an open episode's start in the workspace time zone; D3 shows the likely shared cause or says there is not enough data; D3 switches the chart's KPI and shows it as a table; D3 opens a cell from the episode; D3 never adds impacts in different units; D3 loads more cells; D3 shows its states; D3 stacks on a phone; D3 passes accessibility checks in both themes

### D4 · Issue analysis · [D4-issue-analysis.md](screens/D4-issue-analysis.md)
- **Traces:** INV-D4 (INV:148) · PLAN-F04, PLAN-F06, PLAN-F09, PLAN-F10, PLAN-F12, PLAN-F18, PLAN-F19, PLAN-F20, PLAN-F22, PLAN-F25, PLAN-F26, PLAN-X04, PLAN-X05, PLAN-EA17, PLAN-SM04, ARCH-Q08, ARCH-O05, ARCH-W02, ARCH-W03, ARCH-W05, ARCH-W06, ARCH-I04
- **Release, label, roles:** MVP · confirmed · sees: `issues.read`, `notes.read` (WA, MG, RV, EN, VW) · acts: `notes.approve`, `notes.edit`, `issues.label`, `questions.ask`, `cells.read`
- **Kit:** PageHeader, Breadcrumbs, Card, SegmentedControl, TrendChart, Pill, Confidence, Button, EvidenceRow, SourceLink, FigureLink, Banner, Table, Checkbox, Field, Textarea, Tooltip, Toast, VisuallyHidden, Skeleton, LoadingState, ErrorState, NotEnoughData, PartialData, StaleBanner, WaitingForApproval, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `GET /cells/{id}/series`, `GET /issues/{id}`, `POST /issues/{id}/labels`, `PATCH /notes/{id}`, `GET /v1/me`; inferred: `GET /notes/{id}`
- **Tables:** named: `ai.action` (inferred), `ai.number_check`, `analysis.cause`; behind its endpoints: `ai.facts_packet`, `ai.label`, `ai.note`, `analysis.episode`, `analysis.issue`, `kpi.baseline`, `kpi.cell_day`, `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (21):** D4 matches the reference at 1440 in both themes, with and without the reject dialog; D4 shows its breadcrumbs and marks Analyses; D4 hides the V1 parts at the MVP release; D4 shows the MVP issue without alarms, hours or the ring; D4 draws the trend against the cell's normal with a table for screen readers; D4 shows impact as counts and a dash when one is missing; D4 opens the figure source from the note and the evidence; D4 approves the note; D4 explains the approval a role cannot give; D4 edits the note and keeps the text on a conflict; D4 rejects the note through O7; D4 records cause feedback; D4 adds and removes suggested actions; D4 says not enough data instead of guessing; D4 lists number-check mismatches; D4 marks partial, stale and superseded issues; D4 shows not found, access denied and per-part errors; D4 opens all fault signatures; D4 refreshes the note on a live decision; D4 stacks its columns on narrow screens; D4 passes accessibility checks in both themes

### D5 · Cell page · [D5-cell-page.md](screens/D5-cell-page.md)
- **Traces:** INV-D5 (INV:149) · PLAN-F04, PLAN-F05, PLAN-F06, PLAN-F09, PLAN-F11, PLAN-F12, PLAN-F13, PLAN-F14, PLAN-F29, ARCH-I03, ARCH-I04
- **Release, label, roles:** V1 · confirmed · sees: `cells.read` (WA, MG, RV, EN, VW, FE) · acts: `cells.read`, `kpis.read`, `issues.read`, `forecasts.read`, `changes.read`
- **Kit:** PageHeader, Breadcrumbs, Pill, Tabs, Card, Select, SegmentedControl, IconButton, Button, TrendChart, Table, Link, Confidence, Tooltip, Banner, StaleBanner, PartialData, NotEnoughData, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /cells/{id}`, `GET /cells/{id}/series`, `GET /issues`, `GET /kpis`, `GET /v1/me`; inferred: `GET /cells/{id}/neighbours`, `GET /forecasts`
- **Tables:** named: `ai.label`, `net.cell`, `net.neighbour`; behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.forecast`, `analysis.issue`, `kpi.baseline`, `kpi.cell_day`, `kpi.definition`, `net.alarm`, `net.config_change`, `net.site`
- **Tests (14):** D5 is not found with the flag off; D5 shows the cell's site, band, sector and group; D5 opens the tab in the address and hides tabs the role cannot see; D5 switches KPI and period; D5 shows the KPI as a table and by hour; D5 draws no band when the normal is not learned; D5 lists past issues with engineers' verdicts; D5 shows neighbours and handover findings; D5 lines up changes and alarms with the KPI; D5 opens the capacity forecast for the cell; D5 shows access denied for a cell not assigned; D5 shows its states; D5 stacks on a phone; D5 passes accessibility checks in both themes

### D6 · Network health · [D6-network-health.md](screens/D6-network-health.md)
- **Traces:** INV-D6 (INV:150) · PLAN-F05, PLAN-F09, PLAN-F29, PLAN-FA10, ARCH-I21
- **Release, label, roles:** V1 · confirmed · sees: `cells.read` (WA, MG, RV, EN, VW, FE) · acts: `cells.read`, `issues.read`, `forecasts.read`
- **Kit:** PageHeader, Select, SegmentedControl, Chip, Button, Card, Heatmap, Table, Pill, IconButton, Link, Tooltip, Banner, StaleBanner, PartialData, NotEnoughData, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, ActionButton, Gate, SectionBoundary · proposed: MapPanel
- **Endpoints:** confirmed: `GET /groups/{id}/series`, `POST /kpi-queries`, `GET /v1/me`; inferred: `GET /groups`, `GET /network-health/heatmap`, `GET /network-health/sites`
- **Tables:** behind its endpoints: `kpi.baseline`, `kpi.cell_day`, `kpi.group_day`, `net.cell_group`, `net.group_member`, `net.site`
- **Tests (13):** D6 is not found with the flag off; D6 draws the group heatmap as D1 does; D6 picks a group and shows its cells; D6 never shows a missing day as normal; D6 shows the heatmap as a table; D6 shows the map with its list of sites; D6 opens a cell and previews its issue; D6 moves the map without dragging; D6 keeps the list when the map fails; D6 shows its states; D6 loads the map library only for the map view; D6 fits a phone; D6 passes accessibility checks in both themes

### D7 · Fault signatures · [D7-fault-signatures.md](screens/D7-fault-signatures.md)
- **Traces:** INV-D7 (INV:151) · PLAN-F10
- **Release, label, roles:** MVP · inferred · sees: `fault_signatures.read` (WA, MG, RV, EN, VW) · acts: `issues.read`
- **Kit:** PageHeader, Card, Table, VisuallyHidden, Pill, SegmentedControl, Button, Tooltip, Banner, Skeleton, LoadingState, EmptyState, ErrorState, StaleBanner, ActionButton, Gate
- **Endpoints:** confirmed: `GET /issues`, `GET /v1/me`; inferred: `GET /fault-signatures`
- **Tables:** named: `analysis.cause`; behind its endpoints: `analysis.episode`, `analysis.fault_signature` (inferred), `analysis.issue`
- **Tests (10):** D7 lists fault signatures sorted by today's count; D7 filters by family through the address; D7 shows a rule's KPI conditions; D7 opens the issues a rule raised; D7 never shows a missing count as zero; D7 shows the stale banner; D7 shows access denied without the capability; D7 shows the error state and retries; D7 shows cards on a phone; D7 passes accessibility checks in both themes

### D8 · Capacity forecast · [D8-capacity-forecast.md](screens/D8-capacity-forecast.md)
- **Traces:** INV-D8 (INV:152) · PLAN-F04, PLAN-F13, PLAN-F29
- **Release, label, roles:** V1 · confirmed · sees: `forecasts.read` (WA, MG, RV, EN, VW) · acts: `cells.read`
- **Kit:** PageHeader, Breadcrumbs, Card, Table, VisuallyHidden, Select, SegmentedControl, Sparkline, TrendChart, Pill, Button, Tooltip, Banner, StaleBanner, PartialData, NotEnoughData, EmptyState, ErrorState, LoadingState, Skeleton, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /forecasts`, `GET /groups`
- **Tables:** named: `analysis.forecast`; behind its endpoints: `net.cell_group`, `net.group_member`
- **Tests (12):** D8 is not found with the flag off; D8 lists cells by weeks until congestion; D8 filters by group through the address; D8 shows the trend behind the chosen cell; D8 shows the trend as a table; D8 never shows a missing projection as zero; D8 shows next-hour risk only with hourly data; D8 opens the cell page on its Capacity tab; D8 shows its states; D8 shows cards on a phone; D8 draws the chart without motion under reduced motion; D8 passes accessibility checks in both themes

### D9 · Changes · [D9-changes.md](screens/D9-changes.md)
- **Traces:** INV-D9 (INV:153) · PLAN-F15, PLAN-F33, PLAN-EA09, PLAN-SM06
- **Release, label, roles:** V1 · confirmed · sees: `changes.read` (WA, MG, RV, EN, VW) · acts: `changes.register`, `changes.read`, `agent_runs.read`
- **Kit:** PageHeader, Card, Chip, Table, VisuallyHidden, Pill, Button, Link, Field, Input, Textarea, Select, RuleRow, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, ActionButton, Gate
- **Endpoints:** confirmed: `GET /cells`, `GET /kpis`, `GET /v1/me`; inferred: `GET /changes`, `POST /changes`
- **Tables:** named: `workflow.change`; behind its endpoints: `kpi.definition`, `net.cell`, `net.site`
- **Tests (12):** D9 is not found with the flag off; D9 lists registered changes; D9 shows a pill for every verdict state; D9 filters changes by verdict through the address; D9 registers a change and opens its verification; D9 shows validation messages under the fields; D9 explains the disabled register button; D9 links a change to its email; D9 keeps a half-typed change; D9 shows its states; D9 shows cards on a phone; D9 passes accessibility checks in both themes

### D10 · Change verification · [D10-change-verification.md](screens/D10-change-verification.md)
- **Traces:** INV-D10 (INV:154) · PLAN-F11, PLAN-F15, PLAN-F26, PLAN-F33, PLAN-EA09, PLAN-FA03, PLAN-FA07, PLAN-FA08, PLAN-SM06
- **Release, label, roles:** V1 · confirmed · sees: `changes.read` (WA, MG, RV, EN, VW) · acts: `verifications.run`, `agent_runs.read`, `cells.read`, `field_sessions.read`, `visits.read`, `visits.plan`
- **Kit:** PageHeader, Breadcrumbs, Card, Pill, Confidence, TrendChart, SegmentedControl, Select, Table, VisuallyHidden, RuleRow, Banner, Button, Link, Toast, Tooltip, NotEnoughData, PartialData, ErrorState, LoadingState, Skeleton, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`, `GET /verifications/{id}`; inferred: `GET /changes/{id}`, `POST /changes/{id}/verifications`, `POST /verifications/{id}/acceptance`
- **Tables:** behind its endpoints: `workflow.change`, `workflow.verification`
- **Tests (15):** D10 is not found with the flag off or for an unknown change; D10 shows before and after per KPI; D10 shows before and after per cell; D10 shows the verdict with its confidence; D10 shows how the change was compared; D10 accepts a verdict; D10 reloads after a conflict; D10 runs the comparison again; D10 explains disabled verdict actions; D10 suggests the rollback on a failed verdict; D10 shows its states; D10 shows field results with the field flag; D10 shows the chart as a table and without motion; D10 shows the verdict first on a phone; D10 passes accessibility checks in both themes

### D11 · Ask CellScribe · [D11-ask-cellscribe.md](screens/D11-ask-cellscribe.md)
- **Traces:** INV-D11 (INV:155) · PLAN-F09, PLAN-F19, PLAN-F21, PLAN-F22, PLAN-X06
- **Release, label, roles:** V1 · confirmed · sees: `questions.ask` (MG, EN) · acts: `questions.ask`, `issues.read`, `cells.read`, `knowledge.read`, `notes.edit`
- **Kit:** PageHeader, Card, Field, Textarea, Kbd, Chip, Button, Link, Menu, FigureLink, FigureSourceRow, SourceLink, Timeline, Confidence, Pill, RuleRow, Banner, StaleBanner, PartialData, NotEnoughData, EmptyState, ErrorState, Toast, Tooltip, Skeleton, ActionButton, Gate, VisuallyHidden
- **Endpoints:** confirmed: `GET /issues/{id}`, `PATCH /notes/{id}`, `POST /questions`, `GET /v1/me`
- **Tables:** named: `ai.number_check`; behind its endpoints: `ai.facts_packet`, `ai.kb_chunk`, `ai.model_call`, `ai.note`, `analysis.cause`, `analysis.episode`, `analysis.issue`
- **Tests (13):** D11 is not found with the flag off and denied without the capability; D11 shows the real steps while it answers; D11 links every figure to its source row; D11 says how sure the answer is; D11 holds back an answer whose numbers fail the check; D11 asks about the issue it was opened from; D11 adds an answer to an issue's note; D11 keeps the question when it cannot be asked; D11 shows a failed answer and retries; D11 does not keep answers after a reload; D11 keeps this visit's answers across pages; D11 lays out the answer on a phone; D11 passes accessibility checks in both themes

### D12 · Knowledge base · [D12-knowledge-base.md](screens/D12-knowledge-base.md)
- **Traces:** INV-D12 (INV:156) · PLAN-F06, PLAN-F21
- **Release, label, roles:** V1 · confirmed · sees: `knowledge.read` (WA, MG, RV, EN, VW) · acts: `issues.read`, `knowledge.manage`
- **Kit:** PageHeader, Card, Table, Input, SegmentedControl, Field, Select, Button, Pill, Tooltip, Banner, Toast, Skeleton, LoadingState, EmptyState, ErrorState, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /knowledge/documents`, `POST /knowledge/documents`, `GET /knowledge/documents/{id}/citations`
- **Tables:** behind its endpoints: `ai.kb_chunk`, `ai.kb_document`
- **Tests (10):** D12 is not found with the flag off; D12 lists the documents; D12 searches through the address; D12 opens a citation; D12 explains the disabled add action; D12 adds a document; D12 tells zero from missing; D12 shows its states; D12 shows cards on a phone; D12 passes accessibility checks in both themes

### D13 · Energy-saving advisor · [D13-energy-saving-advisor.md](screens/D13-energy-saving-advisor.md)
- **Traces:** INV-D13 (INV:157) · PLAN-F17, PLAN-F27, ARCH-A04
- **Release, label, roles:** V2 · confirmed · sees: `energy_savings.read` (WA, MG, RV, EN, VW) · acts: `change_proposals.create`
- **Kit:** PageHeader, Card, Table, Pill, Button, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, NotEnoughData, StaleBanner, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `POST /change-proposals`, `GET /energy-savings`
- **Tables:** behind its endpoints: `agent.draft` (inferred), `workflow.approval`
- **Tests (10):** D13 is not found with the flag off; D13 lists energy candidates; D13 reviews a candidate; D13 sends a candidate for approval; D13 explains the disabled send action; D13 shows not enough data without hourly data; D13 never shows a missing guardrail as zero; D13 shows its states; D13 shows cards on a phone; D13 passes accessibility checks in both themes

### D14 · Change proposal · [D14-change-proposal.md](screens/D14-change-proposal.md)
- **Traces:** INV-D14 (INV:158) · PLAN-F27, PLAN-EA23, ARCH-A04
- **Release, label, roles:** V2 · confirmed · sees: `change_proposals.read` (WA, MG, RV, EN, VW) · acts: `approvals.decide.change_draft`
- **Kit:** PageHeader, Breadcrumbs, Card, Table, Pill, Banner, Button, Toast, Skeleton, LoadingState, ErrorState, WaitingForApproval, NotEnoughData, ActionButton, Gate
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `GET /v1/me`; inferred: `GET /change-proposals/{id}`
- **Tables:** named: `agent.draft` (inferred); behind its endpoints: `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (10):** D14 is not found with the flag off; D14 shows the change and its rollback; D14 states that nothing is pushed to the network; D14 approves a proposal; D14 rejects a proposal with a reason; D14 explains the disabled decision buttons; D14 reloads after a conflict; D14 shows its states; D14 reorders the decision card on small widths; D14 passes accessibility checks in both themes

## E · Analysis flow

### E1 · Analyses · [E1-analyses.md](screens/E1-analyses.md)
- **Traces:** INV-E1 (INV:166) · PLAN-F01, PLAN-EA05
- **Release, label, roles:** MVP · inferred · sees: `analyses.read` (WA, MG, RV, EN, VW) · acts: `analyses.read`, `analyses.run`
- **Kit:** PageHeader, Button, SegmentedControl, Chip, IconButton, Table, Pill, Link, Tooltip, StaleBanner, Skeleton, LoadingState, EmptyState, ErrorState, Card, VisuallyHidden, ResourceView, ActionButton, Gate
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /runs`
- **Tables:** named: `analysis.run`; behind its endpoints: `core.job`
- **Tests (13):** E1 lists runs with their trigger, files, data health, issues and state; E1 pages through runs with the cursor; E1 keeps its filters in the URL; E1 opens a run at its progress or its results; E1 shows a dash with its reason for a missing figure; E1 marks a run with missing files; E1 shows the stale banner; E1 explains Start analysis for a role that cannot run; E1 shows Access denied without analyses.read; E1 shows its empty and error states; E1 refreshes a running row on live events; E1 shows runs as cards on a phone; E1 passes accessibility checks in both themes

### E2 · Start analysis · [E2-start-analysis.md](screens/E2-start-analysis.md)
- **Traces:** INV-E2 (INV:167) · PLAN-F01
- **Release, label, roles:** MVP · inferred · sees: `analyses.run` (WA, EN) · acts: `analyses.run`, `files.upload`
- **Kit:** PageHeader, Breadcrumbs, Card, Field, Select, Textarea, Input, Checkbox, Banner, Button, Toast, Skeleton, LoadingState, ErrorState, ActionButton, VisuallyHidden
- **Endpoints:** confirmed: `GET /kpis`, `POST /runs`, `GET /v1/me`; inferred: `GET /groups`, `GET /load-days`
- **Tables:** named: `net.cell_group`; behind its endpoints: `analysis.run`, `core.job`, `intake.load`, `kpi.definition`, `net.group_member`
- **Tests (12):** E2 switches its main button with the data choice; E2 lists loaded days with their data health; E2 shows each field message under its field; E2 names the cells the workspace doesn't have; E2 starts an analysis and opens its progress; E2 keeps its choices across the upload; E2 takes days and cells left out from the address; E2 explains a group option with no groups; E2 says when a day is already analysed; E2 retries a start with the same idempotency key; E2 shows Access denied without analyses.run; E2 passes accessibility checks in both themes

### E3 · Upload files · [E3-upload-files.md](screens/E3-upload-files.md)
- **Traces:** INV-E3 (INV:168) · PLAN-F01, PLAN-F03, ARCH-Q02, ARCH-S12, ARCH-W01, ARCH-W04, ARCH-I01
- **Release, label, roles:** MVP · confirmed · sees: `files.upload` (WA, EN) · acts: `files.upload`, `loads.read`, `sources.read`
- **Kit:** PageHeader, Breadcrumbs, Card, Dropzone, Progress, Pill, Button, IconButton, RuleRow, Banner, Toast, Tooltip, Link, VisuallyHidden, ActionButton
- **Endpoints:** confirmed: `POST /files`, `GET /v1/me`; inferred: `GET /files/{id}`
- **Tables:** named: `core.job`; behind its endpoints: `intake.file`, `intake.load`
- **Tests (12):** E3 refuses a wrong type or an oversized file before sending; E3 uploads ready files in order with their own idempotency keys; E3 follows a file from upload to its data health; E3 shows a refused duplicate with when it was loaded; E3 points a failed file to the page that fixes it; E3 removes a file before it reaches CellScribe; E3 keeps uploading when the person moves to another page; E3 shows the way back to where it was opened from; E3 keeps the first ten files and says why; E3 announces each file's result once; E3 shows Access denied without files.upload; E3 passes accessibility checks in both themes

### E4 · Data health check · [E4-data-health-check.md](screens/E4-data-health-check.md)
- **Traces:** INV-E4 (INV:169) · PLAN-F03, PLAN-F06, PLAN-X01, PLAN-X02, ARCH-Q02, ARCH-O04, ARCH-W02, ARCH-W03, ARCH-W04, ARCH-I04
- **Release, label, roles:** MVP · confirmed · sees: `loads.read` (WA, MG, RV, EN, VW) · acts: `analyses.run`, `files.upload`, `sources.read`, `analyses.read`
- **Kit:** PageHeader, Breadcrumbs, Card, HealthRing, Table, Checkbox, Input, Pill, Banner, Button, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, ResourceView, ActionButton, VisuallyHidden
- **Endpoints:** confirmed: `POST /files`, `GET /loads/{id}`, `POST /runs`, `GET /v1/me`; inferred: `GET /loads/{id}/cells`
- **Tables:** named: `intake.load`; behind its endpoints: `analysis.run`, `core.job`, `intake.file`, `intake.reject`
- **Tests (13):** E4 shows the score and the six data-health figures; E4 lists each file with its own checks; E4 shows the partial data strip; E4 shows rejected rows and blocks a file that couldn't be read; E4 leaves cells out of the next analysis; E4 continues to analysis; E4 offers the results of analysed days; E4 replaces a file after confirming; E4 marks data health below the threshold; E4 explains the actions a role cannot take; E4 shows Access denied without loads.read; E4 shows Back to setup when opened from the checklist; E4 passes accessibility checks in both themes

### E5 · Analysis progress · [E5-analysis-progress.md](screens/E5-analysis-progress.md)
- **Traces:** INV-E5 (INV:170) · PLAN-SM01, ARCH-Q01, ARCH-W07
- **Release, label, roles:** MVP · inferred · sees: `analyses.read` (WA, MG, RV, EN, VW) · acts: `analyses.run`, `loads.read`, `analyses.read`
- **Kit:** PageHeader, Breadcrumbs, Card, Timeline, Pill, Button, RuleRow, Banner, Link, Tooltip, Toast, Skeleton, LoadingState, ErrorState, ActionButton, VisuallyHidden
- **Endpoints:** confirmed: `GET /events`, `GET /runs/{id}`; inferred: `POST /runs/{id}/cancel`, `POST /runs/{id}/retry`
- **Tables:** behind its endpoints: `analysis.run`, `core.event_outbox` (inferred), `core.job`
- **Tests (13):** E5 shows the eight steps in order; E5 moves a step only when an event arrives; E5 retries a failed step; E5 points a failed read to the file and its mapping; E5 cancels a running analysis after confirming; E5 opens the results when the analysis finishes; E5 shows the steps the load already did; E5 shows not enough data and warnings on their steps; E5 says when live updates pause; E5 announces step changes politely; E5 explains Cancel and Retry for a role that cannot run; E5 shows Access denied without analyses.read; E5 passes accessibility checks in both themes

### E6 · Analysis results · [E6-analysis-results.md](screens/E6-analysis-results.md)
- **Traces:** INV-E6 (INV:171) · PLAN-F08, PLAN-F18, PLAN-F19, PLAN-F28, PLAN-X04, PLAN-EA05, ARCH-W02
- **Release, label, roles:** MVP · confirmed · sees: `analyses.read`, `issues.read`, `notes.read` (WA, MG, RV, EN, VW) · acts: `issues.read`, `issues.label`, `reports.read`, `notes.approve`
- **Kit:** PageHeader, Breadcrumbs, Card, Sparkline, Confidence, Pill, Button, SegmentedControl, Chip, Table, RankBadge, IconTile, VisuallyHidden, Banner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, PartialData, StaleBanner, ActionButton, Gate, SectionBoundary
- **Endpoints:** confirmed: `GET /issues`, `GET /reports/{id}`, `GET /reports/{id}/file`, `GET /runs/{id}`, `GET /v1/me`; inferred: `GET /episodes`, `GET /notes`
- **Tables:** named: `analysis.episode_group` (inferred); behind its endpoints: `ai.facts_packet`, `ai.note`, `ai.number_check`, `analysis.cause`, `analysis.episode`, `analysis.issue`, `analysis.run`, `core.job`, `delivery.report`
- **Tests (18):** E6 matches the reference at 1440 in both themes; E6 shows the run and its summary; E6 ranks issues by impact with counts and units; E6 filters issues by severity through the address; E6 filters to a group from the alert email; E6 shows all issues on request; E6 opens issue analysis from both tables; E6 shows each note state; E6 hides the V1 episode link at the MVP release; E6 downloads and exports the report; E6 shows the report's state; E6 shows running, failed and superseded analyses; E6 shows its empty states; E6 marks partial and stale data; E6 keeps working when one part fails; E6 refreshes notes on a live decision; E6 at the test widths; E6 passes accessibility checks in both themes

### E7 · Approvals · [E7-approvals.md](screens/E7-approvals.md)
- **Traces:** INV-E7 (INV:172) · PLAN-F16, PLAN-F19, PLAN-F25, PLAN-F26, PLAN-F27, PLAN-EA07, PLAN-EA18, PLAN-EA22, PLAN-EA26
- **Release, label, roles:** MVP · confirmed · sees: `approvals.read` (WA, MG, RV, EN, VW) · acts: `notes.approve`, `approvals.decide.reply`, `approvals.decide.complaint_reply`, `approvals.decide.report`, `approvals.decide.recipient_list_change`, `approvals.decide.external_reply`
- **Kit:** PageHeader, Tabs, Chip, Card, IconTile, RuleRow, Pill, Button, Table, Banner, ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ActionButton, Gate
- **Endpoints:** confirmed: `GET /approvals`, `POST /approvals/{id}/decision`; inferred: `GET /approvals/rules`, `GET /approvals/summary`
- **Tables:** named: `workflow.approval`; behind its endpoints: `workflow.approver_assignment` (inferred)
- **Tests (18):** E7 matches the reference at 1440 in both themes (V1); E7 places its regions as measured; E7 hides the V1 and V2 types at release MVP; E7 keeps its tab and type in the URL; E7 approves an item and moves it to decided today; E7 confirms external sends with O6; E7 rejects an item with a reason; E7 handles a failed decision; E7 disables an action the item does not allow; E7 shows view only without a decide capability; E7 opens each item type's page; E7 shows its empty states; E7 shows its error states; E7 follows live approval events; E7 loads more approvals; E7 at the test widths; E7 works by keyboard; E7 passes accessibility checks in both themes
