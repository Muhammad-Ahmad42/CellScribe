import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";

import type { SessionVariant } from "../lib/variants";
import {
  contextFixtures,
  environmentFixture,
  sessionIds,
} from "../mocks/context.fixtures";
import type { Environment, VisitContext } from "../schemas/session";
import { localDb } from "./local-db.mock";
import { seedLocalDb } from "./seed.mock";
import { currentVariant } from "./variant.mock";

const ENVIRONMENT: Partial<Record<SessionVariant, Partial<Environment>>> = {
  firstAsk: { location: "ask", phone_state: "ask" },
  locationRefused: { location: "refused" },
  approximateOnly: { location: "approximate" },
  locationOff: { location: "off" },
  phoneStateRefused: { phone_state: "refused" },
  notificationsOff: { notifications: false },
  lowBattery: { battery_start_pct: 24, battery_pct: 18 },
  roughLocation: { accuracy_m: 70 },
  serverDown: {
    server: { name: "North region speed test", state: "unreachable" },
  },
  passExpired: {
    server: { name: "North region speed test", state: "expired" },
  },
  noServer: { server: null },
  ios: { platform: "ios" },
};

function environmentFor(
  base: Environment,
  variant: SessionVariant,
): Environment {
  const scenario = currentScenario();
  return {
    ...base,
    ...ENVIRONMENT[variant],
    connection: scenario === "offline" ? "offline" : "online",
    access:
      scenario === "noPermission"
        ? "viewOnly"
        : scenario === "accessChanged"
          ? "changed"
          : "ok",
  };
}

function planFor(
  base: VisitContext,
  variant: SessionVariant,
): Partial<VisitContext> {
  if (variant === "noPlan") return { plan: null };
  if (variant === "noPoints") return { points: [] };
  if (variant === "route" && base.plan)
    return { plan: { ...base.plan, mode: "route" } };
  if (variant === "farFromPoint")
    return {
      points: base.points.map((point, index) =>
        index === 0 ? { ...point, distance_m: 80 } : point,
      ),
    };
  return {};
}

export function environmentNow(): Environment {
  return environmentFor(environmentFixture, currentVariant());
}

export function db() {
  const variant = currentVariant();
  return localDb(currentScenario(), variant, (fresh) =>
    seedLocalDb(fresh, variant),
  );
}

function liveSession(visitId: string) {
  const sessions = [...db().sessions.values()].filter(
    (session) => session.visit_id === visitId,
  );
  const running = sessions.find(
    (session) => session.state === "recording" || session.state === "paused",
  );
  return (
    running ??
    sessions.find((session) => session.id === sessionIds.running) ??
    null
  );
}

export function readContext(visitId: string): Promise<VisitContext | null> {
  return runMock(
    () => {
      const base = contextFixtures[visitId];
      if (!base) return null;
      const variant = currentVariant();
      return {
        ...base,
        ...planFor(base, variant),
        session: liveSession(visitId),
        environment: environmentFor(base.environment, variant),
      };
    },
    { revoked: problemFixtures.deviceRevoked },
  );
}
// K4 and K5's visit context on mock data: the plan, points and session from the local store, and the phone's state for each fixture.
