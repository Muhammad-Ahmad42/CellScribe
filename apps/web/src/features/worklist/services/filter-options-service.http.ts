import { http } from "@/lib/http";

import type { BandList, GroupPage, KpiPage } from "../lib/worklist-page-types";
import type { CauseFamilyPage } from "../lib/worklist-types";
import { causeFamilyPageSchema } from "../schemas/cause-list-schema";
import {
  bandListSchema,
  groupPageSchema,
  kpiPageSchema,
} from "../schemas/filter-options-schema";
import type { FilterOptionsService } from "./filter-options-service";
import { parsed, workspacePath } from "./http-parse";

const LIMIT = { limit: "200" };

async function get(workspaceId: string, path: string, paged = true) {
  const response = await http.get<unknown>(workspacePath(workspaceId, path), {
    params: paged ? LIMIT : {},
  });
  return response.data;
}

export const filterOptionsService: FilterOptionsService = {
  listGroups: async (workspaceId) =>
    parsed<GroupPage>(
      groupPageSchema,
      await get(workspaceId, "/groups"),
      "groups",
    ),
  listBands: async (workspaceId) =>
    parsed<BandList>(
      bandListSchema,
      await get(workspaceId, "/bands", false),
      "bands",
    ),
  listKpis: async (workspaceId) =>
    parsed<KpiPage>(kpiPageSchema, await get(workspaceId, "/kpis"), "KPIs"),
  listCauses: async (workspaceId) =>
    parsed<CauseFamilyPage>(
      causeFamilyPageSchema,
      await get(workspaceId, "/causes", false),
      "causes",
    ),
};
// The live lists of values for O15: GET /groups, /bands, /kpis and /causes through lib/http, parsed with Zod.
