import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";

import { visitsFixtures, type VisitsFixture } from "../mocks/visits.fixtures";
import type { DownloadStep, TodayVisits, Visit } from "../schemas/visit";

const FIXTURE_FOR: Partial<Record<Scenario, VisitsFixture>> = {
  empty: "empty",
  stale: "stale",
  partial: "partial",
  offline: "offline",
  noPermission: "noPermission",
  slow: "notYetDownloaded",
  error: "notYetDownloaded",
};

let local: { scenario: Scenario | null; data: TodayVisits } = {
  scenario: null,
  data: visitsFixtures.today,
};

function store(): TodayVisits {
  const scenario = currentScenario();
  if (local.scenario !== scenario) {
    local = {
      scenario,
      data: visitsFixtures[FIXTURE_FOR[scenario] ?? "today"],
    };
  }
  return local.data;
}

export function seedVisitsMock(fixture: VisitsFixture): void {
  local = { scenario: currentScenario(), data: visitsFixtures[fixture] };
}

export function resetVisitsMock(): void {
  local = { scenario: null, data: visitsFixtures.today };
}

export function readToday(): Promise<TodayVisits> {
  return runMock(store, {});
}

export function downloadStep(step: DownloadStep): Promise<TodayVisits> {
  return runMock(
    () => {
      if (step === "cells") local = { ...local, data: visitsFixtures.today };
      return store();
    },
    { offline: problemFixtures.offline, error: problemFixtures.serverError },
  );
}

export function readVisit(visitId: string): Promise<Visit | null> {
  return runMock(
    () => store().visits.find((visit) => visit.id === visitId) ?? null,
    {
      error: problemFixtures.serverError,
    },
  );
}

export function finishVisit(
  visitId: string,
  finishedAt: string,
): Promise<Visit | null> {
  return runMock(() => {
    const data = store();
    const visits = data.visits.map((visit) =>
      visit.id === visitId
        ? {
            ...visit,
            state: "done" as const,
            finished_at: finishedAt,
            allowed_actions: [],
          }
        : visit,
    );
    local = { ...local, data: { ...data, visits } };
    return visits.find((visit) => visit.id === visitId) ?? null;
  }, {});
}
// K2 and K3's local visit store on mock data: today's visits by scenario, the first download's steps, one visit, and finishing it.
