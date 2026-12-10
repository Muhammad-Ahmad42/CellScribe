import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { SetupComplete, setupChecklistWords } from "@/features/workspaces";

type SetupCompletePageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("setup.complete");
}

export default async function SetupCompletePage({
  params,
}: SetupCompletePageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("setup.complete").title);
  return (
    <RouteGate id="setup.complete" page={page} words={access}>
      <SetupComplete
        {...{ workspaceId, page, access }}
        words={setupChecklistWords(messages["setup-checklist"])}
      />
    </RouteGate>
  );
}
// The Setup complete route (B7): its words read on the server, the page behind the route guard, which loads its data inside it.
