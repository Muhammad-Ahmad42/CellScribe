import type { AppError } from "@/lib/errors/app-error";
import { signalFailure } from "@/lib/errors/failure-signals";
import { type Scenario, scenarioFor, variantFor } from "@/lib/mock/controls";
import {
  ERROR_FIXTURES,
  type ProblemFixture,
  problemFixtures,
} from "@/lib/mock/problem.fixtures";

export const MOCK_SLOW_MS = 2000;

export interface MockShapes<T> {
  empty?: T;
  partial?: T;
  stale?: T;
}

function failureFor(source: string, scenario: Scenario): AppError | null {
  if (scenario === "no_permission") return problemFixtures.forbidden;
  if (scenario !== "error") return null;
  const variant = variantFor(source);
  const chosen = ERROR_FIXTURES.find((name) => name === variant);
  return problemFixtures[chosen ?? ("unavailable" satisfies ProblemFixture)];
}

function shapeFor<T>(scenario: Scenario, shapes: MockShapes<T>): T | undefined {
  if (scenario === "empty") return shapes.empty;
  if (scenario === "partial") return shapes.partial;
  if (scenario === "stale") return shapes.stale;
  return undefined;
}

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

export async function runMock<T>(
  source: string,
  produce: () => T | Promise<T>,
  shapes: MockShapes<T> = {},
): Promise<T> {
  const scenario = scenarioFor(source);
  const failure = failureFor(source, scenario);
  if (failure) {
    const rejection = structuredClone(failure);
    signalFailure(rejection, { url: null, method: null, source });
    return Promise.reject(rejection);
  }
  if (scenario === "slow") await wait(MOCK_SLOW_MS);
  const shaped = shapeFor(scenario, shapes);
  return shaped === undefined ? produce() : structuredClone(shaped);
}
// One mock call under the scenario for its source: the fixture, a shape, a delay, or a problem fixture signalled as a live one would be.
