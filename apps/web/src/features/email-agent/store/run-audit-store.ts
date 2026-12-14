import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { AuditEntryPage } from "../schemas/run-audit-schema";
import { auditService } from "../services";

export function runAuditSource(
  workspaceId: string,
  runId: string,
): ReadSource<AuditEntryPage> {
  return {
    key: `emailAgent.runAudit:${workspaceId}:${runId}`,
    events: [
      "approval.decided",
      "reply.updated",
      "agent_run.updated",
      "reset",
    ],
    create: () =>
      createResourceStore<AuditEntryPage>(
        async ({ signal }) => ({
          data: await auditService.listForRun(workspaceId, runId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: auditService.subscribe },
      ),
  };
}
// F3's audit read (F3 §6): the newest five entries an agent run wrote, read again as the run moves on.
