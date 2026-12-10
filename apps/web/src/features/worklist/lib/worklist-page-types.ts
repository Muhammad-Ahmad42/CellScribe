import type { components, operations } from "@cellscribe/contracts";

type Schemas = components["schemas"];

export type WorklistPage = Schemas["WorklistPage"];
export type WorklistRow = WorklistPage["data"][number];
export type WorklistIssueRow = Schemas["WorklistIssueRow"];
export type WorklistEpisodeRow = Schemas["WorklistEpisodeRow"];
export type IssueTriage = Schemas["IssueTriage"];
export type EpisodeTriage = Schemas["EpisodeTriage"];
export type IssueTriageState = Schemas["IssueTriageState"];
export type IssueTriageUpdate = Schemas["IssueTriageUpdate"];
export type IssueTriageBatch = Schemas["IssueTriageBatch"];
export type IssueTriageResults = Schemas["IssueTriageResults"];
export type DismissReason = Schemas["DismissReason"];
export type TriageAction = IssueTriage["allowed_actions"][number];
export type AssigneeList = Schemas["AssigneeList"];
export type PersonRef = Schemas["PersonRef"];
export type IgnoredFilter = Schemas["IgnoredFilter"];
export type Group = Schemas["Group"];
export type GroupPage = Schemas["GroupPage"];
export type KpiDefinition = Schemas["KpiDefinition"];
export type KpiPage = Schemas["KpiPage"];
export type BandList = Schemas["BandList"];

export type WorklistSort = NonNullable<
  NonNullable<operations["listWorklist"]["parameters"]["query"]>["sort"]
>;

export type IssueFilters = {
  group: string | null;
  band: string[];
  severity: Schemas["Severity"][];
  kpi: string | null;
  cause: string[];
};

export type WorklistQuery = IssueFilters & {
  day: string | null;
  sort: WorklistSort;
  q: string | null;
  signature: string | null;
  limit: number;
  cursor: string | null;
};
// D2's, O15's and O16's contract types under short names, and the worklist query the page sends.
