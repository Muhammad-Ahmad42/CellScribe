import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { ManagerOverview } from "../schemas/manager-overview-schema";
import { managerOverviewService } from "../services";

export function managerOverviewSource(
  workspaceId: string,
): ReadSource<ManagerOverview> {
  return {
    key: `manager.overview:${workspaceId}`,
    events: ["reset", "issue.created"],
    create: () =>
      createResourceStore<ManagerOverview>(
        async ({ signal }) => {
          const data = await managerOverviewService.get(workspaceId, {
            signal,
          });
          return {
            data,
            stale: data.stale && {
              lastArrivedAt: data.stale.last_file_at,
              expectedBy: data.stale.usual_at,
            },
          };
        },
        {
          isEmpty: (overview) => overview.day === null,
          invalidatedBy: managerOverviewService.subscribe,
        },
      ),
  };
}
// H1's overview in the workspace's registry (H1 §6): read once per visit, refreshed on a new issue and on reset, with the API's stale mark.
