import { now } from "@/lib/clock";
import { zonedDay } from "@/lib/format";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { VisitsFilters } from "../schemas/visits-filters";
import type {
  Visit,
  VisitCounts,
  VisitPage,
  VisitPerson,
} from "../schemas/visits-schema";
import { failVisits, visitsProblems, visitsVariant } from "./visits-source";
import {
  hasSessions,
  longVisits,
  planWithheld,
  visitsAll,
} from "./visits.fixtures";
import { HAMZA } from "./visits-people.fixtures";

export const MOCK_ZONE = "Asia/Riyadh";
export const PAGE_SIZE = 50;

export const plannedKeys = createMockIdempotency<Visit>();
const planned = new Map<string, Visit>();
const assigned = new Map<string, { assignee: VisitPerson; version: number }>();

export function resetMockVisits() {
  planned.clear();
  assigned.clear();
  plannedKeys.reset();
}

export function rememberPlanned(visit: Visit) {
  planned.set(visit.id, visit);
}

export function rememberAssigned(
  id: string,
  assignee: VisitPerson,
  version: number,
) {
  assigned.set(id, { assignee, version });
}

export function member(workspaceId: string) {
  return mockMember(workspaceId) ?? failVisits(visitsProblems.notFound);
}

export function stateOf(visit: Visit): Visit["state"] {
  if (!visit.assignee) return "not_assigned";
  if (!visit.sessions.length) return "assigned";
  const open = visit.sessions.some(({ upload }) => upload === "receiving");
  return open ? "in_progress" : "done";
}

function actionsFor(visit: Visit, mayPlan: boolean): Visit {
  if (visit.sessions.length) {
    return { ...visit, allowed_actions: [], withheld_actions: [hasSessions] };
  }
  const action = visit.assignee ? "reassign" : "assign";
  if (mayPlan) {
    return { ...visit, allowed_actions: [action], withheld_actions: [] };
  }
  const reason = { ...planWithheld, action };
  return { ...visit, allowed_actions: [], withheld_actions: [reason] };
}

function applied(visit: Visit, mayPlan: boolean): Visit {
  const change = assigned.get(visit.id);
  const next = change
    ? { ...visit, assignee: change.assignee, version: change.version }
    : visit;
  return actionsFor({ ...next, state: stateOf(next) }, mayPlan);
}

export function currentVisits(mayPlan: boolean): Visit[] {
  const long = visitsVariant() === "visitsLong" ? longVisits() : [];
  const every = [
    ...structuredClone([...visitsAll]),
    ...long,
    ...planned.values(),
  ];
  return every.map((visit) => applied(visit, mayPlan));
}

export function findVisit(id: string): Visit | null {
  return currentVisits(true).find((visit) => visit.id === id) ?? null;
}

const byName = (visit: Visit) => visit.assignee?.name ?? "";

function ordered(visits: Visit[]): Visit[] {
  return [...visits].sort(
    (a, b) =>
      byName(a).localeCompare(byName(b)) || a.due_at.localeCompare(b.due_at),
  );
}

function countsOf(visits: Visit[]): VisitCounts {
  const of = (state: Visit["state"]) =>
    visits.filter((visit) => visit.state === state).length;
  return {
    all: visits.length,
    not_assigned: of("not_assigned"),
    assigned: of("assigned"),
    in_progress: of("in_progress"),
    done: of("done"),
  };
}

function forPerson(visits: Visit[], person: string | undefined) {
  if (!person) return visits;
  if (person === "unassigned") return visits.filter((v) => !v.assignee);
  return visits.filter((visit) => visit.assignee?.id === person);
}

export function mockVisitPage(
  workspaceId: string,
  filters: VisitsFilters,
): VisitPage {
  const who = member(workspaceId);
  if (!who.can("visits.read")) failVisits(visitsProblems.forbidden);
  if (filters.cursor && visitsVariant() === "visitsMoreFails") {
    failVisits(visitsProblems.changed);
  }
  const day = filters.day ?? zonedDay(now(), MOCK_ZONE);
  const own = who.can("field_sessions.record");
  const mayPlan = who.can("visits.plan");
  const today = currentVisits(mayPlan).filter((visit) => visit.day === day);
  const mine = own ? today.filter((v) => v.assignee?.id === HAMZA.id) : today;
  const kept = forPerson(mine, filters.person);
  const counts = countsOf(kept);
  const shown = ordered(
    filters.state ? kept.filter((v) => v.state === filters.state) : kept,
  );
  const from = filters.cursor ? Number.parseInt(filters.cursor, 10) || 0 : 0;
  const next =
    from + PAGE_SIZE < shown.length ? String(from + PAGE_SIZE) : null;
  return {
    data: shown.slice(from, from + PAGE_SIZE),
    next_cursor: next,
    total: shown.length,
    day,
    counts,
    removed: [],
    sync_cursor: null,
    allowed_actions: mayPlan ? ["plan"] : [],
    withheld_actions: mayPlan ? [] : [planWithheld],
  };
}
// Mock only: K13's visits in memory with their assignments and the caller's actions, and a day read with filters, counts and paging.
