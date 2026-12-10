# Traceability: field app, overlays and emails

Part of the traceability matrix; the method, the IDs and the coverage are in [12-traceability.md](12-traceability.md). One block per spec: the requirements it meets, then its release, roles, kit, endpoints, tables and §13 test titles. Endpoint labels are the specs': **confirmed** when the Database and Interface Design names the method and path, else **inferred** or **proposed**. Tables marked (inferred) are 07b's; "behind its endpoints" means the link comes from 04 §4 and 07b, not from the spec.

## K · Field app and field planning

### K1 · Sign in and register · [K1-sign-in-and-register.md](screens/K1-sign-in-and-register.md)
- **Traces:** INV-K1 (INV:262) · PLAN-F32, PLAN-FA13, ARCH-S01, ARCH-S07, ARCH-S19, ARCH-I19
- **Release, label, roles:** V1 · confirmed · sees: anyone with the app and no device token · acts: `devices.enroll`
- **Kit:** Logo, PageHeader, Button, Banner, Field, Input, ListRow, Pill, ActionBar
- **Endpoints:** inferred: `POST /v1/devices`, `GET /v1/devices/me`, `POST /v1/devices/me/sign-out`, `GET /v1/public/field-config`
- **Tables:** named: `field.device`
- **Tests (20):** K1 opens only without a device token; K1 deletes what a cut-short wipe left; K1 asks for a screen lock before sign-in; K1 needs a connection once; K1 sends a PKCE request; K1 maps each browser result to its state; K1 keeps the access token in memory only; K1 normalises the code; K1 shows one message for a code that didn't work; K1 stops a role that can't enrol; K1 waits after too many tries; K1 retries the enrolment with one key; K1 sets up the phone in order; K1 hands over to Today; K1 refuses an app too old for its server; K1 explains a removed phone; K1 checks another server; K1 enrols a phone from sign-in to Today; K1 recovers from a dropped connection; K1 works with TalkBack and large text

### K2 · Today · [K2-today.md](screens/K2-today.md)
- **Traces:** INV-K2 (INV:263) · PLAN-F32, PLAN-FA06, ARCH-Q11
- **Release, label, roles:** V1 · confirmed · sees: FE, own phone · acts: `visits.read`
- **Kit:** PageHeader, ListRow, Pill, Banner, Button, EmptyState, ErrorState, LoadingState, Skeleton, Timeline, Toast, BottomBar
- **Endpoints:** confirmed: `GET /visits`; inferred: `GET /v1/devices/me`
- **Tables:** behind its endpoints: `field.device`, `field.test_plan`, `field.visit`
- **Tests (12):** K2 lists today's visits in due order with time, site and reason; K2 shows the sync state from each sync fixture; K2 opens a visit offline; K2 opens the next visit not done; K2 refreshes, or says it is offline; K2 shows the first download and its failures; K2 shows empty, stale and partial visits; K2 stops syncing when access changes; K2 wipes a revoked phone; K2 shows the sync count on the tab; K2 cuts today in the workspace zone; K2 meets its accessibility checks

### K3 · Visit · [K3-visit.md](screens/K3-visit.md)
- **Traces:** INV-K3 (INV:264) · PLAN-F32, PLAN-F34, PLAN-FA02, PLAN-FA10, ARCH-I21
- **Release, label, roles:** V1 · confirmed · sees: FE, assigned visits · acts: `field_sessions.record`
- **Kit:** PageHeader, Card, ListRow, RankBadge, RuleRow, Pill, Banner, Button, IconButton, Progress, Sheet, EmptyState, ErrorState, LoadingState, Skeleton, Toast · proposed: ActionBar, SyncStatus, MapPanel
- **Endpoints:** confirmed: `GET /visits`; inferred: `GET /v1/devices/me`; proposed: `POST /visits/{id}/finish`
- **Tables:** named: `field.test_plan`, `net.cell`; behind its endpoints: `field.device`, `field.visit`
- **Tests (10):** K3 shows the site, cells, open issue, points and plan; K3 shows the complaint behind a visit; K3 shows the change behind a visit; K3 opens the tests and the validation; K3 links the radio view on Android only; K3 works with no signal; K3 shows a route visit; K3 finishes a visit; K3 shows its states; K3 meets its accessibility checks

### K4 · Radio view · [K4-radio-view.md](screens/K4-radio-view.md)
- **Traces:** INV-K4 (INV:265) · PLAN-F32, PLAN-F34, PLAN-FA09, PLAN-FA13, ARCH-S08
- **Release, label, roles:** V1 · confirmed · sees: FE, assigned visits · acts: `field_sessions.record`
- **Kit:** PageHeader, Card, ListRow, Pill, Banner, Sheet, Button, IconButton, EmptyState, ErrorState, Skeleton, Toast, Reading · proposed: Reading, ActionBar
- **Endpoints:** confirmed: `POST /sessions/{id}/samples`, `GET /visits`; inferred: `GET /v1/devices/me`
- **Tables:** behind its endpoints: `field.device`, `field.sample`, `field.test_plan`, `field.visit`
- **Tests (14):** K4 shows the serving cell's readings with units; K4 shows a missing reading as a dash with its reason; K4 explains a phone that reports only the LTE anchor; K4 explains an empty neighbour list; K4 keeps recording with no signal; K4 pauses and resumes recording; K4 marks a point offline; K4 asks for precise location when the first session starts; K4 skips details without phone state; K4 slows sampling when still or on low battery; K4 announces state changes without reading every sample; K4 reaches the radio through its service and store; K4 shows the Android-only state on iOS; K4 fits a compact phone at 200 % font scale

