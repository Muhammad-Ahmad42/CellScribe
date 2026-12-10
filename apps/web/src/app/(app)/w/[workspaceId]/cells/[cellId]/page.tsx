import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { CellPage, cellPageWords } from "@/features/network";

type NetworkCellPageProps = {
  params: Promise<{ workspaceId: string; cellId: string }>;
};

export function generateMetadata() {
  return routeMetadata("network.cell");
}

export default async function NetworkCellPage({
  params,
}: NetworkCellPageProps) {
  const { workspaceId, cellId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("network.cell").title);
  return (
    <RouteGate id="network.cell" page={page} words={access}>
      <CellPage
        workspaceId={workspaceId}
        cellId={cellId}
        page={page}
        words={cellPageWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Cell page route (D5): its words read on the server, the page behind the route guard and its flag, which loads its data inside it.
