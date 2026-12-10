"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { fileTextGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import { useReportDownload } from "../hooks/use-report-download";
import { useReport } from "../hooks/use-reports";
import type { ReportsWords } from "../lib/reports-words";
import { DownloadButton } from "./download-button";

export type ReportHeaderActionsProps = {
  workspaceId: string;
  reportId: string;
  words: ReportsWords;
  access: AccessWords;
};

const PHONE = "max-tablet:w-full";

export function ReportHeaderActions({
  workspaceId,
  reportId,
  words,
  access,
}: ReportHeaderActionsProps) {
  const { resource } = useReport(workspaceId, reportId);
  const title = resource.data?.title ?? "";
  const download = useReportDownload(
    { workspaceId, reportId, title },
    words.download,
    access,
  );
  return (
    <>
      <DownloadButton
        format="xlsx"
        size="md"
        label={words.download.excelName}
        name={words.download.excelName}
        pending={download.pending}
        className={PHONE}
        onDownload={download.start}
      />
      <Button asChild kind="primary" className={PHONE}>
        <Link href={hrefFor("reports.preview", { workspaceId, reportId })}>
          <Icon glyph={fileTextGlyph} />
          {words.card.open}
        </Link>
      </Button>
    </>
  );
}
// E6's header actions (E6 §7): "Download Excel" and the primary "Open the report" to G2, shown only when the run has a report.
