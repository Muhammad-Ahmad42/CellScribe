import { runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { deploymentFor } from "../mocks/deployment-variants";
import { deploymentFixtures } from "../mocks/deployment.fixtures";
import type { DeploymentService } from "./deployment-service";

const SOURCE = "admin";

export const deploymentService: DeploymentService = {
  get: () =>
    runMock(SOURCE, () => deploymentFor(variantFor(SOURCE)), {
      stale: deploymentFixtures.deploymentStale,
    }),
};
// The mock deployment service: the connected install or a variant's, the stale one for the stale scenario, under the admin scenario.
