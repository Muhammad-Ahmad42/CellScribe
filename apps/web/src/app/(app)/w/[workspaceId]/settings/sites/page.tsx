import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { SitesPage, sitesWords } from "@/features/network";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type SettingsSitesPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.sites");
}

export default async function SettingsSitesPage({
  params,
}: SettingsSitesPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.sites").title);
  return (
    <RouteGate id="settings.sites" page={page} words={access}>
      <ReadVisitProvider>
        <SitesPage
          workspaceId={workspaceId}
          words={sitesWords(messages)}
          access={access}
        />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Sites and cells route (J9): its words read on the server, the page behind the route guard and its flag.
