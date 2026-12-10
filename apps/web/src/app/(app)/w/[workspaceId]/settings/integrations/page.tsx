import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { IntegrationsPage, integrationsWords } from "@/features/admin";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type SettingsIntegrationsPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.integrations");
}

export default async function SettingsIntegrationsPage({
  params,
}: SettingsIntegrationsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.integrations").title);
  return (
    <RouteGate id="settings.integrations" page={page} words={access}>
      <ReadVisitProvider>
        <IntegrationsPage
          workspaceId={workspaceId}
          words={integrationsWords(messages)}
          access={access}
        />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Integrations route (J15): its words read on the server, the page behind the route guard, which loads its data inside it.
