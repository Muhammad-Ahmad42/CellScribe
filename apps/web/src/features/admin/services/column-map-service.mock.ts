import { problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import {
  mockColumnMap,
  mockKpis,
  saveMockColumnMap,
  saveMockKpi,
} from "../mocks/column-map-mock-state";
import {
  mockReload,
  mockTest,
  mockTestRejects,
  startMockTest,
} from "../mocks/column-map-test-mock";
import { columnMapsFixtures } from "../mocks/column-maps.fixtures";
import { fileFormatsSourcesFixtures } from "../mocks/file-formats-sources.fixtures";
import type { ColumnMap } from "../schemas/column-map-schema";
import type { ColumnMapService } from "./column-map-service";

const SOURCE = "admin";

const fetched = (map: ColumnMap) => ({
  data: map,
  version: `"${map.version}"`,
});

export const columnMapService: ColumnMapService = {
  listSources: () =>
    runMock(SOURCE, () =>
      structuredClone(fileFormatsSourcesFixtures.receiving),
    ),
  get({ sourceId }) {
    const empty = fetched({
      ...columnMapsFixtures.noFileYet,
      source_id: sourceId,
    });
    return runMock(
      SOURCE,
      () => fetched(mockColumnMap(sourceId, variantFor(SOURCE))),
      { empty },
    );
  },
  save({ sourceId }, body, options) {
    return runMock(SOURCE, () => {
      const request = {
        key: options.idempotencyKey,
        ifMatch: options.ifMatch,
        body,
      };
      return fetched(saveMockColumnMap(sourceId, variantFor(SOURCE), request));
    });
  },
  test: ({ sourceId }, body) =>
    runMock(SOURCE, () => startMockTest(sourceId, variantFor(SOURCE), body)),
  getTest: (_ref, testId) => runMock(SOURCE, () => mockTest(testId)),
  listRejects({ sourceId }, _testId, cursor) {
    return runMock(SOURCE, () => {
      const variant = variantFor(SOURCE);
      const file = mockColumnMap(sourceId, variant).last_file?.name ?? "";
      return mockTestRejects(variant, cursor, file);
    });
  },
  listKpis() {
    return runMock(SOURCE, () => {
      const variant = variantFor(SOURCE);
      if (variant !== "fileFormatsKpisFail") return mockKpis(variant);
      throw structuredClone(problemFixtures.unavailable);
    });
  },
  saveKpi: (_workspaceId, slot, body, options) =>
    runMock(SOURCE, () =>
      saveMockKpi(slot, variantFor(SOURCE), {
        key: options.idempotencyKey,
        body,
      }),
    ),
  reload: (_workspaceId, fileId) =>
    runMock(SOURCE, () => mockReload(variantFor(SOURCE), fileId)),
};
// The mock J8 service: the fixtures under the admin scenario and J8's variants, a save that raises the version, a test that runs in steps.
