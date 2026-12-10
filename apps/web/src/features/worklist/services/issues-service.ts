import type { WriteOptions } from "@/lib/store";

import type {
  CauseLabel,
  CauseLabelRequest,
  Issue,
  IssuePage,
  IssueQuery,
} from "../lib/worklist-types";

export interface IssuesService {
  getIssue(workspaceId: string, issueId: string): Promise<Issue>;
  listIssues(workspaceId: string, query: IssueQuery): Promise<IssuePage>;
  labelCause(
    workspaceId: string,
    issueId: string,
    body: CauseLabelRequest,
    options: WriteOptions,
  ): Promise<CauseLabel>;
  subscribe?(listener: () => void): () => void;
}
// The issues service (D4, D1, E6): one issue, a ranked page of issues, and a cause label from D4 and O8.
