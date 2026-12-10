# Route map

Step 1B · 19 Nov 2026. Every screen from A1 to K14 with its route, every overlay with how it opens, and every email with the page its link opens. The architecture behind it is in [06-frontend-architecture.md](06-frontend-architecture.md); "06 Qn" points at its open questions.

Sources use the tags of 06, plus [Plan · heading] for the Product plan and [board X] for a designed screen in the export.

## Rules

- Each row's name and release are its inventory row [INV · A to K]. No source gives an address, so every route here is inferred [01 · 2.2].
- Workspace screens sit under `/w/[workspaceId]`, workspace settings under `/w/[workspaceId]/settings/…`, organisation screens under `/org/[organisationId]/…` and account screens under `/account/…` [F1].
- Segments are kebab-case. A collection is plural and is followed by its ID segment, such as `issues/[issueId]`. An area or a step that is not a collection keeps its name, such as `email-agent`, `settings`, `setup` or `quarantine` [MP 6.7] (06 Q14; P39: plural segments for collections only).
- Screen IDs never appear in routes [MP 6.7].
- Tabs, filters, the selected item and the open figure source are query parameters through nuqs, so a shared link shows the same view [MP 4; DID · Site map].
- "View" is the capability that opens the page; the actions' capabilities follow it. All are proposed in the scheme `<resource>.<verb>` with an optional `.<qualifier>`, and are reconciled with the registry in 07b. "(org)" marks an organisation capability, and in the Flag column an organisation flag; the others are workspace capabilities and flags [F3; 0009 · C12].
- Flags are proposed names (06 Q10). "—" means the screen is in the MVP with no flag of its own [F4; 02 · S3]. A V1 part inside an MVP screen is named in brackets.
- Groups: `(auth)`, `(setup)` and `(app)` (06 §3.1).

## Rail areas

| Area | Opens | View | Flag | Bottom bar |
| --- | --- | --- | --- | --- |
| Home | D1 | any of `loads.read`, `reports.read`, `approvals.read`, `issues.read` | — | 1 |
| Worklist | D2 | `issues.read` | `web_workspace` | — |
| Network health | D6 | `cells.read` | `web_workspace` | — |
| Analyses | E1 | `analyses.read` | — | — |
| Approvals, with its count | E7 | `approvals.read` | — | 2 |
| Email agent | the first email agent page the person may open; F1 for most | any of `threads.read`, `replies.read`, `jobs.read`, `quarantine.read`, `complaints.read` | — | — |
| Reports | G1 | `reports.read` | — | 3 |
| Changes | D9 | `changes.read` | `changes` | — |
| Ask CellScribe | D11 | `questions.ask` | `ask` | — |
| Knowledge base | D12 | `knowledge.read` | `knowledge_base` | — |
| Field visits | K13 | `visits.read` | `field` | — |
| Manager | H1 | `manager_views.read` | `manager_pages` | — |
| Settings | the first settings page the person may open | none: the account pages are open to everyone signed in | — | in More |

