import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { LoadHealth } from "../schemas/load-health-schema";
import { type LoadsService, loadsService } from "../services";

export function loadHealthSource(
  workspaceId: string,
  loadId: string,
  service: LoadsService = loadsService,
): ReadSource<LoadHealth> {
  return {
    key: `analyses.load:${workspaceId}:${loadId}`,
    events: ["job.progress", "reset"],
    create: () =>
      createResourceStore<LoadHealth>(
        async ({ signal }) => ({
          data: await service.getLoad(workspaceId, loadId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}
// One load's store (E4), read again as the files' check moves on, so the page follows it from checking to loaded.
