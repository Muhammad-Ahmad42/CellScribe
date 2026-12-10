import { type AppError, appError, signalFailure } from "@/lib/errors";
import { type MockShapes, problemFixtures, runMock } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { capabilitiesOf, rolePreset } from "@/lib/session/mocks/role-presets";

import {
  type VerificationVariant,
  verificationVariant,
} from "./verification-variants";

export const VERIFICATION_SOURCE = "changes";

const TRACE = "6c2e8a4f1b3d5e7a9c0b2d4f6e8a1c3d";

export const verificationProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: TRACE,
  }),
  contentChanged: appError("conflict", {
    status: 412,
    title: "Content changed",
    detail: "This verdict changed since you opened it.",
    traceId: TRACE,
  }),
  running: appError("conflict", {
    status: 409,
    title: "A comparison is already running for this change.",
    traceId: TRACE,
  }),
  forbidden: appError("permission", {
    status: 403,
    title: "Not allowed",
    traceId: TRACE,
    requiredRoles: ["Engineer"],
  }),
} satisfies Record<string, AppError>;

export const variantNow = (): VerificationVariant | null =>
  verificationVariant(variantFor(VERIFICATION_SOURCE));

export function mockCan(capability: string): boolean {
  const { rolePreset: name, release } = getMockControls();
  const role = rolePreset(name).role;
  if (!role) return false;
  const held: readonly string[] = capabilitiesOf(role, release, "workspace");
  return held.includes(capability);
}

export function failWith(error: AppError): never {
  const problem = structuredClone(error);
  signalFailure(problem, {
    url: null,
    method: null,
    source: VERIFICATION_SOURCE,
  });
  throw problem;
}

export function failIf(wanted: VerificationVariant, error?: AppError) {
  if (variantNow() === wanted) failWith(error ?? problemFixtures.unavailable);
}

export function verificationRead<T>(
  workspaceId: string,
  produce: () => T,
  shapes: MockShapes<T> = {},
): Promise<T> {
  const here = workspaceId === NORTH.id;
  return runMock(
    VERIFICATION_SOURCE,
    () => (here ? produce() : failWith(verificationProblems.notFound)),
    here ? shapes : {},
  );
}
// Mock only: D10's source, its problems, its variant, the role's capabilities, and reads that only North answers.
