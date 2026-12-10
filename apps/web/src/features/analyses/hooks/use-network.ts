"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { KpiSummary, NetworkHealth } from "../schemas/network-schema";
import { kpiSummarySource, networkHealthSource } from "../store/network-stores";

export function useKpiSummary(workspaceId: string): ReadView<KpiSummary> {
  return useRead(kpiSummarySource(workspaceId));
}

export function useNetworkHealth(workspaceId: string): ReadView<NetworkHealth> {
  return useRead(networkHealthSource(workspaceId));
}
// D1's V1 reads, the key KPIs and network health, each opened once per page visit.
