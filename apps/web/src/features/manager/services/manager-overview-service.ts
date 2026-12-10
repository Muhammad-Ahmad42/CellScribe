import type { FetchContext } from "@/lib/store";

import type { ManagerOverview } from "../schemas/manager-overview-schema";

export interface ManagerOverviewService {
  get(workspaceId: string, context?: FetchContext): Promise<ManagerOverview>;
  subscribe?(listener: () => void): () => void;
}
// H1's overview service (H1 §6): the one composed read, GET /manager/overview, each part with its own status.