### K5 · Run tests · [K5-run-tests.md](screens/K5-run-tests.md)
- **Traces:** INV-K5 (INV:266) · PLAN-F32, PLAN-FA01, PLAN-FA11, ARCH-I20
- **Release, label, roles:** V1 · confirmed · sees: FE, assigned visits · acts: `field_sessions.record`
- **Kit:** PageHeader, Card, ListRow, Pill, Banner, Sheet, Button, Progress, Reading, ActionBar, EmptyState, ErrorState, Skeleton, Toast
- **Endpoints:** confirmed: `POST /sessions/{id}/results`, `GET /visits`; inferred: `GET /v1/devices/me`
- **Tables:** behind its endpoints: `field.device`, `field.test_plan`, `field.test_result`, `field.visit`
- **Tests (11):** K5 runs the script in order and saves each result; K5 shows live progress; K5 stops a running test; K5 handles a lost signal mid-test; K5 records tests with no connection; K5 warns when far from the point; K5 stops the session; K5 runs a route; K5 links the radio strip to K4; K5 announces tests without reading every value; K5 runs the standard test at three points

### K6 · Test result · [K6-test-result.md](screens/K6-test-result.md)
- **Traces:** INV-K6 (INV:267) · PLAN-F32, PLAN-FA01, PLAN-FA09, ARCH-Q11
- **Release, label, roles:** V1 · confirmed · sees: FE, assigned visits · acts: `field_sessions.record`
- **Kit:** PageHeader, Card, ListRow, Pill, Banner, Button, Reading, ActionBar, EmptyState, ErrorState, Skeleton, Toast
- **Endpoints:** confirmed: `POST /sessions`, `POST /sessions/{id}/results`, `POST /sessions/{id}/samples`, `GET /visits`; inferred: `GET /v1/devices/me`
- **Tables:** behind its endpoints: `field.device`, `field.sample`, `field.session`, `field.test_plan`, `field.test_result`, `field.visit`
- **Tests (9):** K6 shows each point's results with units; K6 shows the radio readings at the same moment; K6 explains a test that stopped; K6 saves results offline; K6 shows a synced session; K6 keeps a replaced result; K6 saves the session on leaving; K6 shows no photos in V1; K6 saves a session with no signal

### K7 · Change validation · [K7-change-validation.md](screens/K7-change-validation.md)
- **Traces:** INV-K7 (INV:268) · PLAN-F15, PLAN-F33, PLAN-FA03, PLAN-FA05, PLAN-FA06, PLAN-FA07, PLAN-FA08
- **Release, label, roles:** V1 · confirmed · sees: FE, assigned visits · acts: `field_sessions.record`, `changes.read`
- **Kit:** PageHeader, Card, ListRow, Pill, Banner, Sheet, Button, Reading, ActionBar, EmptyState, ErrorState, Skeleton, Toast, NotEnoughData
- **Endpoints:** confirmed: `GET /verifications/{id}`, `GET /visits`; inferred: `GET /v1/devices/me`
- **Tables:** behind its endpoints: `field.device`, `field.test_plan`, `field.visit`, `workflow.verification`
- **Tests (10):** K7 shows the baseline at the same points; K7 runs the validation at the baseline's points; K7 shows its own results without judging them; K7 shows each state before the verdict; K7 explains that the verdict needs a sync; K7 shows a passed and a failed verdict; K7 shows not enough data; K7 reads the verdict from the API only; K7 returns focus from the verdict sheet; K7 validates a change at four points

### K8 · Sync queue · [K8-sync-queue.md](screens/K8-sync-queue.md)
- **Traces:** INV-K8 (INV:269) · PLAN-F32, ARCH-Q11, ARCH-I19
- **Release, label, roles:** V1 · confirmed · sees: FE, own phone · acts: `field_sessions.record`
- **Kit:** PageHeader, Card, ListRow, Pill, Progress, Switch, Banner, Button, EmptyState, LoadingState, Skeleton, Toast, BottomBar · proposed: SyncStatus, ActionBar
- **Endpoints:** confirmed: `POST /sessions`, `POST /sessions/{id}/results`, `POST /sessions/{id}/samples`, `POST /visits/{id}/photos`; inferred: `GET /v1/devices/me`; proposed: `POST /visits/{id}/finish`
- **Tables:** behind its endpoints: `field.device`, `field.photo`, `field.sample`, `field.session`, `field.test_plan`, `field.test_result`, `field.visit`
- **Tests (11):** K8 lists waiting items by session with their sizes; K8 shows and announces upload progress; K8 shows a failed item and retries it; K8 syncs now, or says why it can't; K8 holds uploads for Wi-Fi only; K8 uploads once the phone is back online; K8 warns of low space and a silent phone; K8 stops syncing when access changes; K8 shows an empty queue; K8 keeps the tab count in step; K8 meets its accessibility checks

### K9 · Settings · [K9-settings.md](screens/K9-settings.md)
- **Traces:** INV-K9 (INV:270) · PLAN-F32, PLAN-FA11, ARCH-S19
- **Release, label, roles:** V1 · inferred · sees: the enrolled phone's person · acts: `field_sessions.record`
- **Kit:** PageHeader, Card, ListRow, SegmentedControl, Switch, Banner, Button, Sheet, Skeleton, Toast, BottomBar
- **Endpoints:** inferred: `GET /v1/devices/me`, `POST /v1/devices/me/sign-out`
- **Tables:** behind its endpoints: `field.device`
- **Tests (16):** K9 shows the settings, account and phone; K9 switches and keeps the theme; K9 sets the distance unit; K9 and K8 share Upload on Wi-Fi only; K9 shows the notification permission; K9 shows times in the workspace zone; K9 explains a missing speed-test server; K9 blocks sign-out while items wait; K9 works offline; K9 confirms before signing out; K9 signs out and wipes the phone; K9 handles a phone already removed; K9 shows changed access; K9 shows the licence notices; K9 syncs, then signs out; K9 works with TalkBack and large text

