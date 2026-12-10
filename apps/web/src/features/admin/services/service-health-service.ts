import type { FetchContext } from "@/lib/store";

import type { ServiceHealth } from "../schemas/service-health-schema";

export interface ServiceHealthService {
  get(workspaceId: string, context?: FetchContext): Promise<ServiceHealth>;
  subscribe?(listener: () => void): () => void;
}
// J21's health service (J21 §6): one composed read whose parts each load or fail alone.
