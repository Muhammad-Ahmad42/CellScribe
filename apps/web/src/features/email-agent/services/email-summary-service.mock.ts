import { onMockControlsChanged } from "@/lib/mock";

import { emailsService } from "@/features/email-agent/services/emails-service.mock";

import { shapeSummary } from "../mocks/overview-summary";
import type { EmailSummaryService } from "./email-summary-service";

export const emailSummaryService: EmailSummaryService = {
  getSummary: async (workspaceId, day, options) =>
    shapeSummary(
      await emailsService.getSummary(workspaceId, day, options),
      workspaceId,
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock email summary service: F2's mock summary, shaped for F1's variants and the stale scenario.
