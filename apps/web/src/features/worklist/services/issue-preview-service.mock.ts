import { onMockControlsChanged, problemFixtures } from "@/lib/mock";

import type { Issue } from "../lib/worklist-types";
import { issuesFixtures } from "../mocks/issues.fixtures";
import { failIf, failWith, read, variant } from "../mocks/mock-reads";
import {
  knownToIssueAnalysis,
  missingValuePreview,
  previewOf,
  withPreviewFields,
} from "../mocks/preview-issue";
import { worklistProblems } from "../mocks/worklist-problems";
import type { IssuePreviewService } from "./issue-preview-service";
import { issuesService } from "@/features/worklist/services/issues-service.mock";

function failures() {
  failIf("previewNotFound", worklistProblems.notFound);
  failIf("previewForbidden", problemFixtures.forbidden);
  failIf("previewFails");
  failIf("previewRateLimited", problemFixtures.rateLimited);
}

function preview(issueId: string, held: Issue | null): Issue {
  failures();
  if (variant() === "previewMissingValue") {
    const shown = missingValuePreview() ?? failWith(worklistProblems.notFound);
    return { ...shown, id: issueId };
  }
  if (variant() === "previewNotEnoughData") {
    const shown = withPreviewFields(issuesFixtures.notEnoughData);
    return structuredClone({ ...shown, id: issueId });
  }
  if (held) return withPreviewFields(held);
  return previewOf(issueId) ?? failWith(worklistProblems.notFound);
}

export const issuePreviewService: IssuePreviewService = {
  getPreview: async (workspaceId, issueId) => {
    const held = knownToIssueAnalysis(issueId)
      ? await issuesService.getIssue(workspaceId, issueId)
      : null;
    return read(workspaceId, () => preview(issueId, held));
  },
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock O16 read: D4's issue where D4 knows it, else the worklist row's, with triage and impact, and its failures on demand.
