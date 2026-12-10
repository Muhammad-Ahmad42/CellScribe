import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { AskPage, askWords } from "@/features/ask";
import { FigureSource, readFigureSourceWords } from "@/features/worklist";

type AskQuestionsPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("ask.questions");
}

export default async function AskQuestionsPage({
  params,
}: AskQuestionsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access, figure] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
    readFigureSourceWords(),
  ]);
  const page = shell(navEntry("ask.questions").title);
  return (
    <RouteGate id="ask.questions" page={page} words={access}>
      <AskPage
        workspaceId={workspaceId}
        words={askWords(messages.ask)}
        access={access}
      />
      <FigureSource workspaceId={workspaceId} words={figure} />
    </RouteGate>
  );
}
// The Ask CellScribe route (D11): its words and O5's read on the server, the screen behind the route guard and its flag, O5's host.
