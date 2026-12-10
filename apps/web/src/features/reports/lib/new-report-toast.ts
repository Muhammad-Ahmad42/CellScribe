import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import type { ToastInput } from "@/lib/toasts";

import type { ReportCreated } from "../schemas/report-created-schema";
import type { NewReportWords } from "./new-report-words";

export function createdMessage(
  created: ReportCreated,
  words: NewReportWords["toast"],
  zone: string,
): string {
  const { report, schedule } = created;
  const list = report.recipient_list?.name;
  const template = !list
    ? words.none
    : report.approval
      ? words.held
      : words.sent;
  const first = fillTemplate(template, {
    title: report.title,
    list: list ?? "",
  });
  const due = schedule?.next_due_at;
  if (!due) return first;
  const second = fillTemplate(words.schedule, {
    date: formatInstantDay(due, zone),
    time: formatClock(due, zone),
  });
  return `${first} ${second}`;
}
export function announceCreated(
  show: (input: ToastInput) => string,
  created: ReportCreated,
  words: NewReportWords,
  zone: string,
  onOpen: (reportId: string) => void,
) {
  show({
    tone: "status",
    message: createdMessage(created, words.toast, zone),
    action: { label: words.toast.open, onAct: () => onOpen(created.report.id) },
  });
}
// O10's toast for each answer (O10 §7): no list, a list, waiting for review, and a second sentence when a schedule was set.
