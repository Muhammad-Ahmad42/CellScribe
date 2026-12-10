import type { EmailSummary } from "../schemas/email-summary-schema";

export interface SummaryReadOptions {
  signal?: AbortSignal;
}

export interface EmailSummaryService {
  getSummary(
    workspaceId: string,
    day?: string,
    options?: SummaryReadOptions,
  ): Promise<EmailSummary>;
  subscribe?(listener: () => void): () => void;
}
// The email summary service (F1 §6): one day's incoming email by type and outcome, and the mock's change signal.
