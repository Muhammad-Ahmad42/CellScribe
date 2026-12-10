import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { EnergySavingsPage, energyWords } from "@/features/changes";

type EnergyRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("changes.energySavings");
}

export default async function ChangesEnergySavingsPage({
  params,
}: EnergyRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("changes.energySavings").title);
  return (
    <RouteGate id="changes.energySavings" page={page} words={access}>
      <EnergySavingsPage
        workspaceId={workspaceId}
        words={energyWords(messages.changes)}
        access={access}
      />
    </RouteGate>
  );
}
// The Energy-saving advisor route (D13): its words read on the server, the candidates behind the route guard and its flag.
