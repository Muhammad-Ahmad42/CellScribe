import { zonedDay } from "@/lib/format";
import { problemFixtures } from "@/lib/mock";

import type { Visit, VisitCreate } from "../schemas/visits-schema";
import {
  findVisit,
  member,
  MOCK_ZONE,
  plannedKeys,
  rememberAssigned,
  rememberPlanned,
  stateOf,
} from "./visits-mock-state";
import { failVisits, visitsProblems, visitsVariant } from "./visits-source";
import {
  cellCatalogue,
  changesForVisits,
  fieldEngineersNorth,
  testPlansNorth,
} from "./visits-people.fixtures";
import {
  plannedChangeOf,
  routeOf,
  siteOf,
  STANDARD_TESTS,
  visitCellOf,
} from "./visits-phone.fixtures";

function checkPlan(workspaceId: string, body: VisitCreate) {
  if (!member(workspaceId).can("visits.plan")) {
    failVisits(visitsProblems.forbidden);
  }
  const variant = visitsVariant();
  if (variant === "visitsPlanFails") failVisits(problemFixtures.unavailable);
  if (variant === "visitsPlanRateLimited") {
    failVisits(problemFixtures.rateLimited);
  }
  const known = body.cell_ids.every((id) =>
    cellCatalogue.some((cell) => cell.id === id),
  );
  if (variant === "visitsPlanRefused" || !known) {
    failVisits(visitsProblems.refused);
  }
}

function created(body: VisitCreate, number: number): Visit {
  const cells = body.cell_ids.flatMap((id) => {
    const found = cellCatalogue.find((cell) => cell.id === id);
    return found ? [found] : [];
  });
  const code = cells[0]?.site ?? "0000";
  const assignee =
    fieldEngineersNorth.data.find(({ id }) => id === body.assignee_id) ?? null;
  const plan = testPlansNorth.data.find(({ id }) => id === body.test_plan_id);
  const linked = changesForVisits.data.find(({ id }) => id === body.change_id);
  const visit: Visit = {
    id: `019a9a40-2b3c-7d4e-8f5a-6b7c8d9e${String(number).padStart(4, "0")}`,
    day: zonedDay(body.due_at, MOCK_ZONE),
    due_at: body.due_at,
    finished_at: null,
    site: siteOf(code),
    cells: cells.map(visitCellOf),
    kind: body.kind,
    reason: body.reason,
    complaint: null,
    change: linked ? plannedChangeOf(linked, body.due_at) : null,
    test_plan: plan ?? testPlansNorth.data[0]!,
    tests: [...STANDARD_TESTS],
    where: body.where,
    point_count: body.test_point_ids.length,
    points: [],
    route: body.where === "route" ? routeOf(code) : null,
    state: "not_assigned",
    assignee,
    sessions: [],
    version: 1,
    allowed_actions: [],
    withheld_actions: [],
  };
  return { ...visit, state: stateOf(visit) };
}

let counter = 0;

export function planMockVisit(
  workspaceId: string,
  body: VisitCreate,
  key: string,
): Visit {
  checkPlan(workspaceId, body);
  return plannedKeys.run(key, body, () => {
    counter += 1;
    const visit = created(body, counter);
    rememberPlanned(visit);
    return visit;
  });
}

function checkAssign(
  workspaceId: string,
  visit: Visit,
  ifMatch: string | null,
) {
  if (!member(workspaceId).can("visits.plan")) {
    failVisits(visitsProblems.forbidden);
  }
  const variant = visitsVariant();
  if (variant === "visitsAssignFails") failVisits(problemFixtures.unavailable);
  if (variant === "visitsAssignHasSessions" || visit.sessions.length) {
    failVisits(visitsProblems.hasSessions);
  }
  if (variant === "visitsAssignChanged" || ifMatch !== `"${visit.version}"`) {
    failVisits(visitsProblems.changed);
  }
}

export function assignMockVisit(
  workspaceId: string,
  visitId: string,
  assigneeId: string,
  ifMatch: string | null,
): Visit {
  const visit = findVisit(visitId) ?? failVisits(visitsProblems.notFound);
  checkAssign(workspaceId, visit, ifMatch);
  const person = fieldEngineersNorth.data.find(({ id }) => id === assigneeId);
  if (!person) failVisits(visitsProblems.refused);
  rememberAssigned(visitId, person, visit.version + 1);
  return findVisit(visitId) ?? failVisits(visitsProblems.notFound);
}
// Mock only: K13's writes: a visit planned once per key, and an assignment checked against its version, its sessions and the variant.
