import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { SetupChecklist, setupChecklistWords } from "@/features/workspaces";

type SetupChecklistPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("setup.checklist");
}

export default async function SetupChecklistPage({
  params,
}: SetupChecklistPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("setup.checklist").title);
  return (
    <RouteGate id="setup.checklist" page={page} words={access}>
      <SetupChecklist
        {...{ workspaceId, page, access }}
        words={setupChecklistWords(messages["setup-checklist"])}
      />
    </RouteGate>
  );
}
// The Setup checklist route (B5): its words read on the server, the page behind the route guard, which loads its data inside it.
