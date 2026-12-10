# Batch 3.8 · the contract

## Part A (W81): D2, O15, O16, D3, D5, D6, D8, J9

Written 28 Nov 2026, in the patterns of batch 3.6 (`reviews/3.6/contract.md`). Everything below is in `packages/contracts/openapi/` and generated into `packages/contracts/generated/schema.ts`. Import types as `components["schemas"]["<Name>"]` and request types as `operations["<operationId>"]` from `@cellscribe/contracts`, and enum arrays (`<name>Values`) from the same entry for `z.enum(...)`. Every path is under `/api` in the browser.

### Shared to all eight

- **Errors.** Every path answers 401 `/problems/unauthenticated`, 403 `/problems/forbidden` (with `required_roles`), 404 `/problems/not-found` (also for a flag that is off and an ID of another workspace), 429 `/problems/rate-limited` (with `Retry-After`, in seconds) and 5XX `/problems/unavailable`, all `Problem`. Every list answers 422 `/problems/validation` with `errors[]` for a malformed parameter.
- **Writes.** Two PATCHes and one POST, each with `Idempotency-Key`. Both PATCHes take `If-Match: "<version>"` and answer 412 `/problems/content-changed` and 428 `/problems/if-match-required`. `version` is an integer. Each write names its audit event.
- **Withheld actions.** Rows or pages carry `allowed_actions` and `withheld_actions` (`WithheldAction`), so a disabled action shows "Needs the {roles} role." from `required_roles`. No new `WithheldAction.code`.
- **Flags.** D2, O15, O16, D3, D5, D6 and D8 read paths behind `web_workspace`; J9's `GET /cells` and `PATCH /cells/{cellId}` sit behind `sites_and_cells`. With the flag off the path answers 404.
- **Shared filters** (`parameters-network.yaml`, O15): `group` (one UUID), `band` (strings), `severity` (`Severity`), `kpi` (one code), `cause` (codes). Lists go **comma-separated** in one parameter, `band=n78,n41` (`style: form, explode: false`), so the http service must join them itself or set a `paramsSerializer`; the API does not read Axios's default `band[]=n78&band[]=n41`. A value that matches nothing the workspace holds is left out and named in the page's `ignored_filters` (`IgnoredFilter`, `ignoredFilterValues`: `group`, `band`, `severity`, `kpi`, `cause`, `signature`).
- **New path parameters:** `Cell` (`cellId`, an integer, 4182 for NR_0412_2) and `Episode` (`episodeId`, a UUID).
- **New shared schemas.** In `schemas/cause-brief.yaml`: `CauseBrief` (`code`, `family`, `name`, `confidence_pct`, `confidence_word`; a cause line with no feedback actions), `CauseState` (`causeStateValues`: `named`, `not_enough_data`, `none`), `ImpactUnit` (`impactUnitValues`: `failed`, `users`, `drops`), `GroupRef` (`id`, `name`, `kind`). In `schemas/cell-state.yaml`: `CellState` (`cellStateValues`: `critical`, `major`, `minor`, `normal`, `no_data`), `Rat` (`ratValues`: `NR`, `LTE`, `UMTS`, `GSM`), `DataGrain` (`dataGrainValues`: `hourly`, `daily`), `HeatmapGap` (`heatmapGapValues`), `CellSite` (`id`, `code`, `lat`, `lon`, coordinates nullable).
- **Missing values** are `null` with `missing_reason` (the existing `MissingReason`: `code`, `text`), never 0.
- **Live updates.** No event type is added. The stores follow the existing `issue.created`, `job.progress` (resource `run`: a daily run moved on) and `reset`. D2's triage event is left out: adding it to `LiveEventType` would fail the web's event-fixture coverage test (Proposed 13).

### D2 · Worklist

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/worklist?day=&sort=&q=&signature=&group=&band=&severity=&kpi=&cause=&limit=25&cursor=` | `listWorklist` | — | 200 `WorklistPage` | 422 |
| POST `/v1/workspaces/{ws}/issues/triage` | `triageIssues` | `IssueTriageBatch` (`items[] { issue_id, version }` up to 100, `episode_ids[]` up to 25, `change: IssueTriageUpdate`), `Idempotency-Key` | 200 `IssueTriageResults`, also on a partial failure | 422 (nothing selected; a bad `change`) |
| PATCH `/v1/workspaces/{ws}/issues/{issueId}` | `updateIssueTriage` | `IssueTriageUpdate`, `If-Match` (`triage.version`), `Idempotency-Key` | 200 `IssueTriage`, with an `ETag` | 409 `/problems/issue-superseded`, 412, 422 (`/assignee_id`, `/dismiss_reason`), 428 |
| GET `/v1/workspaces/{ws}/assignees` | `listAssignees` | — | 200 `AssigneeList` (`data[]` of `PersonRef` `{ id, name }`, up to 200, `truncated`; not paged) | — (needs `issues.triage`) |
| GET `/v1/workspaces/{ws}/fault-signatures` (existing) | `listFaultSignatures` | — | not needed: the page echoes `signature` | — |

- `sort` (`operations["listWorklist"]["parameters"]["query"]["sort"]`): `-impact` (default), `impact`, `-deviation`, `deviation`, `cell`, `-cell`, `kpi`, `-kpi`, `cause`, `-cause`, `-severity`, `severity`, `state`, `-state`. Figures start descending, text ascending, as D2 §7.
- `WorklistPage`: `data[]` (a union of `WorklistIssueRow` and `WorklistEpisodeRow`; narrow on `kind`, `worklistIssueRowKindValues`, `worklistEpisodeRowKindValues`), `next_cursor`, `prev_cursor`, `total` (an episode counts once; "Page {n} of {m}" is `ceil(total / 25)`), `day`, `analysed_days[]` (newest first, up to 28: the day menu, Previous day and Next day), `run_id` (null: "No analysis for {day}"), `cells_checked` (the quiet day's 956), `report_id` (null hides "Open the report"), `group` (`GroupRef` or null, the chip), `signature` (`{ id, family, name }` or null, the chip "Signature: Transport · X2 degradation"), `ignored_filters`, `partial` (`PartialMark`), `stale` (`StaleMark`), `checked_at`.
- `WorklistIssueRow`: `kind: issue`, `id`, `rank`, `cell` (`IssueCell`: `id`, `name`, `site`, `sector`, `band`), `kpi` (`KpiRef`), `value`, `normal`, `missing_reason`, `coverage` (`{ hours, of }` or null, "21 of 24 h"), `trend` (`Spark`), `likely_cause` (`LikelyCause`, with O8's `allowed_actions`, or null), `cause_state`, `impact_count`, `impact_unit`, `severity`, `triage` (`IssueTriage`).
- `WorklistEpisodeRow`: `kind: episode`, `id` (D3's `episodeId`), `rank`, `name`, `cell_count`, `days`, `kpi`, `value`, `normal`, `missing_reason`, `trend`, `cause` (`CauseBrief` or null), `cause_state`, `impact_count`, `impact_unit`, `severity`, `triage` (`EpisodeTriage`: `state`, `assignee`, `allowed_actions`, `withheld_actions`; no version).
- `IssueTriage`: `issue_id`, `state` (`IssueTriageState`, `issueTriageStateValues`: `new`, `assigned`, `watching`, `dismissed`), `assignee` (`PersonRef` or null; "you" when its `id` is `/v1/me`'s), `dismiss_reason` (`DismissReason`, `dismissReasonValues`: `known_outage`, `planned_work`, `data_error`; or null), `version`, `allowed_actions` (`issueTriageAllowed_actionsValues`: `assign`, `watch`, `unwatch`, `dismiss`), `withheld_actions` (`missing_capability`, or `superseded` "A newer analysis replaced this issue.").
- `IssueTriageUpdate` (all three required): `state`, `assignee_id` (set only with `assigned`), `dismiss_reason` (set only with `dismissed`). Undo sends the row's earlier `state`, `assignee.id` and `dismiss_reason`. "Unassign" and "Stop watching" send `new`.
- `IssueTriageResults`: `done`, `failed`, `results[]` (`IssueTriageResult`: `issue_id`, `episode_id` (the episode it was reached through, or null), `outcome` (`done`, `failed`), `triage` (the new `IssueTriage`, to put on the row) or null, `problem` (`Problem`: `content-changed`, `issue-superseded`, `forbidden`, `not-found`) or null). Toasts read `done` and `failed`; the failed rows stay selected.
- Example: `examples/worklist-17nov.yaml` (the 214-cell episode, rank 1, and NR_0412_2 assigned to Muhammad Aziz, rank 2).

### O15 · Filters

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/groups` (existing) | `listGroups` | — | 200 `GroupPage` (`Group`: `id`, `kind`, `name`, `cell_count`) | 422 |
| GET `/v1/workspaces/{ws}/bands` | `listBands` | — | 200 `BandList` (`data[]` of strings, up to 100; not paged) | — |
| GET `/v1/workspaces/{ws}/kpis` (existing) | `listKpis` | — | 200 `KpiPage` (`KpiDefinition`: `slot`, `code`, `name`, `unit`, `better`) | 422 |
| GET `/v1/workspaces/{ws}/causes` (existing) | `listCauses` | — | 200 `CauseFamilyPage`: a family's and a cause's words are `name` (O15 §6 says `label`) | — |

- The filtered reads are the openers': D2's `listWorklist`, D6's `getNetworkHeatmap` and `listNetworkSites`. The period sets D6's `days` (7, 14 or 28).
- The four lists belong in `lib/reference`, the one read-only reader (0010 · O15-Q5). `listBands` needs `issues.read` or `cells.read`.

### O16 · Issue preview

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/issues/{issueId}` (existing, extended) | `getIssue` | — | 200 `Issue` | — |
| PATCH `/v1/workspaces/{ws}/issues/{issueId}` (D2's) | `updateIssueTriage` | `IssueTriageUpdate`, `If-Match`, `Idempotency-Key` | 200 `IssueTriage` | 409, 412, 422, 428 |
| GET `/v1/workspaces/{ws}/assignees` (D2's) | `listAssignees` | — | 200 `AssigneeList` | — |

- `Issue` gains four **optional** fields, so D4's fixtures stay valid: `missing_reason` (`MissingReason` or null, "No value: /0 in the source"), `impact_count` and `impact_unit` (the row's figure, "4,812 failed"), and `triage` (`IssueTriage` or null). The mock sends all four for O16; treat a missing `triage` as "Assign" withheld.
- The rest O16 shows is already on `Issue`: `cell`, `kpi`, `day`, `value`, `normal`, `severity`, `causes[0]` (`family`, `confidence_pct`, `confidence_word`), `not_enough_data { reason }`, `evidence[]` (the first `for` and the first `against`), `run.state` and `run.superseded_by`, `partial`, `stale`.

### D3 · Episode

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/episodes/{episodeId}` | `getEpisode` | — | 200 `EpisodeDetail` | 404 (an unknown ID: A9) |
| GET `/v1/workspaces/{ws}/episodes/{episodeId}/series?kpi=` | `getEpisodeSeries` | — | 200 `EpisodeSeries` | 422 (a KPI not in the episode) |
| GET `/v1/workspaces/{ws}/episodes/{episodeId}/cells?limit=50&cursor=` | `listEpisodeCells` | — | 200 `EpisodeCellPage` | 422 |

