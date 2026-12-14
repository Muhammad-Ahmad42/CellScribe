import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { EmailSummary } from "../schemas/email-summary-schema";
import { emailSummaryService } from "../services";
import type { EmailSummaryService } from "../services/email-summary-service";

export function emailSummarySource(
  workspaceId: string,
  day: string,
  service: EmailSummaryService = emailSummaryService,
): ReadSource<EmailSummary> {
  return {
    key: `emailAgent.summary:${workspaceId}:${day}`,
    events: [
      "approval.requested",
      "approval.decided",
      "reply.updated",
      "agent_run.updated",
      "quarantine.changed",
      "reset",
    ],
    create: () =>
      createResourceStore<EmailSummary>(
        async ({ signal }) => ({
          data: await service.getSummary(workspaceId, day, { signal }),
        }),
        { invalidatedBy: service.subscribe },
      ),
  };
}
// The store of one day's email summary in one workspace (F1 §6): read once per visit, refreshed on approval, reply and reset events.
