import type { WriteOptions } from "@/lib/store";

import type {
  Setup,
  SetupStepKey,
  SetupStepUpdate,
} from "../schemas/setup-schema";

export interface SetupService {
  getSetup(workspaceId: string): Promise<Setup>;
  updateStep(
    workspaceId: string,
    stepKey: SetupStepKey,
    body: SetupStepUpdate,
    options: WriteOptions,
  ): Promise<Setup>;
  subscribe?(listener: () => void): () => void;
}
// The setup service (B5 §6, B7 §6): one read for both pages, and a step skipped or put back under the setup's version.
