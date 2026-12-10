import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { type UsageReport, usageSchema } from "../schemas/usage-schema";
import type { UsageService } from "./usage-service";

export const usageService: UsageService = {
  async get(organisationId, { period, signal }) {
    const response = await http.get<unknown>(
      `/v1/organisations/${pathSegment(organisationId)}/usage`,
      { params: { period: period ?? undefined }, signal },
    );
    if (usageSchema.safeParse(response.data).success) {
      return response.data as UsageReport;
    }
    throw appError("defect", { title: "The usage answer broke the contract." });
  },
};
// The live usage service: GET the organisation's usage for a month through lib/http, checked with Zod.
