import { appError } from "@/lib/errors";
import { displayName } from "@/lib/format";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  type AuditChain,
  type AuditCheckAccepted,
  type AuditEntryPage,
  type AuditEventDetail,
  type AuditFilters,
  auditAcceptedSchema,
  auditChainSchema,
  auditDetailSchema,
  auditPageSchema,
} from "../schemas/audit-schema";
import type { AuditService } from "./audit-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/audit`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

const UNSAFE = /[\u0000-\u001f\u007f\\/]/g;
const FALLBACK = "audit-log.csv";

function fileName(disposition: unknown): string {
  if (typeof disposition !== "string") return FALLBACK;
  const sent = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "";
  const name = displayName(sent).replace(UNSAFE, "").trim();
  return name.toLowerCase().endsWith(".csv") ? name : FALLBACK;
}

const query = ({ actor, kind, since, until }: AuditFilters) => ({
  actor,
  kind,
  since,
  until,
});

export const auditService: AuditService = {
  async list(workspaceId, filters, context) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: {
        ...query(filters),
        limit: filters.limit,
        cursor: filters.cursor,
      },
      signal: context?.signal,
    });
    const ok = auditPageSchema.safeParse(response.data).success;
    return ok ? (response.data as AuditEntryPage) : broken("audit");
  },
  async get(workspaceId, seq, context) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/${pathSegment(String(seq))}`,
      { signal: context?.signal },
    );
    const ok = auditDetailSchema.safeParse(response.data).success;
    return ok ? (response.data as AuditEventDetail) : broken("audit event");
  },
  async chain(workspaceId, context) {
    const response = await http.get<unknown>(`${base(workspaceId)}/chain`, {
      signal: context?.signal,
    });
    const ok = auditChainSchema.safeParse(response.data).success;
    return ok ? (response.data as AuditChain) : broken("audit chain");
  },
  async verify(workspaceId, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/verify`,
      undefined,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const ok = auditAcceptedSchema.safeParse(response.data).success;
    return ok ? (response.data as AuditCheckAccepted) : broken("chain check");
  },
  async exportCsv(workspaceId, filters) {
    const response = await http.get<Blob>(`${base(workspaceId)}/export`, {
      params: query(filters),
      responseType: "blob",
    });
    const disposition: unknown = response.headers["content-disposition"];
    const blob = new Blob([response.data], { type: "text/csv" });
    return { name: fileName(disposition), blob };
  },
};
// The live audit service: GET …/audit, …/audit/{seq}, …/audit/chain and …/audit/export, POST …/audit/verify, each answer checked by Zod.
