"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconTile } from "@/components/ui/icon-tile";
import { eyeGlyph, fileSpreadsheetGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import { useReportDownload } from "../hooks/use-report-download";
import { statusLines } from "../lib/report-view";
import type { ReportsWords } from "../lib/reports-words";
import type { Report } from "../schemas/report-schema";
import { DownloadButton } from "./download-button";
import { StatusLines } from "./status-lines";

type LatestReportBodyProps = {
  workspaceId: string;
  report: Report;
  zone: string;
  words: ReportsWords;
  access: AccessWords;
};

export function LatestReportBody({
  workspaceId,
  report,
  zone,
  words,
  access,
}: LatestReportBodyProps) {
  const target = { workspaceId, reportId: report.id, title: report.title };
  const download = useReportDownload(target, words.download, access);
  const buttons = { pending: download.pending, onDownload: download.start };
  const preview = hrefFor("reports.preview", {
    workspaceId,
    reportId: report.id,
  });
  return (
    <>
      <div className="flex items-center gap-3">
        <IconTile icon={fileSpreadsheetGlyph} size="lg" />
        <span className="flex min-w-0 flex-col">
          <span className="text-control-lg font-semibold">{report.title}</span>
          <StatusLines lines={statusLines(report, zone, words, false)} />
        </span>
      </div>
      <div className="mt-auto -mb-card-links-pull flex flex-wrap gap-2">
        <DownloadButton
          format="xlsx"
          label={words.download.excel}
          name={words.download.excelName}
          {...buttons}
        />
        <DownloadButton
          format="pdf"
          label={words.download.pdf}
          name={words.download.pdfName}
          {...buttons}
        />
        <Button asChild kind="tertiary" size="sm">
          <Link href={preview}>
            <Icon glyph={eyeGlyph} />
            {words.latest.preview}
          </Link>
        </Button>
      </div>
    </>
  );
}
// The body of D1's report card: the report's tile, title and sending line, then "Excel", "PDF" and "Preview" at its foot.
