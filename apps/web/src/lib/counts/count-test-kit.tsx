import type { ReactNode } from "react";

import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { StoreRegistryProvider } from "@/lib/store";

export const TEST_WORKSPACE = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

export function CountFrame({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <StoreRegistryProvider scope={TEST_WORKSPACE}>
        <SessionScopeProvider scope={{ workspaceId: TEST_WORKSPACE }}>
          <EventsProvider workspaceId={TEST_WORKSPACE}>
            {children}
          </EventsProvider>
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>
  );
}
// Test helper: a workspace frame's providers around a count (session, registry, scope, events), in the mock person's North membership.
