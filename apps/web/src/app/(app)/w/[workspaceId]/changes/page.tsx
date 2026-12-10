import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ChangesPage, changesWords } from "@/features/changes";

type ChangesListPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("changes.list");
}

export default async function ChangesListPage({
  params,
}: ChangesListPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("changes.list").title);
  return (
    <RouteGate id="changes.list" page={page} words={access}>
      <ChangesPage
        workspaceId={workspaceId}
        words={changesWords(messages.changes)}
        access={access}
      />
    </RouteGate>
  );
}
// The Changes route (D9): its words read on the server, the changes behind the route guard and its flag.
