import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  mockCells,
  mockChanges,
  mockPeople,
  mockPlans,
  mockPoints,
} from "../mocks/visits-mock-reads";
import { mockVisitPage } from "../mocks/visits-mock-state";
import { assignMockVisit, planMockVisit } from "../mocks/visits-mock-writes";
import { VISITS_SOURCE } from "../mocks/visits-source";
import { visitsPageEmpty } from "../mocks/visits.fixtures";
import type { VisitsService } from "./visits-service";

export { resetMockVisits } from "../mocks/visits-mock-state";

export const visitsService: VisitsService = {
  list: (workspaceId, filters) =>
    runMock(VISITS_SOURCE, () => mockVisitPage(workspaceId, filters), {
      empty: { ...visitsPageEmpty, day: filters.day ?? visitsPageEmpty.day },
    }),
  plan: (workspaceId, body, { idempotencyKey }) =>
    runMock(VISITS_SOURCE, () => planMockVisit(workspaceId, body, idempotencyKey)),
  assign: (workspaceId, visitId, assigneeId, { ifMatch }) =>
    runMock(VISITS_SOURCE, () =>
      assignMockVisit(workspaceId, visitId, assigneeId, ifMatch),
    ),
  people: (workspaceId) => runMock(VISITS_SOURCE, () => mockPeople(workspaceId)),
  plans: (workspaceId) => runMock(VISITS_SOURCE, () => mockPlans(workspaceId)),
  changes: (workspaceId) =>
    runMock(VISITS_SOURCE, () => mockChanges(workspaceId)),
  points: (workspaceId, changeId, cells) =>
    runMock(VISITS_SOURCE, () => mockPoints(workspaceId, changeId, cells)),
  searchCells: (workspaceId, query) =>
    runMock(VISITS_SOURCE, () => mockCells(workspaceId, query)),
  subscribe: (listener) => onMockControlsChanged(listener, VISITS_SOURCE),
};
// The mock visits service: K13's day, plan, assign and choices from one mock state, under the field scenario.
