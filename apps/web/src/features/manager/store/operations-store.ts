import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type {
  Operations,
  OperationsPeriod,
} from "../schemas/operations-schema";
import { operationsService } from "../services";

export function operationsSource(
  workspaceId: string,
  period: OperationsPeriod,
  attempt: number,
): ReadSource<Operations> {
  return {
    key: `manager.operations:${workspaceId}:${period}:${attempt}`,
    events: [
      "reset",
      "approval.requested",
      "approval.decided",
      "report.ready",
      "report.sent",
    ],
    create: () =>
      createResourceStore<Operations>(
        async ({ signal }) => {
          const data = await operationsService.get(workspaceId, period, {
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
          isEmpty: (view) => view.days_with_data === 0,
          invalidatedBy: operationsService.subscribe,
        },
      ),
  };
}
// H3's operations in the workspace's registry (H3 §6): one store for each period, refreshed on reset and on approval and report events.
