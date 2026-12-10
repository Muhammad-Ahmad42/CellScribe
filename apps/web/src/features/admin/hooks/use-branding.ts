"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { brandingSource } from "../store/branding-store";

export function useBranding(workspaceId: string) {
  const source = useMemo(() => brandingSource(workspaceId), [workspaceId]);
  const view = useRead(source);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store };
}
// J20's read of the branding (J20 §6): opened once per visit, with the store its writes go through.
