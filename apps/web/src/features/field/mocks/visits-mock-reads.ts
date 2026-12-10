import { problemFixtures } from "@/lib/mock";

import type {
  CellMatches,
  ChangeOptions,
  TestPlanList,
  TestPointList,
  VisitPeople,
} from "../schemas/visits-schema";
import { member } from "./visits-mock-state";
import { failVisits, visitsProblems, visitsVariant } from "./visits-source";
import {
  changesForVisits,
  fieldEngineersNone,
  fieldEngineersNorth,
  R12_CHANGE_ID,
  searchCells,
  testPlansNorth,
  testPointsNoPlace,
  testPointsR12Site0174,
} from "./visits-people.fixtures";

export function mockPeople(workspaceId: string): VisitPeople {
  member(workspaceId);
  const none = visitsVariant() === "visitsNoEngineers";
  return structuredClone(none ? fieldEngineersNone : fieldEngineersNorth);
}

export function mockPlans(workspaceId: string): TestPlanList {
  member(workspaceId);
  return structuredClone(testPlansNorth);
}

export function mockChanges(workspaceId: string): ChangeOptions {
  member(workspaceId);
  return structuredClone(changesForVisits);
}

export function mockCells(workspaceId: string, query: string): CellMatches {
  member(workspaceId);
  return { data: searchCells(query) };
}

export function mockPoints(
  workspaceId: string,
  changeId: string,
  cells: readonly number[],
): TestPointList {
  member(workspaceId);
  const variant = visitsVariant();
  if (variant === "visitsChangeClosed" || changeId !== R12_CHANGE_ID) {
    failVisits(visitsProblems.notFound);
  }
  if (variant === "visitsPointsFail") failVisits(problemFixtures.unavailable);
  if (variant === "visitsChangeNoPlace") {
    return structuredClone(testPointsNoPlace);
  }
  const placed = cells.length > 0;
  return placed
    ? structuredClone(testPointsR12Site0174)
    : { ...structuredClone(testPointsR12Site0174), data: [] };
}
// Mock only: K13's choices: the field engineers, the test plans, the changes waiting for tests, the cell search and a change's points.
