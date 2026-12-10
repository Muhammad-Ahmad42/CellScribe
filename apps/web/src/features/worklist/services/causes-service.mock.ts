import { causesFixtures } from "../mocks/causes.fixtures";
import { failIf, read, variant } from "../mocks/mock-reads";
import type { CausesService } from "./causes-service";

export const causesService: CausesService = {
  listCauses: (workspaceId) =>
    read(workspaceId, () => {
      failIf("causeListFails");
      if (variant() === "issueOneCause") return { data: [], next_cursor: null };
      const wider = variant() === "causesWider";
      return structuredClone(
        wider ? causesFixtures.wider : causesFixtures.exportCauses,
      );
    }),
};
// The mock causes service: the export's three causes, the wider list or none when the variant asks, failing on demand.
