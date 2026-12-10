import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";
import type * as z from "@/lib/zod";

import {
  cellPageSchema,
  coverNoteSchema,
  packApprovalSchema,
  packPageSchema,
  packSchema,
} from "../schemas/compliance-pack-schema";
import type { CompliancePacksService } from "./compliance-packs-service";

const root = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;
const packs = (workspaceId: string) => `${root(workspaceId)}/compliance-packs`;
const pack = (workspaceId: string, packId: string) =>
  `${packs(workspaceId)}/${pathSegment(packId)}`;

function parsed<T>(schema: z.ZodMiniType<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const compliancePacksService: CompliancePacksService = {
  async list(workspaceId, cursor) {
    const response = await http.get<unknown>(packs(workspaceId), {
      params: { limit: 20, cursor: cursor ?? undefined },
    });
    return parsed(packPageSchema, response.data, "compliance packs");
  },
  async get(workspaceId, packId) {
    const response = await http.get<unknown>(pack(workspaceId, packId));
    return parsed(packSchema, response.data, "compliance pack");
  },
  async cells(workspaceId, packId, { kpi, cursor }) {
    const path = `${pack(workspaceId, packId)}/cells`;
    const response = await http.get<unknown>(path, {
      params: { kpi: kpi ?? undefined, limit: 10, cursor: cursor ?? undefined },
    });
    return parsed(cellPageSchema, response.data, "pack cells");
  },
  async saveCoverNote(workspaceId, packId, text, options) {
    const path = `${pack(workspaceId, packId)}/cover-note`;
    const response = await http.patch<unknown>(
      path,
      { text },
      { headers: writeHeaders(options) },
    );
    return parsed(coverNoteSchema, response.data, "cover note");
  },
  async submit(workspaceId, packId, contentHash, options) {
    const path = `${pack(workspaceId, packId)}/approval`;
    const response = await http.post<unknown>(
      path,
      { content_hash: contentHash },
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    return parsed(packApprovalSchema, response.data, "pack approval");
  },
  async decide(workspaceId, approvalId, body, options) {
    const path = `${root(workspaceId)}/approvals/${pathSegment(approvalId)}/decision`;
    await http.post<unknown>(path, body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
  },
};
// The live compliance packs service: GET /compliance-packs, one pack and its cells, PATCH its cover note, POST its approval and decision.
