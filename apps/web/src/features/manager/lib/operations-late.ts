import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import type { ReportCounts } from "../schemas/operations-schema";
import type { OperationsWords } from "./operations-words";

export function lateLines(
  reports: ReportCounts,
  zone: string,
  words: OperationsWords,
) {
  return reports.late_reports.map((each) =>
    fillTemplate(words.reports.lateTip, {
      title: each.title,
      day: formatInstantDay(each.due_at, zone),
      due: formatClock(each.due_at, zone),
      sent: formatClock(each.sent_at, zone),
    }),
  );
}
// The tooltip lines of H3's late reports (H3 §6): the report, its due day, its due time and its sent time in the workspace's zone.
