import type { SavedFile } from "@/lib/files/save-file";
import { problemFixtures } from "@/lib/mock";
import { getMockControls } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type {
  FieldSession,
  SessionSamplePage,
  SessionTrack,
} from "../schemas/field-session-schema";
import {
  afterRef,
  sessionAfter0174,
  sessionBaseline0174,
  validationRows,
} from "./field-sessions.fixtures";
import {
  arrivingSampleCount,
  samplesPage,
  sessionArriving0233,
  sessionArrivingEmpty,
  sessionRouteRiverside,
  trackOf,
} from "./route-samples.fixtures";
import { HAMZA_REF } from "./session-fixture-kit";
import { failSession, sessionProblems, sessionVariant } from "./session-source";

const ALL = [
  sessionBaseline0174,
  sessionAfter0174,
  sessionRouteRiverside,
  sessionArriving0233,
];

const withheldExport = {
  action: "export",
  code: "missing_capability" as const,
  reason: "Engineers download field results",
  required_roles: ["Engineer"],
};

type VerdictState = NonNullable<FieldSession["validation"]>["verdict_state"];

const STATES: Record<string, VerdictState | undefined> = {
  sessionAfterWaiting: "waiting_for_window",
  sessionAfterChecking: "checking",
  sessionAfterFailed: "fail",
  sessionAfterNotEnough: "not_enough_data",
};

const DECIDED: Partial<Record<VerdictState, "fail" | "not_enough_data">> = {
  fail: "fail",
  not_enough_data: "not_enough_data",
};

const worseRows = () =>
  validationRows().map((row) => ({
    ...row,
    before: row.after,
    after: row.before,
    difference: row.difference === null ? null : -row.difference,
  }));

function judged(session: FieldSession): FieldSession {
  const variant = sessionVariant();
  const held = session.validation;
  if (session.id !== sessionAfter0174.id || !held) return session;
  const state = STATES[variant ?? ""];
  if (!state) return session;
  const verdict = DECIDED[state];
  const verification =
    verdict && held.verification ? { ...held.verification, verdict } : null;
  const points = state === "fail" ? worseRows() : [];
  return {
    ...session,
    validation: { ...held, verdict_state: state, verification, points },
  };
}

function linked(session: FieldSession): FieldSession {
  const held = session.validation;
  if (sessionVariant() !== "sessionBaselineLinked" || !held) return session;
  if (session.id !== sessionBaseline0174.id) return session;
  return { ...session, validation: { ...held, other_session: afterRef } };
}

function emptied(session: FieldSession): FieldSession {
  const empty = sessionVariant() === "sessionArrivingEmpty";
  return empty && session.id === sessionArriving0233.id
    ? sessionArrivingEmpty()
    : session;
}

function rolled(session: FieldSession): FieldSession {
  if (getMockControls().rolePreset === "engineer") return session;
  if (!session.allowed_actions.includes("export")) return session;
  return {
    ...session,
    allowed_actions: [],
    withheld_actions: [withheldExport],
  };
}

export function findSession(workspaceId: string, sessionId: string) {
  if (!mockMember(workspaceId)) failSession(sessionProblems.notFound);
  const found = ALL.find((each) => each.id === sessionId);
  if (!found) failSession(sessionProblems.notFound);
  const own = found.recorded_by.id === HAMZA_REF.id;
  if (getMockControls().rolePreset === "field_engineer" && !own) {
    failSession(sessionProblems.forbidden);
  }
  return found;
}

export function mockSession(workspaceId: string, sessionId: string) {
  const found = findSession(workspaceId, sessionId);
  return structuredClone(rolled(emptied(linked(judged(found)))));
}

export function mockTrack(
  workspaceId: string,
  sessionId: string,
): SessionTrack {
  const found = emptied(findSession(workspaceId, sessionId));
  if (!found.route) failSession(sessionProblems.notFound);
  if (sessionVariant() === "sessionRouteFails") {
    failSession(problemFixtures.unavailable);
  }
  const { distance_m, sample_count } = found.route;
  if (sample_count === 0) {
    const empty = trackOf(found.id, 0.01, 0);
    return {
      ...empty,
      distance_m: 0,
      line: { ...empty.line, coordinates: [] },
      times: [],
    };
  }
  if (found.id === sessionArriving0233.id) {
    return trackOf(found.id, distance_m / 3400, arrivingSampleCount);
  }
  return trackOf(found.id);
}

export function mockSamples(
  workspaceId: string,
  sessionId: string,
  cursor: string | null,
): SessionSamplePage {
  const found = emptied(findSession(workspaceId, sessionId));
  if (!found.route) failSession(sessionProblems.notFound);
  if (cursor && sessionVariant() === "sessionMoreFails") {
    failSession(problemFixtures.unavailable);
  }
  return samplesPage(cursor, found.route.sample_count);
}

export function mockExport(workspaceId: string, sessionId: string): SavedFile {
  const found = findSession(workspaceId, sessionId);
  const variant = sessionVariant();
  if (variant === "sessionExportFails")
    failSession(problemFixtures.unavailable);
  if (variant === "sessionExportRateLimited") {
    failSession(problemFixtures.rateLimited);
  }
  if (rolled(emptied(found)).allowed_actions.length === 0) {
    failSession(sessionProblems.forbidden);
  }
  const day = found.started_at.slice(0, 10);
  const name = `cellscribe-session-site-${found.visit.site.code}-${day}.xlsx`;
  const type =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return {
    name,
    blob: new Blob([`Points and results\nSamples\nAbout\n`], { type }),
  };
}
// Mock only: K14's session read with its verdict, role and upload variants, a route's line and readings, and the export's file.
