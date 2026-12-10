import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ProgressPage, progressWords } from "@/features/analyses";

type AnalysesProgressPageProps = {
  params: Promise<{ workspaceId: string; runId: string }>;
};

export function generateMetadata() {
  return routeMetadata("analyses.progress");
}

export default async function AnalysesProgressPage({
  params,
}: AnalysesProgressPageProps) {
  const { workspaceId, runId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("analyses.progress").title);
  return (
    <RouteGate id="analyses.progress" page={page} words={access}>
      <ProgressPage
        workspaceId={workspaceId}
        runId={runId}
        page={page}
        listLabel={shell(navEntry("analyses.list").title)}
        words={progressWords(messages.analyses)}
        access={access}
      />
    </RouteGate>
  );
}
// The Analysis progress route (E5): its words read on the server, the run's steps behind the route guard, which loads its data inside it.
