import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { OverviewPage, overviewWords } from "@/features/email-agent";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type OverviewRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("emailAgent.overview");
}

export default async function EmailAgentOverviewPage({
  params,
}: OverviewRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("emailAgent.overview").title);
  return (
    <RouteGate id="emailAgent.overview" page={page} words={access}>
      <ReadVisitProvider>
        <OverviewPage
          workspaceId={workspaceId}
          words={overviewWords(messages["email-agent"])}
          access={access}
        />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Email agent overview route (F1): its words read on the server, the overview behind the route guard, which loads its data inside it.
