import type { components } from "@cellscribe/contracts";

type Schemas = components["schemas"];

export type Issue = Schemas["Issue"];
export type IssueCause = Schemas["Cause"];
export type CauseLabel = Schemas["CauseLabel"];
export type CauseLabelRequest = Schemas["CauseLabelRequest"];
export type CauseVerdictValue = Schemas["CauseVerdict"];
export type CauseFamily = Schemas["CauseFamilyPage"]["data"][number];
export type CauseFamilyPage = Schemas["CauseFamilyPage"];
export type Fact = Schemas["Fact"];
export type FactRowPage = Schemas["FactRowPage"];
export type FactRow = Schemas["FactRow"];
export type FactLoad = Schemas["FactLoad"];
export type IssueEvidence = Schemas["Evidence"];
export type FaultSignature = Schemas["FaultSignatureMatch"];
export type IssuePage = Schemas["IssuePage"];
export type IssueRow = Schemas["IssueRow"];
export type LikelyCause = Schemas["LikelyCause"];
export type Note = Schemas["Note"];
export type NoteApproval = Schemas["NoteApproval"];
export type NotePage = Schemas["NotePage"];
export type NoteListItem = Schemas["NoteListItem"];
export type NoteUpdate = Schemas["NoteUpdate"];
export type NumberCheck = Schemas["NumberCheck"];
export type Segment = Schemas["Segment"];
export type SuggestedAction = Schemas["SuggestedAction"];
export type EpisodePage = Schemas["EpisodePage"];
export type Episode = Schemas["Episode"];
export type CellSeries = Schemas["CellSeries"];
export type Severity = Schemas["Severity"];
export type Spark = Schemas["Spark"];
export type WithheldAction = Schemas["WithheldAction"];
export type Approval = Schemas["Approval"];
export type ApprovalDecision = Schemas["ApprovalDecision"];

export type IssueQuery = {
  day?: string | null;
  runId?: string;
  severity?: Severity | null;
  group?: string | null;
  onePerEpisode?: boolean;
  limit: number;
  cursor?: string | null;
};

export type SeriesQuery = {
  cellId: number;
  kpi: string;
  from: string;
  to: string;
  grain: "day" | "hour";
};
// The worklist's contract types (D1, E6, D4) under short names, and the queries its services take.
