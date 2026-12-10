import type { MailboxPage } from "../schemas/mailbox-schema";

export interface MailboxReadOptions {
  signal?: AbortSignal;
}

export interface MailboxesService {
  listMailboxes(
    workspaceId: string,
    options?: MailboxReadOptions,
  ): Promise<MailboxPage>;
  subscribe?(listener: () => void): () => void;
}
// The mailboxes service (F1 §6): the workspace's connected mailboxes with their state, and the mock's change signal.
