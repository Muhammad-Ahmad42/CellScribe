import type { Issue } from "../lib/worklist-types";

export interface IssuePreviewService {
  getPreview(workspaceId: string, issueId: string): Promise<Issue>;
  subscribe?(listener: () => void): () => void;
}
// O16's read (O16 §6): D4's GET /issues/{issueId}, with the optional triage, impact and missing-value fields the preview shows.
