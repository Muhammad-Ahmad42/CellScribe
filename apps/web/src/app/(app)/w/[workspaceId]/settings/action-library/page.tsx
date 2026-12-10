import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ActionLibraryPage, actionLibraryWords } from "@/features/admin";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type SettingsActionLibraryPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.actionLibrary");
}

export default async function SettingsActionLibraryPage({
  params,
}: SettingsActionLibraryPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.actionLibrary").title);
  return (
    <RouteGate id="settings.actionLibrary" page={page} words={access}>
      <ReadVisitProvider>
        <ActionLibraryPage
          workspaceId={workspaceId}
          words={actionLibraryWords(messages)}
          access={access}
        />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Action library route (J13): its words read on the server, the page behind the route guard, which loads its data inside it.
