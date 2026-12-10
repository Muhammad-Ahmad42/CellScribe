# Screen, overlay and email specs

Step 1C · started 19 Nov 2026. One spec per screen, overlay and email, written from the `screen-spec` template, group by group with a stop after each group [MP 10]. Names, releases and labels are the Screen Inventory's [INV]; routes are in [06b](../06b-route-map.md). A V1 part inside an MVP screen is named in its spec, with its flag.

## Groups

| Group | Items | State |
| --- | --- | --- |
| A to C · sign-in, first-time setup, the app frame | 17 screens | Approved, 19 Nov 2026, with decisions P45 to P57 (02 §12) |
| D and E · engineer pages, the analysis flow | 21 screens | Approved, 20 Nov 2026, with decisions P58 to P64 (02b §1) |
| F and G · email agent, reports | 11 screens | Approved, 20 Nov 2026, with decisions P65 to P70 (02b §2) |
| H to J · manager, workspaces, administration | 26 screens | Approved, 20 Nov 2026, with decisions P71 to P85 (02b §3) |
| K · field app, field planning | 14 screens | Approved, 20 Nov 2026, with decisions P86 to P94 (02b §4) and the field app plan [06c](../06c-field-app.md) |
| Overlays | 16 | Approved, 20 Nov 2026, with decisions P95 to P105 (02b §5) |
| Emails | 10 | Approved, 20 Nov 2026, with decisions P106 to P113 (02c §1), on the frame in [05c](../05c-email-frame.md) |

In all: 89 screens, 16 overlays and 10 emails. The label is the inventory's for the whole item; a spec labels its parts one by one.

## A to C

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| A1 | Sign in | MVP | Confirmed | [A1-sign-in.md](A1-sign-in.md) |
| A2 | Accept invitation | MVP | Inferred | [A2-accept-invitation.md](A2-accept-invitation.md) |
| A3 | Verify email | MVP | Inferred | [A3-verify-email.md](A3-verify-email.md) |
| A4 | Forgot password | MVP | Inferred | [A4-forgot-password.md](A4-forgot-password.md) |
| A5 | Reset password | MVP | Inferred | [A5-reset-password.md](A5-reset-password.md) |
| A6 | Session expired | MVP | Inferred | [A6-session-expired.md](A6-session-expired.md) |
| A7 | Sign-in failed | MVP | Inferred | [A7-sign-in-failed.md](A7-sign-in-failed.md) |
| A8 | Access denied | MVP | Inferred | [A8-access-denied.md](A8-access-denied.md) |
| A9 | Page not found | MVP | Inferred | [A9-page-not-found.md](A9-page-not-found.md) |
| B1 | Welcome | MVP | Inferred | [B1-welcome.md](B1-welcome.md) |
| B2 | Organisation details | MVP | Inferred | [B2-organisation-details.md](B2-organisation-details.md) |
| B3 | Create workspace | MVP | Confirmed | [B3-create-workspace.md](B3-create-workspace.md) |
| B4 | Choose workspace | MVP | Inferred | [B4-choose-workspace.md](B4-choose-workspace.md) |
| B5 | Setup checklist | MVP | Inferred | [B5-setup-checklist.md](B5-setup-checklist.md) |
| B6 | Invite your team | MVP | Inferred | [B6-invite-your-team.md](B6-invite-your-team.md) |
| B7 | Setup complete | MVP | Inferred | [B7-setup-complete.md](B7-setup-complete.md) |
| C1 | App frame | MVP | Confirmed | [C1-app-frame.md](C1-app-frame.md) |

## D and E

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| D1 | Home | MVP | Inferred | [D1-home.md](D1-home.md) |
| D2 | Worklist | V1 | Confirmed | [D2-worklist.md](D2-worklist.md) |
| D3 | Episode | V1 | Confirmed | [D3-episode.md](D3-episode.md) |
| D4 | Issue analysis | MVP | Confirmed | [D4-issue-analysis.md](D4-issue-analysis.md) |
| D5 | Cell page | V1 | Confirmed | [D5-cell-page.md](D5-cell-page.md) |
| D6 | Network health | V1 | Confirmed | [D6-network-health.md](D6-network-health.md) |
| D7 | Fault signatures | MVP | Inferred | [D7-fault-signatures.md](D7-fault-signatures.md) |
| D8 | Capacity forecast | V1 | Confirmed | [D8-capacity-forecast.md](D8-capacity-forecast.md) |
| D9 | Changes | V1 | Confirmed | [D9-changes.md](D9-changes.md) |
| D10 | Change verification | V1 | Confirmed | [D10-change-verification.md](D10-change-verification.md) |
| D11 | Ask CellScribe | V1 | Confirmed | [D11-ask-cellscribe.md](D11-ask-cellscribe.md) |
| D12 | Knowledge base | V1 | Confirmed | [D12-knowledge-base.md](D12-knowledge-base.md) |
| D13 | Energy-saving advisor | V2 | Confirmed | [D13-energy-saving-advisor.md](D13-energy-saving-advisor.md) |
| D14 | Change proposal | V2 | Confirmed | [D14-change-proposal.md](D14-change-proposal.md) |
| E1 | Analyses | MVP | Inferred | [E1-analyses.md](E1-analyses.md) |
| E2 | Start analysis | MVP | Inferred | [E2-start-analysis.md](E2-start-analysis.md) |
| E3 | Upload files | MVP | Confirmed | [E3-upload-files.md](E3-upload-files.md) |
| E4 | Data health check | MVP | Confirmed | [E4-data-health-check.md](E4-data-health-check.md) |
| E5 | Analysis progress | MVP | Inferred | [E5-analysis-progress.md](E5-analysis-progress.md) |
| E6 | Analysis results | MVP | Confirmed | [E6-analysis-results.md](E6-analysis-results.md) |
| E7 | Approvals | MVP | Confirmed | [E7-approvals.md](E7-approvals.md) |

