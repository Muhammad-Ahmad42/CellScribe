import { onMockControlsChanged, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { mockSetup, skipMockStep } from "../mocks/setup-mock-steps";
import { failSetup, SETUP_SOURCE } from "../mocks/setup-problems";
import type { SetupService } from "./setup-service";

export { resetMockSetup } from "../mocks/setup-mock-steps";

async function call<T>(produce: () => T): Promise<T> {
  if (scenarioFor(SETUP_SOURCE) === "no_permission") failSetup("forbidden");
  return structuredClone(await runMock(SETUP_SOURCE, produce));
}

export const setupService: SetupService = {
  getSetup: (workspaceId) => call(() => mockSetup(workspaceId)),
  updateStep: (workspaceId, stepKey, { skipped }, { ifMatch }) =>
    call(() => skipMockStep(workspaceId, { stepKey, skipped, ifMatch })),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock setup service: the workspace's setup and its skips under the workspaces scenario; no permission names the roles B5 needs.
