import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { IssueLabel } from "../schemas/question";
import { issuesService } from "../services";

export function askIssueSource(
  workspaceId: string,
  issueId: string,
): ReadSource<IssueLabel> {
  return {
    key: `ask.issue:${workspaceId}:${issueId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<IssueLabel>(
        async ({ signal }) => ({
          data: await issuesService.getIssueLabel(workspaceId, issueId, {
            signal,
          }),
        }),
        { isEmpty: () => false },
      ),
  };
}
// D11's read of the issue in context (D11 §6): the label of the chip "About {cell} · {KPI} · {day}", by the address's ?issue=.
