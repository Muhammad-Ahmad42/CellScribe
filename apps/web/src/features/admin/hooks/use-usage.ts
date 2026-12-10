"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";

import { usageSource } from "../store/usage-store";

export function useUsage(
  organisationId: string,
  enabled: boolean,
  period: string | null,
) {
  const source = useMemo(
    () => usageSource(organisationId, period),
    [organisationId, period],
  );
  return useRead(source, enabled);
}
// J18's read of one month's usage (J18 §6): a store per month, so a new month loads while the others stay as they were.
