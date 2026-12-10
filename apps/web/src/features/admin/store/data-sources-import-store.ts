import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { TopologyImportPage } from "../schemas/data-sources-import-schema";
import { dataSourcesImportsService } from "../services";

const EVENTS = ["job.progress", "reset"] as const;

export function siteImportSource(
  workspaceId: string,
): ReadSource<TopologyImportPage> {
  return {
    key: `admin.data-sources.site-import:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<TopologyImportPage>(
        async ({ signal }) => ({
          data: await dataSourcesImportsService.latest(workspaceId, { signal }),
        }),
        { isEmpty: (page) => page.data.length === 0 },
      ),
  };
}
// J7's site import store: the last import and the workspace's totals, read once per visit and again on its job's events.
