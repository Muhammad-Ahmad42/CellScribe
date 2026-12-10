"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";
import type { ZoneClock } from "@/lib/format";

import type { PreviewPartWords } from "../lib/report-preview-words";
import { metaOf, pillOf, stageOf } from "../lib/report-preview-view";
import type { ReportRead } from "../schemas/report-schema";
import { ReportDownloadExcel } from "./report-download-excel";
import { ReportExportButton } from "./report-export-button";
import { ReportZoneLine } from "./report-zone-line";

type ReportPreviewHeaderProps = {
  workspaceId: string;
  report: ReportRead;
  listLabel: string;
  clock: ZoneClock;
  words: PreviewPartWords;
  access: AccessWords;
};

const PHONE = "max-tablet:[&>div:last-child>div:last-child]:w-full";

function reasonOf(report: ReportRead, words: PreviewPartWords["preview"]) {
  const stage = stageOf(report);
  if (stage === "generating") return words.actions.building;
  return stage === "buildFailed" ? words.actions.buildFailed : undefined;
}

export function ReportPreviewHeader(props: ReportPreviewHeaderProps) {
  const { workspaceId, report, listLabel, clock, words, access } = props;
  const { preview } = words;
  const pill = pillOf(report, clock.zone, preview);
  const target = { workspaceId, reportId: report.id, title: report.title };
  const reason = reasonOf(report, preview);
  const trail = (
    <Breadcrumbs
      label={preview.crumbs}
      items={[
        { label: listLabel, href: hrefFor("reports.list", { workspaceId }) },
        { label: report.title },
      ]}
      link={Link}
    />
  );
  return (
    <PageHeader
      crumbs={trail}
      title={report.title}
      marks={
        <Pill tone={pill.tone} icon={pill.icon}>
          {pill.text}
        </Pill>
      }
      description={
        <ReportZoneLine
          clock={clock}
          tip={preview.zoneTip}
          hidden={preview.zoneHidden}
        >
          {metaOf(report, clock, preview)}
        </ReportZoneLine>
      }
      actions={
        <>
          <ReportExportButton {...target} {...{ words, access, reason }} />
          <ReportDownloadExcel
            {...target}
            words={words.reports}
            access={access}
            reason={reason}
          />
        </>
      }
      className={PHONE}
    />
  );
}
// G2's header (G2 §4.1): crumbs, title with its state pill, meta line naming its zone, "Export PDF" and "Download Excel".
