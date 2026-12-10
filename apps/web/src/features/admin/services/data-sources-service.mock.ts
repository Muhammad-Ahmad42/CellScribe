import { runMock } from "@/lib/mock";

import { SOURCES_SOURCE } from "../mocks/data-sources-access";
import {
  mockSourcePage,
  updateMockSource,
} from "../mocks/data-sources-mock-state";
import { startMockTest } from "../mocks/data-sources-test-walk";
import type { DataSourcesService } from "./data-sources-service";

export const dataSourcesService: DataSourcesService = {
  list: (workspaceId) =>
    runMock(SOURCES_SOURCE, () => mockSourcePage(workspaceId)),
  update: (workspaceId, sourceId, body, options) =>
    runMock(SOURCES_SOURCE, () =>
      updateMockSource(workspaceId, sourceId, body, options.ifMatch),
    ),
  test: (workspaceId, sourceId) =>
    runMock(SOURCES_SOURCE, () => startMockTest(workspaceId, sourceId)),
};
// The mock sources service: the held sources under the admin scenario, writes checked by If-Match, and a test that walks its steps.
