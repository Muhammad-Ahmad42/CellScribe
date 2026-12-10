"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";

import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";
import { fillTemplate } from "@/lib/format";

import { type ExportStatus, exportFailureOf } from "../lib/export-status";
import type { ReportsWords } from "../lib/reports-words";
import { saveFile } from "../lib/save-file";
import type { ReportFormat, ReportTheme } from "../schemas/report-schema";
import { createDownloadStore } from "../store/reports-stores";

export type ExportTarget = {
  workspaceId: string;
  reportId: string;
  title: string;
};

export type ExportChoice = { format: ReportFormat; theme: ReportTheme };

function useWaiting(status: ExportStatus): boolean {
  const [expired, setExpired] = useState<ExportStatus | null>(null);
  useEffect(() => {
    if (status.kind !== "rate_limited") return;
    const timer = setTimeout(() => setExpired(status), status.seconds * 1000);
    return () => clearTimeout(timer);
  }, [status]);
  return status.kind === "rate_limited" && expired !== status;
}

function useExportRequest(
  target: ExportTarget,
  words: ReportsWords["download"],
  onSaved: () => void,
) {
  const { workspaceId, reportId, title } = target;
  const store = useScopedStore(
    `reports.export:${workspaceId}:${reportId}`,
    () => createDownloadStore(workspaceId, reportId),
  );
  const sending = useStore(store, (state) => state.pending !== null);
  const [failure, setFailure] = useState<ExportStatus>({ kind: "idle" });
  const control = useRef<AbortController | null>(null);
  const { show } = useToast();
  const waiting = useWaiting(failure);
  const stop = () => control.current?.abort();
  useEffect(() => stop, []);
  const blocked =
    waiting || failure.kind === "not_found" || failure.kind === "forbidden";
  const send = async ({ format, theme }: ExportChoice): Promise<void> => {
    if (store.getState().pending !== null || blocked) return;
    const signal = (control.current = new AbortController()).signal;
    setFailure({ kind: "idle" });
    const asked = format === "pdf" ? theme : undefined;
    const outcome = await store
      .getState()
      .start(format, { theme: asked, signal });
    if (signal.aborted) return;
    if (!outcome.ok) return setFailure(exportFailureOf(outcome.error));
    saveFile(outcome.file);
    const done = format === "xlsx" ? words.excelDone : words.pdfDone;
    show({ tone: "status", message: fillTemplate(done, { title }) });
    onSaved();
  };
  return { send, stop, sending, blocked, failure };
}

export function useReportExport(
  target: ExportTarget,
  initial: ExportChoice,
  words: ReportsWords["download"],
  onClose: () => void,
) {
  const [choice, setChoice] = useState(initial);
  const request = useExportRequest(target, words, onClose);
  const { sending, blocked, failure, stop } = request;
  const status: ExportStatus = sending ? { kind: "sending" } : failure;
  const cancel = () => {
    stop();
    onClose();
  };
  const submit = () => request.send(choice);
  return { choice, setChoice, status, sending, blocked, submit, cancel };
}
// O9's download (O9 §6, §7): the file with the chosen format and look, saved and toasted; Cancel stops a waiting request.
