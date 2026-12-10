import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { DataSourcesPage, dataSourcesWords } from "@/features/admin";

type DataSourcesRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("settings.dataSources");
}

export default async function SettingsDataSourcesPage({
  params,
}: DataSourcesRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.dataSources").title);
  return (
    <RouteGate id="settings.dataSources" page={page} words={access}>
      <DataSourcesPage
        workspaceId={workspaceId}
        words={dataSourcesWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Data sources route (J7): its words read on the server, the page behind the route guard, which loads its data inside it.
