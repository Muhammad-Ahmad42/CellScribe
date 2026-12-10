import type { FetchContext } from "@/lib/store";

import type { Deployment } from "../schemas/deployment-schema";

export interface DeploymentService {
  get(organisationId: string, context?: FetchContext): Promise<Deployment>;
}
// J17's deployment service (J17 §6): the install's version, mode, model and updates, read once per visit.
