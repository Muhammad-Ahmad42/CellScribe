import { onMockControlsChanged } from "@/lib/mock";

import type { Issue, IssueQuery } from "../lib/worklist-types";
import { derivedIssue, rowById } from "../mocks/derived-issue";
import { issuesFixtures } from "../mocks/issues.fixtures";
import { issuePage } from "../mocks/mock-lists";
import { keepLabel, withLabels } from "../mocks/mock-labels";
import { failIf, failWith, isMvp, read, variant } from "../mocks/mock-reads";
import { worklistProblems } from "../mocks/worklist-problems";
import type { IssuesService } from "./issues-service";

function referenceIssue(): Issue {
  const chosen = variant();
  if (chosen === "issueMinor") return issuesFixtures.minor;
  if (chosen === "issueSuperseded") return issuesFixtures.superseded;
  if (chosen === "issueOnItsOwn") return issuesFixtures.onItsOwn;
  return isMvp() ? issuesFixtures.nr04122Mvp : issuesFixtures.nr04122;
}

function baseIssue(issueId: string): Issue {
  if (issueId === issuesFixtures.nr04122.id) return referenceIssue();
  if (issueId === issuesFixtures.notEnoughData.id) {
    return issuesFixtures.notEnoughData;
  }
  const row = rowById(issueId);
  return row ? derivedIssue(row) : failWith(worklistProblems.notFound);
}

function issue(issueId: string): Issue {
  failIf("issueNotFound", worklistProblems.notFound);
  return structuredClone(withLabels(baseIssue(issueId)));
}

function page(query: IssueQuery) {
  failIf("issuesFails");
  return issuePage(query);
}

export const issuesService: IssuesService = {
  getIssue: (workspaceId, issueId) =>
    read(workspaceId, () => issue(issueId), {
      empty: issuesFixtures.notEnoughData,
      partial: issuesFixtures.partial,
      stale: issuesFixtures.stale,
    }),
  listIssues: (workspaceId, query) =>
    read(workspaceId, () => page(query), {
      empty: issuesFixtures.run17NovNone,
    }),
  labelCause: (workspaceId, issueId, body) =>
    read(workspaceId, () => keepLabel(withLabels(baseIssue(issueId)), body)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock issues service: North's issues by ID, 404 for any other, ranked pages filtered and paged, and cause labels kept in memory.
