import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatShortWeekday,
  pluralTemplate,
} from "@/lib/format";

import type {
  Visit,
  VisitPerson,
  VisitSession,
} from "../schemas/visits-schema";
import type { VisitsWords } from "./visits-words";

export interface VisitCardView {
  key: string;
  person: VisitPerson | null;
  rows: Visit[];
}

export const UNASSIGNED_KEY = "unassigned";

export const dotted = (...parts: string[]) => parts.join(" · ");

export function dayLabel(day: string): string {
  const weekday = formatShortWeekday(Date.parse(`${day}T12:00:00Z`), "UTC");
  return `${weekday} ${formatDayWithYear(day)}`;
}

export function groupVisits(rows: readonly Visit[]): VisitCardView[] {
  const cards = new Map<string, VisitCardView>();
  for (const visit of rows) {
    const key = visit.assignee?.id ?? UNASSIGNED_KEY;
    const card = cards.get(key) ?? { key, person: visit.assignee, rows: [] };
    card.rows.push(visit);
    cards.set(key, card);
  }
  const named = (card: VisitCardView) => card.person?.name ?? "";
  return [...cards.values()]
    .sort((a, b) => named(a).localeCompare(named(b)))
    .map((card) => ({
      ...card,
      rows: [...card.rows].sort((a, b) => a.due_at.localeCompare(b.due_at)),
    }));
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function siteLine(visit: Visit, words: VisitsWords) {
  return {
    site: fillTemplate(words.row.site, { code: visit.site.code }),
    cells: pluralTemplate(words.row.cells, visit.cells.length),
    names: visit.cells.map(({ name }) => name).join(", "),
  };
}

export function testsLine(visit: Visit, words: VisitsWords) {
  const where = visit.where === "route" ? words.row.route : words.row.atPoints;
  const points =
    visit.where === "points" && visit.point_count > 0
      ? pluralTemplate(words.row.points, visit.point_count)
      : where;
  return { plan: visit.test_plan.name, detail: points };
}

export function sessionsText(visit: Visit, words: VisitsWords): string {
  const { sessions } = visit;
  if (!sessions.length) return words.sessions.none;
  const arriving = sessions.filter(({ upload }) => upload === "receiving");
  const synced = sessions.length - arriving.length;
  if (!arriving.length) {
    return fillTemplate(words.sessions.synced, { count: synced });
  }
  const values = { synced, arriving: arriving.length };
  return fillTemplate(words.sessions.mixed, values);
}

export function sessionRange(
  session: VisitSession,
  plan: string,
  zone: string,
  words: VisitsWords,
) {
  const end = session.ended_at
    ? formatClock(session.ended_at, zone)
    : words.sessions.notEnded;
  return fillTemplate(words.sessions.range, {
    start: formatClock(session.started_at, zone),
    end,
    plan,
  });
}
// K13's rows as the page shows them (K13 §4, §8): visits grouped by engineer, and the site, tests and sessions texts of one visit.
