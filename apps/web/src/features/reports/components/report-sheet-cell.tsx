import { RankBadge } from "@/components/ui/rank-badge";
import { SeverityPill } from "@/components/ui/severity-pill";
import {
  fillTemplate,
  formatCount,
  formatFigure,
  formatNumber,
  formatShortDay,
  isWordUnit,
} from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";
import type {
  ReportSheetCell as Cell,
  ReportSheetRow,
} from "../schemas/report-sheet-schema";
import { ReportCauseCell } from "./report-cause-cell";
import { ReportCellName } from "./report-cell-name";
import { ReportMissingValue } from "./report-missing-value";
import { ReportNoteState } from "./report-note-state";

type ReportSheetCellProps = {
  workspaceId: string;
  row: ReportSheetRow;
  cell: Cell;
  words: PreviewWords["cells"];
};

type Figure = { value: number | null; unit: string };

function figureOf({ value, unit }: Figure) {
  return value === null ? null : formatFigure(value, unit);
}

function versusOf(
  cell: Extract<Cell, { type: "versus" }>,
  words: PreviewWords["cells"],
) {
  const now = figureOf(cell);
  const reason = cell.missing_reason?.text ?? null;
  if (now === null || cell.normal === null) {
    return <ReportMissingValue reason={reason} words={words} />;
  }
  const normal = isWordUnit(cell.unit)
    ? formatNumber(cell.normal)
    : formatFigure(cell.normal, cell.unit);
  return (
    <>
      {now}{" "}
      <span className="text-text-muted">
        {fillTemplate(words.vs, { normal })}
      </span>
    </>
  );
}

function daysOf(
  cell: Extract<Cell, { type: "days" }>,
  words: PreviewWords["cells"],
) {
  const from = formatShortDay(cell.from);
  if (cell.to === null) return fillTemplate(words.open, { from });
  if (cell.to === cell.from) return from;
  return fillTemplate(words.span, { from, to: formatShortDay(cell.to) });
}

export function ReportSheetCell({
  workspaceId,
  row,
  cell,
  words,
}: ReportSheetCellProps) {
  switch (cell.type) {
    case "rank":
      return (
        <RankBadge
          rank={cell.value}
          aria-label={`${words.rank} ${cell.value}`}
        />
      );
    case "cell":
      return (
        <ReportCellName
          workspaceId={workspaceId}
          issueId={row.issue_id}
          name={cell.name}
          sub={cell.sub}
        />
      );
    case "text":
      return <>{cell.value}</>;
    case "figure": {
      const shown = figureOf(cell);
      return (
        shown ?? (
          <ReportMissingValue
            reason={cell.missing_reason?.text ?? null}
            words={words}
          />
        )
      );
    }
    case "versus":
      return versusOf(cell, words);
    case "count":
      return <>{`${formatCount(cell.value)} ${cell.noun}`}</>;
    case "cause":
      return <ReportCauseCell cell={cell} words={words} />;
    case "severity":
      return <SeverityPill severity={cell.value} words={words.severity} />;
    case "note":
      return <ReportNoteState state={cell.state} words={words.note} />;
    case "days":
      return <>{daysOf(cell, words)}</>;
  }
}
// One typed cell of a sheet (G2 §6): each of the ten forms from kit parts, a missing value a dash with its reason.
