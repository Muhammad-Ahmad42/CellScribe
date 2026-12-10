import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ForecastsPage, forecastWords } from "@/features/network";

type NetworkForecastsPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("network.forecasts");
}

export default async function NetworkForecastsPage({
  params,
}: NetworkForecastsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("network.forecasts").title);
  return (
    <RouteGate id="network.forecasts" page={page} words={access}>
      <ForecastsPage
        workspaceId={workspaceId}
        words={forecastWords(messages.network)}
        access={access}
      />
    </RouteGate>
  );
}
// The Capacity forecast route (D8): its words read on the server, the forecast behind the route guard and its flag.
