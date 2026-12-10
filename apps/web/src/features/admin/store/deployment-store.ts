import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { Deployment } from "../schemas/deployment-schema";
import { deploymentService } from "../services";

export function deploymentSource(
  organisationId: string,
): ReadSource<Deployment> {
  return {
    key: `admin.deployment:${organisationId}`,
    events: [],
    create: () =>
      createResourceStore<Deployment>(async ({ signal }) => ({
        data: await deploymentService.get(organisationId, { signal }),
      })),
  };
}
// J17's deployment in the organisation's registry (J17 §9): read once per visit, never refreshed by an event.
