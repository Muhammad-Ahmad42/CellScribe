import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { DevicesPage, devicesWords } from "@/features/field";

type SettingsDevicesPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("settings.devices");
}

export default async function SettingsDevicesPage({
  params,
}: SettingsDevicesPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.devices").title);
  return (
    <RouteGate id="settings.devices" page={page} words={access}>
      <DevicesPage
        workspaceId={workspaceId}
        words={devicesWords(messages.field)}
        access={access}
      />
    </RouteGate>
  );
}
// The Devices route (J16): its words read on the server, the page behind the route guard, which loads its data inside it.
