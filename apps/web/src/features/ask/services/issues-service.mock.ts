import { runMock } from "@/lib/mock";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { askProblems } from "../mocks/ask-problems";
import { ASK_SOURCE, failAsk } from "../mocks/ask-source";
import { issueNr0412 } from "../mocks/issues.fixtures";
import type { IssuesService } from "./issues-service";

export const issuesService: IssuesService = {
  getIssueLabel: (workspaceId, issueId) =>
    runMock(ASK_SOURCE, () => {
      if (workspaceId !== NORTH.id) failAsk(askProblems.notFound);
      return { ...structuredClone(issueNr0412), id: issueId };
    }),
};
// The mock issues service of D11: North's reference issue as the label of whichever issue is in context; 404 for another workspace.
