import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";
import type * as z from "@/lib/zod";

import {
  columnMapSchema,
  fileLoadAcceptedSchema,
  sourceTestAcceptedSchema,
  sourceTabsSchema,
  sourceTestSchema,
  testRejectPageSchema,
} from "../schemas/column-map-schema";
import {
  kpiFormulaPageSchema,
  kpiFormulaSchema,
} from "../schemas/kpi-formula-schema";
import type { ColumnMapService, SourceRef } from "./column-map-service";

const workspace = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

const source = ({ workspaceId, sourceId }: SourceRef) =>
  `${workspace(workspaceId)}/sources/${pathSegment(sourceId)}`;

function parsed<T>(schema: z.ZodMiniType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", {
    title: "The file formats answer broke the contract.",
  });
}

export const columnMapService: ColumnMapService = {
  async listSources(workspaceId, options) {
    const response = await http.get<unknown>(
      `${workspace(workspaceId)}/sources`,
      { signal: options?.signal },
    );
    return parsed(sourceTabsSchema, response.data);
  },
  async get(ref, options) {
    const response = await http.get<unknown>(`${source(ref)}/column-map`, {
      signal: options?.signal,
    });
    return {
      data: parsed(columnMapSchema, response.data),
      version: versionOf(response),
    };
  },
  async save(ref, body, options) {
    const response = await http.patch<unknown>(
      `${source(ref)}/column-map`,
      body,
      {
        headers: writeHeaders(options),
      },
    );
    return {
      data: parsed(columnMapSchema, response.data),
      version: versionOf(response),
    };
  },
  async test(ref, body, options) {
    const response = await http.post<unknown>(`${source(ref)}/test`, body, {
      headers: writeHeaders(options),
    });
    return parsed(sourceTestAcceptedSchema, response.data);
  },
  async getTest(ref, testId) {
    const response = await http.get<unknown>(
      `${source(ref)}/tests/${pathSegment(testId)}`,
    );
    return parsed(sourceTestSchema, response.data);
  },
  async listRejects(ref, testId, cursor) {
    const response = await http.get<unknown>(
      `${source(ref)}/tests/${pathSegment(testId)}/rejects`,
      { params: { limit: 25, cursor: cursor ?? undefined } },
    );
    return parsed(testRejectPageSchema, response.data);
  },
  async listKpis(workspaceId, options) {
    const response = await http.get<unknown>(
      `${workspace(workspaceId)}/kpis/settings`,
      {
        signal: options?.signal,
      },
    );
    return parsed(kpiFormulaPageSchema, response.data);
  },
  async saveKpi(workspaceId, slot, body, options) {
    const response = await http.patch<unknown>(
      `${workspace(workspaceId)}/kpis/${pathSegment(String(slot))}`,
      body,
      { headers: writeHeaders(options) },
    );
    return parsed(kpiFormulaSchema, response.data);
  },
  async reload(workspaceId, fileId, options) {
    const response = await http.post<unknown>(
      `${workspace(workspaceId)}/files/${pathSegment(fileId)}/loads`,
      undefined,
      { headers: writeHeaders(options) },
    );
    return parsed(fileLoadAcceptedSchema, response.data);
  },
};
// The live J8 service: the column map, its test and rejects, the KPI settings and a load again through lib/http, parsed with Zod.