### K10 · Visit checklist · [K10-visit-checklist.md](screens/K10-visit-checklist.md)
- **Traces:** INV-K10 (INV:271) · PLAN-F34, PLAN-FA02, PLAN-FA13
- **Release, label, roles:** V2 · confirmed · sees: FE, assigned visits
- **Kit:** Button, ListRow, Pill, Banner, Sheet, EmptyState, Checkbox, Progress, Field, Textarea
- **Endpoints:** confirmed: `GET /visits`; inferred: `GET /v1/devices/me`, `POST /visits/{id}/checklist-events`, `POST /visits/{id}/notes`
- **Tables:** named: `field.photo`; behind its endpoints: `field.device`, `field.test_plan`, `field.visit`
- **Tests (8):** K10 is hidden with the flag off; K10 ticks an item offline; K10 ticks items offline and syncs them; K10 saves a note and checks its length; K10 opens photos and measuring from an item; K10 shows its states; K10 labels items for TalkBack; K10 fits a compact phone at 200 % text

### K11 · Photos · [K11-photos.md](screens/K11-photos.md)
- **Traces:** INV-K11 (INV:272) · PLAN-F34, PLAN-FA02, PLAN-FA13, ARCH-S03
- **Release, label, roles:** V2 · confirmed · sees: FE, assigned visits
- **Kit:** Button, Pill, Banner, Sheet, EmptyState, ListRow, Select, Progress · proposed: PhotoTile
- **Endpoints:** confirmed: `GET /visits`, `POST /visits/{id}/photos`; inferred: `GET /v1/devices/me`
- **Tables:** named: `field.photo`; behind its endpoints: `field.device`, `field.test_plan`, `field.visit`
- **Tests (8):** K11 is hidden with the flag off; K11 takes a photo offline; K11 resumes a photo upload after the network drops; K11 retakes a photo; K11 attaches a photo to an item; K11 shows its states; K11 labels photos for TalkBack; K11 fits a compact phone at 200 % text

### K12 · Azimuth and tilt · [K12-azimuth-and-tilt.md](screens/K12-azimuth-and-tilt.md)
- **Traces:** INV-K12 (INV:273) · PLAN-F34, PLAN-FA02
- **Release, label, roles:** V2 · confirmed · sees: FE, assigned visits
- **Kit:** Reading, Button, Pill, Banner, ListRow, Sheet, EmptyState, SegmentedControl, Progress, Card
- **Endpoints:** confirmed: `GET /visits`; inferred: `GET /v1/devices/me`, `POST /visits/{id}/estimates`
- **Tables:** named: `net.cell`; behind its endpoints: `field.device`, `field.test_plan`, `field.visit`
- **Tests (9):** K12 is hidden with the flag off; K12 states its accuracy first; K12 measures azimuth and tilt; K12 refuses an unreliable compass; K12 never shows a missing planned value as zero; K12 saves an estimate offline; K12 shows its states; K12 announces the result once; K12 fits a compact phone at 200 % text

### K13 · Field visits · [K13-field-visits.md](screens/K13-field-visits.md)
- **Traces:** INV-K13 (INV:281) · PLAN-F05, PLAN-F33, PLAN-FA02, PLAN-FA03, PLAN-FA04, PLAN-FA10, ARCH-I21
- **Release, label, roles:** V1 · confirmed · sees: `visits.read` (WA, MG, RV, EN, VW, FE) · acts: `visits.plan`, `field_sessions.read`, `changes.read`, `cells.read`
- **Kit:** PageHeader, Card, Table, VisuallyHidden, Chip, Select, SegmentedControl, Field, Input, Avatar, Pill, Button, Menu, Link, RuleRow, Banner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, NotEnoughData, ActionButton, Gate, ResourceView
- **Endpoints:** confirmed: `GET /cells`, `GET /members`, `GET /v1/me`, `GET /visits`; inferred: `GET /changes`, `GET /changes/{id}/test-points`, `GET /test-plans`, `POST /visits`, `PATCH /visits/{id}`
- **Tables:** behind its endpoints: `core.app_user`, `core.membership`, `field.test_plan`, `field.visit`, `net.cell`, `net.site`, `workflow.change`
- **Tests (14):** K13 is not found with the flag off; K13 lists the day's visits by engineer; K13 moves between days; K13 plans a visit; K13 plans a visit and assigns it; K13 plans a validation visit from D10; K13 plans a visit without test points; K13 assigns and reassigns a visit; K13 opens a synced session; K13 shows a field engineer their own visits; K13 explains the disabled planning actions; K13 shows its states; K13 fits a phone; K13 passes accessibility checks in both themes

