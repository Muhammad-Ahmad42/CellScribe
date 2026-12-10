import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { networkHealthWords } from "@/features/network";
import {
  IssuePreview,
  readFiltersWords,
  readIssuePreviewWords,
} from "@/features/worklist";

import { NetworkHealthScreen } from "./_parts/network-health-screen";

type NetworkHealthPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("network.health");
}

export default async function NetworkHealthRoute({
  params,
}: NetworkHealthPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access, filtersWords, previewWords] =
    await Promise.all([
      getTranslations("shell"),
      getMessages(),
      readAccessWords(),
      readFiltersWords(),
      readIssuePreviewWords(),
    ]);
  const page = shell(navEntry("network.health").title);
  return (
    <RouteGate id="network.health" page={page} words={access}>
      <NetworkHealthScreen
        workspaceId={workspaceId}
        words={networkHealthWords(messages)}
        filtersWords={filtersWords}
        access={access}
      />
      <IssuePreview workspaceId={workspaceId} words={previewWords} />
    </RouteGate>
  );
}
// The Network health route (D6): its words, O15's and O16's read on the server, the screen behind the route guard and web_workspace.
