import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { HomeLanding } from "@/components/layout/home-landing";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  analysesWords,
  HomeBody,
  KeyKpisSection,
  LoadLine,
  NetworkHealthCard,
  OpenTodaysReport,
  TodaysLoadCard,
} from "@/features/analyses";
import { homeApprovalWords, WaitingForYouCard } from "@/features/approvals";
import { HomeHeader, homeWords, UploadFilesButton } from "@/features/home";
import { LatestReportCard, reportsWords } from "@/features/reports";
import { readTopIssuesWords, TopIssuesCard } from "@/features/worklist";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type HomePageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("home.overview");
}

export default async function HomeOverviewPage({ params }: HomePageProps) {
  const { workspaceId } = await params;
  const messages = await getMessages();
  const shell = await getTranslations("shell");
  const access = await readAccessWords();
  const analyses = analysesWords(messages.analyses);
  const home = homeWords(messages.home);
  const reports = reportsWords(messages.reports);
  const scope = { workspaceId, access };
  return (
    <HomeLanding>
      <RouteGate
        id="home.overview"
        page={shell(navEntry("home.overview").title)}
        words={access}
      >
        <ReadVisitProvider>
          <HomeHeader
            workspaceId={workspaceId}
            words={home}
            line={
              <LoadLine
                workspaceId={workspaceId}
                words={analyses.line}
                zone={analyses.run}
              />
            }
            actions={
              <>
                <UploadFilesButton workspaceId={workspaceId} words={home} />
                <OpenTodaysReport
                  workspaceId={workspaceId}
                  words={analyses.openReport}
                  noAccess={home.noAccess}
                />
              </>
            }
          />
          <HomeBody workspaceId={workspaceId} words={analyses} access={access}>
            <div className="grid grid-fit-summary-grid gap-6 wide:grid-cols-[11fr_10fr_10fr]">
              <TodaysLoadCard {...scope} words={analyses.load} />
              <WaitingForYouCard
                workspaceId={workspaceId}
                words={homeApprovalWords(messages)}
              />
              <LatestReportCard {...scope} words={reports} />
            </div>
            <KeyKpisSection {...scope} words={analyses.kpis} />
            <div className="flex flex-wrap items-stretch gap-6">
              <TopIssuesCard
                workspaceId={workspaceId}
                words={await readTopIssuesWords()}
              />
              <NetworkHealthCard {...scope} words={analyses.health} />
            </div>
          </HomeBody>
        </ReadVisitProvider>
      </RouteGate>
    </HomeLanding>
  );
}
// The Home route (D1): the header, then the load, approvals, report, key KPI, top issues and network cards, each reading its own data.
