import type { FetchContext } from "@/lib/store";

import type {
  Operations,
  OperationsPeriod,
} from "../schemas/operations-schema";

export interface OperationsService {
  get(
    workspaceId: string,
    period: OperationsPeriod,
    context?: FetchContext,
  ): Promise<Operations>;
  subscribe?(listener: () => void): () => void;
}
// H3's operations service (H3 §6): the one composed read, GET /manager/operations, each part with its own status.