- Order and groups follow the Navigation board [patterns · shell]. Below 768, More opens the menu sheet with the rest [02 · P6]. The MVP rail holds Home, Analyses, Approvals, Email agent, Reports and Settings.
- The settings menu has three groups: workspace (J6 to J16, J20, J21), organisation (B2's details, I1, I2, J3 to J5, J17 to J19) and account (J1, J2) [INV · Page map; B2 by P50].
- Start page: the workspace's `start_route` in `/v1/me`, which `/` and O1 open. The API computes it from the registry, with Home as the fallback, which meets N7's start page per role; the web never works it out [0009 · C13].

## Flags (proposed)

| Flag | Release | Covers |
| --- | --- | --- |
| `web_workspace` | V1 | D2, D3, D5, D6, D8, O15, O16, the Key KPIs and Network health cards of D1, global search [02 · P1, I1, I7] |
| `alarms` | V1 | alarm intake, D4's alarm evidence and E4's alarm figure [INV · Release scope check] (1C) |
| `hourly_data` | V1 | the views that need hourly facts: D4's "by hour" chart, D5's hourly baseline, D8's next-hour risk [02 · DM2] (1C) |
| `changes` | V1 | D9, D10 |
| `ask` · `knowledge_base` · `manager_pages` | V1 | D11 · D12 · H1 to H3 |
| `compliance_packs` | V1 | G3 and compliance packs in E7 |
| `p1_tickets` | V1 | P1 tickets in E7 |
| `external_sends` | V1 | external replies and O6 [02 · N2]; J10's Act with approval level and J11's External kind (1C) |
| `single_sign_on` | V1 | J5 and A1's company sign-in button [patterns · A1]; J1's company sign-in row (1C) |
| `sites_and_cells` | V1 | J9 |
| `integrations` | V1 | J15, and chat channels in J2 |
| `field` | V1 | J16, K1 to K9, K13, K14 |
| `self_hosted` | V1 | J17 and J21's diagnostic bundle; on only for self-hosted installs; set for the organisation, and J21 reads it through its workspace's organisation [0009 · C12] (1C) |
| `plans_and_licence` | V1 | J18, J19, the plan column of I1 |
| `energy_advisor` · `change_proposals` | V2 | D13 · D14 and change drafts in E7 |
| `field_kit` | V2 | K10 to K12 |
| `anomaly_detection` | V2 | the anomaly filter of D2 and the anomaly section of D5 [INV · D] (1C) |
| `white_label` | V2 | the full white-label in J20 [02 · I11] |

On organisation pages (J5, J17 to J19, the plan column of I1) a flag is read from the organisation's `flags` in `/v1/me`; elsewhere from the workspace's [0009 · C12].

## A · Sign-in and system pages

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | Sign in | `/sign-in` | `(auth)`; Keycloak theme later [02 · P2] | — (company sign-in: `single_sign_on`, read from public deployment settings, since no `/v1/me` exists before sign-in; in the Keycloak theme, the realm's own identity providers) | public | any signed-in page without a session; A6; sign-out | `?returnTo=<path>`, back after sign-in, same-origin paths only [INV · A6] (inferred); the wrong-password state [patterns · A1] |
| A2 | Accept invitation | `/invitations/[invitationToken]` | `(auth)`; Keycloak theme later | — | the token | M1 | the flow once Keycloak serves it: 06 Q12 |
| A3 | Verify email | `/verify-email` | `(auth)`; Keycloak theme later | — | public | A2; M2 | a resend timer, then the confirmation [INV · A3]; in Phase 3, M2's preview link adds `?token=` (A3 spec) |
| A4 | Forgot password | `/forgot-password` | `(auth)`; Keycloak theme later | — | public | A1 | the same reply whether or not the address exists [INV · A4] |
| A5 | Reset password | `/reset-password/[resetToken]` | `(auth)`; Keycloak theme later | — | the token | M3 | an expired link is a state [INV · A5] |
| A6 | Session expired | `/session-expired` | `(auth)`; stays in Next.js | — | public | O14 running out; a 401 [ADR 0005 §8] | `?returnTo=`, same-origin paths only |
| A7 | Sign-in failed | `/sign-in-failed` | `(auth)`; Keycloak theme later, except failures the web tier's sign-in callback sees, which stay in Next.js (A7 spec) | — | public | A1; the sign-in callback | `?reason=` and `?reference=` for support [INV · A7] |
| A8 | Access denied | in place, at the address asked for | any; stays in Next.js | — | — | a route the capabilities do not allow; a 403 on the page's main data | switch workspace; request access is not in the MVP (P46) [INV · A8]; it names `required_roles`, display text from the API [0009 · C13] |
| A9 | Page not found | in place, through `not-found.tsx` | any; stays in Next.js | — | — | an unknown address; a workspace that is not a membership [F1]; a route whose flag is off [F4] | Go to Home [INV · A9] |

## B · First-time setup

B1 to B4 come before any workspace and use `(setup)`. B5 to B7 sit in the frame under `/w/[workspaceId]/setup`, because they hand over to J7, E3, J8, E4, J12 and J13 and back [INV · B] (inferred). `(setup)` and `(app)` share the prefix `/org/[organisationId]`; the split is proved when every route is stubbed at step 2.4 [MP 10].

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Welcome | `/org/[organisationId]/setup` | `(setup)` | — | `organisations.manage` (org) | `/` for a first admin with no workspace (06 Q2) | the organisation exists beforehand [02 · P30] |
| B2 | Organisation details | `/org/[organisationId]/setup/organisation` | `(setup)` | — | `organisations.manage` (org) | B1; the settings menu's organisation group, with `?from=settings` (P50) | type and country [INV · B2] |
| B3 | Create workspace | `/org/[organisationId]/setup/workspace` | `(setup)` | — | `workspaces.manage` (org) | B2; I1 "Create a workspace" | then B5 of the new workspace, whose creator becomes its admin member [0009 · C4]; `?from=workspaces` drops the step line and makes Cancel open I1 (B3 spec, 1C) |
| B4 | Choose workspace | `/workspaces` | `(setup)` | — | signed in | O1; A8; A9 | never where `/` lands [F1] (06 Q19) |
| B5 | Setup checklist | `/w/[workspaceId]/setup` | `(app)` | — | `settings.manage` | B3; D1's empty state [INV · B] | its steps open J7, E3, J8, E4, J12, J13 and B6 [INV · B5] |
| B6 | Invite your team | `/w/[workspaceId]/setup/invitations` | `(app)` | — | `users.manage` (org) | B5 | O12 opens here [INV · O12]; each row's workspace starts as this one |
| B7 | Setup complete | `/w/[workspaceId]/setup/complete` | `(app)` | — | `settings.manage` | B5, once its required steps are done | Go to Home [INV · B7] |

## C · App frame

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | App frame | the `(app)` layouts; no route of its own | `(app)` | — | a session; membership on workspace pages | every signed-in page | rail, top bar, O1 to O4, O14 (06 §4) |

## D · Engineer pages

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | Home | `/w/[workspaceId]` | `(app)` | — (Key KPIs and Network health cards: `web_workspace`) | any of `loads.read`, `reports.read`, `approvals.read`, `issues.read`; Upload files `files.upload` | rail; `/` and O1 when Home is the start route [F1; 0009 · C13]; B7; A9 | Top issues in the MVP [02 · P1]; each card needs its own capability; an empty workspace is a state [INV · B] |
| D2 | Worklist | `/w/[workspaceId]/issues` | `(app)` | `web_workspace` [02 · I1] | `issues.read`; assign and watch in bulk `issues.triage` | rail | filters, sort and day in the URL; `?issue=` opens O16; `?q=`, `?signature=` (D2 spec) |
| D3 | Episode | `/w/[workspaceId]/episodes/[episodeId]` | `(app)` | `web_workspace` | `issues.read` | D2's episode rows; E6's episode cards | `?kpi=`, `?view=` (D3 spec) |
| D4 | Issue analysis | `/w/[workspaceId]/issues/[issueId]` | `(app)` | — (by-hour view, alarms and the site ring are V1 parts [02 · P25]) | `issues.read`; `notes.edit`, `notes.approve`, `issues.label` | E6; D1's top issues; D2; M8 for a note | crumbs Analyses › run › cell [board D4]; `?figure=` opens O5; `?from=approvals` from E7's Review (E7 §4.2, inferred) |
| D5 | Cell page | `/w/[workspaceId]/cells/[cellId]` | `(app)` | `web_workspace` | `cells.read`; the KPI tab `kpis.read` | D4 "Open cell page" [board D4]; D2; D3; D6; global search | `?tab=` overview, kpis, issues, neighbours, changes or capacity; `?kpi=`, `?period=` [INV · D5]; `?view=`, `?day=` (D5 spec) |
| D6 | Network health | `/w/[workspaceId]/network-health` | `(app)` | `web_workspace` | `cells.read` | rail | `?view=` heatmap, map or table; `?group=`; O15, O16 |
| D7 | Fault signatures | `/w/[workspaceId]/fault-signatures` | `(app)` | — | `fault_signatures.read` | D4's "All fault signatures" (E6 draws no link) | no rail item in the MVP (inferred) |
| D8 | Capacity forecast | `/w/[workspaceId]/forecasts` | `(app)` | `web_workspace` | `forecasts.read` | D5's Capacity tab; D6 | `?group=`, `?cell=`, `?view=` (D8 spec) |
| D9 | Changes | `/w/[workspaceId]/changes` | `(app)` | `changes` | `changes.read`; register `changes.register` | rail | a change stands on its own, with no case [02 · P8]; `?verdict=` (D9 spec) |
| D10 | Change verification | `/w/[workspaceId]/changes/[changeId]` | `(app)` | `changes` | `changes.read`; accept or run again `verifications.run` | D9; K14 | `?verification=`, `?kpi=`, `?view=` (D10 spec) |
| D11 | Ask CellScribe | `/w/[workspaceId]/ask` | `(app)` | `ask` | `questions.ask`; add to a note `notes.edit` | rail; D4 "Ask about this issue" [board D4] | saved questions are left out [02 · N8]; `?issue=` (D11 spec) |
| D12 | Knowledge base | `/w/[workspaceId]/knowledge-base` | `(app)` | `knowledge_base` | `knowledge.read`; add `knowledge.manage` | rail | `?q=` |
| D13 | Energy-saving advisor | `/w/[workspaceId]/energy-savings` | `(app)` | `energy_advisor` (V2) | `energy_savings.read`; send for approval `change_proposals.create` | set in the V2 spec | KPI guardrails per candidate [INV · D13] |
| D14 | Change proposal | `/w/[workspaceId]/change-proposals/[proposalId]` | `(app)` | `change_proposals` (V2) | `change_proposals.read`; `approvals.decide.change_draft` | D13; E7; M8 | nothing is pushed to the network [INV · D14] |

## E · Analysis flow

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | Analyses | `/w/[workspaceId]/analyses` | `(app)` | — | `analyses.read` | rail | filters in the URL |
| E2 | Start analysis | `/w/[workspaceId]/analyses/new` | `(app)` | — | `analyses.run` | E1; E4 and E5 (E2 spec) | then E3 or E5 [INV · E2] |
| E3 | Upload files | `/w/[workspaceId]/analyses/uploads` | `(app)` | — | `files.upload` | E2; D1 "Upload files" [board D1]; B5 | O11 stays open across pages |
| E4 | Data health check | `/w/[workspaceId]/analyses/loads/[loadId]` | `(app)` | — | `loads.read`; exclude cells `analyses.run`; replace a file `files.upload` | E3; D1's data-health score; B5; M10 | |
| E5 | Analysis progress | `/w/[workspaceId]/analyses/[runId]/progress` | `(app)` | — | `analyses.read`; cancel and retry `analyses.run` | E2; a running row in E1 | the real steps from live events [MP 8.1] |
| E6 | Analysis results | `/w/[workspaceId]/analyses/[runId]` | `(app)` | — | `analyses.read`; O8 `issues.label`; O9 `reports.read` | E1; E5; D1 "Open today's report" and Top issues [board D1] | `?severity=`; `?figure=` |
| E7 | Approvals | `/w/[workspaceId]/approvals` | `(app)` | — (P1 tickets `p1_tickets`; compliance packs `compliance_packs`; change drafts `change_proposals`) | `approvals.read`; each item's `allowed_actions` decides [F3], over `notes.approve`, `approvals.decide.reply`, `approvals.decide.external_reply`, `approvals.decide.complaint_reply`, `approvals.decide.report`, `approvals.decide.compliance_pack`, `approvals.decide.ticket`, `approvals.decide.change_draft` and `approvals.decide.recipient_list_change` [07b · 4] | rail, with its count; D1; M8 when no other page fits | `?tab=` waiting-for-others or decided-today; `?type=` chips [patterns · E7] |

## F · Email agent

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F1 | Email agent overview | `/w/[workspaceId]/email-agent` | `(app)` | — | `threads.read` | rail | the autonomy level links to J10 |
| F2 | Emails | `/w/[workspaceId]/email-agent/emails` | `(app)` | — | `threads.read` | F1 | `?type=`, `?state=`, `?day=` (F2 spec) |
| F3 | Email run | `/w/[workspaceId]/email-agent/emails/[emailId]` | `(app)` | — | `agent_runs.read`; run again `agent_runs.rerun` | F2; F5 "Open the email run" [board F5]; M6; M7 | email HTML sanitised [MP 6.9]; a hand-over notifies the workspace admins in O3 (P70) |
| F4 | Processing queue | `/w/[workspaceId]/email-agent/jobs` | `(app)` | — | `jobs.read`; `jobs.retry` | F1 | live from events |
| F5 | Reply review | `/w/[workspaceId]/email-agent/replies/[replyId]` | `(app)` | — (external replies and O6: `external_sends` [02 · N2]) | `replies.read`; `replies.edit`; `approvals.decide.reply`, `approvals.decide.external_reply`, `approvals.decide.complaint_reply` | E7 "Review"; F6; M8 | crumbs Email agent › Approvals › thread [board F5]; `?figure=` |
| F6 | Sent replies | `/w/[workspaceId]/email-agent/replies` | `(app)` | — | `replies.read` | F1 | filters in the URL; export: a CSV with recipients masked, audited (P68) |
| F7 | Quarantine | `/w/[workspaceId]/email-agent/quarantine` | `(app)` | — | `quarantine.read`; `quarantine.release`, `quarantine.delete`; allowlist `agent_settings.manage` | F1; M9; O3 | `?email=` selects one; delete confirms with O13 [INV · F7] |
| F8 | Complaints | `/w/[workspaceId]/email-agent/complaints` | `(app)` | — | `complaints.read`; `complaints.reply` | F1; the Email agent rail item for someone who may open only complaints | `?complaint=` selects one; names and numbers masked [INV · F8] |

## G · Reports

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G1 | Reports | `/w/[workspaceId]/reports` | `(app)` | — | `reports.read`; O10 `reports.create` | rail | filters in the URL |
| G2 | Report preview | `/w/[workspaceId]/reports/[reportId]` | `(app)` | — | `reports.read`, which also opens O9 | G1; D1's latest report; E6's "Open the report"; E7's Review; M4 | `?figure=`; `?sheet=`, `?from=approvals` (G2 spec) |
| G3 | Compliance packs | `/w/[workspaceId]/compliance-packs` | `(app)` | `compliance_packs` | `compliance_packs.read`; `compliance_packs.edit`; `approvals.decide.compliance_pack` | G1; H1; E7; M8 | `?pack=` selects one; `?kpi=` (G3 spec); `?from=approvals` from E7's Review (E7 §4.2, inferred) |

## H · Manager

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | Manager overview | `/w/[workspaceId]/manager` | `(app)` | `manager_pages` (parts: Open worklist `web_workspace`; compliance packs `compliance_packs`; external replies `external_sends`) (H1 spec) | `manager_views.read`; Top issues `issues.read`; What waits for you `approvals.read`; approve by each item's `allowed_actions`, over `approvals.decide.<type>`; open a compliance pack `compliance_packs.read` (H1 spec) | rail; the crumb "Manager" on H2 and H3 (H1 spec) | `?view=table` (inferred, H1 spec); a card without its capability is not rendered; an external reply opens O6 (V1); M8 for an item with no page of its own opens E7, not here |
| H2 | Team workload | `/w/[workspaceId]/manager/workload` | `(app)` | `manager_pages` | `manager_views.read`; open a person's queue `issues.read`; reassign `issues.triage` (Engineers only in 07b, so disabled for a manager, H2-Q1) (H2 spec) | H1 (H2 spec) | needs the V1 assignment data [INV · H]; `?sort=` and `?person=` (H2 spec, proposed) |
| H3 | Operations | `/w/[workspaceId]/manager/operations` | `(app)` | `manager_pages` | `manager_views.read`; the links to F2, F6 and G1 need `threads.read`, `replies.read` and `reports.read` (H3 spec) | H1's header "Operations" (H3 spec) | `?period=` `7d`, `14d` or `30d`, default 14 days and left out of the address (H3 spec, values proposed, H3-Q1); `?view=table` (inferred, H3 spec) |

## I · Workspaces

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| I1 | Workspaces | `/org/[organisationId]/workspaces` | `(app)` | — (plan or licence: `plans_and_licence` (org)) | `workspaces.read` (org); `workspaces.manage` (org); Manage access and Add me as its admin `members.manage` (org); Open settings `settings.read` in that workspace, so members only (I1 spec) | the settings menu; B4's empty state and B1, "Manage workspaces"; B3's Cancel when it was opened from here (I1 spec) | load state read in one short transaction per workspace, for memberships only [02 · DM11; 0009 · C6]; an organisation admin who is not a member sees the workspace here and on I2 only [0009 · C4]; no query parameter; opens B3 with `?from=workspaces`, I2 with `?workspace=`, and J6 with a full page load (I1 spec); the operator's name under each workspace, and "Add me as its admin" with no confirmation (P74) |
| I2 | Workspace access | `/org/[organisationId]/memberships` | `(app)` | — | `members.manage` (org) [07b · 4] | the settings menu; I1, "Manage access" with `?workspace=` (I2 spec) | `?workspace=` shows one workspace, absent all (I2 spec); removing access confirms with O13 and ends the membership, never deletes it [0009 · C5]; adds people already in the organisation with a form on the page, and sends new people to J3 (P74) |

## J · Administration and settings

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| J1 | Profile | `/account/profile` | `(app)` | — (Company sign-in row: `single_sign_on` (org)) (J1 spec) | signed in | O2; the settings menu's account group (J1 spec) | the theme, here and in O2 (06 Q18); the name can change, the work email cannot (P77) |
| J2 | Notification preferences | `/account/notification-preferences` | `(app)` | — (chat channels: `integrations`) | signed in | O2; O3's footer link (J2 spec, proposed, J2-Q6); the settings menu's account group; the email footers (05c) | `?workspace=` the workspace being edited (J2 spec, proposed, J2-Q1); chat connections are made in J15 (V1); service alerts stay on for workspace admins (P77) |
| J3 | Users | `/org/[organisationId]/users` | `(app)` | — | `users.manage` (org), which covers invite, resend and deactivate [07b · 4]; per item, `allowed_actions` decides (`resend`, `deactivate`); withdraw an invitation and reactivate (P74) | the settings menu; B6's "Open users"; I2's "Invite them from Users" (J3 spec) | O12, O13; the organisation admin manages members [02 · N13]; `?tab=invitations`, absent People (J3 spec, proposed, J3-Q1); People and Invitations tabs (P74) |
| J4 | Roles and permissions | `/org/[organisationId]/roles` | `(app)` | — | `roles.read` (org) | the settings menu; A8's "See what each role can do" (P76) | the role table comes from the API, shown and never compared [F3]; everyone in the organisation may open it, read only (P76); no query parameter |
| J5 | Single sign-on | `/org/[organisationId]/single-sign-on` | `(app)` | `single_sign_on` (org) | `sso.manage` (org) | the settings menu | A1's company button depends on this page being set up (A1-Q3, B25; J5 spec); links to J3 |
| J6 | Workspace settings | `/w/[workspaceId]/settings/general` | `(app)` | — | `settings.read`; `settings.manage`; thresholds `kpis.manage`; the time zone `workspaces.manage` (org), read only without it (P72) | the Settings rail item; the settings menu; I1, "Open settings", with a full page load (J6 spec) | `/w/[workspaceId]/settings` opens it when it is the first settings page the person may open (J6 spec); no query parameter; the data-health threshold and the stale limit are set here (P73) |
| J7 | Data sources | `/w/[workspaceId]/settings/data-sources` | `(app)` | — (SFTP waits for decision I8) | `sources.read`; `sources.manage`; site upload `cells.manage`; links need `agent_settings.read`, `loads.read`, `files.upload` and `service_health.read` (J7 spec) | the settings menu; B5, "Connect data", with `?from=setup`; D1's and F1's stale banners, "Check data sources"; B7's "Open data sources" (J7 spec) | `?from=setup` (J7 spec); the MVP's minimal site and group upload [02 · P27] is a section here, and with `sites_and_cells` it gives way to a link to J9 (J7 spec); pausing the mailbox and the usual arrival time (P78) |
| J8 | File formats and mapping | `/w/[workspaceId]/settings/file-formats` | `(app)` | — | `sources.read`; `sources.manage`, which also loads the last file again; KPI formulas `kpis.manage`; upload files `files.upload` | the settings menu; B5, "Upload a first file", with `?from=setup`; E3's "Open file formats and mapping"; E4's failed banner; J7's test results, with `?source=`; J6's empty KPI table (J8 spec) | `?source=` the source shown, absent for the source whose last file is newest; `?show=unmapped`; `?from=setup` (J8 spec); mapping rules (P78) |
| J9 | Sites and cells | `/w/[workspaceId]/settings/sites` | `(app)` | `sites_and_cells` | `cells.read`; import and correct `cells.manage` | the settings menu; D5, for a cell without a site (J9 spec, inferred) | `?q=`, `?rat=`, `?region=`, `?cluster=` and `?cell=` selects one row (J9 spec); a field engineer gets A8 |
| J10 | Email agent settings | `/w/[workspaceId]/settings/email-agent` | `(app)` | — (the level "Act with approval": `external_sends`, proposed, J10-Q6) | `agent_settings.read`; `agent_settings.manage`; approvers tab `approvers.manage`; open quarantine `quarantine.read`; open the audit log `audit.read` (J10 spec) | the settings menu; F1; F7; B5's side card; J7's link to the allowlist, with `?tab=senders` (J10 spec, proposed) | approvers named per item type [02 · N3]; `?tab=approvers` or `?tab=senders`, absent the Agent tab (J10 spec, proposed, J10-Q6); the confidence floor, attachment limits and release rules (P79) |
| J11 | Recipient lists | `/w/[workspaceId]/settings/recipient-lists` | `(app)` | — (the External kind: `external_sends`, P80) | `recipient_lists.read`; `recipient_lists.manage`; `approvals.decide.recipient_list_change`; open a schedule or rule `schedules.read` (J11 spec) | the settings menu; E7's Review, with `?change=` and `?from=approvals`; M8, with `?change=`; O10; J12's "Sends to"; J10's "Open recipient lists" (J11 spec) | `?change=` opens a waiting change; `?list=` opens a list (J11 spec, proposed, J11-Q6); `?from=approvals` (J11 spec); the author may withdraw a waiting change (P80) |
| J12 | Schedules and alert rules | `/w/[workspaceId]/settings/schedules` | `(app)` | — | `schedules.read`; `schedules.manage`; last sent `reports.read`; recipient lists `recipient_lists.read`; back to setup `settings.manage` (J12 spec) | the settings menu; B5, "Set the schedule", with `?from=setup`; G1's "Open schedules"; D1's and B7's "Open schedules" (J12 spec) | `?tab=` schedules or alert-rules (absent: schedules); `?from=setup` (J12 spec); dates a report covers (P81) |
| J13 | Action library | `/w/[workspaceId]/settings/action-library` | `(app)` | — | `library_actions.read`; `library_actions.manage`; back to setup `settings.manage` | the settings menu; B5, "Review the action library", with `?from=setup` (P49); D4's empty Suggested actions card, "Open the action library" (J13 spec) | `?family=` one cause family (absent: all); `?retired=1` shows retired actions; `?from=setup` adds "Back to setup" (J13 spec, proposed); retiring is final, after O13's short form (P82) |
| J14 | Audit log | `/w/[workspaceId]/settings/audit-log` | `(app)` | — | `audit.read`, the export included; check the chain `audit.verify` | the settings menu; F3's audit card, "Open in the audit log", with `?actor=agent:{runId}`; J21's "Open in the audit log" for a support grant, with `?actor={userId}&since=&until=` (J14 spec) | the agent's history is `?actor=agent` [INV · F], one run `?actor=agent:{runId}`; `?kind=`, `?since=`, `?until=` and `?event={seq}` opens the drawer (J14 spec); a broken chain shows a banner (P83) |
| J15 | Integrations | `/w/[workspaceId]/settings/integrations` | `(app)` | `integrations` | `integrations.read`; `integrations.manage`; `api_keys.manage`, which also shows the keys section: no read capability for keys exists (J15 spec) | the settings menu; J2's chat choices (J15 spec) | revoking a key confirms with O13, the name typed; no query parameter |
| J16 | Devices | `/w/[workspaceId]/settings/devices` | `(app)` | `field` | `devices.read`; `devices.manage` | the settings menu; M10, the silent-device alert (J16 spec) | revoking a device confirms with O13, the owner's name typed |
| J17 | Deployment and model | `/org/[organisationId]/deployment` | `(app)` | `self_hosted` (org) | `deployments.read` (org); the link to J21 needs `service_health.read` in the last workspace (J17 spec) | the settings menu | self-hosted installs only; opens J21 for the last workspace |
| J18 | Plans and usage | `/org/[organisationId]/plans` | `(app)` | `plans_and_licence` (org) | `usage.read` (org); `billing.manage` (org) | the settings menu; the plan column of I1 (J18 spec) | `?period=` a month, `YYYY-MM`; `?payment=updated` or `cancelled` on return from the payment page, read once and cleared (J18 spec, inferred); links to J19 |
| J19 | Licence | `/org/[organisationId]/licence` | `(app)` | `plans_and_licence` (org) | `licence.read` (org); `licence.manage` (org) | the settings menu; M10 | no query parameter; links to J18, "See cell usage" (J19 spec) |
| J20 | Branding | `/w/[workspaceId]/settings/branding` | `(app)` | — (full white-label: `white_label`, V2) | `branding.read`; `branding.manage` | the settings menu | removing the logo confirms with O13's short form (P84); no query parameter |
| J21 | Service health and support | `/w/[workspaceId]/settings/service-health` | `(app)` | — (diagnostic bundle: `self_hosted`) | `service_health.read`; `support_grants.manage`; `diagnostics.download`; open in the audit log `audit.read` (J21 spec) | the settings menu; O4; M10 | no query parameter (J21 spec); opens J14 with `?actor=`, `?since=` and `?until=`; support access lasts 24 hours by default, 3 or 7 days (P85) |

## K · Field

K1 to K12 belong to the field app, built in Phase 7; they have no web route [MP 10; INV · K]. The field app calls the API directly with a device token [ADR 0005 §7]. Their expo-router paths are in [06c §4](06c-field-app.md) (1C).

| ID | Screen | Route | Release · flag | Notes |
| --- | --- | --- | --- | --- |
| K1 | Sign in and register | field app | V1 · `field` | the one-time code that binds the phone |
| K2 | Today | field app | V1 · `field` | visits assigned on K13 arrive here [INV · Page map] |
| K3 | Visit | field app | V1 · `field` | |
| K4 | Radio view | field app | V1 · `field` | Android only |
| K5 | Run tests | field app | V1 · `field` | |
| K6 | Test result | field app | V1 · `field` | |
| K7 | Change validation | field app | V1 · `field` | joins D10's verdict |
| K8 | Sync queue | field app | V1 · `field` | the offline state's home |
| K9 | Settings | field app | V1 · `field` | |
| K10 | Visit checklist | field app | V2 · `field_kit` | |
| K11 | Photos | field app | V2 · `field_kit` | |
| K12 | Azimuth and tilt | field app | V2 · `field_kit` | |

| ID | Screen | Route | Group | Flag | View, then actions | Entry points | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| K13 | Field visits | `/w/[workspaceId]/field-visits` | `(app)` | `field` | `visits.read`; plan and assign `visits.plan` | rail; D10 ("Plan a field visit", with `?change=`); K14's crumb, with `?day=` | `?day=`, `?person=`, `?state=`, `?change=` (K13 spec; P151); who plans a visit is not said [01 · 2.2]; the capabilities are `visits.read`, `visits.plan`, `field_sessions.read`, `changes.read` and `cells.read` |
| K14 | Field session | `/w/[workspaceId]/field-sessions/[sessionId]` | `(app)` | `field` | `field_sessions.read`; `field_sessions.export`; open the change `changes.read` | K13's session rows ("Open a session"); D10's "Open session"; the address typed | `?view=table`, `?point=` (K14 spec); the map uses MapLibre [MP 4] |

## Not created

These wait for a decision, and the accepted answer creates no route [02 · section 1].

| Screen | Decision | Outcome |
| --- | --- | --- |
| Landing page | I2 | kept on the product's own website |
| Product overview | I2 | kept on the product's own website |
| Self sign-up | I3 | invitation only |
| Cases | I5, P8 | left out, with their links |
| MSP portfolio | I4 | left out; the switcher (O1) moves between workspaces |
| Model quality | I6 | results stay internal; reviewed in V1 |

## Overlays

Overlays carry no route; they open over the page and close back to it [INV · Overlays].

| ID | Overlay | Opens from | URL state | Flag | Capability |
| --- | --- | --- | --- | --- | --- |
| O1 | Workspace switcher | the workspace button in the top bar | none; choosing another loads its `start_route` with a full reload and sets the last-workspace cookie [ADR 0004; F1; 0009 · C13] | — | none: memberships come from `/v1/me` |
| O2 | User menu | the avatar in the top bar | none | — | none |
| O3 | Notifications | the bell in the top bar | none; each item opens its route; a footer link opens J2 (settled, the Navigation board draws it; 1C, overlays) | — | none: the API filters the list |
| O4 | Help and support | the help button in the top bar | none; the content comes from the page's navigation entry | — | the J21 link needs `service_health.read` |
| O5 | Figure source | a figure in a note or reply on D4, E6, F5 or G2, or in an answer on D11 | `?figure=<factId>` | — | that of the page |
| O6 | Confirm external send | "Approve and send" on an external reply, in F5, E7 or F3; H1's What waits for you card, in V1 (H1 spec); G3 for compliance packs, in V1 (1C, overlays) | none | `external_sends` [02 · N2] | `approvals.decide.external_reply` |
| O7 | Reject with reason | E7, F5, F3, and the note on D4 [board D4]; J11, a recipient-list change, over its drawer (J11 spec); G2, G3 (V1) and D14 (V2) (1C, overlays) | none | — | the item's reject action |
| O8 | Cause feedback | D4, E6 | none | — | `issues.label` |
| O9 | Export | G2, E6 | none | — | `reports.read` |
| O10 | New report | G1 | none; the form keeps its draft [MP 7] | — | `reports.create` |
| O11 | Upload progress | E3; it stays open across pages | none | — | `files.upload` |
| O12 | Invite people | J3, B6 | none | — | `users.manage` (org) |
| O13 | Confirm destructive action | J3 (Deactivate and Withdraw, short form, P74), I2 (Remove access, short form), J15 (Revoke a key, long form), J16 (Revoke a device, long form), J13 (Retire, short form, P82), J20 (Remove the logo, short form, P84), F7; E4's Replace and E5's Cancel in its short form (1C); K9's phone sheet, for sign-out (1C, overlays). On phones the form is a bottom sheet (06c §9) | none | — | that of the action |
| O14 | Session ending | any signed-in page, shortly before the session ends | none | — | none |
| O15 | Filters | D2, D6 | the filters themselves, per opener (1C, overlays): D2 `?group=`, `?band=`, `?severity=`, `?kpi=`, `?cause=`, with no `?period=` (its Day control stands in); D6 `?band=`, `?severity=`, `?kpi=`, `?cause=`, `?period=`, with the group held in D6's own select | `web_workspace` | `issues.read` |
| O16 | Issue preview | a row on D2, a site on D6 | `?issue=<issueId>` | `web_workspace` | `issues.read` |
| — | Global search | the top bar | none | `web_workspace` [02 · I7] | none: the API filters the results |

## Emails

Every link carries the workspace ID, or the organisation ID for J19, so it opens the right place; a reader who is signed out signs in first and comes back [F1; INV · Emails]. M1's link carries its token only, and M2's and M3's are Keycloak's (P107). The frame is [05c](05c-email-frame.md) (1C).

| ID | Email | Its link opens | Route |
| --- | --- | --- | --- |
| M1 | Invitation | A2 | `/invitations/[invitationToken]` in Phase 3; once Keycloak serves A2, 06 Q12 |
| M2 | Verify email | A3 | `/verify-email` in Phase 3; Keycloak sends M2, with its own link [02 · P2; 0009 · C15] |
| M3 | Password reset | A5 | `/reset-password/[resetToken]` in Phase 3; Keycloak sends M3, with its own link [02 · P2; 0009 · C15] |
| M4 | Scheduled report | G2 | `/w/[workspaceId]/reports/[reportId]` |
| M5 | KPI alert | E6 of the latest run, filtered to the group, in the MVP (06 Q16); D2 with the group filter in V1 | `/w/[workspaceId]/analyses/[runId]?group=[groupId]`; then `/w/[workspaceId]/issues?group=[groupId]` |
| M6 | Agent reply | F3, for a recipient who is a member; whether a reply to an outside sender carries any link is for the M6 spec [Plan · Guardrails] | `/w/[workspaceId]/email-agent/emails/[emailId]` |
| M7 | Clarifying question | F3, for a sender who is a member | `/w/[workspaceId]/email-agent/emails/[emailId]` |
| M8 | Approval request | the item's own page: F5 for a reply, D4 for a note, J11 with `?change=` for a recipient-list change (J11 spec), G3 for a compliance pack (V1), F3 for a P1 ticket (V1), D14 for a change draft (V2); E7 otherwise | the routes in the rows above |
| M9 | Quarantine notice | F7 with the email selected; a digest opens F7's list (M9 spec) | `/w/[workspaceId]/email-agent/quarantine?email=[emailId]`; `/w/[workspaceId]/email-agent/quarantine` |
| M10 | Service alert | J21; E4 for a parse failure or low data health [02 · N19]; J19 for a licence near expiry (V1); J16 for a silent device (V1); the field app for its field engineer (V1) | the routes in the rows above |

## Counts

| Set | MVP | V1 | V2 | Total |
| --- | --- | --- | --- | --- |
| Web screens with a route of their own | 50 | 22 | 2 | 74 |
| Web screens without a route of their own (A8, A9, C1) | 3 | 0 | 0 | 3 |
| Field app screens, no web route | 0 | 9 | 3 | 12 |
| All screens | 53 | 31 | 5 | 89 |
| Screens not created, waiting for a decision | — | — | — | 6 |
| Overlays | 14 | 2 | 0 | 16, plus global search in V1 |
| Emails | 10 | 0 | 0 | 10 |

- Of the 50 MVP routes, six (A1 to A5 and A7) move to the Keycloak theme later, and their routes then hand over to the sign-in flow; A6 stays in `(auth)`. That leaves 44 MVP routes in Next.js for good [02 · P2].
- O6 counts as MVP, as the inventory tags it; it is built with F5 and stays behind the V1 flag [02 · N2].
- The totals match the inventory: 89 screens, of which 53 MVP, 31 V1 and 5 V2; 16 overlays; 10 emails [MP 2; INV · Summary].
