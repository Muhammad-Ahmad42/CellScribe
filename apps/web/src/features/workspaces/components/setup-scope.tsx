import type { ReactNode } from "react";

import { SessionScopeProvider } from "@/lib/session";
import { StoreRegistryProvider } from "@/lib/store";

export function SetupScope({
  organisationId,
  children,
}: {
  organisationId: string;
  children: ReactNode;
}) {
  return (
    <SessionScopeProvider scope={{ organisationId }}>
      <StoreRegistryProvider scope={`organisation:${organisationId}`}>
        {children}
      </StoreRegistryProvider>
    </SessionScopeProvider>
  );
}
// The scope of the organisation setup pages (B1 to B3): its capabilities and flags in the session, and one store registry for the visit.
