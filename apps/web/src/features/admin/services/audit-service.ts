import type { FetchContext, WriteOptions } from "@/lib/store";

import type {
  AuditChain,
  AuditCheckAccepted,
  AuditEntryPage,
  AuditEventDetail,
  AuditFilters,
} from "../schemas/audit-schema";

export interface AuditFile {
  name: string;
  blob: Blob;
}

export interface AuditService {
  list(
    workspaceId: string,
    filters: AuditFilters,
    context?: FetchContext,
  ): Promise<AuditEntryPage>;
  get(
    workspaceId: string,
    seq: number,
    context?: FetchContext,
  ): Promise<AuditEventDetail>;
  chain(workspaceId: string, context?: FetchContext): Promise<AuditChain>;
  verify(
    workspaceId: string,
    options: WriteOptions,
  ): Promise<AuditCheckAccepted>;
  exportCsv(workspaceId: string, filters: AuditFilters): Promise<AuditFile>;
  subscribe?(listener: () => void): () => void;
}
// J14's audit service (J14 §6): the events page, one event, the chain, a chain check and the CSV export. Nothing edits or deletes an event.
