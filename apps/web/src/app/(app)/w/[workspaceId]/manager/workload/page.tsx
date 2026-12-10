import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { TeamWorkloadPage, teamWorkloadWords } from "@/features/manager";

type ManagerWorkloadRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("manager.workload");
}

export default async function ManagerWorkloadRoute({
  params,
}: ManagerWorkloadRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("manager.workload").title);
  return (
    <RouteGate id="manager.workload" page={page} words={access}>
      <TeamWorkloadPage
        workspaceId={workspaceId}
        words={teamWorkloadWords(messages.manager)}
        access={access}
      />
    </RouteGate>
  );
}
// The Team workload route (H2): its words read on the server, the screen behind the route guard.
