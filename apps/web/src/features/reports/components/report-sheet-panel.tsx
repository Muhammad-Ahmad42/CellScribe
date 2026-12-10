"use client";

import { useEffect } from "react";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { useToast } from "@/lib/toasts";

import { useReportSheet } from "../hooks/use-report-sheet";
import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportRead } from "../schemas/report-schema";
import { ReportNotesSheet } from "./report-notes-sheet";
import { ReportSheetEmpty } from "./report-sheet-empty";
import { ReportSheetFooter } from "./report-sheet-footer";
import { ReportSheetSkeleton } from "./report-sheet-skeleton";
import { ReportSheetTable } from "./report-sheet-table";

type ReportSheetPanelProps = {
  workspaceId: string;
  report: ReportRead;
  sheet: ReportRead["sheets"][number];
  words: PreviewWords;
  access: AccessWords;
  onFigure: (factId: string) => void;
};

export function ReportSheetPanel(props: ReportSheetPanelProps) {
  const { workspaceId, report, sheet, words, access, onFigure } = props;
  const state = useReportSheet(workspaceId, report.id, sheet.id);
  const { show } = useToast();
  const { moreError, more } = state;
  useEffect(() => {
    if (!moreError) return;
    show({
      tone: "alert",
      message: `${words.sheets.moreFailed}. ${causeLine(moreError, access)}`,
      action: { label: access.retry, onAct: () => void more() },
      retryAfter: moreError.retryAfter ?? undefined,
    });
  }, [moreError, more, show, words.sheets.moreFailed, access]);
  if (state.status === "error") {
    return (
      <PartError
        nested
        title={words.sheets.error}
        error={state.error}
        access={access}
        onRetry={() => void state.reload()}
      />
    );
  }
  if (state.status !== "ready") return <ReportSheetSkeleton />;
  const notes = sheet.kind === "notes";
  const shown = notes ? state.notes.length : state.rows.length;
  if (state.total === 0) {
    return (
      <ReportSheetEmpty sheet={sheet} report={report} words={words.empty} />
    );
  }
  return (
    <>
      {notes ? (
        <ReportNotesSheet
          workspaceId={workspaceId}
          notes={state.notes}
          words={words}
          onFigure={onFigure}
        />
      ) : (
        <ReportSheetTable
          workspaceId={workspaceId}
          title={sheet.title}
          wide={sheet.kind === "kpi"}
          columns={state.columns}
          rows={state.rows}
          words={words}
        />
      )}
      <ReportSheetFooter
        shown={shown}
        total={state.total}
        notes={notes}
        hasMore={state.nextCursor !== null}
        loading={state.loadingMore}
        words={words.sheets}
        onMore={() => void state.more()}
      />
    </>
  );
}
// One sheet's panel (G2 §8): eight skeleton rows while its first page loads, its own error, its empty copy, or its rows and footer.
