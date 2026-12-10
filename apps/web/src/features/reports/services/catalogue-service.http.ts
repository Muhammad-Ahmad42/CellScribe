import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { groupPageSchema, kpiPageSchema } from "../schemas/choices-schema";
import type { CatalogueService } from "./catalogue-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

async function read<T>(
  workspaceId: string,
  rest: string,
  schema: Parser<T>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await http.get<unknown>(
    `/v1/workspaces/${pathSegment(workspaceId)}/${rest}`,
    { signal },
  );
  const parsed = schema.safeParse(response.data);
  if (parsed.success) return parsed.data;
  throw appError("defect", { title: `The ${rest} answer broke the contract.` });
}

export const catalogueService: CatalogueService = {
  listGroups: (workspaceId, options) =>
    read(workspaceId, "groups", groupPageSchema, options?.signal),
  listKpis: (workspaceId, options) =>
    read(workspaceId, "kpis", kpiPageSchema, options?.signal),
};
// The live groups and KPI reads for O10: GET …/groups and …/kpis through lib/http, each answer parsed with Zod.
