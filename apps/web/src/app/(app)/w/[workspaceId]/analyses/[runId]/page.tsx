import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  analysesWords,
  RunPage,
  RunResultsHeader,
  RunStatCards,
} from "@/features/analyses";
import { reportsWords } from "@/features/reports";
import {
  EpisodesSection,
  FigureSource,
  readCauseFeedbackWords,
  readEpisodesWords,
  readFigureSourceWords,
  readRunIssuesWords,
  readRunNotesWords,
  RunIssuesTable,
  RunNotesTable,
} from "@/features/worklist";

import { RunReportCard } from "./_parts/run-report";
import { RunReportActions } from "./_parts/run-report-actions";
import { RunReportLink } from "./_parts/run-report-link";

type ResultsPageProps = {
  params: Promise<{ workspaceId: string; runId: string }>;
};

export function generateMetadata() {
  return routeMetadata("analyses.results");
}

export default async function AnalysesResultsPage({
  params,
}: ResultsPageProps) {
  const { workspaceId, runId } = await params;
  const messages = await getMessages();
  const shell = await getTranslations("shell");
  const access = await readAccessWords();
  const analyses = analysesWords(messages.analyses);
  const reports = reportsWords(messages.reports);
  const page = shell(navEntry("analyses.results").title);
  const run = { workspaceId, runId };
  return (
    <RouteGate id="analyses.results" page={page} words={access}>
      <RunPage
        {...run}
        page={page}
        words={analyses}
        access={access}
        header={
          <RunResultsHeader
            {...run}
            listLabel={shell(navEntry("analyses.list").title)}
            words={analyses}
            access={access}
            actions={
              <RunReportActions {...run} words={reports} access={access} />
            }
          />
        }
      >
        <RunStatCards {...run} words={analyses} access={access} />
        <EpisodesSection {...run} words={await readEpisodesWords()} />
        <RunIssuesTable
          {...run}
          words={await readRunIssuesWords()}
          causeWords={await readCauseFeedbackWords()}
          reportAction={<RunReportLink {...run} words={reports} />}
        />
        <div className="flex flex-wrap items-stretch gap-4">
          <RunNotesTable {...run} words={await readRunNotesWords()} />
          <RunReportCard {...run} words={reports} access={access} />
        </div>
      </RunPage>
      <FigureSource
        workspaceId={workspaceId}
        words={await readFigureSourceWords()}
      />
    </RouteGate>
  );
}
// The Analysis results route (E6): the run read gates the page; the header, stat cards, episodes, issues, notes and report read per part.