### K14 · Field session · [K14-field-session.md](screens/K14-field-session.md)
- **Traces:** INV-K14 (INV:282) · PLAN-F15, PLAN-F33, PLAN-FA01, PLAN-FA03, PLAN-FA07, PLAN-FA09, PLAN-FA10, ARCH-S03, ARCH-I21
- **Release, label, roles:** V1 · confirmed · sees: `field_sessions.read`, `visits.read` (WA, MG, RV, EN, VW, FE) · acts: `field_sessions.export`, `changes.read`, `field_sessions.read`, `visits.read`
- **Kit:** PageHeader, Breadcrumbs, Card, SegmentedControl, Table, VisuallyHidden, Pill, Button, IconButton, Link, Banner, Tooltip, Toast, NotEnoughData, EmptyState, ErrorState, LoadingState, Skeleton, ActionButton, Gate, SectionBoundary · proposed: MapPanel
- **Endpoints:** confirmed: `POST /sessions`, `POST /sessions/{id}/results`, `POST /sessions/{id}/samples`, `GET /v1/me`; inferred: `GET /sessions/{id}`, `GET /sessions/{id}/export`, `GET /sessions/{id}/samples`, `GET /sessions/{id}/track`
- **Tables:** named: `field.device`, `field.test_result`; behind its endpoints: `field.sample`, `field.session`
- **Tests (15):** K14 is not found with the flag off or for an unknown session; K14 shows a session's points on the map and in a table; K14 shows the results by point; K14 shows a route session; K14 shows a session still uploading; K14 shows the verdict the session joins; K14 downloads the results; K14 explains the disabled download; K14 picks a point from the table; K14 keeps the table when the map fails; K14 shows access denied for another engineer's session; K14 shows its states; K14 loads the map library on demand; K14 fits a phone; K14 passes accessibility checks in both themes

## O · Overlays

### O1 · Workspace switcher · [O1-workspace-switcher.md](screens/O1-workspace-switcher.md)
- **Traces:** INV-O1 (INV:292) · PLAN-F35, PLAN-EA27, ARCH-Q09, ARCH-S02
- **Release, label, roles:** MVP · confirmed · sees: anyone with the frame · acts: `workspaces.read`
- **Kit:** Menu, Popover, Input, Sheet, Scrim, Tooltip, VisuallyHidden, WorkspaceButton
- **Endpoints:** confirmed: `GET /v1/me`
- **Tables:** none
- **Tests (12):** O1 lists the workspaces with the current one checked; O1 switches workspace with a full reload; O1 guards unsaved input before switching; O1 handles the current workspace; O1 finds a workspace in a long list; O1 opens the full workspace list; O1 shows the empty form without a membership; O1 opens as a sheet on phones; O1 works from the keyboard; O1 follows a membership change; O1 at the test widths; O1 passes accessibility checks in both themes

### O2 · User menu · [O2-user-menu.md](screens/O2-user-menu.md)
- **Traces:** INV-O2 (INV:293) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: anyone with the frame
- **Kit:** Menu, Tooltip, Toast, VisuallyHidden, Avatar, SegmentedControl
- **Endpoints:** confirmed: `GET /v1/me`
- **Tables:** none
- **Tests (11):** O2 shows the name and the role in this workspace; O2 opens Profile and Notification preferences; O2 changes the theme in place; O2 turns on solid surfaces; O2 signs out after the unsaved-changes guard; O2 reports a failed sign-out; O2 shows an organisation admin with no workspace; O2 works from the keyboard; O2 shows the role as display text; O2 at the test widths; O2 passes accessibility checks in both themes

### O3 · Notifications · [O3-notifications.md](screens/O3-notifications.md)
- **Traces:** INV-O3 (INV:294) · PLAN-EA30, ARCH-S17, ARCH-W08
- **Release, label, roles:** MVP · confirmed · sees: anyone with the frame
- **Kit:** Menu, Button, Skeleton, Tooltip, Toast, VisuallyHidden, ResourceView, IconButton
- **Endpoints:** inferred: `GET /notifications`, `POST /notifications/read-all`, `GET /notifications/unread-count`, `POST /notifications/{id}/read`
- **Tables:** named: `delivery.notification` (inferred)
- **Tests (12):** O3 lists the notifications unread first; O3 opens each kind's page; O3 marks an item read when it is opened; O3 marks everything read; O3 adds a live notification in place; O3 loads older notifications; O3 shows each state; O3 formats times in the workspace zone; O3 opens notification preferences; O3 works from the keyboard; O3 at the test widths; O3 passes accessibility checks in both themes

### O4 · Help and support · [O4-help-and-support.md](screens/O4-help-and-support.md)
- **Traces:** INV-O4 (INV:295) · PLAN-SB06, ARCH-O11
- **Release, label, roles:** MVP · inferred · sees: anyone with the frame · acts: `service_health.read`
- **Kit:** Popover, Menu, Link, Tooltip, VisuallyHidden
- **Endpoints:** none: the public deployment settings (`supportUrl`, P97) and the page's help text
- **Tables:** none
- **Tests (9):** O4 shows the help of the current page; O4 has help for every page in the frame; O4 shows support only where a page has no help; O4 links to service health for workspace admins; O4 shows the support links the deployment sets; O4 shows support without a workspace; O4 works from the keyboard; O4 keeps help in the same place on every page; O4 passes accessibility checks in both themes

### O5 · Figure source · [O5-figure-source.md](screens/O5-figure-source.md)
- **Traces:** INV-O5 (INV:296) · PLAN-F04, PLAN-F06, PLAN-F09, PLAN-F19, PLAN-X01, PLAN-X02, ARCH-S09, ARCH-W03, ARCH-I04
- **Release, label, roles:** MVP · confirmed · sees: the opener's readers · acts: `loads.read`
- **Kit:** Dialog, Scrim, IconButton, Button, Banner, Table, Skeleton, ErrorState, VisuallyHidden, Tooltip, ActionButton, FigureLink
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `GET /facts/{id}`, `GET /facts/{id}/rows`
- **Tables:** named: `ai.facts_packet`; behind its endpoints: `intake.file`, `intake.load`, `kpi.cell_day`
- **Tests (12):** O5 opens from each opener and closes with Back; O5 opens from a shared address; O5 shows the computed fact and its chain; O5 shows each kind of fact; O5 pages through source rows; O5 says what is no longer kept; O5 shows its error forms; O5 never shows a missing value as zero; O5 opens data health for the load; O5 keeps and returns focus; O5 at four widths; O5 passes accessibility checks in both themes

