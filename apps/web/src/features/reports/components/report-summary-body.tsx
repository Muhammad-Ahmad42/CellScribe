"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";
import { fileSpreadsheetGlyph } from "@/components/ui/icons";
import { fillTemplate, formatCount } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { useReportDownload } from "../hooks/use-report-download";
import { statusLines } from "../lib/report-view";
import type { ReportsWords } from "../lib/reports-words";
import type { Report } from "../schemas/report-schema";
import { DownloadButton } from "./download-button";
import { ExportPdfButton } from "./export-pdf-button";
import { StatusLines } from "./status-lines";

type ReportSummaryBodyProps = {
  workspaceId: string;
  report: Report;
  zone: string;
  words: ReportsWords;
  access: AccessWords;
};

export function ReportSummaryBody({
  workspaceId,
  report,
  zone,
  words,
  access,
}: ReportSummaryBodyProps) {
  const target = { workspaceId, reportId: report.id, title: report.title };
  const download = useReportDownload(target, words.download, access);
  const buttons = { pending: download.pending, onDownload: download.start };
  const { card } = words;
  const list = report.recipient_list?.name;
  const counts = [
    { label: card.issues, value: report.counts.issues },
    { label: card.approved, value: report.counts.approved_notes },
    { label: card.pending, value: report.counts.pending_notes },
  ];
  return (
    <>
      <div className="flex items-center gap-3">
        <IconTile icon={fileSpreadsheetGlyph} />
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">{report.title}</span>
          {list ? (
            <span className="text-secondary text-text-muted">
              {fillTemplate(card.to, { list })}
            </span>
          ) : null}
        </span>
      </div>
      <ul className="flex flex-col gap-stack-tight text-secondary">
        {counts.map(({ label, value }) => (
          <li key={label} className="flex justify-between gap-3">
            <span className="text-text-muted">{label}</span>
            <span className="tabular-nums">{formatCount(value)}</span>
          </li>
        ))}
      </ul>
      <StatusLines lines={statusLines(report, zone, words, true)} />
      <div className="mt-auto flex flex-wrap gap-2">
        <DownloadButton
          format="xlsx"
          label={words.download.excel}
          name={words.download.excelName}
          {...buttons}
        />
        <ExportPdfButton
          workspaceId={workspaceId}
          reportId={report.id}
          title={report.title}
          words={words}
          access={access}
        />
        <Button asChild kind="tertiary" size="sm">
          <Link
            href={hrefFor("reports.preview", {
              workspaceId,
              reportId: report.id,
            })}
          >
            {card.open}
          </Link>
        </Button>
      </div>
    </>
  );
}
// The body of E6's report card: the report's tile, title and list, its three counts, its sending lines, and the downloads at its foot.
