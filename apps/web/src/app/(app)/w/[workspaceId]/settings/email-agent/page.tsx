import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { AgentSettingsPage, agentSettingsWords } from "@/features/email-agent";

type SettingsEmailAgentPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.emailAgent");
}

export default async function SettingsEmailAgentPage({
  params,
}: SettingsEmailAgentPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.emailAgent").title);
  return (
    <RouteGate id="settings.emailAgent" page={page} words={access}>
      <AgentSettingsPage
        workspaceId={workspaceId}
        words={agentSettingsWords(messages.settings)}
        access={access}
      />
    </RouteGate>
  );
}
// The Email agent settings route (J10): its words read on the server, the page behind the route guard, which loads its data inside it.
