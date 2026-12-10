import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { ServiceHealth } from "../schemas/service-health-schema";
import { serviceHealthService } from "../services";

export function serviceHealthSource(
  workspaceId: string,
): ReadSource<ServiceHealth> {
  return {
    key: `admin.serviceHealth:${workspaceId}`,
    events: ["job.progress", "load.failed", "reset"],
    create: () =>
      createResourceStore<ServiceHealth>(
        async ({ signal }) => ({
          data: await serviceHealthService.get(workspaceId, { signal }),
        }),
        { invalidatedBy: serviceHealthService.subscribe },
      ),
  };
}
// J21's health in the workspace's registry (J21 §6): read once per visit, refreshed on job progress, a failed load and reset.