### O6 · Confirm external send · [O6-confirm-external-send.md](screens/O6-confirm-external-send.md)
- **Traces:** INV-O6 (INV:297) · PLAN-F16, PLAN-EA10, PLAN-EA23, ARCH-S14
- **Release, label, roles:** MVP, behind the V1 flag `external_sends` (N2) · confirmed · sees: MG, behind `external_sends`
- **Kit:** Dialog, Scrim, Glass, IconButton, Banner, Pill, Button, Skeleton, ErrorState, VisuallyHidden, SafeEmailBody · proposed: FileChip
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `GET /v1/me`; inferred: `GET /approvals/{id}/outgoing`
- **Tables:** named: `ai.number_check`; behind its endpoints: `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (12):** O6 stays off at release MVP; O6 confirms an external send from each opener; O6 shows the message as it will arrive; O6 sends one approval per press; O6 hands each opener its result; O6 closes without sending; O6 handles a failed send; O6 refuses a message with a figure held back; O6 scrolls a long message inside; O6 at the test widths; O6 works by keyboard; O6 passes accessibility checks in both themes

### O7 · Reject with reason · [O7-reject-with-reason.md](screens/O7-reject-with-reason.md)
- **Traces:** INV-O7 (INV:298) · PLAN-F25, PLAN-EA20, PLAN-SM04, ARCH-A05
- **Release, label, roles:** MVP · confirmed · sees: whoever may reject the item · acts: `notes.approve`, `approvals.decide.reply`, `approvals.decide.complaint_reply`, `approvals.decide.report`, `approvals.decide.recipient_list_change`, `approvals.decide.external_reply`
- **Kit:** Dialog, Scrim, Glass, Chip, Field, Textarea, Button, Banner, VisuallyHidden, Toast · proposed: ChipChoiceGroup
- **Endpoints:** confirmed: `POST /approvals/{id}/decision`, `GET /v1/me`; inferred: `GET /approvals/reasons`
- **Tables:** named: `ai.label`, `workflow.approval`; behind its endpoints: `workflow.approver_assignment` (inferred)
- **Tests (14):** O7 matches the reference in E7, D4 and F5 at 1440 in both themes; O7 places its dialog as measured; O7 words itself for each subject type; O7 holds one reason at a time; O7 checks the reason and the note; O7 sends one rejection per press; O7 hands each opener its result; O7 keeps what was typed; O7 handles a failed rejection; O7 says where a rejected complaint reply goes; O7 over a drawer keeps two blurred layers; O7 works by keyboard; O7 at the test widths; O7 passes accessibility checks in both themes

### O8 · Cause feedback · [O8-cause-feedback.md](screens/O8-cause-feedback.md)
- **Traces:** INV-O8 (INV:299) · PLAN-F18, PLAN-F25, PLAN-EA20, ARCH-A05
- **Release, label, roles:** MVP · confirmed · sees: `issues.read` (WA, MG, RV, EN, VW) · acts: `issues.label`
- **Kit:** Dialog, Scrim, IconButton, Button, Confidence, Checkbox, Select, Field, Textarea, Banner, Toast, Skeleton, ErrorState, ActionButton, Tooltip
- **Endpoints:** confirmed: `GET /issues/{id}`, `POST /issues/{id}/labels`, `GET /v1/me`; inferred: `GET /causes`
- **Tables:** named: `ai.label`; behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`
- **Tests (13):** O8 opens its reject form from D4; O8 opens its check form from E6; O8 accepts a cause; O8 lists the issue's other causes; O8 offers the workspace's cause list; O8 asks for the right cause; O8 rejects a cause and records the right one; O8 keeps the answer when a save fails; O8 explains feedback a role cannot give; O8 refuses feedback on a superseded issue; O8 keeps a typed note from Escape; O8 at four widths; O8 passes accessibility checks in both themes

### O9 · Export · [O9-export.md](screens/O9-export.md)
- **Traces:** INV-O9 (INV:300) · PLAN-F28, PLAN-X07, ARCH-S03
- **Release, label, roles:** MVP · confirmed · sees: `reports.read` (WA, MG, RV, EN, VW) · acts: `reports.read`
- **Kit:** Dialog, Scrim, Field, Checkbox, SegmentedControl, Button, IconButton, Banner, Toast, VisuallyHidden
- **Endpoints:** confirmed: `GET /reports/{id}`, `GET /reports/{id}/file`, `GET /v1/me`
- **Tables:** behind its endpoints: `delivery.report`
- **Tests (10):** O9 opens with PDF and Light from G2 and E6; O9 shows the PDF look only for a PDF; O9 asks for the file with the chosen format and look; O9 downloads a dark PDF and returns focus; O9 asks once while the file is prepared; O9 shows each download failure; O9 closes without downloading; O9 keeps focus inside the dialog; O9 at the test widths; O9 passes accessibility checks in both themes

