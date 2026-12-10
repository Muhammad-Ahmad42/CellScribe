import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  type Deployment,
  deploymentSchema,
} from "../schemas/deployment-schema";
import type { DeploymentService } from "./deployment-service";

export const deploymentService: DeploymentService = {
  async get(organisationId, context) {
    const response = await http.get<unknown>(
      `/v1/organisations/${pathSegment(organisationId)}/deployment`,
      { signal: context?.signal },
    );
    if (deploymentSchema.safeParse(response.data).success) {
      return response.data as Deployment;
    }
    throw appError("defect", {
      title: "The deployment answer broke the contract.",
    });
  },
};
// The live deployment service: GET the organisation's deployment through lib/http, checked with Zod.
