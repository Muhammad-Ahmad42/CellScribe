import type { KpiSummary, NetworkHealth } from "../schemas/network-schema";
import type { ReadOptions } from "./loads-service";

export interface NetworkService {
  getKpiSummary(
    workspaceId: string,
    options?: ReadOptions,
  ): Promise<KpiSummary>;
  getNetworkHealth(
    workspaceId: string,
    options?: ReadOptions,
  ): Promise<NetworkHealth>;
  subscribe?(listener: () => void): () => void;
}
// The network service (V1): the key KPIs and network health of D1, and the mock's change signal.
