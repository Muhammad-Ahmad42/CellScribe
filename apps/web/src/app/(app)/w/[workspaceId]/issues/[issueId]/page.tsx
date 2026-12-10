import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  FigureSource,
  IssueAnalysis,
  readCauseFeedbackWords,
  readFigureSourceWords,
  readIssueWords,
} from "@/features/worklist";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

type IssuePageProps = {
  params: Promise<{ workspaceId: string; issueId: string }>;
};

export function generateMetadata() {
  return routeMetadata("worklist.issue");
}

export default async function WorklistIssuePage({ params }: IssuePageProps) {
  const { workspaceId, issueId } = await params;
  const shell = await getTranslations("shell");
  const [words, rejectWords, accessWords, causeWords, figureWords] =
    await Promise.all([
      readIssueWords(),
      readRejectWords(),
      readAccessWords(),
      readCauseFeedbackWords(),
      readFigureSourceWords(),
    ]);
  const page = shell(navEntry("worklist.issue").title);
  return (
    <RouteGate id="worklist.issue" page={page} words={accessWords}>
      <IssueAnalysis
        workspaceId={workspaceId}
        issueId={issueId}
        page={page}
        words={words}
        rejectWords={rejectWords}
        accessWords={accessWords}
        causeWords={causeWords}
      />
      <FigureSource workspaceId={workspaceId} words={figureWords} />
    </RouteGate>
  );
}
// The Issue analysis route (D4): its words, O5's, O7's, O8's and A8/A9's read on the server, the route guard, the screen and O5's host.
