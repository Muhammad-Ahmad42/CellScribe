# Batch 3.6 · the contract

## Part A (W54): I1, I2, J1, J2, J3, J4

Written 27 Nov 2026. Everything below is in `packages/contracts/openapi/` and generated into `packages/contracts/generated/schema.ts`. Import types as `components["schemas"]["<Name>"]` from `@cellscribe/contracts`, and enum arrays (`<name>Values`) from the same entry for `z.enum(...)`. Every path is under `/api` in the browser and labelled **inferred** in the contract.

### Shared to all six

- **Errors.** Every path answers 401 `/problems/unauthenticated`, 403 `/problems/forbidden` (with `required_roles`), 404 `/problems/not-found`, 429 `/problems/rate-limited` (with `Retry-After`, in seconds) and 5XX `/problems/unavailable`, all `Problem`. A 422 is `/problems/validation`, with `errors[]` of `{ pointer, detail }`.
- **Writes.** Every POST and the PUT take `Idempotency-Key` (made once per click, reused on retry). Every PATCH takes `If-Match: "<version>"` and answers 412 `/problems/content-changed` and 428 `/problems/if-match-required`.
- **Withheld actions.** A row's `allowed_actions` lists what the caller may do. `withheld_actions[]` (`WithheldAction`: `action`, `code`, `reason`, `required_roles`) lists what is offered but not allowed, with the reason to show. Three codes are new (`withheldActionCodeValues`): `last_workspace_admin` (I2), `own_account` and `organisation_admin` (J3).
- **New shared schemas:** `PersonContact` (`id`, `display_name`, `email`, for I2 and J3 only), `WorkspaceRef` (`id`, `name`), `EnrolledDevice` (`model`, `last_synced_at` or null; always `[]` until the field app ships).
- **New problem responses**, all in `responses-access.yaml`, all 409. `/problems/already-workspace-admin`, `/problems/membership-exists` (with `errors[0].pointer` `/user_id`), `/problems/last-workspace-admin` (show its `detail`), `/problems/invitation-not-open`, `/problems/already-deactivated`, `/problems/already-active`.

### I1 · Workspaces

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/workspaces?limit=50&cursor=` | `listOrganisationWorkspaces` | — | 200 `OrganisationWorkspacePage` | 422 |
| POST `/v1/organisations/{organisationId}/workspaces/{workspaceId}/admins` | `assignWorkspaceAdmin` | `WorkspaceAdminRequest` `{ user_id }` | 200 `OrganisationWorkspace` (the updated row) | 409 `already-workspace-admin`, 422 |
| GET `/v1/organisations/{organisationId}` (existing) | `getOrganisation` | — | 200 `Organisation` (`kind`, `name`) | now also open with `workspaces.read` |

- `OrganisationWorkspacePage`: `data[]`, `next_cursor`. The rows are ordered by name.
- `OrganisationWorkspace`: `id`, `name`, `operator_name`, `region`, `time_zone`, `people_count`, `admin_count`, `is_member`, `load` (`WorkspaceLoadBrief` or null), `load_unavailable` (`not_member`, `error` or null), `allowed_actions` (`assign_me_admin`; `organisationWorkspaceAllowed_actionsValues`), `withheld_actions`.
- `WorkspaceLoadBrief`: `state` (`WorkspaceLoadState`, `workspaceLoadStateValues`: `analysed`, `analysing`, `analysis_failed`, `load_failed`, `partial`, `not_arrived`, `stale`), `day`, `finished_at`, `files_loaded`, `files_expected`, `last_day` (all nullable).
- Example: `examples/organisation-workspaces-sample-telecom.yaml`.

### I2 · Workspace access

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/memberships?workspace=&limit=50&cursor=` | `listMemberships` | — | 200 `MembershipPage` | 422 (unknown `workspace`) |
| GET `/v1/organisations/{organisationId}/memberships/options` (existing) | `getMembershipOptions` | — | 200 `MembershipOptions` | — |
| GET `/v1/organisations/{organisationId}/memberships/candidates?workspace=&q=&limit=20` | `listMembershipCandidates` | — | 200 `MembershipCandidates` (`data[]` of `PersonContact`, not paged) | 422 |
| POST `/v1/organisations/{organisationId}/memberships` | `addMembership` | `MembershipCreate` `{ workspace_id, user_id, role }` | 201 `Membership`, with an `ETag` | 409 `membership-exists`, 422 (pointer `/role` for a role not offered) |
| PATCH `/v1/organisations/{organisationId}/memberships/{membershipId}` | `changeMembershipRole` | `MembershipUpdate` `{ role }` and `If-Match: "<version>"` | 200 `Membership`, with an `ETag` | 409 `last-workspace-admin`, 412, 422, 428 |
| POST `/v1/organisations/{organisationId}/memberships/{membershipId}/end` | `endMembership` | — | 200 `MembershipEnded` `{ id, ended_at, devices_revoked }` | 404 already ended, 409 `last-workspace-admin` |

