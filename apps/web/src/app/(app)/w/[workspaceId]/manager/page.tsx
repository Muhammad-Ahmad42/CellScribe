import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { homeApprovalWords, WaitingForYouCard } from "@/features/approvals";
import { ManagerOverviewPage, managerOverviewWords } from "@/features/manager";
import { readTopIssuesWords, TopIssuesCard } from "@/features/worklist";

type ManagerOverviewRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("manager.overview");
}

export default async function ManagerOverviewRoute({
  params,
}: ManagerOverviewRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access, issues] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
    readTopIssuesWords(),
  ]);
  const page = shell(navEntry("manager.overview").title);
  return (
    <RouteGate id="manager.overview" page={page} words={access}>
      <ManagerOverviewPage
        workspaceId={workspaceId}
        words={managerOverviewWords(messages.manager)}
        access={access}
        topIssues={<TopIssuesCard workspaceId={workspaceId} words={issues} />}
        waiting={
          <WaitingForYouCard
            workspaceId={workspaceId}
            words={homeApprovalWords(messages)}
          />
        }
      />
    </RouteGate>
  );
}
// The Manager overview route (H1): its words read on the server, the screen with Top issues and the approvals card behind the route guard.