### O10 · New report · [O10-new-report.md](screens/O10-new-report.md)
- **Traces:** INV-O10 (INV:301) · PLAN-F24, PLAN-F28
- **Release, label, roles:** MVP · confirmed · sees: `reports.create` (WA, MG, EN) · acts: `reports.create`, `schedules.manage`, `recipient_lists.read`
- **Kit:** Drawer, Scrim, Field, Input, Textarea, Select, Checkbox, SegmentedControl, Button, IconButton, Banner, Toast, Tooltip, Skeleton, VisuallyHidden, Gate, ActionButton
- **Endpoints:** confirmed: `GET /kpis`, `GET /v1/me`; inferred: `GET /groups`, `GET /recipient-lists`, `POST /reports`
- **Tables:** named: `delivery.schedule` (inferred); behind its endpoints: `delivery.recipient_list`, `delivery.recipient_list_member` (inferred), `delivery.report`, `kpi.definition`, `net.cell_group`, `net.group_member`
- **Tests (14):** O10 opens from Reports with its defaults; O10 shows the field under each choice; O10 offers approved internal lists only; O10 asks for formats only when it sends; O10 checks the form; O10 adds the schedule fields; O10 explains the schedule box; O10 creates a report and G1 shows it; O10 shows the toast for each answer; O10 keeps its draft; O10 keeps the draft through Recipient lists; O10 shows its states; O10 at the test widths; O10 passes accessibility checks in both themes

### O11 · Upload progress · [O11-upload-progress.md](screens/O11-upload-progress.md)
- **Traces:** INV-O11 (INV:302) · PLAN-F01, ARCH-S12, ARCH-W01
- **Release, label, roles:** MVP · confirmed · sees: `files.upload` (WA, EN) · acts: `files.upload`, `loads.read`, `sources.read`
- **Kit:** Progress, Pill, Button, IconButton, Tooltip, Toast, VisuallyHidden, ActionButton
- **Endpoints:** confirmed: `POST /files`, `GET /v1/me`; inferred: `GET /files/{id}`
- **Tables:** behind its endpoints: `intake.file`, `intake.load`
- **Tests (13):** O11 opens when E3 starts an upload; O11 stays open across pages while files upload; O11 shows each file's progress and checks; O11 sums up the upload; O11 shows the upload limits; O11 stops and retries a file; O11 opens the page that fixes a file; O11 closes without stopping the uploads; O11 announces each milestone once; O11 leaves focus with the page; O11 stays under dialogs; O11 at the test widths; O11 passes accessibility checks in both themes

### O12 · Invite people · [O12-invite-people.md](screens/O12-invite-people.md)
- **Traces:** INV-O12 (INV:303) · PLAN-F35
- **Release, label, roles:** MVP · confirmed · sees: `users.manage` (OA) · acts: `users.manage`
- **Kit:** Dialog, Scrim, Field, Input, Select, Checkbox, Button, IconButton, Banner, Toast, Tooltip, Skeleton, VisuallyHidden
- **Endpoints:** confirmed: `GET /v1/me`; inferred: `POST /v1/organisations/{id}/invitations`, `GET /v1/organisations/{id}/memberships/options`
- **Tables:** behind its endpoints: `core.invitation` (inferred), `core.membership`
- **Tests (13):** O12 opens from Users and from Invite your team; O12 offers the workspace roles only; O12 counts one invitation per workspace; O12 checks each address; O12 refuses an address twice for one workspace; O12 shows the API's checks per row; O12 adds and removes people; O12 sends the invitations once; O12 sends and the opener shows the new invitations; O12 keeps its draft; O12 shows its failures; O12 at the test widths; O12 passes accessibility checks in both themes

### O13 · Confirm destructive action · [O13-confirm-destructive-action.md](screens/O13-confirm-destructive-action.md)
- **Traces:** INV-O13 (INV:304) · PLAN-F35
- **Release, label, roles:** MVP · inferred · sees: whoever may take the opener's action
- **Kit:** ConfirmDialog, Dialog, Scrim, Glass, Field, Input, Button, Sheet
- **Endpoints:** none of its own: the opener's write
- **Tables:** none
- **Tests (11):** O13 matches the Dialogs board in the gallery; O13 confirms each opener's action; O13 places first focus by form; O13 wakes the danger button on the typed name; O13 keeps the item when not confirmed; O13 hands the opener its confirmation; O13 shows the API's extra paragraph; O13 at the test widths; O13 passes accessibility checks in both themes; O13 phone sheet confirms K9's sign-out; O13 phone sheet at large font sizes

### O14 · Session ending · [O14-session-ending.md](screens/O14-session-ending.md)
- **Traces:** INV-O14 (INV:305) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: anyone signed in
- **Kit:** Dialog, Button, VisuallyHidden, Toast
- **Endpoints:** none of its own: the session service (ADR 0005)
- **Tables:** none
- **Tests (13):** O14 opens two minutes before the session ends; O14 counts down from the session's end; O14 keeps the person signed in; O14 reports a failed renewal; O14 to A6 and back keeps the draft; O14 signs out after the unsaved-changes guard; O14 shares one clock across tabs; O14 ignores background traffic as activity; O14 opens above other overlays within the blur budget; O14 announces the time left sparingly; O14 shows the session's time limit; O14 at the test widths; O14 passes accessibility checks in both themes

