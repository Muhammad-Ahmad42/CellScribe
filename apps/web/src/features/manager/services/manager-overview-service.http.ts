import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  type ManagerOverview,
  managerOverviewSchema,
} from "../schemas/manager-overview-schema";
import type { ManagerOverviewService } from "./manager-overview-service";

export const managerOverviewService: ManagerOverviewService = {
  async get(workspaceId, context) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/manager/overview`,
      { params: { days: 14 }, signal: context?.signal },
    );
    if (managerOverviewSchema.safeParse(response.data).success) {
      return response.data as ManagerOverview;
    }
    throw appError("defect", {
      title: "The manager overview answer broke the contract.",
    });
  },
};
// The live overview service: GET the composed manager overview through lib/http, checked with Zod.
