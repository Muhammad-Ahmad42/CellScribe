"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { apiKeysSource } from "../store/api-keys-store";

export function useApiKeys(workspaceId: string) {
  const source = apiKeysSource(workspaceId);
  const view = useRead(source);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store };
}

export type ApiKeysView = ReturnType<typeof useApiKeys>;
// J15's keys read (J15 §6.2): the first page with the scope choices, opened once per visit.
