import { type MockShapes, problemFixtures } from "@/lib/mock";

import { causesFixtures } from "../mocks/causes.fixtures";
import {
  bandsFixtures,
  groupsFixtures,
  kpisFixtures,
} from "../mocks/filter-options.fixtures";
import { failIf, read, variant } from "../mocks/mock-reads";
import type { WorklistVariant } from "../mocks/variants";
import type { FilterOptionsService } from "./filter-options-service";

const SLOW_MS = 1500;

async function list<T>(
  workspaceId: string,
  fails: WorklistVariant,
  value: T,
  empty: T,
): Promise<T> {
  if (variant() === "filterListsSlow") {
    await new Promise((resolve) => setTimeout(resolve, SLOW_MS));
  }
  const shapes: MockShapes<T> = { empty };
  return read(
    workspaceId,
    () => {
      failIf(fails);
      failIf("filterListsRateLimited", problemFixtures.rateLimited);
      const none = variant() === "filterListsEmpty";
      return structuredClone(none ? empty : value);
    },
    shapes,
  );
}

const noCauses = { data: [], next_cursor: null };

export const filterOptionsService: FilterOptionsService = {
  listGroups: (workspaceId) =>
    list(
      workspaceId,
      "filterGroupsFail",
      groupsFixtures.list,
      groupsFixtures.none,
    ),
  listBands: (workspaceId) =>
    list(
      workspaceId,
      "filterBandsFail",
      bandsFixtures.north,
      bandsFixtures.none,
    ),
  listKpis: (workspaceId) =>
    list(workspaceId, "filterKpisFail", kpisFixtures.catalogue, {
      data: [],
      next_cursor: null,
    }),
  listCauses: (workspaceId) =>
    list(
      workspaceId,
      "filterCausesFail",
      causesFixtures.exportCauses,
      noCauses,
    ),
};
// The mock lists of values for O15: North's groups, bands, KPIs and causes, each failing, rate limited, empty or slow on demand.
