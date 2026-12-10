"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { Run } from "../schemas/run-schema";
import { runSource } from "../store/run-store";

export function useRun(workspaceId: string, runId: string): ReadView<Run> {
  return useRead(runSource(workspaceId, runId));
}
// One analysis run for E6's parts, opened once per page visit and shared by them.
