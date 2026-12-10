import type { Deployment } from "../schemas/deployment-schema";
import {
  deploymentFixtures,
  type DeploymentFixture,
} from "./deployment.fixtures";

export const DEPLOYMENT_VARIANTS: readonly string[] = [
  "deploymentUpToDate",
  "deploymentAirGapped",
  "deploymentStale",
];

export function deploymentFor(variant: string | null): Deployment {
  const known = Object.keys(deploymentFixtures).find((key) => key === variant);
  return structuredClone(
    deploymentFixtures[(known ?? "deploymentConnected") as DeploymentFixture],
  );
}
// J17's switcher variants (J17 §8): up to date, air-gapped and stale; the default is the connected install with one update.