- `Membership`: `id`, `user` (`PersonContact`), `workspace` (`WorkspaceRef`), `role` (`RoleOption`: `key` sent back, `label` shown), `started_at`, `version` (the digits; send `"\"" + version + "\""` as `If-Match`), `devices[]` (for O13's phone paragraph), `allowed_actions` (`change_role`, `end`; `membershipAllowed_actionsValues`), `withheld_actions`.
- `role` in the requests is a `RoleOption.key` from the options read.
- Example: `examples/memberships-sample-telecom.yaml` (South region's only admin shows both `last_workspace_admin` reasons).

### J1 · Profile

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/me` (existing) | `getMe` | — | 200 `Me`, now with an `ETag` (the profile's version) | — |
| PATCH `/v1/me` | `updateMe` | `MeUpdate` `{ display_name }` (2 to 80, no edge spaces), `If-Match` and `Idempotency-Key` | 200 `MeUser`, with an `ETag` | 412, 422 (pointer `/display_name`), 428 |

- Password: no API call. The web tier's `GET /auth/change-password` starts Keycloak's `kc_action=UPDATE_PASSWORD` (ADR 0010 · J1-Q1). The spec's `POST /v1/me/password` is not added.
- Theme and solid surfaces stay in the browser; no endpoint.

### J2 · Notification preferences

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/notification-preferences` | `getNotificationPreferences` | — | 200 `NotificationPreferences` | — |
| PUT `/v1/workspaces/{ws}/notification-preferences` | `replaceNotificationPreferences` | `NotificationPreferencesUpdate` `{ preferences: NotificationPreferenceChoice[] }` and `Idempotency-Key` | 200 `NotificationPreferences` | 422 (a kind the person cannot receive) |

- `NotificationPreferences`: `workspace_id`, `preferences[]` of `NotificationPreference`: `event_kind` (`NotificationPreferenceKind`, `notificationPreferenceKindValues`: `approval_requested`, `alert`, `report_sent`, `quarantine_held`, `service_alert`, in J2's order), `channels` (`NotificationChannels`: `email`, optional `chat` for V1), `locked` (true on `service_alert`, which only a workspace admin gets).
- The PUT sends every row. A locked kind stays on whatever is sent. An empty `preferences` gives the Empty state.
- Example: `examples/notification-preferences-north-region.yaml`.

### J3 · Users

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/users?limit=50&cursor=` | `listOrganisationUsers` | — | 200 `OrganisationUserPage` (`data`, `next_cursor`, `total`) | 422 |
| POST `/v1/organisations/{organisationId}/users/{userId}/deactivate` | `deactivateUser` | — | 200 `OrganisationUser` | 409 `already-deactivated` |
| POST `/v1/organisations/{organisationId}/users/{userId}/reactivate` | `reactivateUser` | — | 200 `OrganisationUser` | 409 `already-active` |
| GET `/v1/organisations/{organisationId}/invitations?limit=50&cursor=` | `listOrganisationInvitations` | — | 200 `OrganisationInvitationPage` (`data`, `next_cursor`, `total`) | 422 |
| POST `/v1/organisations/{organisationId}/invitations/{invitationId}/resend` | `resendInvitation` | — | 200 `OrganisationInvitation` (new `created_at`, `expires_at`) | 409 `invitation-not-open` |
| POST `/v1/organisations/{organisationId}/invitations/{invitationId}/withdraw` | `withdrawInvitation` | — | 200 `OrganisationInvitation` (`state: withdrawn`, `revoked_at`) | 409 `invitation-not-open` |
| POST `/v1/organisations/{organisationId}/invitations` (existing, O12) | `sendInvitations` | `InvitationsSend` | 201 `InvitationsSent` | 422 rows |

- `OrganisationUser`: `id`, `display_name`, `email`, `is_org_admin`, `memberships[]` (`UserMembership`: `workspace_id`, `workspace_name`, `role` as display text), `state` (`UserState`, `userStateValues`), `deactivated_at`, `deactivated_by` (`PersonRef` `{ id, name }` or null), `devices[]`, `approver_duties[]` (`ApproverDuty`: `workspace_id`, `workspace_name`, `item_types[]`, for O13's approver paragraph), `allowed_actions` (`deactivate`, `reactivate`; `organisationUserAllowed_actionsValues`), `withheld_actions`.
- `OrganisationInvitation` is `Invitation` plus `invited_by` (`PersonRef`), `allowed_actions` (`resend`, `withdraw`), `withheld_actions`. B6's `Invitation` and `WorkspaceInvitationPage` are unchanged.
- Examples: `examples/users-sample-telecom.yaml` and `examples/invitations-organisation.yaml`.

### J4 · Roles and permissions

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/roles` | `getRoleTable` | — | 200 `RoleTable` | — (anyone outside the organisation gets 404) |

- `RoleTable`: `roles[]` (`RoleSummary`: `key`, `label`, `scope` (`RoleScope`), `can`, `cannot`), `groups[]` (`PermissionGroup`: `label`, `rows[]`), `integration_keys` (`IntegrationKeyLine` or null in the MVP).
- `PermissionRow`: `capability` (`Capability`, `capabilityValues`), `label`, `cells[]` in the order of `roles`. Each `AccessCell` has `access` (`RoleAccess`, `roleAccessValues`: `allowed`, `limited`, `none`) and `limit_label` (or null). A `none` cell may carry a limit line, such as the Organisation admin's "Organisation admins need a workspace role for this".

### Proposed (choices made here; each can change)

1. **PATCH `/v1/me` takes `If-Match` as well as `Idempotency-Key`.** J1 asks only for the key, but every PATCH in the contract takes `If-Match`, and a test enforces it. So GET `/v1/me` now sends an `ETag` for the profile. The options:
   - (a) both headers, as written;
   - (b) a POST `/v1/me/profile` with the key only.
   Recommendation: (a).
2. **Phones and approver duties sit on the list rows** (`Membership.devices`, `OrganisationUser.devices` and `.approver_duties`), so O13 opens with no extra read. The options:
   - (a) on the rows, as written;
   - (b) a read per row when O13 opens (`GET …/users/{userId}/deactivation-preview`).
   Recommendation: (a) while the field app is off, since `devices` is always `[]`. Move to (b) if the rows grow heavy in V1.
3. **The add-me-as-admin write answers the updated `OrganisationWorkspace` row**, so I1 replaces the row without a second read. The `/v1/me` refresh stays.
4. **Ending a membership takes no `If-Match`.** A stale view cannot do harm: adding the person again gives access back.
5. **J2's PUT has no `If-Match`.** The last save wins. These are the person's own settings, and the spec asks for none.
6. **I1's Plan column (V1) is left out.** I1-Q6 is still open, and rule 19 keeps out what is not built.
7. **The chat connection state for J2's V1 column is left out.** It waits for J15 (J2-Q5).
8. **The I1 list's sort is by name, and I2's by workspace then name; J3's people are by name and its invitations newest first.** These follow the specs' proposed orders.
9. **`getOrganisation` now also opens with `workspaces.read`**, so I1 can read the organisation's `kind` and `name` for its line and caption.

**Still open in the specs, not settled here:** J3-Q6a (whether ended or deactivated people still list in People). The contract allows both, since `state` includes `deactivated` and `memberships` may be empty. J2-Q4 (the bell still lists events turned off) is written as its recommendation, in the description only.

No breaking change. Additive only: new paths and schemas, and three new `WithheldAction.code` values. The web typecheck passes with them.

## Part B (W61): J6, J7, J8, J10, J20, J21

Written 27 Nov 2026, in Part A's patterns. Same import rules: `components["schemas"]["<Name>"]` and `<name>Values` from `@cellscribe/contracts`. Every path is under `/api` in the browser, labelled **inferred**, and tagged `settings` (the file reload is tagged `loads`).

### Shared to all six

- **Errors.** As Part A: 401, 403 (with `required_roles`), 404, 429 (with `Retry-After`), 5XX, and 422 `/problems/validation` with `errors[]`.
- **Writes.** Every POST takes `Idempotency-Key`. Every PATCH and PUT, and every write on a versioned resource (the logo's POST and DELETE, a grant's extend and end), takes `If-Match: "<version>"` and answers 412 `/problems/content-changed` and 428 `/problems/if-match-required`. Every GET of a versioned resource sends its `ETag`. `version` is an integer here (as Note, Reply and Organisation), not Part A's digit string.
- **Withheld actions.** Each read carries `allowed_actions` and `withheld_actions` (`WithheldAction`), on the resource or on its page, so a read-only field or a disabled button gets its reason and `required_roles` from the API (0009 · C13).
- **New problem responses**, in `responses-settings.yaml`: 409 `/problems/test-running`, 409 `/problems/sender-already-allowed` (pointer `/pattern`), 409 `/problems/support-grant-exists` (pointer `/grantee_id`), 409 `/problems/support-grant-ended`, 413 `/problems/file-too-large` and 415 `/problems/unsupported-file-type` for a logo (pointer `/logo`). The site list upload reuses E3's 413 and 415.
- **Two new path parameters** in `parameters.yaml`: `Source` (`sourceId`) and `SupportGrant` (`grantId`).

### J6 · Workspace settings

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/settings` | `getWorkspaceSettings` | — | 200 `WorkspaceSettings`, with an `ETag` | — |
| PATCH `/v1/workspaces/{ws}/settings` | `updateWorkspaceSettings` | `WorkspaceSettingsUpdate` (changed fields only, at least one), `If-Match`, `Idempotency-Key` | 200 `WorkspaceSettings`, with an `ETag` | 403 with `errors[0].pointer` naming the refused field (J6-Q7), 412, 422, 428 |
| GET `/v1/workspaces/{ws}/kpis/settings?limit=&cursor=` | `listKpiSettings` | — | 200 `KpiSettingPage` | 422 |
| PATCH `/v1/workspaces/{ws}/kpis/{slot}` | `updateKpiSetting` | `KpiSettingUpdate` (`target`, `alarm_at`, `better`, `agg`, `weight_slot`; at least one), `If-Match`, `Idempotency-Key` | 200 `KpiSetting`, with an `ETag` | 412, 422 (alarm on the better side, a percentage outside 0 to 100), 428 |

- `WorkspaceSettings`: `id`, `name`, `operator_name`, `region`, `time_zone`, `data_health_threshold` (0 to 100), `stale_after_hours` (24 to 72), `version`, `allowed_actions` (`edit_details`, `edit_time_zone`, `edit_limits`; `workspaceSettingsAllowed_actionsValues`), `withheld_actions` (`edit_time_zone` carries "Set by your organisation admin.").
- `KpiSettingPage`: `data[]`, `next_cursor`, `withheld_actions` (`edit` without `kpis.manage`). `KpiSetting`: `slot`, `code`, `name`, `unit`, `better`, `agg` (`KpiAggregation`, `kpiAggregationValues`), `weight_slot`, `has_counters`, `target`, `alarm_at` (null for no limit), `version`. J8 reads the same page for its formulas.

### J7 · Data sources

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/sources?limit=&cursor=` | `listSources` | — | 200 `SourcePage` | 422 |
| PATCH `/v1/workspaces/{ws}/sources/{sourceId}` | `updateSource` | `SourceUpdate` (`paused`, `usual_arrival`), `If-Match`, `Idempotency-Key` | 200 `Source`, with an `ETag` | 412, 422 (`/paused` on uploads), 428 |
| POST `/v1/workspaces/{ws}/sources/{sourceId}/test` | `testSource` | optional `SourceTestRequest` (no body: the saved map) | 202 `SourceTestAccepted` (`test`, `job`) | 409 `test-running`, 422 |
| GET `/v1/workspaces/{ws}/topology-imports?limit=1` | `listTopologyImports` | — | 200 `TopologyImportPage` (`data`, `next_cursor`, `totals`) | 422 |
| POST `/v1/workspaces/{ws}/topology-imports` | `importTopology` | multipart `TopologyImportUpload` (`file`) | 202 `TopologyImportAccepted` (`import`, `job`) | 413, 415, 422 |
| GET `/v1/workspaces/{ws}/topology-imports/{importId}/rejects?limit=&cursor=` | `listTopologyImportRejects` | — | 200 `TopologyRejectPage` | 422 |

- `SourcePage`: `data[]`, `next_cursor`, `stale` (`StaleMark` or null), `partial` (source kinds not checked, or null).
- `Source`: `id`, `kind` (`mailbox`, `upload`; `sourceKindValues`), `name`, `state` (`sourceStateValues`: `receiving`, `ready`, `waiting`, `late`, `paused`, `failing`, `disconnected`), `paused_at`, `paused_by` (`PersonRef` or null), `usual_arrival` (`HH:MM` or null), `last_file` (`SourceLastFile` or null), `last_test` (`SourceTest` or null), `mailbox` (F1's `Mailbox` or null), `version`, `allowed_actions` (`test`, `pause`, `resume`, `set_usual_arrival`; `sourceAllowed_actionsValues`), `withheld_actions`.
- `SourceLastFile`: `file_id`, `name`, `received_at`, `uploaded_by`, `load_id`, `state` (`checking`, `loaded`, `partial`, `failed`), `health_score`, `reason`.
- `SourceTest` (also J8's): `id`, `draft`, `state` (`sourceTestStateValues`: `running`, `passed`, `problems`, `failed`), `step` (`checking_file`, `checking_columns`, `reading_rows` or null), `started_at`, `finished_at`, `file_name`, `columns_found`, `columns_mapped`, `rows_read`, `rows_rejected`, `cells`, `days` (`{ first, last }` or null), `reason` (`{ code, text }` or null; codes `no_cell_column`, `no_date_column`, `no_kpi_column`, `file_unreadable`).
- `TopologyImport`: `id`, `file_name`, `size_bytes`, `state` (`checking`, `imported`, `failed`), `started_at`, `finished_at`, `imported_by`, `sites`, `cells`, `groups`, `rows_rejected`, `reason`. `TopologyTotals`: `sites`, `cells`, `groups`. `TopologyRejectedRow`: `row`, `column`, `reason { code, text }` with J7's four proposed codes.

### J8 · File formats and mapping

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/sources` (J7) | `listSources` | — | the tabs | — |
| GET `/v1/workspaces/{ws}/sources/{sourceId}/column-map` | `getColumnMap` | — | 200 `ColumnMap`, with an `ETag` | — |
| PATCH `/v1/workspaces/{ws}/sources/{sourceId}/column-map` | `saveColumnMap` | `ColumnMapUpdate` (`columns[]` of `ColumnAssignment`), `If-Match`, `Idempotency-Key` | 200 `ColumnMap`, the new version, with an `ETag` | 412, 422 (a pointer per row, such as `/columns/4/target`), 428 |
| POST `/v1/workspaces/{ws}/sources/{sourceId}/test` (J7) | `testSource` | `SourceTestRequest` with the draft `columns` | 202 `SourceTestAccepted` | 409 `test-running` (the status toast), 422 |
| GET `/v1/workspaces/{ws}/sources/{sourceId}/tests/{testId}` | `getSourceTest` | — | 200 `SourceTest`; read again on `job.progress` | — |
| GET `/v1/workspaces/{ws}/sources/{sourceId}/tests/{testId}/rejects?limit=&cursor=` | `listSourceTestRejects` | — | 200 `TestRejectPage` (E4's `RejectedRow`) | 422 |
| GET, PATCH `/kpis/settings`, `/kpis/{slot}` (J6) | `listKpiSettings`, `updateKpiSetting` | — | the formulas | — |
| POST `/v1/workspaces/{ws}/files/{fileId}/loads` | `loadFileAgain` | — | 202 `FileLoadAccepted` (`file_id`, `load_id`, `job`) | — |

- `ColumnMap`: `source_id`, `version`, `saved_at`, `saved_by`, `vendor_pack` (`{ code, label }` or null), `last_file` (`{ file_id, name, received_at, state }` or null for the Empty state), `columns[]` (`MappedColumn`), `allowed_actions` (`save`, `test`, `load_again`), `withheld_actions`.
- `MappedColumn`: `header`, `example`, `target` (`ColumnTarget` or null), `state` (`mappedColumnStateValues`: `mapped`, `not_mapped`, `ignored`, `not_in_file`), `mapped_in_version`. `ColumnTarget`: `kind` (`columnTargetKindValues`: `cell`, `date`, `kpi_value`, `kpi_numerator`, `kpi_denominator`, `ignored`) and `slot` (null for the non-KPI kinds).

### J10 · Email agent settings

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/agent-settings` | `getAgentSettings` | — | 200 `AgentSettings`, with an `ETag` | — |
| PATCH `/v1/workspaces/{ws}/agent-settings` | `updateAgentSettings` | `AgentSettingsUpdate` (`autonomy`, `confidence_floor_pct`, `kpi_report_list_id`, `release_rules[] { email_type, reviewer_first }`), `If-Match`, `Idempotency-Key` | 200 `AgentSettings` | 403 `mfa-required` (reviewer first off), 412, 422, 428 |
| GET `/v1/workspaces/{ws}/approvers` | `getApprovers` | — | 200 `Approvers`, with an `ETag` | — |
| PUT `/v1/workspaces/{ws}/approvers` | `replaceApprovers` | `ApproversUpdate` (`rows[] { subject_type, user_ids[] }`, `complaint_assignees[]`), `If-Match`, `Idempotency-Key` | 200 `Approvers` | 412, 422 (`/rows/{i}/user_ids/{j}`), 428 |
| GET `/v1/workspaces/{ws}/approvers/candidates?subject_type=` | `listApproverCandidates` | — | 200 `ApproverCandidates` (`data[]` of `{ user_id, name, role_label }`, not paged) | 422 |
| GET `/v1/workspaces/{ws}/sender-allowlist?limit=50&cursor=` | `listAllowedSenders` | — | 200 `SenderEntryPage` (`data`, `next_cursor`, `withheld_actions`) | 422 |
| POST `/v1/workspaces/{ws}/sender-allowlist` | `addAllowedSender` | `SenderEntryCreate` (`pattern`, `note`) | 201 `SenderEntry` | 409 `sender-already-allowed`, 422 |
| DELETE `/v1/workspaces/{ws}/sender-allowlist/{entryId}` | `removeAllowedSender` | — | 204 | 404 already removed |
| GET `/v1/workspaces/{ws}/file-rules` | `getFileRules` | — | 200 `FileRules`, with an `ETag` | — |
| PUT `/v1/workspaces/{ws}/file-rules` | `replaceFileRules` | `FileRulesUpdate` (`rules[] { media_type, allowed, max_bytes }`), `If-Match`, `Idempotency-Key` | 200 `FileRules` | 412, 422, 428 |

- `AgentSettings`: `autonomy` (`AgentAutonomy`), `confidence_floor_pct` (50 to 95, steps of 5), `release_rules[]` (`ReleaseRule`: `email_type`, `rule`, `reviewer_first`, `rule_label`, `editable`), `kpi_report_list` and `list_options[]` (`RecipientListOption` `{ id, name }`), `version`, `allowed_actions` (`edit`), `withheld_actions`.
- `Approvers`: `groups[]` (`ApproverGroup`: `subject_type`, `label`, `default_label`, `people[]` of `PersonRef`, `editable`; recipient list changes come as `editable: false`), `complaint_assignees[]` (`PersonRef`, in turn order), `version`, `allowed_actions`, `withheld_actions`.
- `SenderEntry`: `id`, `pattern`, `kind` (`address`, `domain`), `note`, `added_by`, `added_at`. F7's allow-sender adds to the same list.
- `FileRules`: `rules[]` (`FileRule`: `media_type` (`attachmentMediaTypeValues`), `label`, `extension`, `allowed`, `max_bytes` (`attachmentSizeValues`: 5, 10, 25 and 50 MB in bytes)), `archive_limits { max_depth, max_files, max_ratio }` (read only), `version`, `allowed_actions`, `withheld_actions`.

### J20 · Branding

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/branding` | `getBranding` | — | 200 `Branding`, with an `ETag` | — |
| PATCH `/v1/workspaces/{ws}/branding` | `updateBranding` | `BrandingUpdate` (`display_name`, 2 to 120), `If-Match`, `Idempotency-Key` | 200 `Branding` | 412, 422 (`/display_name`), 428 |
| POST `/v1/workspaces/{ws}/branding/logo` | `uploadBrandingLogo` | multipart `LogoUpload` (`logo`), `If-Match`, `Idempotency-Key` | 200 `Branding`, with the new `ETag` for the name's PATCH | 412, 413, 415, 422 (`/logo`: pixels or height), 428 |
| DELETE `/v1/workspaces/{ws}/branding/logo` | `removeBrandingLogo` | `If-Match` | 200 `Branding` with `logo: null` | 412, 428 |
| GET `/v1/workspaces/{ws}/branding/logo?version=` | `getBrandingLogo` | — | 200 `image/png` | — |

- `Branding`: `display_name`, `logo_url` (a same-origin path or null), `logo` (`BrandingLogo`: `file_name`, `media_type`, `width_px`, `height_px`, `size_bytes`, `uploaded_at`, `uploaded_by`; or null), `version`, `allowed_actions` (`edit`), `withheld_actions`.
- **P230 is closed here:** `logo_url` on J20 and G2's `ReportBranding.logo_url` both point at GET `/branding/logo?version={n}`. Only `ReportBranding.logo_url`'s description and example changed; its type did not.

### J21 · Service health and support

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/service-health` | `getServiceHealth` | — | 200 `ServiceHealth` | — |
| GET `/v1/workspaces/{ws}/support-staff` | `listSupportStaff` | — | 200 `SupportStaff` (`mode`, `people[]` of `SupportPerson`) | — |
| GET `/v1/workspaces/{ws}/support-grants?state=active\|past&limit=10&cursor=` | `listSupportGrants` | — | 200 `SupportGrantPage` (`data`, `next_cursor`, `withheld_actions`) | 422 |
| POST `/v1/workspaces/{ws}/support-grants` | `grantSupportAccess` | `SupportGrantCreate` (`grantee_id`, `reason` 10 to 500, `duration_hours`) | 201 `SupportGrant`, with an `ETag` | 403 `mfa-required` (older than 5 minutes), 409 `support-grant-exists`, 422 |
| POST `/v1/workspaces/{ws}/support-grants/{grantId}/extend` | `extendSupportGrant` | `SupportGrantExtend` (`duration_hours`), `If-Match` | 200 `SupportGrant` | 409 `support-grant-ended`, 412, 422 (`/duration_hours`), 428 |
| POST `/v1/workspaces/{ws}/support-grants/{grantId}/end` | `endSupportGrant` | `If-Match` | 200 `SupportGrant` (`state: ended`) | 409 `support-grant-ended`, 412, 428 |

- `ServiceHealth`: `generated_at`, `alerts[]` (`HealthAlert`), and five parts, each `HealthPartMeta` (`status` `ok` or `unavailable`, `checked_at`, `trace_id`) plus `value` (null when unavailable): `mailbox` (`Mailbox`), `reports` (`ReportArrival[]`), `queue` (F4's `JobsSummary`), `data_health` (`DataHealthTrend`: `threshold`, `latest_load_id`, `days[] { day, score, missing_reason }`), `ai_spend` (`AiSpend`: `day`, `spent`, `budget`, `currency`, `state` (`within`, `over`, `stopped`, `no_budget`), `held_jobs`, `resets_at`).
- `HealthAlert`: `kind` (`HealthAlertKind`, `healthAlertKindValues`: `mailbox_disconnected`, `report_late`, `data_health_low`, `ai_spend_over`, `ai_spend_stopped`, `parse_failed`, `jobs_waiting`), `severity` (`critical`, `warning`), `since`, `params` (each figure optional, by kind). O3's `ServiceAlertKind` is unchanged.
- `SupportGrant`: `id`, `grantee` (`SupportPerson`: `id`, `display_name`, `team_label`), `granted_by` and `revoked_by` (`PersonRef`), `reason`, `starts_at`, `ends_at`, `state` (`supportGrantStateValues`: `active`, `expired`, `ended`), `revoked_at`, `last_used_at`, `version`, `allowed_actions` (`extend`, `end`), `withheld_actions`. `GrantDuration` (`grantDurationValues`): 24, 72, 168.

### Proposed (choices made here; each can change)

1. **The KPI thresholds and formulas use a new read, GET `/kpis/settings`.** J6 and J8 name GET `/kpis`, which E2 and `lib/reference` already read with the plain `KpiPage`. The options:
   - (a) a separate read, as written;
   - (b) widen GET `/kpis` with the new fields, which changes E2's fixtures.
   Recommendation: (a).
2. **The map saves on its own path, PATCH `/sources/{sourceId}/column-map`, with the map's version.** DID names PATCH `/sources/{id}`. The options:
   - (a) its own path and version, as written (one map per source, versioned: J8-Q5);
   - (b) on the source's PATCH, sharing the source's version, so a pause would make a mapping draft stale.
   Recommendation: (a).
3. **Rejected rows are a page of their own** (`/tests/{testId}/rejects`, `/topology-imports/{importId}/rejects`), as E4's `/loads/{loadId}/rejects`. The specs embed `rejects` and `rejects_next_cursor` in the result. Recommendation: the separate page, so the contract's cursor rule holds.
4. **A versioned logo, GET `/branding/logo?version={n}`**, so a built report keeps its logo after a change or a removal (J20 §3, G2 §6). The options:
   - (a) `?version=` on the branding path, as written;
   - (b) a report-scoped path, `/reports/{reportId}/logo`.
   Recommendation: (a). Delivery must keep each master that a built report uses.
5. **The logo's POST answers 200 at once** (it scans and re-encodes inside the request), not 202, because J20 sends the name's PATCH with the version it returns. Recommendation: keep this. Move to a job if the scan is slow.
6. **`/problems/mfa-required` is a 403 type**, described on J21's grant (5 minutes) and J10's reviewer-first switch (10 minutes). The shared 403 response stays, and the web branches on `type`. The options:
   - (a) as written, with `problemFixtures.mfaRequired`;
   - (b) a response of its own with a `max_age_seconds` field.
   Recommendation: (a).
7. **`settings.changed` is not added to `LiveEventType`** (02b §3, 07 §8). No spec follows it yet: J6 §9 refreshes `/v1/me`, and J10 refetches on `reset` and focus. Adding it now would fail the web's event-fixture coverage test. Recommendation: add it with the first screen that follows it (J6-Q8).
8. **Left out under rule 19, or because it is V1:**
   - J21's diagnostic bundle (J21-Q7 is still the architect's), `not_metered`, and the `licence_expiring` and `device_silent` alerts;
   - `/v1/me.support_grants[]`, the support person's own view;
   - approver groups among J10's candidates (J10-Q3; the spec's rows hold only people);
   - `expected_daily` on `Source` (J7-Q10 is open; J12 in Part C may need it).
9. **Attachment sizes are decimal MB** (25 MB = 25,000,000 bytes), as J10 §6 says, while E3's 50 MB is 52,428,800 bytes. Recommendation: pick one convention for the whole contract. Binary matches P63's existing value.
10. **The site upload reuses E3's 413 and 415.** Their `limits.max_files` is E3's 10, though J7 sends one file. Recommendation: keep this. A J7 limits schema is only worth adding if the copy needs it.
11. **J6's fixture ID.** The examples use North region's contract ID `019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10`, not J6 §6's proposed `019a8b10-…`. The fixtures should do the same.
12. **Who reads what (inferred):**
    - support grants under `service_health.read`;
    - the support staff list and the approver candidates under their manage capabilities;
    - the logo under `branding.read` or `reports.read`, so G2 can show it.

**Still open in the specs, not settled here:**
- J21-Q9: `parse_failed`'s banner copy. The alert carries `file_name` and `load_id`.
- J7-Q10: where "expected every day" is set.
- J6-Q9: what a target and an alarm level do in the analysis.
- J10-Q4a: the contract carries the daily reply's list as `kpi_report_list`, per 02b §3's "a release rule holds the daily reply's list".

**Tests.** `test/conventions.test.ts` adds the new writes to its audit list and the new bodies to its bounded-text list. `test/generated.test.ts` gives its regenerate check 30 s, since generation now takes about 7 s while the builders run. Contract tests: 123 of 123 pass, the contract typecheck passes, and the generated file matches `--check`.

No breaking change. Additive only: 25 new paths and their schemas, one tag, two parameters and six problem responses. The one existing schema touched is `ReportBranding.logo_url`, its description and example only. The web typecheck shows three errors, all in the I2 builder's unfinished `workspace-access-page.tsx`, none from the contract. No existing fixture or mock stops matching.

## Part C (W68): J11, J12, J13, J14

Written 27 Nov 2026, in the patterns of Parts A and B. Same import rules: `components["schemas"]["<Name>"]` and `<name>Values` from `@cellscribe/contracts`. Every path is under `/api` in the browser and labelled **inferred**, except the source's `GET /audit` and `POST /audit/verify`. J11 and J12 are tagged `reports`, J13 `settings`, J14 `audit`.

### Shared to all four

- **Errors.** As Parts A and B: 401, 403 (with `required_roles`), 404, 429 (with `Retry-After`), 5XX, and 422 `/problems/validation` with `errors[]`.
- **Writes.** Every POST takes `Idempotency-Key`. Every PATCH, and every pause, resume and retire, takes `If-Match: "<version>"` and answers 412 and 428. `version` is an integer. Each write names its audit event (07 §9; the names inferred).
- **Withheld actions.** Each row carries `allowed_actions` and `withheld_actions`; each page carries `withheld_actions` for its create or add. One new code: `change_waiting` (J11's Edit while a change waits).
- **New problem responses.** In the new `responses-delivery.yaml`: 409 `/problems/list-name-taken` (pointer `/name`), 409 `ListChangeConflict` with two types, `/problems/list-change-waiting` and `/problems/list-name-taken` (pointer `/rename`), and 409 `/problems/alert-rule-exists`. In `responses-settings.yaml`: 409 `/problems/action-title-taken` (pointer `/title`), 409 `/problems/check-running`, and 422 `/problems/export-too-large` with J14's copy.
- **New parameters** in `parameters.yaml`: the path parameters `RecipientList` (`listId`), `RecipientListChange` (`changeId`), `Schedule` (`scheduleId`), `AlertRule` (`ruleId`), `LibraryAction` (`actionId`) and `AuditSeq` (`seq`, an integer); and the audit filters `AuditActor`, `AuditKind`, `AuditSince` and `AuditUntil`.

### J11 · Recipient lists

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/recipient-lists?limit=50&cursor=` (extended) | `listRecipientLists` | — | 200 `RecipientListPage`: lists with a change waiting for the caller first, then by name | 422 |
| POST `/v1/workspaces/{ws}/recipient-lists` | `createRecipientList` | `RecipientListCreate` (`name` 2 to 80, `audience`, `members[]` 1 to 200 of `RecipientListMemberInput`) | 201 `RecipientListDetail`, empty, `waiting_for_approval`, with its first change in `change`; with an `ETag` | 409 `list-name-taken`, 422 (`external` before V1; an outside address) |
| GET `/v1/workspaces/{ws}/recipient-lists/{listId}` | `getRecipientList` | — | 200 `RecipientListDetail`, with an `ETag` | — |
| GET `/v1/workspaces/{ws}/recipient-lists/{listId}/members?limit=50&cursor=` | `listRecipientListMembers` | — | 200 `RecipientListMemberPage` | 422 |
| POST `/v1/workspaces/{ws}/recipient-lists/{listId}/changes` | `proposeRecipientListChange` | `RecipientListChangeCreate` (`rename`, `adds[]`, `removes[]`, each at most 200), `If-Match` | 201 `RecipientListChange` | 409 `ListChangeConflict`, 412, 422 (`/adds/{i}/address`, `/removes`), 428 |
| GET `/v1/workspaces/{ws}/recipient-list-changes/{changeId}` | `getRecipientListChange` | — | 200 `RecipientListChange`, in any state | — |
| POST `/v1/workspaces/{ws}/recipient-list-changes/{changeId}/withdraw` | `withdrawRecipientListChange` | — | 200 `RecipientListChange` (`state: withdrawn`) | 409 `approval-already-decided` |
| POST `/v1/workspaces/{ws}/approvals/{approvalId}/decision` (existing) | `decideApproval` | `ApprovalDecision` with the change's `content_hash`; O7's reasons `address_wrong`, `should_not_get_it`, `someone_missing` | 200 `Approval` | 409, 412 |

- `RecipientList` keeps `id`, `name`, `audience` (J11's `kind`) and `status`, and gains `member_count`, `used_by[]` (`RecipientListUse`: `kind` `schedule`, `alert_rule` or `daily_reply`; `id`, null for the daily reply; `label`), `pending_change` (`RecipientListPendingChange`: `id`, `approval_id`, `proposed_by`, `requested_at`, `allowed_actions`; or null), `last_change` (`RecipientListLastChange`: `applied_at`, `proposed_by`, `approved_by`; or null), `version`, `allowed_actions` (`edit`) and `withheld_actions`. The page gains `total` and `withheld_actions` (`create`).
- `RecipientListDetail`: the row's fields, all required, with `change`, the waiting `RecipientListChange` in full, or null.
- `RecipientListChange`: `id`, `list_id`, `list_name`, `state` (`RecipientListChangeState`, `recipientListChangeStateValues`: `pending`, `applied`, `rejected`, `expired`, `withdrawn`), `base_version`, `rename` (`{ from, to }` or null), `adds[]`, `removes[]`, `proposed_by`, `requested_at`, `closed_at`, `content_hash`, `approval` (`RecipientListChangeApproval`: `id`, `status`, `decided_by`, `decided_at`, `reason_label`, `approver_count`), `allowed_actions` (`approve`, `reject`, `withdraw`) and `withheld_actions` (the author's `author_cannot_approve`).
- `RecipientListMember`: `address`, `name` (or null), `added_at`, `opted_out` (P125).
- Live updates: `approval.requested` and `approval.decided`, which exist.

### J12 · Schedules and alert rules

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/schedules?limit=&cursor=` | `listSchedules` | — | 200 `SchedulePage` (`data`, `next_cursor`, `total`, `withheld_actions`): active ones by next send, then paused | 422 |
| POST `/v1/workspaces/{ws}/schedules` | `createSchedule` | `ScheduleCreate` (`name`, `cadence`, `weekday`, `month_day`, `at_local`, `group_ids` or null, `kpi_slots` or null, `recipient_list_id`, `formats`, `pdf_theme`, `wait_source_ids`, `wait_minutes` 0 to 360) | 201 `Schedule`, with an `ETag` | 422 (an external or unapproved list, a missing group, KPI or source) |
| PATCH `/v1/workspaces/{ws}/schedules/{scheduleId}` | `updateSchedule` | `ScheduleUpdate` (changed fields, at least one), `If-Match` | 200 `Schedule` | 412, 422, 428 |
| POST `/v1/workspaces/{ws}/schedules/{scheduleId}/pause` | `pauseSchedule` | `If-Match` | 200 `Schedule` (`next_due_at` null); twice changes nothing | 412, 428 |
| POST `/v1/workspaces/{ws}/schedules/{scheduleId}/resume` | `resumeSchedule` | `If-Match` | 200 `Schedule`, with its next send; also the toast's Undo | 412, 428 |
| GET `/v1/workspaces/{ws}/alert-rules?limit=&cursor=` | `listAlertRules` | — | 200 `AlertRulePage` (`data`, `next_cursor`, `total`, `withheld_actions`) | 422 |
| POST `/v1/workspaces/{ws}/alert-rules` | `createAlertRule` | `AlertRuleCreate` (`group_id`, `slot`, `operator`, `threshold`, `recipient_list_id`) | 201 `AlertRule`, with an `ETag` | 409 `alert-rule-exists`, 422 (`/threshold`) |
| PATCH `/v1/workspaces/{ws}/alert-rules/{ruleId}` | `updateAlertRule` | `AlertRuleUpdate`, `If-Match` | 200 `AlertRule` | 409, 412, 422, 428 |
| POST `/v1/workspaces/{ws}/alert-rules/{ruleId}/pause`, `/resume` | `pauseAlertRule`, `resumeAlertRule` | `If-Match` | 200 `AlertRule` | 412, 428 |
| GET `/groups`, `/kpis`, `/recipient-lists?purpose=reports`, `/sources` (existing) | — | — | the form's choices | — |

- `Schedule`: `id`, `name`, `cadence` (`ScheduleCadence`, `scheduleCadenceValues`: `daily`, `weekly`, `monthly`; no "Weekdays only", P81), `at_local`, `weekday` (1 for Monday to 7 for Sunday, as O10's), `month_day` (1 to 28), `scope` (`ScheduleScope`: `groups` and `kpis`, each `"all"` or the chosen `{ id, name }` or `{ slot, name }`), `recipient_list` (J10's `RecipientListOption`), `formats` (`ReportFormat[]`, `reportFormatValues`), `pdf_theme` (`PdfTheme`, `pdfThemeValues`), `wait_sources[]` (`ScheduleSource`), `wait_minutes`, `next_due_at`, `paused_at`, `paused_by`, `last_report` (`{ id, sent_at }` or null), `version`, `allowed_actions` (`edit`, `pause`, `resume`), `withheld_actions`.
- `AlertRule`: `id`, `group` (`{ id, name }`), `kpi` (`AlertRuleKpi`: `slot`, `name`, `unit`), `operator` (O3's `AlertDirection`: `below`, `above`), `threshold` (in the KPI's unit), `recipient_list`, `last_fired_at`, `paused_at`, `paused_by`, `version`, `allowed_actions`, `withheld_actions`.
- **The reuse asked for.** `ReportCreated.schedule` now points at the named `ScheduleRef` (`id`, `next_due_at`), the same type as before; `Schedule.id` is that ID.
- Live updates: `report.sent`, which exists, moves "Last sent".

### J13 · Action library

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/causes` (existing) | `listCauses` | — | 200 `CauseFamilyPage`; now also open with `library_actions.read` | — |
| GET `/v1/workspaces/{ws}/library-actions?retired=true` | `listLibraryActions` | — | 200 `LibraryActionList` (`data` up to 500, `truncated`, `withheld_actions`), not paged | 422 |
| POST `/v1/workspaces/{ws}/library-actions` | `addLibraryAction` | `LibraryActionCreate` (`cause_code`, `title` 3 to 120, `owner` 2 to 80, `reference` up to 80 or null, `hints[]` up to 5) | 201 `LibraryAction`, with an `ETag` | 409 `action-title-taken`, 422 |
| PATCH `/v1/workspaces/{ws}/library-actions/{actionId}` | `updateLibraryAction` | `LibraryActionUpdate` (changed fields), `If-Match` | 200 `LibraryAction`, its new version | 404 (retired), 409, 412, 422, 428 |
| POST `/v1/workspaces/{ws}/library-actions/{actionId}/retire` | `retireLibraryAction` | `If-Match` | 200 `LibraryAction` with `retired_at` | 404 (already retired), 412, 428 |

- `LibraryAction`: `id`, `cause_code`, `title`, `owner`, `reference`, `hints[]` (`LibraryActionHint`: `parameter` (`ActionHintParameter`, `actionHintParameterValues`: `tilt`, `power`, `handover_offset`, `load_balancing`, `carrier_aggregation`), `text` up to 200), `written_by`, `created_at`, `updated_by`, `updated_at`, `retired_at`, `retired_by`, `version`, `allowed_actions` (`edit`, `retire`), `withheld_actions`.
- `CauseFamilyPage` names a family's and a cause's words `name`, where J13 §6 says `label`.

### J14 · Audit log

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/audit?actor=&kind=&since=&until=&limit=50&cursor=` (extended) | `listAuditEntries` | — | 200 `AuditEntryPage`, newest first | 422 (a filter it does not know) |
| GET `/v1/workspaces/{ws}/audit/{seq}` | `getAuditEvent` | — | 200 `AuditEventDetail` | 404 ("No event {seq}") |
| GET `/v1/workspaces/{ws}/audit/chain` | `getAuditChain` | — | 200 `AuditChain` | — |
| POST `/v1/workspaces/{ws}/audit/verify` | `verifyAuditChain` | — | 202 `AuditCheckAccepted` (`job`) | 409 `check-running`, 429 (10 minutes, `Retry-After`) |
| GET `/v1/workspaces/{ws}/audit/export?actor=&kind=&since=&until=` | `exportAuditEvents` | — | 200 `text/csv`, J14's ten columns, formula cells guarded, up to 10,000 rows | 422 `export-too-large` |

- `actor` takes `agent`, `agent:{runId}` (both hold, 02b §3), `people`, `support`, `system` or a user ID. `kind` is `AuditKind` (`auditKindValues`: `input_file`, `step`, `rules_and_models`, `prompt_and_output`, `approval`, `admin`, `support`; P83). `since` and `until` are days in the workspace's zone.
- `AuditEntry` keeps `id`, `at` and `label`, and gains `seq`, `actor` (`AuditActor`: `kind` `person`, `agent`, `system` or `support`; `id`, the user's or the run's, null for `system`; `label`; `team_label`), `kind` and `target` (`AuditTarget`: `label`, `nav` as `NotificationTarget` or null; or null). The page gains `actor_label`, for the "Only {label}" chip.
- `AuditEventDetail`: `seq`, `at`, `actor`, `label`, `kind`, `target`, `detail_rows[]` (`{ label, value, format }`), `versions` (`rules`, `model`, `prompt`, `tool_schemas`; or null), `hashes` (`input_file`, `email`, `prompt`, `output`, each 64 hex characters or null; or null), `text` (`prompt`, `output`, `kept_until`, `removed_at`, `retention_days`; null for anything but a model call), `prev_hash`, `hash`, `org_ref`.
- `AuditChain`: `first_seq`, `last_seq`, `retention_years`, `prompt_retention_days`, `archived_years[]`, `last_check` (`AuditChainCheck`: `at`, `by` (null for the nightly check), `result` `unbroken` or `broken`, `events_checked`, `broken_at_seq`; or null), `check_running`, `last_failure` (`{ at, trace_id }` or null), `allowed_actions` (`verify`), `withheld_actions`.
- The check's `job.progress` names `audit_chain` and the workspace's ID; the web then reads `/audit/chain`.

### Proposed (choices made here; each can change)

1. **The new row fields of J11 and J14 are optional in the contract**, though the server sends them on every row: `RecipientList`'s and `RecipientListPage`'s new fields, and `AuditEntry`'s and `AuditEntryPage`'s. Making them required now would break O10's `recipient-lists.fixtures.ts` and `choices-schema.ts`, and F3's `run-audit.ts` and `run-audit-schema.ts`, whose Zod answers would no longer match the type. The options:
   - (a) optional, as written;
   - (b) required, with those four files updated in the same small batch: a breaking change for the web's mocks, so the user's decision.
   Recommendation: (a) now, and (b) once J11 and J14 are built.
2. **A list's members are a page of their own** (`/members`), and the waiting change comes in full inside the list's read (`change`), as Part B's Proposed 3. J11 §6 puts `members` inside the list's read. Recommendation: keep this, so the cursor rule holds.
3. **J11's `kind` stays `audience`**, as O10 named it in batch 3.5. Recommendation: keep `audience`; the J11 builder reads it as the kind.
4. **Withdrawing takes no `If-Match`** (a proposed change is fixed, and its `content_hash` guards it), and a closed change answers E7's 409 `approval-already-decided`. Its approval closes as `expired`, since `ApprovalState` has no `withdrawn`. The options:
   - (a) as written;
   - (b) add `withdrawn` to `ApprovalState`, which E7's stores and fixtures read.
   Recommendation: (a).
5. **`allowed_actions` for approve, reject and withdraw sit on the change**, not inside its `approval` as J11 §6 draws it, so the drawer reads one place. Recommendation: keep this.
6. **`closed_at` on the change and `last_failure` on the chain are inferred.** The Rejected, Expired and Withdrawn lines need a time, and J14's Check failed state needs a reference after a reload, since live events carry no content.
7. **Caps on what a person sends:** at most 200 members on a new list, and 200 adds and 200 removes in a change; at most 20 sources waited for. Recommendation: keep them; no spec names a number.
8. **J12's wait sources.** The form offers every source of GET `/sources`; `Source` gains no `expected_daily` yet (J7-Q10 is open; Part B's Proposed 8). The options:
   - (a) as written;
   - (b) add `expected_daily` to `Source` now, so J12 offers only daily sources.
   Recommendation: (a) until J7-Q10 is settled.
9. **No GET for one schedule or rule** (rule 19): the drawer opens from the row, and a PATCH on one that is gone answers 404, "That schedule no longer exists."
10. **An alert rule's `threshold` has no `multipleOf`**, since 0.01 is not exact in binary; the API checks two decimals and answers 422 on `/threshold`. One rule per group, KPI and condition stays J12's proposal.
11. **J13's family filter stays in the web.** The library is read whole (0010 · J13-Q5), so `?family=` only narrows what the store holds; the API takes `retired=true` (the web's `?retired=1`). Editing or retiring a retired action answers 404, since retiring is final (P82). The options for the retired case: (a) 404, as written; (b) 409 with its own type. Recommendation: (a).
12. **J14's `seq` is an integer**, not the decimal string of `JobRef`, since a workspace's chain stays far below 2^53. "Show only" sends `agent:{actor.id}` for an agent and `actor.id` otherwise; the nightly check has `by: null`, shown as CellScribe.
13. **`recipient_list.changed` and `schedule.changed` are not added to `LiveEventType`** (02b §3; 07 §8). Adding them now would fail the web's event-fixture coverage test, as in Part B. J11 follows `approval.requested` and `approval.decided`, and J12 `report.sent`, `reset` and focus. Recommendation: add each with the first store that follows it, with its fixture (J11-Q6, J12-Q6).
14. **The root no longer lists responses and parameters**, as it no longer lists schemas: with 20 more paths it passed the 200-line limit. The bundler names each from its file. The generated components are the same by name and by body; only their order changed.
15. **Fixture IDs.**
    - The schedule examples wait for J7's "Watched mailbox" (`019a6f31-…`), not J12 §6's "Daily OSS file", so J7 and J12 agree.
    - J10's examples give the Optimisation team `019a6f40-5e6f-…`, where O10 and J11 use `019a6f50-1a2b-…`. Recommendation: O10's ID everywhere.
16. **Who reads what (inferred):** members' addresses under `recipient_lists.read` (0010 · J11-Q5); the cause list under `issues.read` or `library_actions.read`; the export under `audit.read` only (P68).

**Still open in the specs, not settled here:**
- J11-Q6: J11 as an opener in 06b's O7 row (overlays group); O7's three list-change reasons already exist.
- J12-Q4a: whether weekly and monthly schedules use the same wait; the contract allows any wait on any schedule.
- J13-Q7: the real cause list (backlog B14); J13-Q8: D4's `?family=` link.
- J14-Q8: the organisation's chain (backlog B28); J14-Q9: downloading an archived year.

**Tests.** `test/conventions.test.ts` adds the 16 new writes to its audit list and the three new bodies to its bounded-text list. Contract tests: 123 of 123 pass, the contract typecheck passes, and the generated file matches `--check`. The web typecheck passes with no errors. The web's realtime, reports and email-agent service tests pass (129); one suite fails only when run from outside `apps/web`, since it reads `messages/en/reject.json` from the working folder.

No breaking change. Additive only: 20 new paths with 23 operations, one new operation on an existing path, their schemas, ten parameters, six problem responses and one `WithheldAction.code`. Existing schemas touched: `RecipientList`, `RecipientListPage`, `AuditEntry` and `AuditEntryPage` gain optional fields; `ReportCreated.schedule` points at `ScheduleRef`, the same type; `GET /audit`'s `actor` accepts more values and gains three filters; descriptions only on GET `/causes` and three tags. No existing fixture or mock stops matching.

## Security fixes (W73)

Written 27 Nov 2026, for S1 to S5 of `security-review.md`, as the lead decided. Everything is in `packages/contracts/openapi/` and generated into `generated/schema.ts`.

### What changed

| Finding | Change | Operations |
| --- | --- | --- |
| S2 | New 403 response `MfaRequired` in `responses.yaml`, with the new schema `MfaRequiredProblem` (`schemas/mfa-required-problem.yaml`): `Problem` plus `type` (`mfaRequiredProblemTypeValues`: `/problems/mfa-required`, `/problems/forbidden`) and the extension member `max_age_minutes` (`mfaRequiredProblemMax_age_minutesValues`: 5, 10; in minutes, always sent on `mfa-required`). Three examples: 10 minutes, 5 minutes, and the plain forbidden with `required_roles`. The "proposed type" wording is gone. | `grantSupportAccess` (5), `updateAgentSettings` (10, turning reviewer first off) |
| S1 | `MfaRequired` with a 10-minute window, each description naming ADR 0010's rule. | `addMembership`, `changeMembershipRole`, `endMembership`, `assignWorkspaceAdmin` |
| S3 | `MfaRequired` with a 5-minute window, as for a grant, so a stale session cannot renew access. | `extendSupportGrant` |
| S4 | `logo_url` holds only `^/v1/workspaces/[^/]+/branding/logo(\?version=[0-9]+)?$` on `Branding` and `ReportBranding`, in place of `^/`. The type stays `string \| null`; every contract example matches. | `getBranding`, `updateBranding`, `uploadBrandingLogo`, `removeBrandingLogo`, `getReport` |
| S5 | New 409 `DeactivateRefused` in `responses-access.yaml`, in place of `AlreadyDeactivated`: `/problems/already-deactivated`, `/problems/own-account` and `/problems/organisation-admin`, the last two with the rows' withheld reasons as `detail`. | `deactivateUser` |

- **One response per status.** An operation names one 403 and one 409, so `MfaRequired` also carries the shared forbidden case, and `DeactivateRefused` carries all three refusals, as `InvitationRefused` and `ListChangeConflict` do. The web branches on `type`.
- **Not touched.** `endSupportGrant` keeps the plain `Forbidden`: ending access lowers it, and ADR 0010 lists no check for it. The GETs on the same paths keep `Forbidden`.

### Tests

- `test/conventions.test.ts`: the shared-403 rule accepts `Forbidden` or `MfaRequired`, and a new rule lists the seven path files that answer `MfaRequired`, each stating `max_age_minutes`.
- `test/security-shapes.test.ts` (new): the 403 bodies with their windows, a type-level map of the seven operations that answer `MfaRequired` and four that don't, both logo patterns against eight off-site or malformed values, and the three deactivate types.
- Contract tests: 128 of 128 pass. The contract typecheck passes, the generated file matches `--check`, and the rule checks pass on the 15 changed files. The web typecheck passes with no errors (a first run showed one in W74's unfinished `use-membership-writes.ts`, gone on the second).

### Mocks and fixtures that no longer match (W74's side)

- `apps/web/src/features/admin/mocks/branding.fixtures.ts:11`: `BRANDING_LOGO_URL` is a `data:image/svg+xml,…` URL. It already failed `^/`, and fails the new pattern.
- `apps/web/src/features/admin/mocks/branding-mock-state.ts:103-108`: `urlOf` answers a `blob:` URL (or the `data:` one) as `logo_url` after an upload.
- `apps/web/src/features/reports/mocks/report-preview.fixtures.ts:24`: `LOGO`, a `data:` URL, used as `ReportBranding.logo_url` at line 129.
- `apps/web/src/features/admin/schemas/branding-schema.ts:37` and `apps/web/src/features/reports/schemas/report-schema.ts:110`: the Zod checks accept what the contract now refuses.
- The two `mfaRequired` fixtures (`support-grants-problems.fixtures.ts`, `agent-settings-problems.ts`) carry no window. That is allowed while `AppError` holds no extension members, but the I1, I2 and extend mocks need the same answer for the new operations.

No breaking change on the wire. Narrowing: the 403 on the seven writes allows two types where any was allowed, and `logo_url` allows one path where any `/` path was. The API never sent another value, and the only mocks that do are the ones listed. Renamed in the generated types: `components["responses"]["AlreadyDeactivated"]` is now `DeactivateRefused`, with the same body type; no code imports it.
