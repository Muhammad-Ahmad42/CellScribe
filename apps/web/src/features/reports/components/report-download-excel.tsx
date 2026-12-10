"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ActionButton } from "@/components/ui/action-button";
import { downloadGlyph } from "@/components/ui/icons";

import { useReportDownload } from "../hooks/use-report-download";
import type { ReportsWords } from "../lib/reports-words";

type ReportDownloadExcelProps = {
  workspaceId: string;
  reportId: string;
  title: string;
  words: ReportsWords;
  access: AccessWords;
  reason?: string;
};

export function ReportDownloadExcel(props: ReportDownloadExcelProps) {
  const { workspaceId, reportId, title, words, access, reason } = props;
  const download = useReportDownload(
    { workspaceId, reportId, title },
    words.download,
    access,
  );
  const busy = download.pending === "xlsx";
  return (
    <ActionButton
      allowed={reason === undefined}
      reason={reason}
      kind="primary"
      icon={downloadGlyph}
      loading={busy}
      className="max-tablet:w-full"
      onClick={() => {
        if (!busy) void download.start("xlsx");
      }}
    >
      {words.download.excelName}
    </ActionButton>
  );
}
// G2's primary "Download Excel" (G2 §7): the file with its toasts, disabled with its reason while it cannot exist.
