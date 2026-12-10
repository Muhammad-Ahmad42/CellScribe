import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { SchedulesPage, schedulesWords } from "@/features/reports";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type SettingsSchedulesPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("settings.schedules");
}

export default async function SettingsSchedulesPage({
  params,
}: SettingsSchedulesPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.schedules").title);
  return (
    <RouteGate id="settings.schedules" page={page} words={access}>
      <ReadVisitProvider>
        <SchedulesPage
          workspaceId={workspaceId}
          words={schedulesWords(messages)}
          access={access}
        />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Schedules and alert rules route (J12): its words read on the server, the page behind the route guard, which loads its data inside it.
