import { appError, signalFailure } from "@/lib/errors";
import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { groupsNorth } from "../mocks/forecast-groups.fixtures";
import { pageFor, readForecasts } from "../mocks/forecast-mock-read";
import type { ForecastVariant } from "../mocks/forecast-variants";
import { forecastsFixtures } from "../mocks/forecasts.fixtures";
import type { ForecastsService } from "./forecasts-service";

const SOURCE = "network";

const NOT_FOUND = appError("not_found", {
  status: 404,
  title: "Not found",
  traceId: "5c1e7a9d3b2f4068a1c3e5b7d9f02468",
});

const variant = () => variantFor(SOURCE) as ForecastVariant | null;

function fail(problem: ReturnType<typeof appError>): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: SOURCE });
  throw thrown;
}

export const forecastsService: ForecastsService = {
  listForecasts: (workspaceId, filters) => {
    const chosen = variant();
    const read = (page = pageFor(chosen)) =>
      readForecasts(page, filters, chosen);
    return runMock(
      SOURCE,
      () => {
        if (workspaceId !== NORTH.id) fail(NOT_FOUND);
        if (filters.cursor && chosen === "forecastsMoreFails") {
          fail(problemFixtures.timeout);
        }
        return read();
      },
      {
        empty: read(forecastsFixtures.forecastsEmpty),
        partial: read(forecastsFixtures.forecastsPartial),
        stale: read(forecastsFixtures.forecastsStale),
      },
    );
  },
  listGroups: (workspaceId) =>
    runMock(SOURCE, () => {
      if (workspaceId !== NORTH.id) fail(NOT_FOUND);
      if (variant() === "forecastsGroupsFail") fail(problemFixtures.timeout);
      return structuredClone(groupsNorth);
    }),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock forecasts service: North's forecast in the variant's shape, by group and page; 404 for another workspace.
