import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { OperationsPage, operationsWords } from "@/features/manager";

type OperationsRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("manager.operations");
}

export default async function ManagerOperationsRoute({
  params,
}: OperationsRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("manager.operations").title);
  return (
    <RouteGate id="manager.operations" page={page} words={access}>
      <OperationsPage
        workspaceId={workspaceId}
        words={operationsWords(messages.manager)}
        access={access}
      />
    </RouteGate>
  );
}
// The Operations route (H3): its words read on the server, the screen behind the route guard and the manager pages flag.
