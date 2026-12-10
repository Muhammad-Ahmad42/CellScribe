import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import {
  WorkspaceSettingsPage,
  workspaceSettingsWords,
} from "@/features/admin";

type SettingsGeneralPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("settings.general");
}

export default async function SettingsGeneralPage({
  params,
}: SettingsGeneralPageProps) {
  const { workspaceId } = await params;
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = workspaceSettingsWords(messages);
  return (
    <RouteGate id="settings.general" page={words.title} words={access}>
      <WorkspaceSettingsPage
        workspaceId={workspaceId}
        words={words}
        access={access}
      />
    </RouteGate>
  );
}
// The Workspace settings route (J6): its words read on the server, the page behind the route guard, which loads its data inside it.
