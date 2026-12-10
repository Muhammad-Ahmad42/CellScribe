"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { LoadHealth } from "../schemas/load-health-schema";
import { loadHealthSource } from "../store/load-health-store";

export function useLoadHealth(
  workspaceId: string,
  loadId: string,
): ReadView<LoadHealth> {
  return useRead(loadHealthSource(workspaceId, loadId));
}
// One load for E4's parts, opened once per page visit and read again as the files' check moves on.
