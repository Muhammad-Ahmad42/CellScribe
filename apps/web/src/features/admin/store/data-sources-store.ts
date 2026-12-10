import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  Source,
  SourcePage,
  SourceUpdate,
} from "../schemas/data-sources-schema";
import { dataSourcesService } from "../services";

export type DataSourcesStore = ResourceStore<SourcePage>;

const EVENTS = ["job.progress", "load.failed", "reset"] as const;

export function dataSourcesSource(workspaceId: string): ReadSource<SourcePage> {
  return {
    key: `admin.data-sources:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<SourcePage>(
        async ({ signal }) => ({
          data: await dataSourcesService.list(workspaceId, { signal }),
        }),
        { isEmpty: () => false },
      ),
  };
}

function merged(
  store: DataSourcesStore,
  id: string,
  change: (held: Source) => Source,
) {
  const page = store.getState().resource.data;
  if (!page) return null;
  const data = page.data.map((each) => (each.id === id ? change(each) : each));
  return { data: { ...page, data } };
}

export function updateDataSource(
  store: DataSourcesStore,
  workspaceId: string,
  source: Source,
  body: SourceUpdate,
) {
  return store.getState().write(
    `update ${source.id}`,
    async (options) => {
      const next = await dataSourcesService.update(
        workspaceId,
        source.id,
        body,
        options,
      );
      return merged(store, next.id, () => next);
    },
    { version: `"${source.version}"`, body },
  );
}

export function testDataSource(
  store: DataSourcesStore,
  workspaceId: string,
  source: Source,
) {
  return store.getState().write(
    `test ${source.id}`,
    async (options) => {
      const accepted = await dataSourcesService.test(
        workspaceId,
        source.id,
        options,
      );
      return merged(store, source.id, (held) => ({
        ...held,
        last_test: accepted.test,
      }));
    },
    { version: null, body: { source: source.id } },
  );
}
// J7's sources store: the page read once per visit and again on its jobs' events, a PATCH with the source's version, and a test.
