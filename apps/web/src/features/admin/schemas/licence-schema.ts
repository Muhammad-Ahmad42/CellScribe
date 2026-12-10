import {
  type components,
  licenceReadAllowed_actionsValues,
  licenceStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { withheldSchema } from "./integrations-schema";

export type Licence = components["schemas"]["Licence"];
export type LicenceRead = components["schemas"]["LicenceRead"];
export type LicenceState = Licence["state"];

const text = () => z.string().check(z.minLength(1));

const limit = () => z.nullable(z.number().check(z.minimum(0)));

export const licenceSchema = z.object({
  licensed_to: text(),
  state: z.enum(licenceStateValues),
  expires_at: text(),
  read_only_from: z.nullable(text()),
  limits: z.object({ cells: limit(), workspaces: limit() }),
  grace_days: z.number().check(z.minimum(0)),
  key_id: text(),
  features: z.array(z.object({ id: text(), label: text() })),
});

export const licenceReadSchema = z.object({
  licence: z.nullable(licenceSchema),
  allowed_actions: z.array(z.enum(licenceReadAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});
// J19's licence read from the contract (J19 §6): the licence or null, what may be done, and Zod for the live answer.
