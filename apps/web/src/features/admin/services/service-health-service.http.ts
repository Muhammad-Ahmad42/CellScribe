import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  type ServiceHealth,
  serviceHealthSchema,
} from "../schemas/service-health-schema";
import type { ServiceHealthService } from "./service-health-service";

export const serviceHealthService: ServiceHealthService = {
  async get(workspaceId, context) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/service-health`,
      { signal: context?.signal },
    );
    if (serviceHealthSchema.safeParse(response.data).success) {
      return response.data as ServiceHealth;
    }
    throw appError("defect", {
      title: "The service health answer broke the contract.",
    });
  },
};
// The live health service: GET the composed service health through lib/http, checked with Zod.
