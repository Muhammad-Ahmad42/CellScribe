import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { LoadPage } from "../schemas/load-schema";
import { type LoadsService, loadsService } from "../services";
import { staleOf } from "./stale-mark";

export function latestLoadSource(
  workspaceId: string,
  service: LoadsService = loadsService,
): ReadSource<LoadPage> {
  return {
    key: `analyses.latest-load:${workspaceId}`,
    events: ["job.progress", "load.failed", "reset"],
    create: () =>
      createResourceStore<LoadPage>(
        async ({ signal }) => {
          const data = await service.getLatestLoad(workspaceId, { signal });
          return { data, stale: staleOf(data.data[0]) };
        },
        {
          isEmpty: (page) => page.data.length === 0,
          invalidatedBy: service.subscribe,
        },
      ),
  };
}
// The newest load's store of one workspace (D1), refreshed as its run moves or its files fail.
