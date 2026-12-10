"use client";

import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/feedback/empty-state";
import { formatDayWithYear } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { fillWords } from "../lib/format-figures";
import type { WorklistPage } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";

type WorklistEmptyProps = {
  workspaceId: string;
  page: WorklistPage;
  filtered: boolean;
  words: WorklistPageWords;
  onClearFilters: () => void;
};

export function WorklistEmpty(props: WorklistEmptyProps) {
  const { workspaceId, page, filtered, words, onClearFilters } = props;
  const { own } = words;
  const router = useRouter();
  const reports = useCan("reports.read");
  const day = { day: formatDayWithYear(page.day) };
  if (filtered) {
    return (
      <EmptyState
        title={own.noMatchTitle}
        description={own.noMatchLine}
        actionLabel={own.clearFilters}
        onAction={onClearFilters}
      />
    );
  }
  if (!page.run_id) {
    return (
      <EmptyState
        title={fillWords(own.noRunTitle, day)}
        description={own.noRunLine}
        actionLabel={own.startAnalysis}
        onAction={() => router.push(hrefFor("analyses.start", { workspaceId }))}
      />
    );
  }
  const report = page.report_id && reports ? page.report_id : null;
  const quiet = {
    title: fillWords(own.quietTitle, day),
    description: fillWords(own.quietLine, { cells: page.cells_checked ?? 0 }),
  };
  if (!report) return <EmptyState {...quiet} />;
  return (
    <EmptyState
      {...quiet}
      actionLabel={own.openReport}
      onAction={() =>
        router.push(
          hrefFor("reports.preview", { workspaceId, reportId: report }),
        )
      }
    />
  );
}
// D2's empty forms (D2 §8): no issue on a quiet day with its report, no match for the filters, and no analysis for the day.
