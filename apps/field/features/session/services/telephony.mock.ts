import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { currentScenario } from "@/lib/mock/scenario-store";
import type { AppError } from "@/lib/http/problem";

import type { SessionVariant } from "../lib/variants";
import {
  radioFixtures,
  readingAt,
  type RadioFixture,
} from "../mocks/radio.fixtures";
import type { RadioReading } from "../schemas/radio";
import { currentVariant } from "./variant.mock";

export type RadioListener = {
  onReading: (reading: RadioReading) => void;
  onError: (problem: AppError) => void;
};

export const RADIO_TIMING = {
  everyMs: 1000,
  slowFirstMs: 3000,
  staleAgeMs: 15000,
};

const FIXTURE_FOR: Partial<Record<SessionVariant, RadioFixture>> = {
  nsaAnchorOnly: "nsaAnchorOnly",
  noNeighbours: "noNeighbours",
  noSignal: "noSignal",
  notInList: "notInList",
  phoneStateRefused: "phoneStateRefused",
};

function fixtureAt(tick: number): RadioReading {
  const variant = currentVariant();
  if (variant === "failedMidway" && tick < 3) return radioFixtures.noSignal;
  if (currentScenario() === "empty") return radioFixtures.noNeighbours;
  return radioFixtures[FIXTURE_FOR[variant] ?? "nrSa"];
}

export function radioAvailable(): boolean {
  return currentVariant() !== "ios";
}

export function subscribeRadio(listener: RadioListener): () => void {
  const scenario = currentScenario();
  let tick = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const emit = () => {
    listener.onReading(
      readingAt(fixtureAt(tick), tick, new Date().toISOString()),
    );
    tick += 1;
    timer = setTimeout(emit, RADIO_TIMING.everyMs);
  };
  if (scenario === "error") {
    timer = setTimeout(() => listener.onError(problemFixtures.serverError), 0);
  } else if (scenario === "stale") {
    const old = new Date(Date.now() - RADIO_TIMING.staleAgeMs).toISOString();
    timer = setTimeout(
      () => listener.onReading(readingAt(radioFixtures.nrSa, 0, old)),
      0,
    );
  } else {
    timer = setTimeout(
      emit,
      scenario === "slow" ? RADIO_TIMING.slowFirstMs : 0,
    );
  }
  return () => clearTimeout(timer);
}
// The telephony module on mock data: scripted readings once a second for each fixture, a slow first reading, a stale one, or a failure.
