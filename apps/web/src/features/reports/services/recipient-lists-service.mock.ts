import { runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { recipientListsFixtures } from "../mocks/recipient-lists.fixtures";
import type { RecipientListsService } from "./recipient-lists-service";

const SOURCE = "reports";

export const recipientListsService: RecipientListsService = {
  listForReports: (workspaceId) =>
    runMock(
      SOURCE,
      () => {
        const chosen = variantFor(SOURCE) === "listsV1" ? "v1" : "northRegion";
        const page = structuredClone(recipientListsFixtures[chosen]);
        const usable = page.data.filter(
          (each) => each.audience === "internal" && each.status === "approved",
        );
        return workspaceId === NORTH.id
          ? { ...page, data: usable, total: usable.length }
          : page;
      },
      { empty: recipientListsFixtures.empty },
    ),
};
// The mock recipient lists: North's approved internal lists, none when empty; an external list is never in the answer (P80).
