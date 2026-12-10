import { appError, signalFailure } from "@/lib/errors";
import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { heatmapFixtures } from "../mocks/network-health-heatmap.fixtures";
import { cutHeatmap, cutSites } from "../mocks/network-health-mock-cuts";
import { groupsFor, tilesFor } from "../mocks/network-health-mock-read";
import { sitesFixtures } from "../mocks/network-health-sites.fixtures";
import type { NetworkHealthVariant } from "../mocks/network-health-variants";
import type { NetworkHealthService } from "./network-health-service";

const SOURCE = "network";

const NOT_FOUND = appError("not_found", {
  status: 404,
  title: "Not found",
  traceId: "6d2f8b0e4c3a4179b2d4f6a8c0e13579",
});

const variant = () => variantFor(SOURCE) as NetworkHealthVariant | null;

function fail(problem: ReturnType<typeof appError>): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: SOURCE });
  throw thrown;
}

const pick = <T extends object>(page: T, ...keys: (keyof T)[]) =>
  Object.fromEntries(keys.map((key) => [key, page[key]])) as Partial<T>;

export const networkHealthService: NetworkHealthService = {
  getHeatmap: (workspaceId, filters) => {
    const chosen = variant();
    const { heatmapEmpty, heatmapPartial, heatmapStale } = heatmapFixtures;
    const read = (patch = {}) => cutHeatmap(filters, chosen, patch);
    return runMock(
      SOURCE,
      () => {
        if (workspaceId !== NORTH.id) fail(NOT_FOUND);
        if (filters.cursor && chosen === "networkHealthMoreFails") {
          fail(problemFixtures.timeout);
        }
        return read();
      },
      {
        empty: read(pick(heatmapEmpty, "data", "total", "from", "to", "days")),
        partial: read(pick(heatmapPartial, "partial")),
        stale: read(pick(heatmapStale, "stale")),
      },
    );
  },
  listSites: (workspaceId, filters) => {
    const chosen = variant();
    const { sitesEmpty, sitesPartial, sitesStale } = sitesFixtures;
    const read = (patch = {}) => cutSites(filters, chosen, patch);
    return runMock(
      SOURCE,
      () => {
        if (workspaceId !== NORTH.id) fail(NOT_FOUND);
        if (filters.cursor && chosen === "networkHealthMoreFails") {
          fail(problemFixtures.timeout);
        }
        return read();
      },
      {
        empty: read(pick(sitesEmpty, "data", "total", "day")),
        partial: read(pick(sitesPartial, "partial")),
        stale: read(pick(sitesStale, "stale")),
      },
    );
  },
  listGroups: (workspaceId) =>
    runMock(SOURCE, () => {
      if (workspaceId !== NORTH.id) fail(NOT_FOUND);
      if (variant() === "networkHealthGroupsFail")
        fail(problemFixtures.timeout);
      return structuredClone(groupsFor(variant()));
    }),
  getTiles: () => runMock(SOURCE, () => tilesFor(variant())),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock network health service: North's heatmap, sites, groups and tile style in the variant's shape; 404 for another workspace.
