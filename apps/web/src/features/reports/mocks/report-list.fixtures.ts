import type { Report, ReportPage } from "../schemas/report-schema";
import { REPORT_ID, reportsFixtures } from "./reports.fixtures";

const DAY_MS = 86_400_000;
const CHECKED_AT = "2026-11-18T05:40:00Z";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].concat([
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]);

const idOf = (n: number) =>
  `019a9000-0000-7000-8000-${String(n).padStart(12, "0")}`;
const at = (day: string, time: string, plus = 0) =>
  new Date(Date.parse(`${day}T${time}Z`) + plus * DAY_MS).toISOString();
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const shortDay = (day: string) =>
  `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;

const base = reportsFixtures.latestDaily;

function sentReport(n: number, fields: Partial<Report>): Report {
  const to = fields.period?.to ?? "2026-11-17";
  return {
    ...base,
    id: idOf(n),
    created_at: at(to, "03:30:00", 1),
    built_at: at(to, "03:44:00", 1),
    sent_at: at(to, "04:00:00", 1),
    next_due_at: null,
    ...fields,
  };
}

function dailyOf(n: number, day: string, fields: Partial<Report> = {}) {
  return sentReport(n, {
    title: `Daily KPI report · ${shortDay(day)}`,
    period: { from: day, to: day },
    ...fields,
  });
}

const failedDelivery: Partial<Report> = {
  status: "failed",
  sent_at: null,
  failed_at: "2026-11-15T04:05:00Z",
  failure: {
    stage: "delivery",
    at: "2026-11-15T04:05:00Z",
    reason: "The email service didn't accept it.",
  },
};

const failedBuild: Partial<Report> = {
  status: "failed",
  built_at: null,
  sent_at: null,
  failed_at: "2026-11-10T03:30:00Z",
  failure: {
    stage: "build",
    at: "2026-11-10T03:30:00Z",
    reason: "No analysis for 9 Nov: a file couldn't be read.",
  },
  health_score: null,
  health_reason: "not_built",
};

const FIXED_DAILY: Record<string, Partial<Report>> = {
  "2026-11-14": failedDelivery,
  "2026-11-12": { data_changed_after_sending: true },
  "2026-11-09": failedBuild,
};

const DAILY_FIRST = Date.parse("2026-09-17T00:00:00Z");

const dailies = Array.from({ length: 62 }, (_, index) => {
  const day = dayOf(DAILY_FIRST + index * DAY_MS);
  if (day === "2026-11-17") return { ...base, id: REPORT_ID };
  const fixed = FIXED_DAILY[day] ?? { health_score: 88 + (index % 7) };
  return dailyOf(100 + index, day, fixed);
});

const weeklies = Array.from({ length: 9 }, (_, index) => {
  const from = dayOf(Date.parse("2026-09-14T00:00:00Z") + index * 7 * DAY_MS);
  const to = dayOf(Date.parse(from) + 6 * DAY_MS);
  return sentReport(300 + index, {
    title: `Weekly KPI report · week ${38 + index}`,
    kind: "weekly",
    period: { from, to },
    health_score: index === 8 ? 90 : 86 + index,
  });
});

const monthlies = [
  { from: "2026-09-01", to: "2026-09-30", name: "September 2026", score: 89 },
  { from: "2026-10-01", to: "2026-10-31", name: "October 2026", score: 91 },
].map(({ from, to, name, score }, index) =>
  sentReport(400 + index, {
    title: `Monthly KPI report · ${name}`,
    kind: "monthly",
    period: { from, to },
    health_score: score,
  }),
);

const onDemand: Report[] = [
  {
    ...base,
    id: idOf(500),
    title: "On-demand report · 10 to 16 Nov",
    kind: "on_demand",
    period: { from: "2026-11-10", to: "2026-11-16" },
    scope: {
      kind: "groups",
      groups: [
        { id: idOf(901), name: "North cluster" },
        { id: idOf(902), name: "Central" },
      ],
    },
    recipient_list: { name: "RAN optimisation" },
    created_at: "2026-11-18T05:31:00Z",
    built_at: null,
    status: "generating",
    sent_at: null,
    health_score: null,
    health_reason: "not_scored_yet",
  },
  {
    ...base,
    id: idOf(501),
    title: "On-demand report · 17 Nov",
    kind: "on_demand",
    scope: { kind: "list", cell_count: 12 },
    recipient_list: null,
    created_at: "2026-11-18T05:00:00Z",
    built_at: "2026-11-18T05:05:00Z",
    status: "built",
    sent_at: null,
    health_score: 88,
  },
  {
    ...base,
    id: idOf(502),
    title: "On-demand report · 3 to 5 Nov",
    kind: "on_demand",
    period: { from: "2026-11-03", to: "2026-11-05" },
    created_at: "2026-11-06T08:10:00Z",
    built_at: "2026-11-06T08:16:00Z",
    sent_at: "2026-11-06T08:20:00Z",
  },
];

const byNewest = (a: Report, b: Report) =>
  b.created_at.localeCompare(a.created_at);

export const reportListItems: readonly Report[] = [
  ...dailies,
  ...weeklies,
  ...monthlies,
  ...onDemand,
].sort(byNewest);

export function reportListPage(
  data: Report[],
  cursor: string | null,
): ReportPage {
  return { data, next_cursor: cursor, stale: null, checked_at: CHECKED_AT };
}

export const reportListFixtures = {
  stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  empty: reportListPage([], null),
  partialRow: dailyOf(150, "2026-11-15", {
    partial: { files_loaded: 3, files_expected: 4, load_id: idOf(950) },
    health_score: 84,
  }),
};
// The report list fixtures of G1 §6: 76 North region reports, newest first, with the fixed rows.
