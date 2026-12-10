import { emailsService } from "./emails-service.http";
import type { EmailSummaryService } from "./email-summary-service";

export const emailSummaryService: EmailSummaryService = {
  getSummary: (workspaceId, day, options) =>
    emailsService.getSummary(workspaceId, day, options),
};
// The live email summary service: F2's GET …/emails/summary, which F1 reads as it is.
