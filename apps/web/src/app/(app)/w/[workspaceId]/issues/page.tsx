import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  readFiltersWords,
  readIssuePreviewWords,
  readWorklistPageWords,
  Worklist,
} from "@/features/worklist";

type WorklistPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("worklist.issues");
}

export default async function WorklistIssuesPage({
  params,
}: WorklistPageProps) {
  const { workspaceId } = await params;
  const shell = await getTranslations("shell");
  const [words, filterWords, previewWords, accessWords] = await Promise.all([
    readWorklistPageWords(),
    readFiltersWords(),
    readIssuePreviewWords(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("worklist.issues").title);
  return (
    <RouteGate id="worklist.issues" page={page} words={accessWords}>
      <Worklist
        workspaceId={workspaceId}
        words={words}
        filterWords={filterWords}
        previewWords={previewWords}
        accessWords={accessWords}
      />
    </RouteGate>
  );
}
// The Worklist route (D2): its words, O15's, O16's and A8/A9's read on the server, behind the route guard and web_workspace.
