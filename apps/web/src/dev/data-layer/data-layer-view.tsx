"use client";

import { useSyncExternalStore } from "react";

import { getMockControls, subscribeMockControls } from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { MOCK_WORKSPACES } from "@/lib/session/mocks/mock-directory";
import { SessionScopeProvider } from "@/lib/session";
import { StoreRegistryProvider } from "@/lib/store";

import { AccessCard } from "./access-card";
import { BoundaryCard } from "./boundary-card";
import { CountsCard } from "./counts-card";
import type { DataPageWords } from "./data-words";
import { LiveCard } from "./live-card";
import { SessionCard } from "./session-card";
import { ToastCard } from "./toast-card";

const chosenWorkspace = () =>
  getMockControls().workspaceId ?? MOCK_WORKSPACES[0]?.id ?? "";
const notYetKnown = () => null;

export function DataLayerView({ words }: { words: DataPageWords }) {
  const workspaceId = useSyncExternalStore(
    subscribeMockControls,
    chosenWorkspace,
    notYetKnown,
  );
  if (workspaceId === null) return null;
  return (
    <StoreRegistryProvider key={workspaceId} scope={workspaceId}>
      <SessionScopeProvider scope={{ workspaceId }}>
        <EventsProvider workspaceId={workspaceId}>
          <div className="grid grid-cols-1 gap-page-region laptop:grid-cols-2">
            <SessionCard workspaceId={workspaceId} words={words} />
            <CountsCard workspaceId={workspaceId} words={words} />
            <LiveCard words={words.data.live} />
            <AccessCard words={words.data.access} />
            <ToastCard words={words.data.toast} />
            <BoundaryCard words={words} />
          </div>
        </EventsProvider>
      </SessionScopeProvider>
    </StoreRegistryProvider>
  );
}
// The data page's sample feature, inside the providers a workspace frame holds, keyed by the toolbar's workspace.
