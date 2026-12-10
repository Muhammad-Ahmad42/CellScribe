import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  cellMatchPageSchema,
  changePageSchema,
  changeRegisteredSchema,
  kpiPageSchema,
} from "../schemas/changes-schema";
import type { ChangesService } from "./changes-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const changesService: ChangesService = {
  async listChanges(workspaceId, filters, options) {
    const { verdict, cursor, limit } = filters;
    const response = await http.get<unknown>(`${base(workspaceId)}/changes`, {
      params: { verdict, cursor, limit },
      signal: options?.signal,
    });
    const parsed = changePageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("changes");
  },
  async registerChange(workspaceId, body, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/changes`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = changeRegisteredSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("new change");
  },
  async searchCells(workspaceId, query, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/cells`, {
      params: { q: query, limit: 10 },
      signal: options?.signal,
    });
    const parsed = cellMatchPageSchema.safeParse(response.data);
    if (!parsed.success) return broken("cells");
    return parsed.data.data.map(({ id, name, site }) => ({
      id,
      name,
      site: site?.code ?? null,
    }));
  },
  async listKpis(workspaceId, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/kpis`, {
      signal: options?.signal,
    });
    const parsed = kpiPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("KPIs");
  },
};
// The live changes service: GET and POST …/changes, GET …/cells?q= and GET …/kpis through lib/http, parsed with Zod.
