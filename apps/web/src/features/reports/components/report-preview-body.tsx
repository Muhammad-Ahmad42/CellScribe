"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { ReportBrandHead } from "@/components/ui/report-brand-head";
import { fillTemplate } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame/use-document-title";
import { useZoneClock } from "@/lib/reads";

import { useReport } from "../hooks/use-reports";
import type { PreviewPartWords } from "../lib/report-preview-words";
import { stageOf } from "../lib/report-preview-view";
import { ReportLiveNotice } from "./report-live-notice";
import { ReportPreviewFailure } from "./report-preview-failure";
import { ReportPreviewHeader } from "./report-preview-header";
import { ReportPreviewSkeleton } from "./report-preview-skeleton";
import { ReportSheetTabs } from "./report-sheet-tabs";
import { ReportStatCards } from "./report-stat-cards";
import { ReportStateBanners } from "./report-state-banners";

export type ReportPreviewProps = {
  workspaceId: string;
  reportId: string;
  page: string;
  listLabel: string;
  words: PreviewPartWords;
  access: AccessWords;
};

export function ReportPreviewBody(props: ReportPreviewProps) {
  const { workspaceId, reportId, page, listLabel, words, access } = props;
  const { resource, retry } = useReport(workspaceId, reportId);
  const clock = useZoneClock(workspaceId);
  const report = resource.data;
  const { preview } = words;
  useDocumentTitle(
    report ? fillTemplate(preview.document, { title: report.title }) : null,
  );
  if (resource.status === "error") {
    const failure = { workspaceId, page, error: resource.error, access };
    return (
      <ReportPreviewFailure
        {...failure}
        title={preview.error}
        onRetry={retry}
      />
    );
  }
  if (!report) return <ReportPreviewSkeleton />;
  const built = stageOf(report) === "built";
  return (
    <>
      <ReportPreviewHeader
        {...{ workspaceId, report, listLabel, clock, words, access }}
      />
      <ReportStateBanners
        workspaceId={workspaceId}
        report={report}
        zone={clock.zone}
        words={preview.banners}
      />
      {built ? (
        <>
          <ReportStatCards report={report} words={preview.cards} />
          <Card asChild padding="none" className="overflow-hidden">
            <section aria-label={preview.sheets.frame}>
              <ReportBrandHead
                name={report.branding.display_name}
                logoSrc={report.branding.logo_url ?? undefined}
                clock={clock}
                times={preview.brand.times}
              />
              <ReportSheetTabs
                workspaceId={workspaceId}
                report={report}
                words={preview}
                access={access}
              />
            </section>
          </Card>
        </>
      ) : null}
      <ReportLiveNotice
        report={report}
        zone={clock.zone}
        words={preview.live}
      />
    </>
  );
}

// G2's page body (G2 §4, §8): the report read gates it; header, banners, stat cards and sheet frame show once it is built.
