import { problemFixtures, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { groupsFixtures } from "../mocks/groups.fixtures";
import { kpisFixtures } from "../mocks/kpis.fixtures";
import type { CatalogueService } from "./catalogue-service";

const SOURCE = "reports";

export const catalogueService: CatalogueService = {
  listGroups: () =>
    runMock(
      SOURCE,
      () => {
        if (scenarioFor(SOURCE) === "partial") {
          throw structuredClone(problemFixtures.unavailable);
        }
        return structuredClone(groupsFixtures.list);
      },
      { empty: groupsFixtures.none },
    ),
  listKpis: () =>
    runMock(SOURCE, () => structuredClone(kpisFixtures.catalogue)),
};
// The mock groups and KPI reads for O10: the three groups (failing alone when partial, none when empty) and the seven KPIs.
