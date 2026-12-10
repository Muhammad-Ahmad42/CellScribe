import type { WriteOptions } from "@/lib/store";

import type {
  Integration,
  IntegrationCreate,
  IntegrationList,
} from "../schemas/integrations-schema";

export interface IntegrationsService {
  list(
    workspaceId: string,
    options: { signal?: AbortSignal },
  ): Promise<IntegrationList>;
  connect(
    workspaceId: string,
    body: IntegrationCreate,
    options: WriteOptions,
  ): Promise<Integration>;
  test(
    workspaceId: string,
    integrationId: string,
    options: WriteOptions,
  ): Promise<Integration>;
  subscribe?(listener: () => void): () => void;
}
// The integrations service contract (J15 §6.1): the connections with their kind options, connect, and test.
