import type { WriteOptions } from "@/lib/store";

import type {
  Source,
  SourcePage,
  SourceTestAccepted,
  SourceUpdate,
} from "../schemas/data-sources-schema";

export interface DataSourcesService {
  list(
    workspaceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<SourcePage>;
  update(
    workspaceId: string,
    sourceId: string,
    body: SourceUpdate,
    options: WriteOptions,
  ): Promise<Source>;
  test(
    workspaceId: string,
    sourceId: string,
    options: WriteOptions,
  ): Promise<SourceTestAccepted>;
}
// J7's sources service (J7 §6, §7): the workspace's sources, a pause or arrival change with If-Match, and a test started as a job.
