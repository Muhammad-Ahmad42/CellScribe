import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { newReportWordsOf } from "@/features/reports";
import { EpisodePage, readEpisodeWords } from "@/features/worklist";

import { EpisodeAddToReport } from "./_parts/episode-add-to-report";

type EpisodeRouteProps = {
  params: Promise<{ workspaceId: string; episodeId: string }>;
};

export function generateMetadata() {
  return routeMetadata("worklist.episode");
}

export default async function WorklistEpisodePage({
  params,
}: EpisodeRouteProps) {
  const { workspaceId, episodeId } = await params;
  const [shell, messages, words, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readEpisodeWords(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("worklist.episode").title);
  return (
    <RouteGate id="worklist.episode" page={page} words={access}>
      <EpisodePage
        workspaceId={workspaceId}
        episodeId={episodeId}
        page={page}
        words={words}
        accessWords={access}
        action={
          <EpisodeAddToReport
            workspaceId={workspaceId}
            label={words.own.addToReport}
            noAccess={words.shared.noAccess}
            words={newReportWordsOf(messages.reports)}
          />
        }
      />
    </RouteGate>
  );
}
// The Episode route (D3): its words read on the server, the route guard with its flag, the screen, and O10 placed by the route.
