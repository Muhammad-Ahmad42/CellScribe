import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  kpiSummarySchema,
  networkHealthSchema,
} from "../schemas/network-schema";
import type { NetworkService } from "./network-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const networkService: NetworkService = {
  async getKpiSummary(workspaceId, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/kpis/summary`,
      { signal: options?.signal },
    );
    const parsed = kpiSummarySchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("key KPIs");
  },
  async getNetworkHealth(workspaceId, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/network-health`,
      { params: { days: 14 }, signal: options?.signal },
    );
    const parsed = networkHealthSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("network health");
  },
};
// The live network service (V1): GET …/kpis/summary and …/network-health?days=14 through lib/http, parsed with Zod.
