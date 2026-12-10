import type { AuditEntryPage } from "../schemas/run-audit-schema";

export interface AuditReadOptions {
  signal?: AbortSignal;
}

export interface AuditService {
  listForRun(
    workspaceId: string,
    runId: string,
    options?: AuditReadOptions,
  ): Promise<AuditEntryPage>;
  subscribe?(listener: () => void): () => void;
}
// The audit service (F3 §6): the newest five entries an agent run wrote, and the mock's change signal.