## F and G

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| F1 | Email agent overview | MVP | Inferred | [F1-email-agent-overview.md](F1-email-agent-overview.md) |
| F2 | Emails | MVP | Confirmed | [F2-emails.md](F2-emails.md) |
| F3 | Email run | MVP | Confirmed | [F3-email-run.md](F3-email-run.md) |
| F4 | Processing queue | MVP | Confirmed | [F4-processing-queue.md](F4-processing-queue.md) |
| F5 | Reply review | MVP | Confirmed | [F5-reply-review.md](F5-reply-review.md) |
| F6 | Sent replies | MVP | Confirmed | [F6-sent-replies.md](F6-sent-replies.md) |
| F7 | Quarantine | MVP | Confirmed | [F7-quarantine.md](F7-quarantine.md) |
| F8 | Complaints | MVP | Confirmed | [F8-complaints.md](F8-complaints.md) |
| G1 | Reports | MVP | Confirmed | [G1-reports.md](G1-reports.md) |
| G2 | Report preview | MVP | Confirmed | [G2-report-preview.md](G2-report-preview.md) |
| G3 | Compliance packs | V1 | Confirmed | [G3-compliance-packs.md](G3-compliance-packs.md) |

## H to J

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| H1 | Manager overview | V1 | Inferred | [H1-manager-overview.md](H1-manager-overview.md) |
| H2 | Team workload | V1 | Inferred | [H2-team-workload.md](H2-team-workload.md) |
| H3 | Operations | V1 | Inferred | [H3-operations.md](H3-operations.md) |
| I1 | Workspaces | MVP | Confirmed | [I1-workspaces.md](I1-workspaces.md) |
| I2 | Workspace access | MVP | Confirmed | [I2-workspace-access.md](I2-workspace-access.md) |
| J1 | Profile | MVP | Inferred | [J1-profile.md](J1-profile.md) |
| J2 | Notification preferences | MVP | Inferred | [J2-notification-preferences.md](J2-notification-preferences.md) |
| J3 | Users | MVP | Confirmed | [J3-users.md](J3-users.md) |
| J4 | Roles and permissions | MVP | Confirmed | [J4-roles-and-permissions.md](J4-roles-and-permissions.md) |
| J5 | Single sign-on | V1 | Confirmed | [J5-single-sign-on.md](J5-single-sign-on.md) |
| J6 | Workspace settings | MVP | Confirmed | [J6-workspace-settings.md](J6-workspace-settings.md) |
| J7 | Data sources | MVP | Confirmed | [J7-data-sources.md](J7-data-sources.md) |
| J8 | File formats and mapping | MVP | Inferred | [J8-file-formats-and-mapping.md](J8-file-formats-and-mapping.md) |
| J9 | Sites and cells | V1 | Confirmed | [J9-sites-and-cells.md](J9-sites-and-cells.md) |
| J10 | Email agent settings | MVP | Confirmed | [J10-email-agent-settings.md](J10-email-agent-settings.md) |
| J11 | Recipient lists | MVP | Confirmed | [J11-recipient-lists.md](J11-recipient-lists.md) |
| J12 | Schedules and alert rules | MVP | Confirmed | [J12-schedules-and-alert-rules.md](J12-schedules-and-alert-rules.md) |
| J13 | Action library | MVP | Confirmed | [J13-action-library.md](J13-action-library.md) |
| J14 | Audit log | MVP | Confirmed | [J14-audit-log.md](J14-audit-log.md) |
| J15 | Integrations | V1 | Confirmed | [J15-integrations.md](J15-integrations.md) |
| J16 | Devices | V1 | Confirmed | [J16-devices.md](J16-devices.md) |
| J17 | Deployment and model | V1 | Confirmed | [J17-deployment-and-model.md](J17-deployment-and-model.md) |
| J18 | Plans and usage | V1 | Confirmed | [J18-plans-and-usage.md](J18-plans-and-usage.md) |
| J19 | Licence | V1 | Confirmed | [J19-licence.md](J19-licence.md) |
| J20 | Branding | MVP | Confirmed | [J20-branding.md](J20-branding.md) |
| J21 | Service health and support | MVP | Confirmed | [J21-service-health-and-support.md](J21-service-health-and-support.md) |

