import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { FileFormatsPage, fileFormatsWords } from "@/features/admin";

type SettingsFileFormatsPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.fileFormats");
}

export default async function SettingsFileFormatsPage({
  params,
}: SettingsFileFormatsPageProps) {
  const { workspaceId } = await params;
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = fileFormatsWords(messages);
  return (
    <RouteGate id="settings.fileFormats" page={words.title} words={access}>
      <FileFormatsPage
        workspaceId={workspaceId}
        words={words}
        access={access}
      />
    </RouteGate>
  );
}
// The File formats and mapping route (J8): its words read on the server, the page behind the route guard, which loads its data inside it.
