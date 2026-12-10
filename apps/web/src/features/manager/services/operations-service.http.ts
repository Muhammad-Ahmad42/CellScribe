import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  type Operations,
  operationsSchema,
} from "../schemas/operations-schema";
import type { OperationsService } from "./operations-service";

export const operationsService: OperationsService = {
  async get(workspaceId, period, context) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/manager/operations`,
      { params: { period }, signal: context?.signal },
    );
    if (operationsSchema.safeParse(response.data).success) {
      return response.data as Operations;
    }
    throw appError("defect", {
      title: "The operations answer broke the contract.",
    });
  },
};
// The live operations service: GET the composed operations read through lib/http, checked with Zod.
