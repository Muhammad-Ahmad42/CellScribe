import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  loadCellPageSchema,
  loadHealthSchema,
  rejectPageSchema,
} from "../schemas/load-health-schema";
import { loadPageSchema } from "../schemas/load-schema";
import type { LoadsService } from "./loads-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/loads`;

const loadPath = (workspaceId: string, loadId: string) =>
  `${base(workspaceId)}/${pathSegment(loadId)}`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const loadsService: LoadsService = {
  async getLatestLoad(workspaceId, options) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: { limit: 1 },
      signal: options?.signal,
    });
    return parsed(loadPageSchema, response.data, "loads");
  },
  async getLoad(workspaceId, loadId, options) {
    const response = await http.get<unknown>(loadPath(workspaceId, loadId), {
      signal: options?.signal,
    });
    return parsed(loadHealthSchema, response.data, "load");
  },
  async listLoadCells(workspaceId, loadId, options) {
    const { find, cursor, limit, signal } = options ?? {};
    const response = await http.get<unknown>(
      `${loadPath(workspaceId, loadId)}/cells`,
      { params: { q: find || undefined, cursor, limit }, signal },
    );
    return parsed(loadCellPageSchema, response.data, "load cells");
  },
  async listLoadRejects(workspaceId, loadId, options) {
    const { cursor, limit, signal } = options ?? {};
    const response = await http.get<unknown>(
      `${loadPath(workspaceId, loadId)}/rejects`,
      { params: { cursor, limit }, signal },
    );
    return parsed(rejectPageSchema, response.data, "rejected rows");
  },
};
// The live loads service: GET …/loads, …/loads/{id}, its /cells and /rejects through lib/http, each parsed with Zod.
