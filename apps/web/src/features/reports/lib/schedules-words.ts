import * as z from "@/lib/zod";

import { type NewReportWords, newReportWords } from "./new-report-words";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const listKeys = ["tab", "create", "listLabel", "error", "emptyTitle"] as const;
const writeKeys = ["paused", "resumed", "pauseFailed", "resumeFailed"] as const;

const schema = z.object({
  ...group(["title", "line", "backToSetup", "loading", "chunkError"]).shape,
  ...group(["tabsLabel", "zone", "retry", "undo", "rateLimited", "forbidden"])
    .shape,
  viewOnly: group(["lead", "line"]),
  card: group([
    ...["next", "lastSentLabel", "lastSent", "notSent", "pausedBy"],
    ...["active", "paused", "edit", "pause", "resume", "editName"],
    ...["pauseName", "resumeName", "dayTime", "timeName"],
  ] as const),
  schedules: group([
    ...listKeys,
    ...writeKeys,
    ...["emptyLine", "daily", "weekly", "monthly", "whenDaily"],
    ...["nameDaily", "nameWeekly", "nameMonthly"],
    ...["whenWeekly", "whenMonthly", "allCells", "groupsMore", "to"],
    ...["excelPdf", "excel", "pdf", "pdfDark", "excelPdfDark", "notFound"],
  ] as const),
  rules: group([
    ...listKeys,
    ...writeKeys,
    ...["label", "emptyLine", "titleBelow", "titleAbove", "checked"],
    ...["noGroups", "notFound"],
  ] as const),
  form: group([
    ...["close", "cancel", "save", "createSchedule", "editSchedule"],
    ...["createScheduleButton", "createRule", "editRule", "createRuleButton"],
    ...["chunkFailed", "name", "readOnly", "sendsTo", "sendsHelp"],
    ...["chooseList", "listsFailed", "wait", "waitMinutes", "waitHelp"],
    ...["sourcesFailed", "group", "chooseGroup", "groupsFailed", "kpi"],
    ...["chooseKpi", "kpiOption", "kpisFailed", "direction", "below"],
    ...["above", "limit", "limitNoUnit", "limitHelp", "savingSchedule"],
    ...["savingRule", "created", "saved", "ruleCreated", "ruleSaved"],
  ] as const),
  problems: group([
    ...["nameMissing", "nameLength", "kpisMissing", "waitRange"],
    ...["groupMissing", "kpiMissing", "limitMissing", "limitDecimals"],
    ...["limitPercent", "limitZero", "ruleExists", "saveSchedule"],
    ...["saveRule", "timeout", "changedSchedule", "changedRule"],
    "changedLine",
  ] as const),
});

export type SchedulesWords = z.infer<typeof schema> & {
  shared: NewReportWords;
};

type Raw = { settings?: unknown; reports?: unknown };

const pick = (raw: unknown, key: string): unknown =>
  typeof raw === "object" && raw !== null
    ? (raw as Record<string, unknown>)[key]
    : undefined;

export function schedulesWords(messages: Raw): SchedulesWords {
  const own = schema.parse(pick(messages.settings, "schedules"));
  const shared = newReportWords(pick(messages.reports, "newReport"));
  return { ...own, shared };
}
// J12's words (J12 §8): its own from settings.schedules, checked by Zod, with O10's field words, as P103 shares them.
