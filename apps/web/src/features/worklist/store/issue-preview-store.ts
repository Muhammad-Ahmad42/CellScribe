import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { Issue } from "../lib/worklist-types";
import { issuePreviewService } from "../services";

export const previewKey = (issueId: string) => `worklist.preview:${issueId}`;

export function createPreviewStore(
  workspaceId: string,
  issueId: string,
): ResourceStore<Issue> {
  return createResourceStore(
    async () => {
      const issue = await issuePreviewService.getPreview(workspaceId, issueId);
      const stale = issue.stale
        ? { lastArrivedAt: issue.stale.last_file_at, expectedBy: null }
        : null;
      return { data: issue, stale };
    },
    { isEmpty: () => false, invalidatedBy: issuePreviewService.subscribe },
  );
}
// O16's store (O16 §6): one issue by ID, kept for the visit so the preview reopens at once, with its stale mark.
