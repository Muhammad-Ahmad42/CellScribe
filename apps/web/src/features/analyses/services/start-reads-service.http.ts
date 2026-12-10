import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  groupPageSchema,
  kpiPageSchema,
  loadDayPageSchema,
} from "../schemas/start-reads-schema";
import type { ReadOptions } from "./loads-service";
import {
  type CatalogueService,
  LOAD_DAYS_LIMIT,
  type LoadDaysService,
} from "./start-reads-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const path = (workspaceId: string, rest: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/${rest}`;

async function read<T>(
  url: string,
  schema: Parser<T>,
  what: string,
  options: ReadOptions & { params?: Record<string, number> } = {},
): Promise<T> {
  const response = await http.get<unknown>(url, {
    params: options.params,
    signal: options.signal,
  });
  const parsed = schema.safeParse(response.data);
  if (parsed.success) return parsed.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const loadDaysService: LoadDaysService = {
  listLoadDays: (workspaceId, options) =>
    read(path(workspaceId, "load-days"), loadDayPageSchema, "load days", {
      ...options,
      params: { limit: LOAD_DAYS_LIMIT },
    }),
};

export const catalogueService: CatalogueService = {
  listGroups: (workspaceId, options) =>
    read(path(workspaceId, "groups"), groupPageSchema, "groups", options),
  listKpis: (workspaceId, options) =>
    read(path(workspaceId, "kpis"), kpiPageSchema, "KPIs", options),
};
// The live E2 reads: GET …/load-days?limit=60, …/groups and …/kpis through lib/http, each answer parsed with Zod.
