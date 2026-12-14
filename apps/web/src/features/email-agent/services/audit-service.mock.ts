import { onMockControlsChanged, runMock } from "@/lib/mock";
import { mockMember } from "@/lib/session/mocks/mock-member";

import { mockRun } from "../mocks/agent-runs-mock-state";
import { fail, REPLY_SOURCE as SOURCE } from "../mocks/reply-problems";
import { auditOf } from "../mocks/run-audit";
import { subscribeWalks } from "../mocks/run-walks";
import type { AuditService } from "./audit-service";

function read(workspaceId: string, runId: string) {
  if (!mockMember(workspaceId)?.can("audit.read")) fail("decisionForbidden");
  return auditOf(mockRun(workspaceId, runId));
}

export const auditService: AuditService = {
  listForRun: (workspaceId, runId) =>
    runMock(SOURCE, () => read(workspaceId, runId), {
      empty: { data: [], total: 0, next_cursor: null, actor_label: null },
    }),
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener);
    const walks = subscribeWalks(listener);
    return () => {
      controls();
      walks();
    };
  },
};
// The mock audit service: the newest five entries of an agent run, readable only with the audit capability, under the scenario.
