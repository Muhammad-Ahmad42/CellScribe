import {
  type components,
  deploymentModelRuntimeValues,
  deploymentModeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Deployment = components["schemas"]["Deployment"];
export type DeploymentModel = components["schemas"]["DeploymentModel"];
export type DeploymentUpdate = components["schemas"]["DeploymentUpdate"];
export type DeploymentMode = Deployment["mode"];

const text = () => z.string().check(z.minLength(1));

export const deploymentSchema = z.object({
  version: text(),
  mode: z.enum(deploymentModeValues),
  model: z.object({
    name: text(),
    runtime: z.enum(deploymentModelRuntimeValues),
  }),
  updates: z.array(z.object({ version: text(), released_at: text() })),
  checked_at: z.nullable(text()),
  stale: z.boolean(),
});
// J17's deployment read from the contract (J17 §6): version, mode, model, updates and the stale mark; Zod for the live answer.
