"use client";

import { useStore } from "zustand";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import { fillTemplate } from "@/lib/format";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ReportsWords } from "../lib/reports-words";
import { saveFile } from "../lib/save-file";
import type { ReportFormat } from "../schemas/report-schema";
import { createDownloadStore } from "../store/reports-stores";

type DownloadTarget = { workspaceId: string; reportId: string; title: string };

export function useReportDownload(
  { workspaceId, reportId, title }: DownloadTarget,
  words: ReportsWords["download"],
  access: AccessWords,
) {
  const store = useScopedStore(
    `reports.download:${workspaceId}:${reportId}`,
    () => createDownloadStore(workspaceId, reportId),
  );
  const pending = useStore(store, (state) => state.pending);
  const { show } = useToast();
  const start = async (format: ReportFormat): Promise<void> => {
    const outcome = await store.getState().start(format);
    const excel = format === "xlsx";
    if (outcome.ok) {
      saveFile(outcome.file);
      const done = excel ? words.excelDone : words.pdfDone;
      show({ tone: "status", message: fillTemplate(done, { title }) });
      return;
    }
    const failed = excel ? words.excelFailed : words.pdfFailed;
    show({
      tone: "alert",
      message: `${failed} ${causeLine(outcome.error, access)}`,
      action: { label: access.retry, onAct: () => void start(format) },
      retryAfter: outcome.error.retryAfter ?? undefined,
    });
  };
  return { pending, start };
}
// A report's download (D1 §7, E6 §7): the file through the store, saved, then its toast, or an alert toast with Retry and the cause.