### O15 · Filters · [O15-filters.md](screens/O15-filters.md)
- **Traces:** INV-O15 (INV:306) · PLAN-F14, PLAN-F29
- **Release, label, roles:** V1 · inferred · sees: `issues.read` (WA, MG, RV, EN, VW) · acts: `issues.read`
- **Kit:** Drawer, Sheet, Scrim, IconButton, Button, Chip, Field, Select, Checkbox, SegmentedControl, Banner, Skeleton, Tooltip, ActionButton
- **Endpoints:** confirmed: `GET /issues`, `GET /kpis`, `GET /v1/me`; inferred: `GET /bands`, `GET /causes`, `GET /groups`
- **Tables:** named: `net.cell`; behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`, `kpi.definition`, `net.cell_group`, `net.group_member`
- **Tests (13):** O15 does not exist with the flag off; O15 opens with the current filters; O15 opens at a chip's filter; O15 shows each page's fields; O15 keeps the filters in the address; O15 drops a draft on cancel; O15 clears every filter; O15 removes one filter from its chip; O15 shows each list's state; O15 drops filters that no longer apply; O15 sets the heatmap's period on D6; O15 is a sheet on a phone; O15 passes accessibility checks in both themes

### O16 · Issue preview · [O16-issue-preview.md](screens/O16-issue-preview.md)
- **Traces:** INV-O16 (INV:307) · PLAN-F29
- **Release, label, roles:** V1 · inferred · sees: `issues.read` (WA, MG, RV, EN, VW) · acts: `issues.read`, `issues.triage`
- **Kit:** Card, Drawer, Sheet, Scrim, IconButton, Button, Pill, Menu, Banner, Toast, Skeleton, ErrorState, Tooltip, ActionButton
- **Endpoints:** confirmed: `GET /issues/{id}`, `PATCH /issues/{id}`, `GET /v1/me`; inferred: `GET /assignees`
- **Tables:** behind its endpoints: `analysis.cause`, `analysis.episode`, `analysis.issue`, `core.membership`
- **Tests (12):** O16 does not exist with the flag off; O16 previews an issue beside the worklist; O16 follows the rows with j and k; O16 previews an issue over the map; O16 shows cause, impact and evidence; O16 opens issue analysis; O16 assigns an issue; O16 shows its states; O16 shows its error forms; O16 opens from a shared address; O16 at the test widths; O16 passes accessibility checks in both themes

## M · Emails

### M1 · Invitation · [M1-invitation.md](screens/M1-invitation.md)
- **Traces:** INV-M1 (INV:315) · PLAN-F35
- **Release, label, roles:** MVP · confirmed · sees: the invited address
- **Kit:** EmailShell, EmailHeader, EmailButton, FactTable, EmailFooter
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `core.app_user`, `core.invitation` (inferred), `core.organisation`, `core.workspace`
- **Tests (10):** M1 renders each variant's copy; M1 has a plain-text part with the same words; M1 stays under the 102 KB clip; M1 links only to Accept invitation; M1 names the zone of its expiry; M1 passes accessibility checks; M1 goes once per invitation and a resend replaces the link; M1 is not sent for a withdrawn invitation; M1 previews in Mailpit; M1 filled template matches the render

### M2 · Verify email · [M2-verify-email.md](screens/M2-verify-email.md)
- **Traces:** INV-M2 (INV:316) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: the account's address
- **Kit:** EmailShell, EmailHeader, EmailButton, EmailFooter, FactTable
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** none
- **Tests (9):** M2 renders its copy; M2 has a plain-text part with the same words; M2 stays under the 102 KB clip; M2 links only to Verify email; M2 and A3 promise the same lifetime; M2 passes accessibility checks; M2 previews in Mailpit; M2 Keycloak theme has no drift; M2 from Keycloak arrives in Mailpit

### M3 · Password reset · [M3-password-reset.md](screens/M3-password-reset.md)
- **Traces:** INV-M3 (INV:317) · ARCH-S01
- **Release, label, roles:** MVP · inferred · sees: the account's address
- **Kit:** EmailShell, EmailHeader, EmailButton, EmailFooter, FactTable
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** none
- **Tests (10):** M3 renders its copy; M3 has a plain-text part with the same words; M3 stays under the 102 KB clip; M3 links only to Reset password; M3, A4 and A5 promise the same lifetime; M3 says the other sessions end; M3 passes accessibility checks; M3 previews in Mailpit; M3 Keycloak theme has no drift; M3 is not sent for an unknown address

### M4 · Scheduled report · [M4-scheduled-report.md](screens/M4-scheduled-report.md)
- **Traces:** INV-M4 (INV:318) · PLAN-F03, PLAN-F08, PLAN-F18, PLAN-F24, PLAN-F28, PLAN-X07, ARCH-W02
- **Release, label, roles:** MVP · confirmed · sees: the list's addresses, internal in the MVP
- **Kit:** EmailShell, EmailHeader, EmailButton, FactTable, EmailFooter, EmailNotice, EmailIssueList
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `analysis.cause`, `analysis.issue`, `core.workspace`, `delivery.branding` (inferred), `delivery.outbound`, `delivery.recipient_list`, `delivery.recipient_list_member` (inferred), `delivery.report`, `delivery.schedule` (inferred)
- **Tests (10):** M4 renders the daily report with its top issues and facts; M4 text part matches its HTML; M4 renders each variant; M4 stays under Gmail's clip; M4 links only to the report and J2; M4 shows no member's address; M4 marks partial data; M4 meets the email accessibility rules; M4 goes once per address, after approval when held; M4 previews in Mailpit

### M5 · KPI alert · [M5-kpi-alert.md](screens/M5-kpi-alert.md)
- **Traces:** INV-M5 (INV:319) · PLAN-F24
- **Release, label, roles:** MVP · confirmed · sees: the rule list's addresses, internal in the MVP
- **Kit:** EmailShell, EmailHeader, EmailButton, FactTable, EmailFooter, EmailNotice
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `analysis.run`, `core.feature_flag`, `core.workspace`, `delivery.alert_rule` (inferred), `delivery.branding` (inferred), `delivery.recipient_list`, `delivery.recipient_list_member` (inferred)
- **Tests (9):** M5 renders the alert with its group, KPI, limit and value; M5 text part matches its HTML; M5 renders each variant; M5 links carry the workspace ID and the group; M5 stays under Gmail's clip; M5 shows no member's address; M5 sends once per crossing; M5 meets the email accessibility rules; M5 previews in Mailpit

### M6 · Agent reply · [M6-agent-reply.md](screens/M6-agent-reply.md)
- **Traces:** INV-M6 (INV:320) · PLAN-F08, PLAN-F19, PLAN-F20, PLAN-F23, PLAN-X05, PLAN-EA05, PLAN-EA06, PLAN-EA07, PLAN-EA17, PLAN-EA19, PLAN-EA25, PLAN-EA31, ARCH-Q08, ARCH-S13, ARCH-S14, ARCH-S15, ARCH-W06, ARCH-A03
- **Release, label, roles:** MVP · confirmed · sees: the sender and the approved list
- **Kit:** EmailShell, EmailFooter, ReplyBlocks, EmailHeader, EmailButton, EmailNotice, FactTable
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `agent.draft` (inferred), `ai.action` (inferred), `ai.note`, `analysis.episode_group` (inferred), `core.workspace`, `delivery.outbound`, `delivery.recipient_list`, `delivery.recipient_list_member` (inferred), `intake.mail_message`, `intake.mailbox`
- **Tests (9):** M6 renders each variant with matching HTML and text parts; M6 follows the reply format for the daily report; M6 keeps the thread's headers; M6 sends to the sender and the approved list only; M6 stays under the 102 KB clipping size; M6 carries only the allowed links; M6 never renders HTML from the draft; M6 previews in Mailpit; M6 is sent once per inbound email

### M7 · Clarifying question · [M7-clarifying-question.md](screens/M7-clarifying-question.md)
- **Traces:** INV-M7 (INV:321) · PLAN-F23, PLAN-EA06, PLAN-EA14
- **Release, label, roles:** MVP · confirmed · sees: the sender, inside the company
- **Kit:** EmailShell, EmailFooter, ReplyBlocks, EmailHeader, EmailButton, EmailNotice, FactTable
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `agent.setting` (inferred), `core.workspace`, `delivery.outbound`, `intake.mail_message`, `intake.mailbox`
- **Tests (9):** M7 renders each pattern with matching HTML and text parts; M7 asks in fixed words; M7 asks the sender in the same thread; M7 hands over when it may not ask; M7 links to the run for a member only; M7 stays small and carries only its link; M7 previews in Mailpit; M7 hands over when nobody answers; M7 writes its times as the frame does

### M8 · Approval request · [M8-approval-request.md](screens/M8-approval-request.md)
- **Traces:** INV-M8 (INV:322) · PLAN-F25, PLAN-EA18, ARCH-I13
- **Release, label, roles:** MVP · inferred · sees: each person who may decide
- **Kit:** EmailShell, EmailHeader, FactTable, EmailButton, EmailFooter, DigestList
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `core.app_user`, `core.workspace`, `delivery.branding` (inferred), `delivery.notification_preference` (inferred), `delivery.recipient_list_change` (inferred), `delivery.recipient_list_member` (inferred), `delivery.report`, `workflow.approval`, `workflow.approver_assignment` (inferred)
- **Tests (9):** M8 renders each item type with matching HTML and text parts; M8 links to the item's own page; M8 reaches each approver once; M8 gathers items into a digest; M8 reminds once while the item waits; M8 names the zone and never shows a member's address; M8 stays under the 102 KB clipping size; M8 reads with images blocked; M8 previews in Mailpit

### M9 · Quarantine notice · [M9-quarantine-notice.md](screens/M9-quarantine-notice.md)
- **Traces:** INV-M9 (INV:323) · PLAN-F23, PLAN-EA11, PLAN-EA25, PLAN-EA28, ARCH-S13, ARCH-S16
- **Release, label, roles:** MVP · inferred · sees: the workspace admins (WA)
- **Kit:** EmailShell, EmailHeader, EmailButton, FactTable, DigestList, EmailFooter, EmailNotice
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `core.app_user`, `core.membership`, `core.workspace`, `delivery.branding` (inferred), `delivery.notification_preference` (inferred), `intake.attachment`, `intake.mail_message`
- **Tests (13):** M9 renders each variant's copy; M9 has a plain-text part with the same words; M9 stays under the 102 KB clip; M9 links only to Quarantine and Notification preferences; M9 never shows a held email's content; M9 names an infected attachment and a failed check; M9 names the zone of its times; M9 passes accessibility checks; M9 goes to workspace admins only, never the sender; M9 sends at once, then one digest an hour; M9 headers never point at the held email; M9 previews in Mailpit; M9 filled template matches the render

### M10 · Service alert · [M10-service-alert.md](screens/M10-service-alert.md)
- **Traces:** INV-M10 (INV:324) · PLAN-F03, PLAN-F40, PLAN-EA29, PLAN-EA30, PLAN-SM07, ARCH-Q10, ARCH-S18, ARCH-O01, ARCH-O04, ARCH-O06, ARCH-O08, ARCH-O09, ARCH-W04
- **Release, label, roles:** MVP · confirmed · sees: WA; OA for the licence; FE for a silent device
- **Kit:** EmailShell, EmailHeader, EmailButton, FactTable, EmailFooter
- **Endpoints:** none: the API fills the email at send time from the tables below
- **Tables:** named: `ai.model_call`, `core.app_user`, `core.membership`, `core.organisation`, `core.workspace`, `delivery.branding` (inferred), `field.device`, `intake.load`, `intake.source`
- **Tests (10):** M10 renders each kind of service alert; M10 text part matches its HTML; M10 links open the page each kind names; M10 shows the right footer for each audience; M10 brands workspace alerts with the operator; M10 lists the first rejected rows; M10 stays under Gmail's clip; M10 meets the email accessibility rules; M10 sends each alert once per period; M10 previews in Mailpit