## K

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| K1 | Sign in and register | V1 | Confirmed | [K1-sign-in-and-register.md](K1-sign-in-and-register.md) |
| K2 | Today | V1 | Confirmed | [K2-today.md](K2-today.md) |
| K3 | Visit | V1 | Confirmed | [K3-visit.md](K3-visit.md) |
| K4 | Radio view | V1 | Confirmed | [K4-radio-view.md](K4-radio-view.md) |
| K5 | Run tests | V1 | Confirmed | [K5-run-tests.md](K5-run-tests.md) |
| K6 | Test result | V1 | Confirmed | [K6-test-result.md](K6-test-result.md) |
| K7 | Change validation | V1 | Confirmed | [K7-change-validation.md](K7-change-validation.md) |
| K8 | Sync queue | V1 | Confirmed | [K8-sync-queue.md](K8-sync-queue.md) |
| K9 | Settings | V1 | Inferred | [K9-settings.md](K9-settings.md) |
| K10 | Visit checklist | V2 | Confirmed | [K10-visit-checklist.md](K10-visit-checklist.md) |
| K11 | Photos | V2 | Confirmed | [K11-photos.md](K11-photos.md) |
| K12 | Azimuth and tilt | V2 | Confirmed | [K12-azimuth-and-tilt.md](K12-azimuth-and-tilt.md) |
| K13 | Field visits | V1 | Confirmed | [K13-field-visits.md](K13-field-visits.md) |
| K14 | Field session | V1 | Confirmed | [K14-field-session.md](K14-field-session.md) |

## Overlays

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| O1 | Workspace switcher | MVP | Confirmed | [O1-workspace-switcher.md](O1-workspace-switcher.md) |
| O2 | User menu | MVP | Inferred | [O2-user-menu.md](O2-user-menu.md) |
| O3 | Notifications | MVP | Confirmed | [O3-notifications.md](O3-notifications.md) |
| O4 | Help and support | MVP | Inferred | [O4-help-and-support.md](O4-help-and-support.md) |
| O5 | Figure source | MVP | Confirmed | [O5-figure-source.md](O5-figure-source.md) |
| O6 | Confirm external send | MVP | Confirmed | [O6-confirm-external-send.md](O6-confirm-external-send.md) |
| O7 | Reject with reason | MVP | Confirmed | [O7-reject-with-reason.md](O7-reject-with-reason.md) |
| O8 | Cause feedback | MVP | Confirmed | [O8-cause-feedback.md](O8-cause-feedback.md) |
| O9 | Export | MVP | Confirmed | [O9-export.md](O9-export.md) |
| O10 | New report | MVP | Confirmed | [O10-new-report.md](O10-new-report.md) |
| O11 | Upload progress | MVP | Confirmed | [O11-upload-progress.md](O11-upload-progress.md) |
| O12 | Invite people | MVP | Confirmed | [O12-invite-people.md](O12-invite-people.md) |
| O13 | Confirm destructive action | MVP | Inferred | [O13-confirm-destructive-action.md](O13-confirm-destructive-action.md) |
| O14 | Session ending | MVP | Inferred | [O14-session-ending.md](O14-session-ending.md) |
| O15 | Filters | V1 | Inferred | [O15-filters.md](O15-filters.md) |
| O16 | Issue preview | V1 | Inferred | [O16-issue-preview.md](O16-issue-preview.md) |

## Emails

| ID | Name | Release | Label | Spec |
| --- | --- | --- | --- | --- |
| M1 | Invitation | MVP | Confirmed | [M1-invitation.md](M1-invitation.md) |
| M2 | Verify email | MVP | Inferred | [M2-verify-email.md](M2-verify-email.md) |
| M3 | Password reset | MVP | Inferred | [M3-password-reset.md](M3-password-reset.md) |
| M4 | Scheduled report | MVP | Confirmed | [M4-scheduled-report.md](M4-scheduled-report.md) |
| M5 | KPI alert | MVP | Confirmed | [M5-kpi-alert.md](M5-kpi-alert.md) |
| M6 | Agent reply | MVP | Confirmed | [M6-agent-reply.md](M6-agent-reply.md) |
| M7 | Clarifying question | MVP | Confirmed | [M7-clarifying-question.md](M7-clarifying-question.md) |
| M8 | Approval request | MVP | Inferred | [M8-approval-request.md](M8-approval-request.md) |
| M9 | Quarantine notice | MVP | Inferred | [M9-quarantine-notice.md](M9-quarantine-notice.md) |
| M10 | Service alert | MVP | Confirmed | [M10-service-alert.md](M10-service-alert.md) |
