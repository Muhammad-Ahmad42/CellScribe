import type { WriteOptions } from "@/lib/store";

import type {
  AssigneeList,
  IssueTriage,
  IssueTriageBatch,
  IssueTriageResults,
  IssueTriageUpdate,
  WorklistPage,
  WorklistQuery,
} from "../lib/worklist-page-types";

export interface WorklistPageService {
  listWorklist(
    workspaceId: string,
    query: WorklistQuery,
  ): Promise<WorklistPage>;
  triageIssues(
    workspaceId: string,
    batch: IssueTriageBatch,
    options: WriteOptions,
  ): Promise<IssueTriageResults>;
  updateTriage(
    workspaceId: string,
    issueId: string,
    change: IssueTriageUpdate,
    options: WriteOptions,
  ): Promise<IssueTriage>;
  listAssignees(workspaceId: string): Promise<AssigneeList>;
  subscribe?(listener: () => void): () => void;
  onChanged?(listener: () => void): () => void;
}
// The worklist page service (D2, O16): the ranked page of a day, the bulk and single triage writes, and the people to assign.
