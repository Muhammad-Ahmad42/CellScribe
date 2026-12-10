"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { integrationsSource } from "../store/integrations-store";

export function useIntegrations(workspaceId: string) {
  const source = integrationsSource(workspaceId);
  const view = useRead(source);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store };
}

export type IntegrationsView = ReturnType<typeof useIntegrations>;
// J15's connections read (J15 §6.1): the list opened once per visit and refreshed when the mock controls change.
