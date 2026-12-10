import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { StartAnalysisPage, startWords } from "@/features/analyses";

type StartPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("analyses.start");
}

export default async function AnalysesStartPage({ params }: StartPageProps) {
  const { workspaceId } = await params;
  const [messages, access, shell] = await Promise.all([
    getMessages(),
    readAccessWords(),
    getTranslations("shell"),
  ]);
  const words = {
    ...startWords(messages.analyses),
    crumbs: shell("titles.breadcrumb"),
    listCrumb: shell(navEntry("analyses.list").title),
  };
  return (
    <RouteGate id="analyses.start" page={words.title} words={access}>
      <StartAnalysisPage
        workspaceId={workspaceId}
        words={words}
        access={access}
      />
    </RouteGate>
  );
}
// The Start analysis route (E2): its words read on the server, the form behind the route guard, which loads its data inside it.
