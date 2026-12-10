import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { UploadProgressSlot, uploadProgressWords } from "@/features/analyses";
import { RememberWorkspace } from "@/lib/frame/remember-workspace";
import { EventsProvider } from "@/lib/realtime/events-provider";
import { SessionScopeProvider } from "@/lib/session";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

import { readFrame } from "../../_frame/read-frame";

type WorkspaceLayoutProps = {
  children: ReactNode;
  params: Promise<{ workspaceId: string }>;
};

export default async function WorkspaceLayout({
  children,
  params,
}: WorkspaceLayoutProps) {
  const { workspaceId } = await params;
  const [{ words, slots, counts }, messages] = await Promise.all([
    readFrame(),
    getMessages(),
  ]);
  const uploads = uploadProgressWords(messages.analyses);
  return (
    <SessionScopeProvider scope={{ workspaceId }}>
      <StoreRegistryProvider scope={workspaceId}>
        <EventsProvider workspaceId={workspaceId}>
          <RememberWorkspace />
          <AppShell words={words} slots={slots} counts={counts}>
            {children}
          </AppShell>
          <UploadProgressSlot workspaceId={workspaceId} words={uploads} />
        </EventsProvider>
      </StoreRegistryProvider>
    </SessionScopeProvider>
  );
}
// The workspace layout (C1, 06 §3.1): scope, store registry, event stream, the cookie, the frame with O1 to O4, and O11 across pages.
