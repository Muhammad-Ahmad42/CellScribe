import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { roleTableSchema } from "../schemas/roles-schema";
import type { RolesService } from "./roles-service";

export const rolesService: RolesService = {
  async getTable(organisationId) {
    const response = await http.get<unknown>(
      `/v1/organisations/${pathSegment(organisationId)}/roles`,
    );
    const parsed = roleTableSchema.safeParse(response.data);
    if (parsed.success) return parsed.data;
    throw appError("defect", {
      title: "The roles answer broke the contract.",
    });
  },
};
// The live roles service: GET the organisation's role table through lib/http, parsed with Zod.
