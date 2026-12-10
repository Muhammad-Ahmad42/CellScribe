import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  sitesImportAcceptedSchema,
  sitesImportPageSchema,
  sitesRejectPageSchema,
  type TopologyImportAccepted,
  type TopologyImportPage,
  type TopologyRejectPage,
} from "../schemas/sites-import-schema";
import {
  type CellNeighbours,
  cellNeighboursSchema,
  type CellPage,
  cellPageSchema,
  type CellRow,
  cellRowSchema,
  type Group,
  groupPageSchema,
} from "../schemas/sites-schema";
import type { SitesService } from "./sites-service";

const UPLOAD_TIMEOUT_MS = 600_000;
const GROUPS_LIMIT = 200;

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;
const cellPath = (workspaceId: string, cellId: number) =>
  `${base(workspaceId)}/cells/${pathSegment(String(cellId))}`;

function checked<T>(
  schema: { safeParse(data: unknown): { success: boolean } },
  data: unknown,
  what: string,
): T {
  if (schema.safeParse(data).success) return data as T;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const sitesService: SitesService = {
  async list(workspaceId, filters, context) {
    const { q, rat, region, cluster, limit, cursor } = filters;
    const response = await http.get<unknown>(`${base(workspaceId)}/cells`, {
      params: { q: q || undefined, rat, region, cluster, limit, cursor },
      signal: context?.signal,
    });
    return checked<CellPage>(cellPageSchema, response.data, "cells");
  },
  async groups(workspaceId, context) {
    const response = await http.get<unknown>(`${base(workspaceId)}/groups`, {
      params: { limit: GROUPS_LIMIT },
      signal: context?.signal,
    });
    const page = checked<{ data: Group[] }>(
      groupPageSchema,
      response.data,
      "groups",
    );
    return page.data;
  },
  async neighbours(workspaceId, cellId, context) {
    const path = `${cellPath(workspaceId, cellId)}/neighbours`;
    const response = await http.get<unknown>(path, { signal: context?.signal });
    return checked<CellNeighbours>(
      cellNeighboursSchema,
      response.data,
      "neighbours",
    );
  },
  async correct(workspaceId, cellId, change, options) {
    const response = await http.patch<unknown>(
      cellPath(workspaceId, cellId),
      change,
      {
        headers: writeHeaders(options),
      },
    );
    return checked<CellRow>(cellRowSchema, response.data, "cell");
  },
  async importFile(workspaceId, file, options) {
    const body = new FormData();
    body.append("file", file);
    const { idempotencyKey, signal } = options;
    const response = await http.post<unknown>(
      `${base(workspaceId)}/topology-imports`,
      body,
      {
        headers: writeHeaders({ idempotencyKey, ifMatch: null }),
        signal,
        timeout: UPLOAD_TIMEOUT_MS,
      },
    );
    return checked<TopologyImportAccepted>(
      sitesImportAcceptedSchema,
      response.data,
      "import",
    );
  },
  async latestImport(workspaceId) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/topology-imports`,
      {
        params: { limit: 1 },
      },
    );
    return checked<TopologyImportPage>(
      sitesImportPageSchema,
      response.data,
      "import",
    );
  },
  async rejects(workspaceId, importId) {
    const path = `${base(workspaceId)}/topology-imports/${pathSegment(importId)}/rejects`;
    const response = await http.get<unknown>(path, { params: { limit: 50 } });
    return checked<TopologyRejectPage>(
      sitesRejectPageSchema,
      response.data,
      "skipped rows",
    );
  },
};
// The live J9 service: cells, groups and neighbours, PATCH a cell with If-Match, J7's topology import; each answer checked by Zod.
