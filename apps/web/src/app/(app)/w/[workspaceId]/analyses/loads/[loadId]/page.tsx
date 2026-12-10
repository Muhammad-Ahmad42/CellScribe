import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { DataHealthPage, loadHealthWords } from "@/features/analyses";

type DataHealthRouteProps = {
  params: Promise<{ workspaceId: string; loadId: string }>;
};

export function generateMetadata() {
  return routeMetadata("analyses.dataHealth");
}

export default async function AnalysesDataHealthPage({
  params,
}: DataHealthRouteProps) {
  const { workspaceId, loadId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("analyses.dataHealth").title);
  return (
    <RouteGate id="analyses.dataHealth" page={page} words={access}>
      <DataHealthPage
        workspaceId={workspaceId}
        loadId={loadId}
        page={page}
        crumbsLabel={shell("titles.breadcrumb")}
        listLabel={shell(navEntry("analyses.list").title)}
        words={loadHealthWords(messages.analyses)}
        access={access}
      />
    </RouteGate>
  );
}
// The Data health check route (E4): its words read on the server, the load's page behind the route guard, which loads its data inside it.
