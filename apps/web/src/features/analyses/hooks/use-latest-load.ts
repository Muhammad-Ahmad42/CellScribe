"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { LoadPage } from "../schemas/load-schema";
import { latestLoadSource } from "../store/latest-load-store";

export function useLatestLoad(
  workspaceId: string,
  enabled = true,
): ReadView<LoadPage> {
  return useRead(latestLoadSource(workspaceId), enabled);
}
// The newest load for D1's parts, opened once per page visit and shared by them.
