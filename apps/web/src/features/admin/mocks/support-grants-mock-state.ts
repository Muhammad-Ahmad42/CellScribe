import { now } from "@/lib/clock";
import { type AppError, appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  GrantDuration,
  SupportGrant,
  SupportGrantCreate,
} from "../schemas/support-grants-schema";
import { supportGrantsProblemFixtures as problems } from "./support-grants-problems.fixtures";
import {
  active,
  supportGrantsFixtures,
  supportStaffFixtures,
  YOU,
} from "./support-grants.fixtures";

const SOURCE = "admin";
const HOUR_MS = 60 * 60 * 1000;

const variant = () => variantFor(SOURCE) ?? "";
const fail = (error: AppError): never => {
  throw structuredClone(error);
};

const WRITE_FAILURES: Readonly<Record<string, AppError>> = {
  supportWriteTimeout: problemFixtures.timeout,
  supportWriteRateLimited: problemFixtures.rateLimited,
  supportWriteForbidden: problemFixtures.forbidden,
  supportWriteEnded: problems.grantEnded,
  supportWriteChanged: problems.contentChanged,
};

const state = {
  added: [] as SupportGrant[],
  changed: new Map<string, SupportGrant>(),
  answers: createMockIdempotency<SupportGrant>(),
};

function baseGrants(): SupportGrant[] {
  if (variant() === "supportWithheld") {
    return [supportGrantsFixtures.withheldRow, ...supportGrantsFixtures.past];
  }
  const past =
    variant() === "supportManyPast"
      ? supportGrantsFixtures.manyPast
      : supportGrantsFixtures.past;
  if (variant() === "supportNone") return [...past];
  return [...supportGrantsFixtures.active, ...past];
}

export function mockGrants(): SupportGrant[] {
  const all = [...state.added, ...baseGrants()];
  return all.map((each) => state.changed.get(each.id) ?? each);
}

export function mockStaff() {
  if (variant() === "supportNoneSetUp") return supportStaffFixtures.noneSetUp;
  if (variant() === "supportAirGapped") return supportStaffFixtures.airGapped;
  return supportStaffFixtures.saas;
}

export const mockWithheld = () =>
  variant() === "supportWithheld" ? supportGrantsFixtures.withheldPage : [];

export function supportReadFailure(cursor: string | null) {
  if (variant() === "supportFails") fail(problemFixtures.unavailable);
  if (variant() === "supportRateLimited") fail(problemFixtures.rateLimited);
  if (cursor && variant() === "supportMoreFails") fail(problemFixtures.timeout);
}

const stamp = (at: number) => new Date(at).toISOString();

function writeFailure() {
  const failure = WRITE_FAILURES[variant()];
  if (failure) fail(failure);
}

export function grantMock(body: SupportGrantCreate, key: string) {
  if (variant() === "supportGrantMfa") fail(problems.mfaRequired);
  if (variant() === "supportGrantExists") fail(problems.grantExists);
  if (variant() !== "supportWriteEnded" && variant() !== "supportWriteChanged")
    writeFailure();
  return structuredClone(
    state.answers.run(key, body, () => {
      const person = mockStaff().people.find(
        (each) => each.id === body.grantee_id,
      );
      if (!person) throw appError("validation", { status: 422 });
      const taken = mockGrants().some(
        (each) => each.state === "active" && each.grantee.id === person.id,
      );
      if (taken) fail(problems.grantExists);
      const made: SupportGrant = {
        ...active,
        id: crypto.randomUUID(),
        grantee: person,
        granted_by: YOU,
        reason: body.reason,
        starts_at: stamp(now()),
        ends_at: stamp(now() + body.duration_hours * HOUR_MS),
        last_used_at: null,
      };
      state.added.unshift(made);
      return made;
    }),
  );
}

function heldGrant(id: string, ifMatch: string | null): SupportGrant {
  writeFailure();
  const held = mockGrants().find((each) => each.id === id);
  if (!held) throw appError("not_found", { status: 404 });
  if (held.state !== "active") fail(problems.grantEnded);
  if (ifMatch !== String(held.version)) fail(problems.contentChanged);
  return held;
}

export function extendMock(
  id: string,
  hours: GrantDuration,
  ifMatch: string | null,
) {
  if (variant() === "supportExtendShorter") fail(problems.extendShorter);
  if (variant() === "supportExtendMfaRequired") fail(problems.mfaRequired);
  const held = heldGrant(id, ifMatch);
  const next = {
    ...held,
    ends_at: stamp(now() + hours * HOUR_MS),
    version: held.version + 1,
  };
  state.changed.set(id, next);
  return structuredClone(next);
}

export function endMock(id: string, ifMatch: string | null) {
  const held = heldGrant(id, ifMatch);
  const next: SupportGrant = {
    ...held,
    state: "ended",
    revoked_at: stamp(now()),
    revoked_by: YOU,
    version: held.version + 1,
    allowed_actions: [],
  };
  state.changed.set(id, next);
  return structuredClone(next);
}

export function resetMockSupportGrants() {
  state.added.length = 0;
  state.changed.clear();
  state.answers.reset();
}
// Mock only: J21's grants with what this page's writes changed, keyed grants, If-Match, 409 and 412, and the variants' failures.
