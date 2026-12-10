import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ServiceHealthPage, serviceHealthWords } from "@/features/admin";

type SettingsServiceHealthPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.serviceHealth");
}

export default async function SettingsServiceHealthPage({
  params,
}: SettingsServiceHealthPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.serviceHealth").title);
  return (
    <RouteGate id="settings.serviceHealth" page={page} words={access}>
      <ServiceHealthPage
        workspaceId={workspaceId}
        words={serviceHealthWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Service health and support route (J21): its words read on the server, the page behind the route guard, which loads its data.
