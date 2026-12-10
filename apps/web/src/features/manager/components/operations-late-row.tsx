"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Icon } from "@/components/ui/icon";
import { clockGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { lateLines } from "../lib/operations-late";
import type { OperationsWords } from "../lib/operations-words";
import type { ReportCounts } from "../schemas/operations-schema";

type LateRowProps = {
  reports: ReportCounts;
  zone: string;
  words: OperationsWords;
};

export function OperationsLateRow({ reports, zone, words }: LateRowProps) {
  if (reports.late === 0) return <>{words.reports.late}</>;
  const lines = lateLines(reports, zone, words);
  const hidden = `. ${lines.join(". ")}`;
  return (
    <DeferredTooltip
      content={
        <span className="flex flex-col">
          {lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      }
    >
      <span
        tabIndex={0}
        className="inline-flex items-center gap-1 rounded-sm focus-visible:focus-ring"
      >
        <Icon glyph={clockGlyph} size="sm" className="text-warning" />
        {words.reports.late}
        <VisuallyHidden>{hidden}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// The "Delivered late" row's word with a warning icon and a tooltip naming each late report, its due time and its sent time (H3 §8).
