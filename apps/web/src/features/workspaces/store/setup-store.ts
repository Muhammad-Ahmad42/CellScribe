import { createResourceStore, type ResourceStore } from "@/lib/store";

import { etagOf } from "../schemas/organisation-schema";
import type { Setup, SetupStepKey } from "../schemas/setup-schema";
import { setupService } from "../services";

export type SetupStore = ResourceStore<Setup>;

export const setupStoreKey = (workspaceId: string) =>
  `workspaces.setup:${workspaceId}`;

const fetched = (data: Setup) => ({ data, version: etagOf(data.version) });

export function createSetupStore(workspaceId: string): SetupStore {
  return createResourceStore<Setup>(
    async () => fetched(await setupService.getSetup(workspaceId)),
    { isEmpty: () => false, invalidatedBy: setupService.subscribe },
  );
}

export function setStepSkipped(
  store: SetupStore,
  workspaceId: string,
  stepKey: SetupStepKey,
  skipped: boolean,
) {
  return store
    .getState()
    .write(`${skipped ? "skip" : "unskip"}:${stepKey}`, async (options) =>
      fetched(
        await setupService.updateStep(
          workspaceId,
          stepKey,
          { skipped },
          options,
        ),
      ),
    );
}
// The setup of B5 and B7 in the workspace's registry (B5 §5): one read for both pages, and a skip with the version as If-Match.