- `EpisodeDetail`: `id`, `name` (the title), `severity`, `started_on`, `ended_on` (null: "still open"), `started_at` (RFC 3339 or null; the hour shows only with hourly facts), `cell_count`, `site_count`, `kpis[]` (`code`, `name`, `unit`, `better`, `cell_count`; most cells first, the "KPI" select's options), `groups[]` (`GroupRef`), `impact[]` (`kpi_code`, `count`, `unit`: one line per KPI, never summed), `cause` (`CauseBrief` or null), `cause_state`, `load_id` ("See what is missing"), `run` (`RunRef`; `superseded_by` gives the banner and "Open the latest results"; `run.day` is "Ranked by impact on {day}"), `partial`, `stale`.
- `EpisodeSeries`: `episode_id`, `kpi` (`KpiRef`), `cell_count`, `normal` (`{ median, low, high }` or null, the headline), `points[]` (`day`, `value`, `low`, `high`, `coverage` `{ hours, of }` or null, `missing_reason`). Shade the chart from `EpisodeDetail.started_on` to `ended_on`.
- `EpisodeCellPage`: `data[]` (`EpisodeCell`: `issue_id`, `cell` (`IssueCell`; `cell.id` is D5's `cellId`), `kpi`, `value`, `normal`, `missing_reason`, `impact_count`, `impact_unit`, `severity`), `next_cursor`, `total`, `withheld_actions` (`open_cell` without `cells.read`: the name is text, with the reason in a tooltip).

### D5 · Cell page

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/cells/{cellId}` | `getCell` | — | 200 `CellDetail`, with an `ETag` | 403 (a field engineer's cell not assigned: A8), 404 (A9) |
| GET `/v1/workspaces/{ws}/cells/{cellId}/series?kpi=&from=&to=&grain=` (existing, extended) | `getCellSeries` | — | 200 `CellSeries` | 422 |
| GET `/v1/workspaces/{ws}/kpis` (existing) | `listKpis` | — | the "KPI" options | — |
| GET `/v1/workspaces/{ws}/cells/{cellId}/issues?limit=50&cursor=` | `listCellIssues` | — | 200 `CellIssuePage`, newest first | 422 |
| GET `/v1/workspaces/{ws}/cells/{cellId}/neighbours?day=` | `listCellNeighbours` | — | 200 `CellNeighbours` (not paged) | 422 |
| GET `/v1/workspaces/{ws}/cells/{cellId}/events?from=&to=&limit=50&cursor=` | `listCellEvents` | — | 200 `CellEventPage`, newest first | 422 (more than 90 days) |
| GET `/v1/workspaces/{ws}/forecasts?cell_id=` (D8's) | `listForecasts` | — | 200 `ForecastPage` with one row, the Capacity tab | — |

- `CellDetail`: `id`, `name`, `rat`, `band`, `sector`, `pci`, `azimuth_deg`, `site` (`CellSite` or null), `groups[]` (`GroupRef`, region first), `first_seen`, `last_seen`, `state` (`CellState`, the header pill), `as_of_day`, `granularity` (`DataGrain`; `daily` disables "By hour"), `open_issues` (`CellOpenIssue[]`: `id`, `kpi`, `value`, `normal`, `missing_reason`, `severity`; **null** without `issues.read`, which hides the card), `stale`, `version`. Tabs gate on `/v1/me`'s capabilities.
- `CellSeries` gains **optional** fields (D4's fixtures stay valid): per point `median` (the day's normal, or by hour the median for that local hour, "Usual for this hour"), `missing_reason`, `coverage`; on the series `granularity`, `baseline_window_days` ("learned from 28 days"), `baseline_gap` (`{ days_available, days_needed }` or null: "No normal yet"), `episodes[]` (`EpisodeRef`: shading and "Episode" or "Network-wide episode" from `network_wide`), `days_loaded` (fewer than the period's days is the partial strip). Periods: send `from` and `to` for 14, 28 or 90 days. "By hour": `grain=hour&from={day}&to={day}`.
- `CellIssuePage`: `data[]` (`CellIssue`: `id`, `day`, `kpi`, `value`, `normal`, `missing_reason`, `cause` (`CauseBrief` or null), `cause_state`, `verdict` (`CellIssueVerdict` or null for "No verdict yet"), `severity`, `state` (`IssueTriageState`, the Status column)), `next_cursor`.
- `CellIssueVerdict`: `verdict` (`CauseVerdict`: `accepted`, `rejected`, `not_sure`), `right_cause` (`{ code, name }` or null), `by` (`PersonRef`), `at`. "Changed to {cause} by {name}" is `rejected` with `right_cause`; "Rejected by {name}" is `rejected` without it.
- `CellNeighbours`: `cell_id`, `day`, `data[]` (`CellNeighbour`: `cell { id, name }`, `site`, `state`, `handover` (`{ value, normal, attempts }` or null)), `findings[]` (`NeighbourFinding`: `kind` (`neighbourFindingKindValues`: `neighbour_outage`, `failing_handover_pair`, `overshooting`), `cell { id, name }`, `value`, `normal`, `unit`, `day`). Empty `data` is "No neighbour list for {cell}".
- `CellEventPage`: `data[]` (`CellEvent`: `id`, `at`, `kind` (`cellEventKindValues`: `parameter_change`, `hardware_change`, `software_upgrade`, `alarm`, `registered_change`, `kpi_drop`), `title`, `detail`, `source`, `cleared_at` (null: "Still raised"), `ref` (`{ kind: change | issue, id }` or null: D10 or D4)), `next_cursor`. The API leaves out `registered_change` with `changes` off.

### D6 · Network health

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/network-health/heatmap?to=&days=14&group=&band=&severity=&kpi=&cause=&limit=50&cursor=` | `getNetworkHeatmap` | — | 200 `HeatmapPage` | 422 (`days` not 7, 14 or 28) |
| GET `/v1/workspaces/{ws}/network-health/sites?day=&group=&band=&severity=&kpi=&cause=&limit=50&cursor=` | `listNetworkSites` | — | 200 `SitePage` | 422 |
| GET `/v1/workspaces/{ws}/groups` (existing) | `listGroups` | — | the "Group" options | 422 |
| GET `/v1/workspaces/{ws}/network-health` (existing, D1's card) | `getNetworkHealth` | — | unchanged | — |

- `HeatmapPage`: `data[]` (a union of `HeatmapGroupRow` `{ kind: group, id (UUID), name, cell_count, squares[] }` and `HeatmapCellRow` `{ kind: cell, id (integer), name, squares[] }`; narrow on `kind`), `next_cursor`, `total`, `from`, `to` (both null before the first analysis: "No network data yet"), `days[]`, `group` (null for group rows), `ignored_filters` (`group` gives "This group no longer exists"), `partial`, `stale`.
- `HeatmapSquare`: `day`, `level` (0 to 3, or null), `critical`, `gap` (`HeatmapGap`: `no_data`, `outage`, `no_normal_yet`; or null), `normal_days` (`{ have, needed }` or null), `below` and `total` (group rows: "12 of 140 cells below normal"; null on cells), `worst` (`{ kpi, value, normal }` on cell rows, or null).
- `SitePage`: `data[]` (`NetworkSite`: `id`, `code`, `lat`, `lon`, `state`, `cell_count`, `cells[]` of `SiteCell`: `id`, `name`, `band`, `azimuth_deg` (null: a circle), `state`, `top_issue_id` (O16's `?issue=`, or null: no "Preview issue")), `next_cursor`, `total`, `day`, `without_coordinates`, `group`, `ignored_filters`, `partial`, `stale`.

### D8 · Capacity forecast

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/forecasts?group=&cell_id=&limit=50&cursor=` | `listForecasts` | — | 200 `ForecastPage` | 422 |
| GET `/v1/workspaces/{ws}/groups` (existing) | `listGroups` | — | the "Group" options | 422 |

- `ForecastPage`: `data[]` (`Forecast`), `next_cursor`, `total`, `as_of_day`, `granularity` (`daily`: the banner and the dashes), `latest_load_id`, `group`, `stale` (`StaleMark`), `partial` (`{ missing_cells }` or null), `withheld_actions` (`open_cell` without `cells.read`).
- `Forecast`: `cell` (`id`, `name`, `site`, `band`, `groups[]`), `kpi` (`code`, `name`, `unit`, `direction`: `forecastKpiDirectionValues`), `weeks_to_congestion` (0 "At its limit"; null with `reason`), `congestion_on`, `reason` (`ForecastReason`, `forecastReasonValues`: `not_near_limit`, `not_enough_history`, `no_recent_data`; or null), `last_data_on` ("No data since {day}"), `now`, `limit`, `change_per_week`, `trend` (`grain`: `forecastTrendGrainValues`; `points[]` of `ForecastPoint` `{ period_start, value }`), `projection[]` (empty with no projection), `next_hour` (`{ now, next, hour_start }` of `CongestionState`, `congestionStateValues`; null on daily data).

### J9 · Sites and cells

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/cells?q=&rat=&region=&cluster=&limit=50&cursor=` | `listCells` | — | 200 `CellPage`, by name | 403 (a field engineer, J9-Q5), 422 |
| PATCH `/v1/workspaces/{ws}/cells/{cellId}` | `correctCell` | `CellCorrection` (changed fields only, at least one), `If-Match` (the row's `version`), `Idempotency-Key` | 200 `CellRow`, with an `ETag` | 412 ("Someone else changed this cell."), 422 (a pointer per field, such as `/azimuth_deg`), 428 |
| GET `/v1/workspaces/{ws}/cells/{cellId}/neighbours` (D5's) | `listCellNeighbours` | — | the editor's neighbour list | — |
| POST `/v1/workspaces/{ws}/topology-imports` (existing, J7's) | `importTopology` | multipart `TopologyImportUpload` (`file`: CSV or XLSX, up to 50 MB) | 202 `TopologyImportAccepted` (`import`, `job`) | 413, 415, 422 |
| GET `/v1/workspaces/{ws}/topology-imports?limit=1` (existing) | `listTopologyImports` | — | 200 `TopologyImportPage`: the finished import's counts | 422 |
| GET `/v1/workspaces/{ws}/topology-imports/{importId}/rejects` (existing) | `listTopologyImportRejects` | — | 200 `TopologyRejectPage`: "Row {row}: {reason}" | 422 |

- `CellPage`: `data[]` (`CellRow`), `next_cursor`, `total` ("{count} cells"), `site_count` ("{sites} sites"), `without_site` (the banner "{n} cells have no site."), `allowed_actions` (`cellPageAllowed_actionsValues`: `import`, `correct`), `withheld_actions`.
- `CellRow`: `id`, `name`, `rat`, `band`, `pci`, `eci`, `nci`, `arfcn`, `sector`, `azimuth_deg`, `site` (`CellSite` or null: "No site"), `region` and `cluster` (`GroupRef` or null: "Not in a group"), `neighbour_count` (0 is "No neighbours"), `first_seen`, `last_seen`, `version`. Nulls are the spec's dashes with their reasons.
- `CellCorrection`: `site_code` (1 to 32), `latitude` (-90 to 90), `longitude` (-180 to 180), `band` (1 to 16), `pci` (0 to 1007), `eci`, `nci`, `arfcn`, `azimuth_deg` (0 to 359), `sector` (0 to 99), `region_id`, `cluster_id` (groups of GET `/groups`). Nullable fields clear with null. The name and technology are not sent.
- `TopologyImport` gains **optional** `sites_added` and `cells_updated` (J7's fixtures stay valid), for "{n} sites added · {n} cells updated · {n} rows skipped" (`rows_rejected`). The import's job moves on `job.progress`; read `listTopologyImports?limit=1` when it ends.
- `TopologyRejectedRow.reason.code` gains `bad_azimuth` and `missing_cell_name` ("Azimuth must be 0 to 359.", "Cell name is missing."); "Latitude must be -90 to 90." is the existing `bad_coordinates`.

### Proposed (choices made here; each can change)

1. **D2 reads its own path, GET `/worklist`**, where D2 names GET `/issues`. Folding episodes changes the rows' shape that D1 and E6 read. Options: (a) its own path, as written; (b) a `fold` parameter on GET `/issues`, with a union in `IssuePage.data`, which breaks D1's and E6's types. Recommendation: (a).
2. **D3's cells and D5's issue history have their own paths** (`/episodes/{episodeId}/cells`, `/cells/{cellId}/issues`), where the specs name filters on GET `/issues`: `IssueRow` carries no cell ID, KPI code, cause state or verdict. Options: (a) as written; (b) `episode_id` and `cell_id` filters on GET `/issues`, with `IssueRow` widened by optional fields. Recommendation: (a).
3. **D5's changes and alarms are a cursor page, GET `/cells/{cellId}/events`**, where the source puts `changes` and `alarms` on GET `/cells/{id}`; "Show more" needs a cursor (as 3.6 Part B, Proposed 3). Recommendation: keep this.
4. **Triage has two writes** (D2-Q10): PATCH `/issues/{issueId}` (the source's, for O16 and one row) and POST `/issues/triage` (the bulk bar, with each issue's result). Options: (a) both; (b) PATCH only, one request per row; (c) the bulk POST only. Recommendation: (a).
5. **`If-Match` on the triage**, carried as `triage.version` (D2-Q10; the database design asks it only for cases, notes, KPIs and settings). The contract's PATCH rule needs it. Recommendation: keep it; the bulk POST sends each row's version in the body instead.
6. **One triage state with an assignee** (`new`, `assigned`, `watching`, `dismissed`): the assignee only with `assigned`, and "Unassign" and "Stop watching" return to `new`. Options: (a) as written; (b) watching as a flag beside the state, so an assigned issue can also be watched. Recommendation: (a), which matches D2's one Status word.
7. **Dismiss is in the contract** (`dismiss`, `DismissReason`) while D2-Q1 is open. If the answer is (b), the API never offers `dismiss` and the builder leaves the menu out. Recommendation: D2-Q1 (a).
8. **An episode row's triage reaches its member issues** (`episode_ids`, `EpisodeTriage`), D2-Q4 (a), still open. If it is (c), the API sends no `allowed_actions` on episode rows.
9. **`sort=deviation` sorts "Now vs normal"** by a robust z-score the API computes (D2-Q8). Options: (a) as written; (b) leave the column unsorted. Recommendation: (a).
10. **The day menu comes on the page** (`analysed_days`, up to 28), not from GET `/runs`, which lists every run under `analyses.read`. Recommendation: keep this.
11. **Unknown filter values are left out and named** in `ignored_filters` (O15-Q7), not refused with 422. This gives O15's banner and D6's "This group no longer exists" from one answer. Recommendation: keep this.
12. **D6's period is `days` 7, 14 or 28** (O15-Q2 (a)); the heatmap's top level lists the groups D6-Q1 settles (the example lists clusters, its recommendation). The heatmap and the sites are two new paths, not 04 §4's group series and `/kpi-queries` (D6-Q6).
13. **No live event is added.** D2's triage event (D2-Q10; 07 §8 "an issue triage event", inferred) would fail the web's event-fixture coverage test. The worklist store follows `issue.created` and refetches after its own writes. Recommendation: add `issue.triaged` with the first store that follows another person's triage, with its fixture.
14. **D8's trend and projection ride in each row** (D8-Q6, the architect's): eight weekly points a row. Recommendation: keep this while pages hold 50 rows.
15. **J9's correction (J9-Q4 (a), the architect's, still open):** PATCH on a cell; a new site code makes the site; `latitude` and `longitude` move the site, for every cell on it; groups are assigned, not made; neighbours are not edited by hand. Writes `cell.corrected` to the audit log, as J9-Q6 recommends.
16. **J9's import is J7's job** (202 with a job link; rows added or updated by site code and cell name, bad rows skipped). J9-Q3 (the architect's) and J9-Q2 (the file's columns) are still open; the contract keeps J7's CSV and XLSX up to 50 MB.
17. **Field engineers get 403 on GET `/cells`** (J9-Q5's recommendation, still the user's).
18. **The impact unit of the 214-cell episode.** D2 gives "18,400 drops" (proposed) and D3 "18,400 attempts"; the settled units are `failed`, `users` and `drops`. Recommendation: `failed`, as NR_0412_2 on the same KPI. The example uses it.
19. **Optional fields on existing schemas**, so no fixture breaks: `Issue` (`missing_reason`, `impact_count`, `impact_unit`, `triage`), `CellSeries` (five fields and three per point), `PartialMark.missing` ("Alarm data · Missing"), `TopologyImport` (`sites_added`, `cells_updated`). The server sends them on every answer. Recommendation: make them required once D4's and J7's fixtures send them.
20. **Who reads what (inferred):** `listAssignees` under `issues.triage`; `listBands` under `issues.read` or `cells.read`; `listCellIssues` under `issues.read` and `cells.read`; `CellDetail.open_issues` null without `issues.read`; `listCellEvents` leaves out registered changes with `changes` off.

**Still open in the specs, not settled here:** D2-Q1 to Q4 (dismiss, "Add to report", "Download as Excel", episode triage), O15-Q1 to Q4, O16-Q1 to Q4, D3-Q1, D5-Q1 and Q2, D6-Q1 to Q3, D8-Q1 to Q5, J9-Q1 to Q6. "Add to report" opens O10 with no new read. A `not_sure` verdict on D5 has no copy in the spec.

**Tests.** `test/conventions.test.ts` adds the three writes (`issue.yaml`, `issues-triage.yaml`, `cell.yaml`) to its audit list and `cell-correction` to its bounded-text list. `test/network-shapes.test.ts` (new) checks a missing worklist value, the row union's narrowing, the bulk body, a forecast with no projection and the two writes' headers. Contract tests: 133 of 133 pass; the contract typecheck passes; the generated file matches `--check` with the Redocly rules; the rule checks pass on all 47 files. The web typecheck passes with no errors.

No breaking change. Additive only: 15 new paths with 16 operations, one new operation on an existing path (PATCH `/issues/{issueId}`), their schemas, seven parameters and two reject codes. Existing schemas touched only by optional fields and one description. No existing fixture or mock stops matching.

## Part B (W87): D9, D10, D11, D12, G3, H1, H2, H3

Written 28 Nov 2026, in Part A's patterns. Everything is in `packages/contracts/openapi/` and generated into `packages/contracts/generated/schema.ts`; import as Part A says. Every new path is under `/api` in the browser and labelled **inferred** unless its row says the source names it.

### Shared to all eight

- **Errors.** As Part A: 401, 403 (with `required_roles`), 404 (also with the flag off and for another workspace's ID), 429 (with `Retry-After`) and 5XX, all `Problem`; 422 `/problems/validation` on every list and write. New problem responses are in `responses-v1.yaml`.
- **Writes.** Eight, each with `Idempotency-Key`: POST `/changes`, POST `/changes/{changeId}/verifications` (202), POST `/verifications/{verificationId}/acceptance` (`If-Match`), POST `/questions` (202), PATCH `/notes/{noteId}` (existing, gains `add_answer`), POST `/knowledge/documents` (202, multipart), POST `/compliance-packs/{packId}/approval` and PATCH `/compliance-packs/{packId}/cover-note` (`If-Match`). `If-Match` writes answer 412 `/problems/content-changed` and 428 `/problems/if-match-required`; versions are integers. Each write names its audit event.
- **Withheld actions.** Pages and rows carry `allowed_actions` and `withheld_actions`. One new `WithheldAction.code`: `waiting_for_approval` (G3's cover note while the pack waits). D11 reuses `already_sent` ("This note went out in the 17 Nov report.").
- **Flags.** D9 and D10 behind `changes`, D11 `ask`, D12 `knowledge_base`, G3 `compliance_packs`, H1 to H3 `manager_pages`. With the flag off the path answers 404.
- **New path parameters** (`parameters-v1.yaml`): `Change` (`changeId`), `Verification` (`verificationId`), `Question` (`questionId`), `KnowledgeDocument` (`documentId`), `CompliancePack` (`packId`, the pack's report ID) and `WorkloadPerson` (`person`: a user ID or `unassigned`).
- **New shared schemas.** `Confidence` (`pct`, `word`, `basis`; D10 and D11, the same form as a cause's `confidence_pct` and `confidence_word`), `CellRef` (`id`, `name`).
- **Missing values** are `null` with `missing_reason` or a `reason`, never 0.
- **Live updates.** No event type is added. Long work moves on the existing `job.progress`, whose `resource_type` now also names `change` (D10's comparison), `question` (D11's steps) and `knowledge_document` (D12's indexing); this is a description, not an enum, so the web's event-fixture coverage test is unaffected. G3 and H1 to H3 follow `approval.requested`, `approval.decided`, `issue.created`, `report.ready`, `report.sent` and `reset`. D9's change-created event and `verification.completed` are left out (Proposed 3).

### D9 · Changes

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/changes?verdict=&limit=50&cursor=` | `listChanges` | — | 200 `ChangePage` | 422 |
| POST `/v1/workspaces/{ws}/changes` | `registerChange` | `ChangeCreate`, `Idempotency-Key` | 201 `ChangeDetail` | 422 `ChangeRefused` (`/cell_ids/{n}`, code `unknown_cells`) |
| GET `/v1/workspaces/{ws}/cells?q=&limit=10` (J9's, existing) | `listCells` | — | 200 `CellPage`: the CellPicker's matches | 403 (a field engineer) |
| GET `/v1/workspaces/{ws}/kpis` (existing) | `listKpis` | — | the "KPI it should improve" options | — |

- `verdict` (`operations["listChanges"]["parameters"]["query"]["verdict"]`): `waiting`, `pass`, `fail`, `not_enough_data`; left out for All. `waiting` holds planned changes and those waiting for the window or being checked.
- `ChangePage`: `data[]` (`ChangeRow`), `next_cursor`, `total`, `counts` (`ChangeCounts`: `all`, `waiting`, `pass`, `fail`, `not_enough_data`, over every change whatever the chip), `allowed_actions` (`changePageAllowed_actionsValues`: `register`), `withheld_actions` ("Engineers register changes").
- `ChangeRow`: `id`, `summary`, `ticket_ref`, `status` (`ChangeStatus`, `changeStatusValues`: `planned`, `done`, `cancelled`, P128), `planned_at`, `done_at` (set exactly when done), `window_days`, `after_window_end` (null until done; "Judged {day} · {time}"), `cell_count`, `cells[]` (`ChangeCell` `{ id, name }`, the first ten), `target_kpi` (`KpiRef` or null), `verdict_state` (`ChangeVerdictState`, `changeVerdictStateValues`: `waiting_for_window`, `checking`, `pass`, `fail`, `not_enough_data`; null for a cancelled change), `accepted` (`VerdictAcceptance` `{ by, at }` or null), `origin` (`changeRowOriginValues`: `email`, `workspace`), `email_id` (F3), `registered_by` (`PersonRef`, null for the agent), `registered_at`.
- `ChangeCreate` (all required): `summary` (1 to 200), `cell_ids` (1 to 500), `status` (`done` or `planned`), `done_at` and `planned_at` (one set, the other null, UTC), `window_days` (1 to 30), `rollback` (up to 2,000, or null), `ticket_ref` (up to 60, or null), `target_kpi` (a KPI code or null). Validation copy comes from D9 §8; the 422's `detail` gives "No cell called {name} in this workspace."
- The answer opens D10: `ChangeDetail` with `verdict_state` `waiting_for_window` and no verdicts.

### D10 · Change verification

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/changes/{changeId}` | `getChange` | — | 200 `ChangeDetail` | 404 (A9) |
| GET `/v1/workspaces/{ws}/verifications/{verificationId}` (the source's) | `getVerification` | — | 200 `Verification`, with an `ETag` | 404 |
| POST `/v1/workspaces/{ws}/verifications/{verificationId}/acceptance` | `acceptVerification` | `If-Match` (`version`), `Idempotency-Key` | 200 `Verification`, with an `ETag` | 412, 428 |
| POST `/v1/workspaces/{ws}/changes/{changeId}/verifications` | `rerunVerification` | `Idempotency-Key` | 202 `VerificationRerunAccepted` (`change_id`, `job`) | 409 `/problems/verification-running` ("A comparison is already running for this change.") |

- `ChangeDetail`: D9's row fields, with `cells[]` holding every cell ("Show all {count}"), plus `rollback` (null: "None registered"), `verifications[]` (`VerificationRef`: `id`, `verdict`, `decided_at`, `accepted`; newest first, the first is the latest, the rest "Verdicts for this change") and `running` (`ChangeRunning` `{ job, step }` or null: the Checking state and its Mist step).
- `Verification`: `id`, `change_id`, `verdict` (`ChangeVerdict`, `changeVerdictValues`: `pass`, `fail`, `not_enough_data`), `decided_at`, `latest` (false: the earlier-verdict banner, no buttons), `before_range` and `after_range` (`TimeRange` `{ from, to }`), `confidence` (`Confidence` or null with `not_enough_data`), `kpis[]` (`VerificationKpi`), `cells[]` (`VerificationCell`: `cell`, `kpi_code`, `before`, `after`, `difference`, `result`; one row per cell and KPI, D10 shows `?kpi=`'s), `series[]` (`VerificationSeries`: `kpi_code`, `before_average`, `points[] { period_start, value, window }`), `counts` (`VerificationCounts`: `kpis`, `kpis_not_enough_data`, `guards`, `guards_within_tolerance`, `guards_beyond_tolerance`), `field_result` (`FieldResult` or null), `accepted`, `partial` (`{ missing_hours }` or null), `allowed_actions` (`verificationAllowed_actionsValues`: `accept`, `rerun`), `withheld_actions`, `version`.
- `VerificationKpi`: `kpi` (`KpiRef`), `kind` (`rate`, `level`), `role` (`target`: "Should improve"; `guard`), `before`, `after`, `difference`, `difference_unit` ("points" for a rate in per cent), `test` (`two_proportion`, `mann_whitney`), `p_value`, `samples { before, after, unit: attempts | hours }`, `result` (`VerificationResult`, `verificationResultValues`: `improved`, `held`, `worse_within_tolerance`, `worse_beyond_tolerance`, `not_enough_data`; the figures are null with `not_enough_data`, "Too few samples").
- `FieldResult`: `before_session` and `after_session` (`FieldSessionRef` `{ id, at, by }`, K14), `points[]` (`FieldPointResult`: `point`, `test` (`download`, `upload`, `latency`, `web`), `before`, `after`, `difference`, `unit` (`Mbps`, `ms`, `s`)).
- The store reloads the change on `job.progress` with `resource_type` `change`. Example: `examples/verification-passed.yaml` (74.5% to 92.0%, p 0.001, High · 94%).

### D11 · Ask CellScribe

| Method and path | operationId | Request | 2xx | 4xx and 5xx beyond the shared |
| --- | --- | --- | --- | --- |
| POST `/v1/workspaces/{ws}/questions` (the source's) | `askQuestion` | `QuestionCreate` (`text` 1 to 500, `issue_id` or null), `Idempotency-Key` | 202 `QuestionAccepted` (`answer`, `running`, and `job`) | 422 `QuestionRefused` (`detail` "No cell called LHR_123 in this workspace.", pointer `/text`), 503 `/problems/ai-budget-used` (with `Retry-After`) |
| GET `/v1/workspaces/{ws}/questions/{questionId}` | `getAnswer` | — | 200 `Answer` | 404 (another person's question) |
| GET `/v1/workspaces/{ws}/issues/{issueId}` (existing) | `getIssue` | — | the chip's label | — |
| PATCH `/v1/workspaces/{ws}/notes/{noteId}` (existing) | `updateNote` | `NoteUpdate` `{ add_answer: questionId }`, `If-Match` (the cited note's `version`) | 200 `Note` | 412, 422 (`/add_answer`: a held-back or failed answer), 428 |

- **Grounding.** `Answer.segments[]` (`AnswerSegment`) is either `{ text }` (words of a checked sentence) or `{ fact_id }`, with no text of its own: a figure renders its value and unit from `Answer.facts[]`, never from the model. The checker refuses a sentence with a number not given as a fact, and only checked sentences are sent. Narrow with `"fact_id" in segment`.
- `Answer`: `id`, `text`, `issue_id`, `status` (`AnswerStatus`, `answerStatusValues`: `running`, `answered`, `not_enough_data`, `facts_only`, `failed`), `asked_at`, `understood` (`AnswerUnderstood` `{ cells[], kpis[], days[] }` or null), `steps[]` (`AnswerStep`: `kind` (`answerStepKindValues`: `understood`, `tool`, `writing`, `checking`), `tool` (`AnswerTool`, `answerToolValues`: the nine read-only tools `data_health`, `rank_worst_cells`, `explain_cell`, `kpi_trend`, `neighbour_check`, `what_changed`, `cells_near`, `outage_status`, `compliance_pack`, and `search_knowledge`), `detail`, `rows`, `state` (`done`, `current`, `to_do`)), `segments[]`, `facts[]`, `number_check` (`NumberCheck` or null), `data_used[]`, `not_checked[]`, `confidence` (`Confidence` or null), `not_enough_data` (`{ reason }` or null), `facts_only` (`{ reason: number_check | model_unavailable }` or null), `citations[]`, `stale` (`StaleMark`), `partial` (`PartialMark` with `missing`), `trace_id` (a failed answer's reference).
- `AnswerFact`: `id` (the `?figure=` O5 opens), `kind` (`FactKind`), `label`, `value`, `unit`, `at` (an alarm's or change's time, "01:14"), `missing_reason`, `cell` (`CellRef` or null), `period` (`FactPeriod`), `sources[]` (`AnswerFactSource`: `file`, `row`, `rows`, `load_id`; empty for the 28-day normal, which names its period).
- `AnswerCitation`: a union of `IssueCitation` (`kind: issue`, `id`, `cell_name`, `kpi_name`, `day`, `note` (`CitedNote`: `id`, `version`, `allowed_actions` `edit`, `withheld_actions`) or null), `CellCitation` (`kind: cell`, `id`, `name`) and `DocumentCitation` (`kind: document`, `id`, `title`); narrow on `kind`. The issue in context comes first. "Add to note" targets the citations' notes.
- Flow: POST answers at once with `status: running`; on each `job.progress` for `resource_type` `question` and the question's ID, read GET `/questions/{questionId}` again. Retry sends a new key. Example: `examples/answer-issue-nr04122.yaml` (D4's five facts, 5 of 5, High · 82%).

### D12 · Knowledge base

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/knowledge/documents?q=&kind=&limit=50&cursor=` | `listKnowledgeDocuments` | — | 200 `KnowledgeDocumentPage` | 422 |
| POST `/v1/workspaces/{ws}/knowledge/documents` | `addKnowledgeDocument` | multipart `KnowledgeDocumentUpload` (`title` 1 to 200, `kind`, `file`), `Idempotency-Key` | 202 `KnowledgeDocumentAccepted` (`document`, `indexing`, and `job`) | 413 ("This file is too large."), 415 ("This file type isn't supported."), 422 |
| GET `/v1/workspaces/{ws}/knowledge/documents/{documentId}/citations?limit=50&cursor=` | `listKnowledgeCitations` | — | 200 `KnowledgeCitationPage` | 422 |

- `KnowledgeDocumentPage`: `data[]`, `next_cursor`, `total` ("{count} documents"), `indexing` (documents still being read across the base; above 0 shows the banner), `allowed_actions` (`knowledgeDocumentPageAllowed_actionsValues`: `add`), `withheld_actions`.
- `KnowledgeDocument`: `id`, `title`, `kind` (`KnowledgeKind`, `knowledgeKindValues`: `procedure`, `vendor_guide`, `past_resolution`), `added_by` (`PersonRef` or null), `added_at`, `cited_count` (0 is "Not cited yet"), `passage` (with `q` only), `index_state` (`KnowledgeIndexState`, `knowledgeIndexStateValues`: `ready`, `indexing`, `failed`).
- `KnowledgeCitation`: `issue_id`, `note_id` (D4's `?note=`), `cell_name`, `day`, `excerpt`.
- Indexing moves on `job.progress` for `resource_type` `knowledge_document`.

### G3 · Compliance packs

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/compliance-packs?limit=20&cursor=` | `listCompliancePacks` | — | 200 `CompliancePackPage` | 422 |
| GET `/v1/workspaces/{ws}/compliance-packs/{packId}` | `getCompliancePack` | — | 200 `CompliancePack` | 404 ("That pack no longer exists") |
| GET `/v1/workspaces/{ws}/compliance-packs/{packId}/cells?kpi=&limit=10&cursor=` | `listCompliancePackCells` | — | 200 `PackCellPage` | 422 (a slot not in the pack) |
| POST `/v1/workspaces/{ws}/compliance-packs/{packId}/approval` | `submitCompliancePack` | `PackApprovalRequest` `{ content_hash }`, `Idempotency-Key` | 201 `ReportApproval` (pending) | 409 `/problems/already-sent-for-approval`, 412 |
| PATCH `/v1/workspaces/{ws}/compliance-packs/{packId}/cover-note` | `updateCoverNote` | `CoverNoteUpdate` `{ text }` (1 to 4,000), `If-Match` (the cover note's `version`), `Idempotency-Key` | 200 `CoverNote`, with an `ETag` | 412, 422, 428 |
| POST `/v1/workspaces/{ws}/approvals/{approvalId}/decision` (existing) | `decideApproval` | E7's body with the pack's `content_hash` | as E7 | 409, 412 |

- `CompliancePackPage`: `data[]` (`CompliancePackRow`: `id`, `label`, `period`, `state`, `built_at`), `next_cursor`, `default_pack_id` (the pack without `?pack=`), `stale`.
- `CompliancePack`: `id`, `label`, `period` (`ReportPeriod`), `built_at`, `sent_at`, `table_count`, `state` (`CompliancePackState`, `compliancePackStateValues`: `generating`, `draft`, `waiting`, `sent`, `rejected`, `expired`, `failed`), `recipients[]` (`PackRecipient`: `kind` `list` or `person`, `label`, `count`), `approver_label`, `approval` (`ReportApproval` or null), `content_hash`, `kpis[]` (`PackKpi`), `cover_note` (`CoverNote` or null), `partial` (`PartialMark`), `stale`, `trace_id` (a failed build), `allowed_actions` (`compliancePackAllowed_actionsValues`: `submit`, `approve`, `reject`; `figure_held` withholds the first two), `withheld_actions`.
- `PackKpi`: `slot` (`?kpi=`), `kpi` (`KpiRef`; `better` gives "≥" or "≤"), `threshold`, `result`, `gap` (points, positive on the side that meets it), `status` (`packKpiStatusValues`: `meets`, `below`, `not_enough_data`), `reason` ("Too few days of data in the period").
- `CoverNote`: `id`, `body[]` (`Segment`), `written_by` (`Author`), `written_at`, `number_check`, `data_used[]`, `not_checked[]`, `version`, `allowed_actions` (`edit`, in Draft and Rejected), `withheld_actions` (`waiting_for_approval` while it waits).
- `PackCellPage`: `data[]` (`PackCell`: `rank`, `cell` (`CellRef`), `value`, `missing_reason`, `drag` in points), `next_cursor`, `total` ("Showing 10 of 37"), `kpi_slot`. Example: `examples/compliance-pack-week46.yaml`.

### H1 · Manager overview

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/manager/overview` | `getManagerOverview` | — | 200 `ManagerOverview` | — |
| GET `/v1/workspaces/{ws}/issues?limit=5` (existing) | `listIssues` | — | Top issues, D1's card | — |
| GET `/v1/workspaces/{ws}/approvals?limit=5`, `/approvals/summary` (existing) | `listApprovals`, `getApprovalsSummary` | — | What waits for you | — |
| POST `/v1/workspaces/{ws}/approvals/{approvalId}/decision` (existing) | `decideApproval` | E7's | as E7 | 409, 412 |

- `ManagerOverview`: `day` (null: "No data yet"), `workspace_name`, `days[]` (up to 14, oldest first; fewer is "Not enough data"), `window_days` (14), three parts, `partial` (`PartialMark`), `stale`, `checked_at`. Each part is `HealthPartMeta` (J21's: `status` `ok` or `unavailable`, `checked_at`, `trace_id`) with a `value` that is null when unavailable, so one card fails alone (0010 · R3).
- Parts: `availability.value` (`AvailabilityFigure`: `kpi`, `value`, `missing_reason`, `target`, `below_target`, `trend[]`), `issues.value` (`IssueCountFigures`: `critical`, `major`, `total`, `trend_critical[]`, `trend_major[]`), `impact.value` (`ImpactFigures`: `users` and `attempts` as `ImpactCount` `{ count, missing_reason, line, trend[] }`, and `basis`).

### H2 · Team workload

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/manager/workload?sort=` | `getTeamWorkload` | — | 200 `TeamWorkload` (not paged) | 422 |
| GET `/v1/workspaces/{ws}/manager/workload/{person}/queue?limit=10&cursor=` | `listWorkloadQueue` | — | 200 `WorkloadQueuePage` | 404, 422 |
| PATCH `/v1/workspaces/{ws}/issues/{issueId}` (D2's) | `updateIssueTriage` | `{ state: assigned, assignee_id, dismiss_reason: null }`, `If-Match` (`triage.version`), `Idempotency-Key` | 200 `IssueTriage` | 409 superseded, 412 ("Someone changed {cell}."), 428 |
| GET `/v1/workspaces/{ws}/assignees` (D2's) | `listAssignees` | — | the Reassign menu | — |

- `sort`: `-longest_wait` (default), `longest_wait`, `person`, `-person`, `-open_issues`, `open_issues`, `-notes`, `notes`, `-approvals`, `approvals`, `-turnaround`, `turnaround`; "Not assigned" stays last.
- `TeamWorkload`: `rows[]` (`WorkloadRow`: `kind` (`workloadRowKindValues`: `person`, `not_assigned`), `person` (null on Not assigned), `open_issues`, `notes_waiting`, `approvals_waiting`, `longest_wait` (`{ since, kind: issue | approval }` or null), `approval_turnaround_min`), `totals` (`WorkloadTotals`: `open_issues`, `unassigned_issues`, `approvals_waiting`, `oldest_approval_since`, `approval_turnaround_min`), `window_days` (14), `partial`, `stale`, `allowed_actions` (`teamWorkloadAllowed_actionsValues`: `reassign`), `withheld_actions` (the View only banner's reason and roles), `checked_at` ("Waiting times to 08:40").
- `WorkloadQueuePage`: `data[]` (`QueueIssue`: `issue_id`, `cell` (`CellRef`), `kpi`, `severity`, `waiting_since`, `triage` (`IssueTriage`, for the PATCH's version and allowed actions)), `next_cursor`, `total`, `person`.

### H3 · Operations

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/manager/operations?period=14d` | `getOperations` | — | 200 `Operations` | 422 (an unknown period; the web falls back to 14 days first) |

- `period` (`operationsPeriodValues`): `7d`, `14d` (default), `30d`.
- `Operations`: `period`, `from`, `to`, `days_in_period`, `days_with_data` ("{n} of {days} days"), four parts as H1's (`HealthPartMeta` with `value`): `emails.value` (`EmailCounts`: `total`, `by_type[]` of `{ email_type, count, sent_on_its_own, approved_then_sent }` in F2's order), `replies.value` (`ReplyCounts`: `total`, `sent_on_its_own`, `approved_then_sent`, `waiting`), `reports.value` (`ReportCounts`: `total`, `on_time`, `late`, `not_delivered`, `late_reports[] { report_id, title, due_at, sent_at }`), `data_health.value` (`DayScore[]`: `day`, `score` 0 to 100 or null, `missing_reason`); `partial`, `stale`, `checked_at`. Every figure is the API's ("60 of 73" is `sent_on_its_own` of `total`).

### Proposed (choices made here; each can change)

1. **G3 reads its own paths, `/compliance-packs/...`**, where G3 names GET `/reports?kind=compliance_pack` and `/reports/{id}/...`. A pack is still a report of kind `compliance_pack` and keeps its report ID. Options: (a) its own paths, as written; (b) the report paths, which needs `compliance_pack` in `ReportKind` (see the breaking change below) and a union in `ReportPage`. Recommendation: (a).
2. **The cover note is edited on its pack**, PATCH `/compliance-packs/{packId}/cover-note`, where G3 names PATCH `/notes/{noteId}`: `Note.issue_id` is required and a cover note has no issue. Options: (a) as written; (b) make `Note.issue_id` nullable, which changes D4's and E6's types. Recommendation: (a).
3. **No live event is added.** D9 and D10 need a change-created event and `verification.completed` (DID · Webhooks; D9-Q6), and D12 an indexing event; each would fail the web's event-fixture coverage test. D10, D11 and D12 follow `job.progress` with the new resource types instead; D9 reloads on mount and after its own write. Recommendation: add `change.registered` and `verification.completed` with the first store that follows another person's change, with their fixtures.
4. **D11 answers with 202 and a read, not a stream** (D11-Q8 (b), the spec's recommendation, still the architect's). Nothing reaches the screen before its check; the steps show on each `job.progress`. Recommendation: keep this.
5. **A figure segment carries only its fact ID** (`AnswerSegment`), unlike `Segment`'s `figure.text` on notes and replies, so the web cannot show a number the model wrote (INV · E; ADR 0010). Recommendation: keep this for answers; notes keep `Segment`.
6. **The AI budget hold is a 503 `/problems/ai-budget-used` with `Retry-After`** (D11-Q10, the architect's), not the shared 429, so no client retries it for hours and the web shows "Questions are paused." Options: (a) 503, as written; (b) 429 with the same type. Recommendation: (a).
7. **D11's tools** are the nine read-only tools plus `search_knowledge` (an inferred name), never a write tool (D11-Q6). `cells_near` and `compliance_pack` have no step label in D11 §8; the builder writes them and lists them.
8. **Add to note** is `add_answer` on the existing `NoteUpdate` (D11-Q9, the architect's): a new note version, the answer's facts taken into its packet, and back to review. A held-back or failed answer gets 422 at `/add_answer`.
9. **D10's confidence** is computed by code (D10-Q5 (a)) and is null with `not_enough_data`; **accepting** records who and when only (D10-Q1 (a)); **Run again** keeps the windows (D10-Q2 (a)). An earlier or already accepted verdict answers 412 on accept, not a new 409.
10. **D10's per-cell rows, series and counts ride in one read** (`cells[]` holds every cell and KPI). Recommendation: keep this while a change touches up to a few hundred cells; add `?kpi=` on GET `/verifications/{id}` if it grows.
11. **D9's cell search is J9's `listCells`**, which now also answers with `changes` on (it was behind `sites_and_cells` only). Options: (a) as written; (b) a search path of its own. Recommendation: (a).
12. **`ChangeCreate.target_kpi`** is D9-Q2 (a), the "KPI it should improve", still open. With (b) the API leaves it null and the builder hides the field.
13. **A cancelled change has `verdict_state: null`**; a planned one is `waiting_for_window` and counts under the Waiting chip.
14. **D12's files** are PDF, Word (.docx) and plain text up to 20 MB (D12-Q2 (a); the 20 MB is proposed here, the spec leaves the limit to this step).
15. **G3's submit answers 201 with the approval**, as F8's send for approval does, where G3 says 202: no long work runs, and the convention ties 202 to a job.
16. **G3's states** are `generating`, `draft`, `waiting`, `sent`, `rejected`, `expired`, `failed` (G3-Q3 (a), the architect's), read from the report's status and its approval (0010 · R13); `drag` is each cell's share of the gap in points (G3-Q5 (a)); thresholds come from the KPI catalogue (G3-Q1 (a)).
17. **H1 to H3 are composed reads with a status per part** (0010 · R3), reusing J21's `HealthPartMeta`. H1's Top issues and approvals keep their own reads. H1's window is fixed at 14 days, so there is no `days` parameter.
18. **H1's impact totals carry a `basis`** (H1-Q2, the architect's), shown as given.
19. **H2's reassign is D2's PATCH** with `triage.version`; with H2-Q1 open the API withholds `reassign` from managers (`missing_capability`, `required_roles: [Engineer]`). H2-Q5's list-held approvals have no row; a "Team approvals" row would add `kind: team` later.
20. **H2's `sort` is the API's**, so the web keeps no ordering rule; "Not assigned" is always last.
21. **H3's periods** are `7d`, `14d` and `30d` (H3-Q1 (a)); "on time" follows H3-Q2 (a), still the user's.
22. **The contract's root file is at 199 of its 200 lines.** To fit, its tags are now two to a line in a flow list and its info and server text is shorter. Part C's paths will not fit. Options: (a) exempt `packages/contracts/openapi/cellscribe.yaml` from the size rule in `scripts/checks/config.mjs`, since a root lists one line per path; (b) move `paths` to a referenced file, which OpenAPI 3.1 does not allow for the Paths object; (c) keep compacting. Recommendation: (a), decided before Part C.

**A breaking change that needs a decision (not made).** P231 adds `compliance_pack` to the report kinds. Adding it to `ReportKind` would break the web's typecheck: `KIND_ADDRESS: Record<ReportKind, string>` in `apps/web/src/features/reports/lib/reports-query.ts` would need a fifth entry, and G1's chips (`reports-filters.tsx`, which maps every `reportKindValues`) and words (`report-list-words.ts`) would gain a kind with no copy. It is recorded, not made. G3 works without it (Proposed 1). Options: (a) add `compliance_pack` (and `verification`) to `ReportKind` together with G1's address value, chip word and filter, in one change in a later batch; (b) keep packs out of G1's list and link G3 from G1's header. Recommendation: (a), with G1's builder.

**Still open in the specs, not settled here:** D9-Q1 to Q7, D10-Q1 to Q8, D11-Q1 to Q10, D12-Q2 and Q5, G3-Q1 to Q9, H1-Q1, Q2, Q4 to Q6, H2-Q1 to Q5, H3-Q1 to Q4. The contract follows each spec's recommendation where it had to choose.

**Tests.** `test/conventions.test.ts` adds the seven new write files to its audit list and four schema files to its bounded-text list. `test/workflow-shapes.test.ts` (new) checks that an answer's figure segments name facts and carry no text, a citation narrows on `kind`, a planned change has no done time, missing figures stay null with a reason, the Not assigned row names no person, and the acceptance's and cover note's headers. Contract tests: 139 of 139 pass; the contract typecheck passes; the generated file matches `--check` with the Redocly rules; the rule checks pass on all 57 files touched. The web typecheck shows five errors, none from the contract: `@/features/network` not yet exported (two route files), `Banner`'s `compact` prop in `issue-preview-banners.tsx`, `"period"` passed as an ignored filter in `use-filter-chips.ts`, and a toast's `retryAfter` in `use-worklist-bulk.ts`, all builders' files in progress.

No breaking change made. Additive: 18 new paths with 20 operations, one new optional property on `NoteUpdate` (`add_answer`), one new `WithheldAction.code`, six path parameters, seven problem responses, about 75 schemas, and descriptions on `listCells`, `updateNote` and `LiveEvent.resource_type`. No existing fixture or mock stops matching. A stray file, `scratchpad-root-header.txt`, was created by mistake at the repository root and needs deleting; it was not removed, since this step deletes nothing.

## Part C (W88): J5, J15, J16 and the field app's enrolment, J17, J18, J19, K13, K14

Written 28 Nov 2026 to 3 Dec 2026, in Part A's and Part B's patterns. Everything is in `packages/contracts/openapi/` and generated into `packages/contracts/generated/schema.ts`; import as Part A says. Every path except the enrolment is under `/api` in the browser and labelled **inferred** unless its row says the source names it. The root file keeps one line per path under P260's exemption.

### Shared to all eight

- **Errors.** As Parts A and B: 401, 403 (with `required_roles`), 404 (also with the flag off and for another workspace's or organisation's ID), 429 (with `Retry-After`) and 5XX, all `Problem`; 422 `/problems/validation` on every list and write with a body. The new problem responses are in `responses-admin-field.yaml`.
- **Writes.** Fourteen: ten POSTs, the PUT and the PATCH take `Idempotency-Key`; the two DELETEs (revoke a key, revoke a device) take none and answer 404 when repeated. Two take `If-Match` (integer versions): PUT `/sso` and PATCH `/visits/{visitId}`, both answering 412 `/problems/content-changed` and 428 `/problems/if-match-required`. Each write names its audit event; organisation writes go on the organisation's chain.
- **Fresh two-step check.** PUT `/sso` answers 403 `MfaRequired` (`/problems/mfa-required`, `max_age_minutes: 10`), as ADR 0010's Values row asks for company sign-in settings. No other Part C write is on that row (Proposed 20).
- **Secrets are write-only.** `SsoSettingsUpdate.client_secret`, `SsoTestRequest.client_secret`, `IntegrationCreate.secret` and `DeviceEnrolment.device_token` are `writeOnly`; reads give only `secret_set`. An integration key's value (`ApiKeyCreated.secret`) and a device code (`DeviceCodeIssued.code`) come once, in the 201, with `Cache-Control: no-store`, and are null on a replay of the same key (Proposed 5). No read ever returns them.
- **Withheld actions.** Pages and rows carry `allowed_actions` and `withheld_actions`. Two new `WithheldAction.code` values: `has_sessions` (K13: "This visit has sessions already.") and `nothing_arrived` (K14's download while nothing has arrived). J18 reuses `change_waiting` ("A change is already waiting.").
- **Flags.** J5 `single_sign_on`, J17 `self_hosted`, J18 and J19 `plans_and_licence` (organisation flags); J15 `integrations`; J16, K13, K14 and the enrolment `field`. With the flag off the path answers 404.
- **New parameters** (`parameters-admin-field.yaml`): paths `Integration` (`integrationId`), `ApiKey` (`keyId`), `Device` (`deviceId`), `Visit` (`visitId`), `FieldSession` (`sessionId`), `Invoice` (`invoiceId`); K13's queries `VisitDay` (`day`), `VisitPerson` (`person`: a user ID or `unassigned`) and `VisitStateFilter` (`state`).
- **New security scheme** `fieldSignIn` (HTTP bearer, the field app's Keycloak access token), used only by the enrolment. **New tag** `field`.
- **Missing values** are null with `missing_reason` or a `failure`, never 0.
- **Live updates.** No event type is added (Proposed 17).

### J5 · Single sign-on

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/sso` | `getSsoSettings` | — | 200 `SsoSettings`, with an `ETag` | — |
| PUT `/v1/organisations/{organisationId}/sso` | `saveSsoSettings` | `SsoSettingsUpdate` (the whole form), `If-Match`, `Idempotency-Key` | 200 `SsoSettings`, with an `ETag` | 403 `MfaRequired`, 409 `/problems/sso-not-tested` ("Test these settings before you turn company sign-in on."), 412 ("Someone else changed these settings."), 422 (`/mappings/{n}/group` for a duplicate group), 428 |
| POST `/v1/organisations/{organisationId}/sso/test` | `testSsoSettings` | `SsoTestRequest` (the form's values), `Idempotency-Key` | 200 `SsoTest`; a failed test is a 200 with `result: failed` | 422 |

- `SsoSettings`: `enabled`, `protocol` (`SsoProtocol`, `ssoProtocolValues`: `oidc`, `saml`), `provider_url` (issuer or metadata address, or null), `client_id` (or null), `secret_set`, `redirect_url` (read only, the copy button), `domains[]` (J5-Q1 (a)), `mappings[]` (`SsoMapping`: `group`, `role` (`RoleOption` `{ key, label }`), `workspace` (`WorkspaceRef`)), `role_options[]` (`RoleOption`), `workspace_options[]` (`WorkspaceRef`), `last_test` (`SsoTest` or null: "Not tested yet"), `version`. No `client_secret`, ever.
- `SsoTest`: `result` (`ssoTestResultValues`: `passed`, `failed`), `tested_at`, `reason` (the provider's message, or null), `group_count` ("returned {n} groups", or null).
- `SsoSettingsUpdate` (all but the secret required): `enabled`, `protocol`, `provider_url` (up to 2,048), `client_id` (up to 255), `client_secret` (write-only, sent only when typed; left out keeps the saved one), `domains[]` (up to 20, each a domain), `mappings[]` (`SsoMappingUpdate`: `group` up to 256, `role` (the key), `workspace_id`). `SsoTestRequest`: `protocol`, `provider_url`, `client_id`, optional `client_secret`.
- Audit events `sso.settings_changed` and `sso.tested`. Example: `ssoFixtures.configured` and `notConfigured` in `paths/organisation-sso.yaml`.

### J15 · Integrations

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/integrations` (the source's) | `listIntegrations` | — | 200 `IntegrationList` (not paged) | — |
| POST `/v1/workspaces/{ws}/integrations` (the source's) | `connectIntegration` | `IntegrationCreate`, `Idempotency-Key` | 201 `Integration` (`not_tested`) | 422 (a pointer per field) |
| POST `/v1/workspaces/{ws}/integrations/{integrationId}/test` (the source's) | `testIntegration` | `Idempotency-Key` | 200 `Integration` (`connected`, or `needs_attention` with `last_failure`) | — |
| GET `/v1/workspaces/{ws}/api-keys?limit=50&cursor=` (the source's) | `listApiKeys` | — | 200 `ApiKeyPage`, newest first | 422 |
| GET `/v1/workspaces/{ws}/api-keys/scopes` | `listApiKeyScopes` | — | 200 `ApiKeyScopeList` | — |
| POST `/v1/workspaces/{ws}/api-keys` (the source's) | `createApiKey` | `ApiKeyCreate`, `Idempotency-Key` | 201 `ApiKeyCreated` (the value once) | 422 (`/scopes`, `/expires_on`) |
| DELETE `/v1/workspaces/{ws}/api-keys/{keyId}` (the source's) | `revokeApiKey` | — (after O13) | 204 | 404 (already revoked) |

- `IntegrationList`: `data[]` (`Integration`), `kind_options[]` (`IntegrationKindOption`: `kind`, `category`, `label`, `fields[]` of `IntegrationField` `{ key, label, secret }`; `integrationFieldKeyValues`: `address`, `account`, `client_id`, `channel`, `secret`), `allowed_actions` (`integrationListAllowed_actionsValues`: `connect`), `withheld_actions`.
- `Integration`: `id`, `kind` (`IntegrationKind`, `integrationKindValues`: `servicenow`, `jira_service_management`, `other_ticketing`, `microsoft_teams`, `slack`), `category` (`integrationCategoryValues`: `ticketing`, `chat`, the card), `name`, `status` (`integrationStatusValues`: `connected`, `needs_attention`, `not_tested`), `last_tested_at` (null: "Not tested yet"), `last_failure` ("{name} didn't answer. {reason}"), `secret_set`, `allowed_actions` (`test`), `withheld_actions`.
- `IntegrationCreate` (all required, unused fields null): `kind`, `name` (up to 120), `address`, `account`, `client_id`, `channel`, `secret` (write-only). The form shows the fields its kind lists in `kind_options`.
- `ApiKeyPage`: `data[]` (`ApiKey`), `next_cursor`, `allowed_actions` (`create`), `withheld_actions`. `ApiKey`: `id`, `name`, `scopes[]` (`ApiKeyScope` `{ scope, label }`, "Read issues"), `expires_at`, `state` (`apiKeyStateValues`: `active`, `expired`, the warning Pill), `created_by` (`PersonRef` or null), `created_at`, `allowed_actions` (`revoke`), `withheld_actions`. Revoked keys leave the list.
- `ApiKeyScopeList`: `data[]` (`ApiKeyScope`), `max_expiry_days` (365, proposed). `ApiKeyCreate`: `name` (up to 100), `scopes[]` (1 to 20 codes), `expires_on` (a day in the workspace's zone). `ApiKeyCreated`: `key` (`ApiKey`), `secret` (the value, or null on a replay).
- Audit events `integration.connected`, `integration.tested`, `api_key.created`, `api_key.revoked`. Without `api_keys.manage` the key reads answer 403 and the card is hidden.

### J16 · Devices, and the field app's enrolment

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/devices?limit=50&cursor=` | `listDevices` | — | 200 `DevicePage`, never seen first, then oldest contact | 422 |
| GET `/v1/workspaces/{ws}/members?role=field_engineer` (the source's `GET /members`) | `listMembers` | — | 200 `MemberList` (up to 200, `truncated`; not paged) | 422 (another role) |
| POST `/v1/workspaces/{ws}/device-codes` | `issueDeviceCode` | `DeviceCodeCreate` `{ owner_id }`, `Idempotency-Key` | 201 `DeviceCodeIssued` (the code once) | 422 (`/owner_id`: not a field engineer) |
| DELETE `/v1/workspaces/{ws}/devices/{deviceId}` | `revokeDevice` | — (after O13) | 204 | 404 (already revoked) |
| POST `/v1/devices` (field app; the DID's `POST /devices`, FA-17) | `enrolDevice` | `DeviceEnrolment`, `Idempotency-Key`, `X-App-Version`; bearer `fieldSignIn` | 201 `DeviceEnrolled` (never the token) | 401 (`/problems/unauthenticated`, or `/problems/sign-in-too-old`), 403 `/problems/enrol-not-allowed`, 422 `DeviceCodeRefused` (`/problems/device-code-invalid` for unknown, used and expired alike; `/problems/device-code-other-person`), 426 `AppTooOld` (`AppTooOldProblem` with `min_app_version`), 429 |

- `DevicePage`: `data[]` (`Device`), `next_cursor`, `total`, `silent_count` (the banner's {count}), `allowed_actions` (`devicePageAllowed_actionsValues`: `issue_code`), `withheld_actions`.
- `Device`: `id`, `model`, `os`, `app_version`, `owner` (`PersonRef`), `enrolled_at`, `last_seen_at` (null: "Not seen yet"), `state` (`deviceStateValues`: `active`, `silent`), `silent_days` (null when active), `allowed_actions` (`revoke`), `withheld_actions`.
- `DeviceCodeIssued`: `code` (`XXXX-XXXX`, Crockford base 32, or null on a replay), `owner`, `expires_at`. A pending code is never listed.
- `DeviceEnrolment`: `code`, `device_token` (write-only, 43 base64url characters), `model`, `os_version`, `app_version`, `platform` (`deviceEnrolmentPlatformValues`: `android`, `ios`). `DeviceEnrolled`: `device_id`, `workspace` (`WorkspaceRef`), `user` (`PersonRef`).
- Audit events `device.code_issued`, `device.revoked`, `device.enrolled`. A revoked phone's next call answers 401 `device-revoked` and it wipes (0010 · R20); the device-token paths (`/v1/devices/me` and the sync) wait for the field app's batch.

### J17 · Deployment and model

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/deployment` | `getDeployment` | — | 200 `Deployment` | — |

- `Deployment`: `version`, `mode` (`deploymentModeValues`: `connected`, `air_gapped`), `model` (`DeploymentModel`: `name`, `runtime`, `deploymentModelRuntimeValues`: `ollama`, `vllm`), `updates[]` (`DeploymentUpdate` `{ version, released_at }`, newest first; empty is "CellScribe is up to date." and always empty when air-gapped), `checked_at` (null when air-gapped), `stale` (boolean, the stale banner). Read only; nothing is written.

### J18 · Plans and usage

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/subscription` | `getSubscription` | — | 200 `SubscriptionRead` | — |
| POST `/v1/organisations/{organisationId}/subscription/change` | `changePlan` | `PlanChangeRequest` `{ plan_id }`, `Idempotency-Key` | 200 `PlanChangeResult` | 409 `/problems/plan-change-waiting`, 422 (`/plan_id`: "You're already on this plan.") |
| POST `/v1/organisations/{organisationId}/payment-method/session` | `startPaymentSession` | `Idempotency-Key` | 201 `PaymentSession` `{ url, expires_at }` | — |
| GET `/v1/organisations/{organisationId}/usage?period=YYYY-MM` (the source's `GET /usage`) | `getUsage` | — | 200 `UsageReport` (not paged) | 422 |
| GET `/v1/organisations/{organisationId}/invoices?limit=50&cursor=` | `listInvoices` | — | 200 `InvoicePage`, newest first | 422 |
| GET `/v1/organisations/{organisationId}/invoices/{invoiceId}/download` | `downloadInvoice` | — | 200 `application/pdf` | — |

- `SubscriptionRead`: `subscription` (`Subscription` or null: "No plan on this organisation"), `allowed_actions` (`subscriptionReadAllowed_actionsValues`: `change_plan`, `update_card`, `download_invoices`), `withheld_actions` ("Ask an organisation admin."; `change_waiting`).
- `Subscription`: `plan` (`Plan`: `id`, `name`, `kind` (`planKindValues`: `pilot`, `subscription`, `invoice`), `price` (`Price` or null)), `status` (`subscriptionStatusValues`: `active`, `pilot`, `past_due`, `cancelled`), `period` (`BillingPeriod` `{ start, end }`), `renews_at`, `pilot_ends_at`, `limits[]` (`PlanLimit`: `id`, `label`, `used`, `limit` (null: "Included"), `unit`, `planLimitUnitValues`), `pending_change` (`PendingPlanChange` `{ plan_name, takes_effect_at }` or null), `available_plans[]` (`PlanOffer`: `id`, `name`, `price`, `cell_limit`, `takes_effect_at`), `payment_method` (`PaymentMethod`: `brand`, `last4`, `exp_month`, `exp_year`; or null).
- `Price`: `amount` (a number, two decimals), `currency` (ISO 4217), `per` (`pricePerValues`: `cell_month`, `month`, `year`).
- `PlanChangeResult`: `status` (`planChangeResultStatusValues`: `accepted`, `needs_payment`), `pending_change` (null while payment is needed), `redirect_url` (the provider's page, or null).
- `UsageReport`: `period`, `periods[]` (the Period select, newest first), `data[]` (`UsageRow`: `workspace_id`, `workspace_name`, `active_cells`, `reports`, `model_tokens`, each null when not counted, with `missing_reason`), `totals` (`UsageTotals`), `complete` (false: the partial banner), `counted_to`.
- `InvoicePage`: `data[]` (`Invoice`: `id`, `number`, `issued_at`, `amount`, `currency`), `next_cursor`.
- Audit events `subscription.change_requested`; the card change is recorded by the provider's webhook as `billing.payment_method_updated`. The API fixes the hosted page's return address; the web never sends one.

### J19 · Licence

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/organisations/{organisationId}/licence` (the source's `GET /licence`) | `getLicence` | — | 200 `LicenceRead` | — |
| POST `/v1/organisations/{organisationId}/licence` | `installLicence` | multipart `LicenceUpload` (`file`, JSON up to 1 MB), `Idempotency-Key` | 201 `LicenceRead` (the new licence) | 413 ("This file is too large."), 415 ("Choose a licence file."), 422 `LicenceRefused`: `/problems/licence-malformed`, `/problems/licence-signature-invalid`, `/problems/licence-wrong-organisation` |

- `LicenceRead`: `licence` (`Licence` or null: "No licence file"), `allowed_actions` (`licenceReadAllowed_actionsValues`: `upload`; kept in read-only mode), `withheld_actions`.
- `Licence`: `licensed_to`, `state` (`licenceStateValues`: `valid`, `expiring`, `grace`, `read_only`; the API's), `expires_at`, `read_only_from` (null while valid or expiring), `limits` (`LicenceLimits` `{ cells, workspaces }`, null: "The licence sets no limit."), `grace_days`, `key_id`, `features[]` (`LicenceFeature` `{ id, label }`).
- Audit event `licence.installed` on the organisation's chain; the old licence stays on record.

### K13 · Field visits

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/visits?day=&person=&state=&limit=50&cursor=` (the source's `GET /visits`) | `listVisits` | — | 200 `VisitPage` | 422 |
| POST `/v1/workspaces/{ws}/visits` | `planVisit` | `VisitCreate`, `Idempotency-Key` | 201 `Visit`, with an `ETag` | 422 `VisitRefused` (`/cell_ids/{n}` with `unknown_cells`, `/assignee_id`, `/change_id`) |
| PATCH `/v1/workspaces/{ws}/visits/{visitId}` | `assignVisit` | `VisitAssignment` `{ assignee_id }`, `If-Match` (`version`), `Idempotency-Key` | 200 `Visit`, with an `ETag` | 409 `/problems/visit-has-sessions` ("This visit has sessions now, so it stays with {name}."), 412, 422, 428 |
| GET `/v1/workspaces/{ws}/members?role=field_engineer` (J16's) | `listMembers` | — | the Engineer select, the form and the assign menu | — |
| GET `/v1/workspaces/{ws}/test-plans` | `listTestPlans` | — | 200 `TestPlanList` (not paged) | — |
| GET `/v1/workspaces/{ws}/changes/{changeId}/test-points?cells=` | `listTestPoints` | — | 200 `TestPointList` | 404 (K13's "That change isn't open for field tests."), 422 |
| GET `/v1/workspaces/{ws}/changes?verdict=waiting` (D9's) | `listChanges` | — | the Change select | — |
| GET `/v1/workspaces/{ws}/cells?q=&limit=10` (J9's) | `listCells` | — | the CellPicker; now also answers with `field` on | 403 (a field engineer) |

- `VisitPage`: `data[]` (`Visit`; "Not assigned" first, then by engineer's name, each by due time), `next_cursor` (a card's "Show more" pages with its `person`), `total`, `day`, `counts` (`VisitCounts`: `all`, `not_assigned`, `assigned`, `in_progress`, `done`; over the engineer filter, not the state filter), `allowed_actions` (`visitPageAllowed_actionsValues`: `plan`), `withheld_actions` ("Engineers plan and assign visits").
- `Visit`: `id`, `day`, `due_at`, `site` (`{ code }`), `cells[]` (`CellRef`), `kind` (`VisitKind`, `visitKindValues`: `issue`, `complaint`, `change`, `site`), `reason` (1 to 120), `change` (`VisitChange` `{ id, summary, ticket_ref }` or null), `test_plan` (`TestPlan` `{ id, name }`), `where` (`visitWhereValues`: `points`, `route`), `point_count`, `state` (`VisitState`, `visitStateValues`: `not_assigned`, `assigned`, `in_progress`, `done`), `assignee` (`PersonRef` or null), `sessions[]` (`VisitSession`: `id`, `started_at`, `ended_at`, `upload` (`SessionUpload`, `sessionUploadValues`: `receiving` "Arriving", `complete` "Synced"), `phase` (`SessionPhase`: `before`, `after` or null), `last_received_at`), `version`, `allowed_actions` (`visitAllowed_actionsValues`: `assign`, `reassign`), `withheld_actions` (`has_sessions`).
- `VisitCreate` (all required): `kind`, `reason`, `cell_ids` (1 to 50, one site), `due_at` (UTC from the day and time in the workspace's zone), `assignee_id` (or null: "Assign later"), `test_plan_id`, `where`, `change_id` (or null), `test_point_ids` (up to 12).
- `TestPointList`: `change_id`, `data[]` (`TestPoint`: `id`, `name`, `lat`, `lon`, `near_cell` (`CellRef`)), `not_enough` (`{ cells_without_place }` or null: Not enough data). `cells` goes comma-separated in one parameter, as Part A's `band`.
- Audit events `visit.planned`, `visit.assigned`. A field engineer reads only their own visits (rule 10).

### K14 · Field session

| Method and path | operationId | Request | 2xx | 4xx beyond the shared |
| --- | --- | --- | --- | --- |
| GET `/v1/workspaces/{ws}/sessions/{sessionId}` | `getFieldSession` | — | 200 `FieldSession` | 403 (a field engineer's session not assigned), 404 |
| GET `/v1/workspaces/{ws}/sessions/{sessionId}/track` | `getFieldSessionTrack` | — | 200 `SessionTrack` | 404 (a session at points) |
| GET `/v1/workspaces/{ws}/sessions/{sessionId}/samples?limit=50&cursor=` | `listFieldSessionSamples` | — | 200 `SessionSamplePage`, by time | 422 |
| GET `/v1/workspaces/{ws}/sessions/{sessionId}/export?format=xlsx` | `exportFieldSession` | — | 200 the workbook, with `Content-Disposition` | 422 `/problems/export-too-large` |

- `FieldSession`: `id`, `started_at`, `ended_at`, `test_plan`, `where` (`fieldSessionWhereValues`), `phase`, `visit` (`SessionVisit`: `id`, `day` (the crumb's `?day=`), `kind`, `reason`, `site` (`SessionSite`: `code`, `lat`, `lon`, `cells[] { id, name, band, azimuth_deg }`)), `recorded_by` (`PersonRef`), `device` (`{ model, os, app_version }`), `upload` (`SessionUploadStatus`: `state`, `samples_received`, `results_received`, `last_received_at`), `points[]` (`SessionPoint`), `results[]` (`SessionResult`), `nr_reporting` (`fieldSessionNr_reportingValues`: `full`, `anchor_only`, the NSA banner), `route` (`{ distance_m, sample_count }` or null), `validation` (`SessionValidation` or null), `allowed_actions` (`fieldSessionAllowed_actionsValues`: `export`), `withheld_actions` (`missing_capability`, `nothing_arrived`).
- `SessionPoint`: `id` (`?point=`), `number`, `lat`, `lon` (null: "No location fix"), `accuracy_m`, `at`, `serving` (`RadioReading` or null: "Not uploaded yet"). `RadioReading`: `cell` (`CellRef` or null), `rat` (`Rat`), `pci`, `band`, `rsrp_dbm`, `rsrq_db`, `sinr_db`; a null value is "Not reported by this phone".
- `SessionResult`: `id`, `point_id` (null on a route), `test` (`sessionResultTestValues`: `download`, `upload`, `latency`, `web`), `value` (null with `failure`), `unit` (`sessionResultUnitValues`: `Mbps`, `ms`, `s`), `jitter_ms`, `at`, `lat`, `lon`, `failure` (`{ code, text }`, `sessionResultFailureOneOf0CodeValues`: `did_not_finish`, `no_connection`; or null).
- `SessionValidation`: `change` (`VisitChange`), `phase` (`sessionValidationPhaseValues`: `before`, `after`), `verdict_state` (`ChangeVerdictState`, D9's pills), `window_end`, `verification` (`{ id, verdict, decided_at }` or null), `other_session` (`FieldSessionRef` or null: "No session yet"), `points[]` (`FieldPointResult`, D10's rows).
- `SessionTrack`: `session_id`, `distance_m`, `sample_count`, `line` (a GeoJSON LineString, longitude then latitude, at most 2,000 points), `times[]`. `SessionSamplePage`: `data[]` (`SessionSample`: `at`, `lat`, `lon`, `serving`), `next_cursor`, `total` ("Showing {shown} of {total} readings").
- Audit event `field_session.exported`. `SessionPhase` allows null, so it has no values array; use `sessionValidationPhaseValues` with null.

### Proposed (choices made here; each can change)

1. **J5 saves with PUT, the whole form** (J5 §7 names PUT), not a PATCH of changed fields: the mappings are replaced as a list. Recommendation: keep.
2. **J5's test answers at once with its result** (200 `SsoTest`), while J5-Q3 (the architect's) is open. Options: (a) as written; `group_count` is null when the provider returns no groups; (b) J5-Q3 (b), a full sign-in in a new window, which needs a start that returns an address and a later read of the result. Recommendation: (a) now; add the two calls if the architect picks (b).
3. **J5's lock-out rule** is a 409 `/problems/sso-not-tested` (J5-Q4 (a), the user's, still open). With (b) the API never answers it.
4. **A mapping names a workspace and a role** (J5-Q2 (a)), with `workspace_options`. With (b) `workspace_id` goes.
5. **A shown-once value is never replayed.** `ApiKeyCreated.secret` and `DeviceCodeIssued.code` are null on a replay of the same Idempotency-Key, so the value is never stored in the idempotency table; the web then says to revoke the key or issue a new code. Options: (a) as written; (b) keep the value encrypted for the 24-hour replay window; (c) no Idempotency-Key on these two POSTs, against the convention. Recommendation: (a); for the security reviewer to confirm.
6. **J15's connect form is one body with fields the API lists** (`kind_options[].fields`; J15-Q2, the architect's). Options: (a) as written; (b) a union body per kind. Recommendation: (a). J15-Q5's "Disconnect" is left out; with (b) there, add DELETE `/integrations/{integrationId}`.
7. **J15's scopes come from the API** (J15-Q3 (a)) with words; expiry is required, at most `max_expiry_days` (365, proposed). A key's `expired` state is the API's.
8. **J16's paths and code** (all inferred): GET `/devices`, DELETE `/devices/{deviceId}`, POST `/device-codes`, GET `/members?role=field_engineer` (the only role in V1). The code is K1's proposal, eight Crockford base-32 characters (40 bits); a 24-hour life is proposed (J16-Q1, the architect's). `last_seen_at` counts any call with the token (J16-Q2) and needs a column on `field.device`.
9. **The enrolment sits at `/v1/devices`**, outside the workspace and organisation bases (FA-17), with the new `fieldSignIn` scheme; the conventions test now allows that one path. Its "sign-in too old" refusal is 401 `/problems/sign-in-too-old`, as K1 proposes (K1-Q13, open), described on the shared 401.
10. **J17 is one read with a `stale` boolean**, not `StaleMark` (which dates files); J17-Q1 and Q4 (the architect's) decide where the facts come from.
11. **J18's paths** (inferred): `/subscription`, `/subscription/change` (200, no job, so not 202), `/payment-method/session`, `/usage?period=`, `/invoices`, `/invoices/{invoiceId}/download` (J18's name; G1 uses `/file`). Money is a number with an ISO 4217 code. Downloading is `download_invoices` on the subscription read, not on each row. A waiting change withholds `change_plan` with the existing `change_waiting`.
12. **J19's upload answers 201 with the new licence**, JSON up to 1 MB (J19-Q3), three 422 types, and stays allowed in read-only mode (J19-Q5).
13. **K13's one visits read** (0010 · K13-Q9): `person` takes a user ID or `unassigned`, so a card's "Show more" pages with its `person`; `counts` cover the engineer filter but not the state filter. K13's change list is D9's `listChanges?verdict=waiting` (K13 names `waiting_for_window`, which is not a D9 filter value). The cell search is J9's `listCells`, which now also answers with `field` on.
14. **K14's paths sit under the source's `/sessions`** (DID · Endpoints, where the phone posts; K14-Q7). Options: (a) `/sessions`; (b) `/field-sessions`, as the web route. Recommendation: (a).
15. **Two names settled between K13 and K14.** A session's phase is `before` or `after` (K14's words; K13 said `baseline` and `validation`); its upload is `receiving` or `complete` (ADR 0010; K14 said `arriving`). The web shows "Arriving" for `receiving`.
16. **K14's download is GET `/sessions/{sessionId}/export?format=xlsx`** (K14-Q1 (a)), which writes an audit event on a GET, as the replies and audit exports do.
17. **No live event is added.** K13 (§9) needs a visit or session change event and K14 (§9) one for arriving data; each would fail the web's event-fixture coverage test. K13 and K14 reload on mount and after their own writes; K14's validation card can follow the existing `job.progress` for `resource_type` `change` (Part B). Recommendation: add `visit.changed` and `field_session.received` with the first store that follows them, with their fixtures.
18. **The root file** gained 28 one-line path entries, one tag line (`field`) and the `fieldSignIn` scheme on its components line, under P260's exemption; nothing was compacted or reflowed.
19. **Who reads what (inferred):** `listMembers` under `members.read` (0010 · G11); `listTestPlans` under `visits.read`; `listTestPoints` under `changes.read` and `cells.read`; `listInvoices` under `usage.read`; `downloadInvoice` under `billing.manage`.
20. **The fresh two-step check is on J5's save only**, as ADR 0010's Values row lists. Connecting an integration and creating a key also hand out credentials. Options: (a) as written; (b) add the 10-minute check to `connectIntegration` and `createApiKey`. Recommendation: ask the security reviewer; not added. The security reviewer recommended (b) (S3), and W111 added it on the lead's instruction; see "Security fixes (W111)". The choice still goes in an ADR.
21. **J19 refuses a licence issued before the one in force** (security review S9; J19 open question, proposed): 422 `/problems/licence-older`, "This licence is older than the one in force. Ask for the latest file." Otherwise anyone with `licence.manage` could reinstall an older, validly signed file with lower limits or an earlier expiry. Options: (a) refuse, as written; (b) allow it with a confirmation, which needs a second call or a `confirm` field on the upload. Recommendation: (a).

**Still open in the specs, not settled here:** J5-Q1 to Q6, J15-Q1 to Q6, J16-Q1 to Q5, J17-Q1 to Q6, J18-Q1 to Q9, J19-Q1 to Q8, K13-Q1 to Q5, Q8 (in part) and Q10 to Q12, K14-Q1 to Q3 and Q6 to Q9, K1-Q13. The contract follows each spec's recommendation where it had to choose.

**Tests.** `test/conventions.test.ts` allows `/v1/devices` as a base path, adds `organisation-sso.yaml` to the fresh-check writes, 15 write files to its audit list and six schema files to its bounded-text list. `test/admin-field-shapes.test.ts` (new) checks that company sign-in reads never carry a secret, a replayed key creation has no value, missing usage and a failed test stay null with a reason, and the headers of the sign-in save, the assignment and the enrolment. Contract tests: 143 of 143 pass; the contract typecheck passes; the generated file matches `--check` with the Redocly rules; the rule checks pass on all 62 files touched. The web typecheck shows five errors, none from the contract: `ask` missing in `variant-catalog.ts`, `padding` on a prop in `answer-error.tsx`, an index type in `changes-verdict-chips.tsx`, `createMockIdempotency` not exported from `@/lib/mock` (`knowledge-service.mock.ts`), and a record type in `use-cover-note-save.ts`, all builders' files in progress.

No breaking change made. Additive: 28 new paths with 33 operations, two new `WithheldAction.code` values, six path and three query parameters, nine problem responses, one security scheme, one tag, about 80 schemas, and descriptions on `listCells` and `MfaRequiredProblem.max_age_minutes`. No existing fixture or mock stops matching. No fixture, mock or web file was written.

## Security fixes (W111)

Written 5 Dec 2026 from `reviews/3.8/security-review.md` (S2, S3, S4, S9, S11). Additive only; regenerated into `packages/contracts/generated/schema.ts`. What the web builder (W109) needs:

- **S3, fresh check on J15.** `createApiKey` and `connectIntegration` now answer 403 `MfaRequired` (`/problems/mfa-required`, `max_age_minutes: 10`) as well as `/problems/forbidden`. `operations["createApiKey"]["responses"][403]` and `operations["connectIntegration"]["responses"][403]` are now `components["responses"]["MfaRequired"]`. J15 shows the shared `FreshCheckBanner` through `needsFreshCheck` and keeps the form's input, as J5 does (J5's draft holds no secret). The mocks need an `mfaRequired` scenario for both writes. This supersedes Part C's Proposed 20 and its "Fresh two-step check" bullet.
- **S4, outbound calls.** The J5 test (`testSsoSettings`), `SsoSettingsUpdate.provider_url`, `SsoTestRequest.provider_url`, the J15 test (`testIntegration`) and `IntegrationCreate.address` now say: `https` only; private, loopback, link-local and metadata addresses are refused after DNS resolution and on every redirect (422 at `/provider_url` or `/address`, or a failed test). `SsoTest.reason` (`maxLength` 200) and `Integration.last_failure` (`maxLength` 300) are short texts the API maps, never the raw upstream body. The failed SSO test example now reads "The directory refused the client ID.", as `ssoFixtures.lastTestFailed`.
- **S9, older licence.** `LicenceRefused` gains the example `/problems/licence-older` (422, "This licence is older than the one in force. Ask for the latest file."), proposed (Part C, Proposed 21). `licence.fixtures.ts` (`licenceRejections`) and `licence-failure.ts` need an `older` entry when the user agrees.
- **S11, wording.** `exportFieldSession` follows K14's read's rules (403 for a field engineer's session not assigned to them); `addKnowledgeDocument` parses files as text only (no macros, embedded objects or remote fetches), and passages reach models only as quoted data.
- **S2, contract part.** The `IdempotencyKey` parameter says that for a write with `writeOnly` fields the API stores a hash of the request, never the body. The web part of S2 (the store's request keys) is W109's.

**Tests.** `test/conventions.test.ts` adds `api-keys.yaml` and `integrations.yaml` to its fresh-check writes. `test/security-shapes.test.ts` adds `saveSsoSettings`, `createApiKey` and `connectIntegration` to the operations that answer `MfaRequired` (`saveSsoSettings` was missing there since Part C), with `listApiKeys` and `testIntegration` as ones that do not, and a test that both J15 writes take the 10-minute body. Contract tests: 144 of 144 pass; the contract typecheck passes; the generated file matches `--check` with the Redocly rules; the rule checks pass on all 16 files touched. The web typecheck passes with no errors. The only type changes are the two 403s; the rest of the generated diff is descriptions and examples.
