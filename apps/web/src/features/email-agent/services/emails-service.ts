import type { Email } from "../schemas/email-schema";
import type { EmailSummary } from "../schemas/email-summary-schema";
import type {
  EmailPage,
  EmailState,
  EmailType,
} from "../schemas/emails-schema";

export interface EmailFilters {
  type?: EmailType;
  state?: EmailState;
  day?: string;
  cursor?: string;
  limit?: number;
}

export interface EmailReadOptions {
  signal?: AbortSignal;
}

export interface EmailsService {
  listEmails(
    workspaceId: string,
    filters: EmailFilters,
    options?: EmailReadOptions,
  ): Promise<EmailPage>;
  getEmail(
    workspaceId: string,
    emailId: string,
    options?: EmailReadOptions,
  ): Promise<Email>;
  getSummary(
    workspaceId: string,
    day?: string,
    options?: EmailReadOptions,
  ): Promise<EmailSummary>;
  subscribe?(listener: () => void): () => void;
}
// The emails service (F2, F1, F3 §6): a page of emails with F2's filters, one email, and a day's summary, and the mock's change signal.
