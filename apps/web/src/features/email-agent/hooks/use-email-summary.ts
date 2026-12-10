"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { EmailSummary } from "../schemas/email-summary-schema";
import { emailSummarySource } from "../store/email-summary-store";

export function useEmailSummary(
  workspaceId: string,
  day: string,
): ReadView<EmailSummary> {
  return useRead(emailSummarySource(workspaceId, day));
}
// F1's read of the day's summary, in the workspace's zone.
