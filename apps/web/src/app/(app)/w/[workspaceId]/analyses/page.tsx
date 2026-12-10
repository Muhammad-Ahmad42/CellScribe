import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { RunsPage, runsWords } from "@/features/analyses";

type AnalysesListPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("analyses.list");
}

export default async function AnalysesListPage({
  params,
}: AnalysesListPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("analyses.list").title);
  return (
    <RouteGate id="analyses.list" page={page} words={access}>
      <RunsPage
        workspaceId={workspaceId}
        words={runsWords(messages.analyses)}
        access={access}
      />
    </RouteGate>
  );
}
// The Analyses route (E1): its words read on the server, the runs list behind the route guard, which loads its data inside it.
