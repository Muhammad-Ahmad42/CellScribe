import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { QuarantinePage, quarantineWords } from "@/features/email-agent";

type QuarantineRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("emailAgent.quarantine");
}

export default async function EmailAgentQuarantinePage({
  params,
}: QuarantineRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("emailAgent.quarantine").title);
  return (
    <RouteGate id="emailAgent.quarantine" page={page} words={access}>
      <QuarantinePage
        workspaceId={workspaceId}
        words={quarantineWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Quarantine route (F7): its words read on the server, the screen behind the route guard, which loads its data inside it.
