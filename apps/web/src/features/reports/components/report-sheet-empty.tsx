import { EmptyState } from "@/components/feedback/empty-state";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportRead } from "../schemas/report-schema";

type Sheet = ReportRead["sheets"][number];

type ReportSheetEmptyProps = {
  sheet: Sheet;
  report: ReportRead;
  words: PreviewWords["empty"];
};

export function ReportSheetEmpty({
  sheet,
  report,
  words,
}: ReportSheetEmptyProps) {
  const day = formatShortDay(report.period.to);
  const sheetName = sheet.title;
  const expected = report.cells?.expected;
  const copy = {
    kpi: {
      title: fillTemplate(words.kpiTitle, { sheet: sheetName }),
      description:
        expected === undefined
          ? fillTemplate(words.kpiLineBare, { day })
          : fillTemplate(words.kpiLine, { cells: expected, day }),
    },
    episodes: {
      title: words.episodesTitle,
      description: fillTemplate(words.episodesLine, { day }),
    },
    notes: { title: words.notesTitle, description: words.notesLine },
    data_health: { title: words.healthTitle, description: words.healthLine },
  }[sheet.kind];
  return <EmptyState className="m-4" {...copy} />;
}
// An empty sheet (G2 §8): the Cards board's form with the sheet's own line and no button, since nothing fills it.
