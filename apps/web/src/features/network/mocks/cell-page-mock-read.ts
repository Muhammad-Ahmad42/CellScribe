import { type AppError, appError, signalFailure } from "@/lib/errors";
import { type MockShapes, problemFixtures, runMock } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { capabilitiesOf, rolePreset } from "@/lib/session/mocks/role-presets";

import { type CellPageVariant, cellPageVariant } from "./cell-page-variants";

export const CELL_PAGE_SOURCE = "network";

const TRACE = "5e7a9c1b3d5f4a6c8e0b2d4f6a8c1e3b";

export const cellPageProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: TRACE,
  }),
  notAssigned: appError("permission", {
    status: 403,
    title: "Not allowed",
    detail: "This cell is not assigned to you.",
    traceId: TRACE,
    safeToRetry: true,
    requiredRoles: ["Engineer", "Manager", "Reviewer", "Viewer"],
  }),
} satisfies Record<string, AppError>;

export const cellPageVariantNow = (): CellPageVariant | null =>
  cellPageVariant(variantFor(CELL_PAGE_SOURCE));

export function mockCan(capability: string): boolean {
  const { rolePreset: name, release } = getMockControls();
  const role = rolePreset(name).role;
  if (!role) return false;
  const held: readonly string[] = capabilitiesOf(role, release, "workspace");
  return held.includes(capability);
}

export function cellFail(error: AppError): never {
  const problem = structuredClone(error);
  signalFailure(problem, { url: null, method: null, source: CELL_PAGE_SOURCE });
  throw problem;
}

export function cellFailIf(wanted: CellPageVariant) {
  if (cellPageVariantNow() === wanted) cellFail(problemFixtures.unavailable);
}

export function cellRead<T>(
  workspaceId: string,
  produce: () => T,
  shapes: MockShapes<T> = {},
): Promise<T> {
  const here = workspaceId === NORTH.id;
  return runMock(
    CELL_PAGE_SOURCE,
    () => (here ? produce() : cellFail(cellPageProblems.notFound)),
    here ? shapes : {},
  );
}

export function offsetOf(cursor: string | null | undefined): number {
  const offset = Number(cursor ?? 0);
  return Number.isInteger(offset) && offset > 0 ? offset : 0;
}

export function pageOf<T>(rows: T[], limit: number, cursor?: string | null) {
  const start = offsetOf(cursor);
  const end = start + limit;
  return {
    data: rows.slice(start, end),
    next_cursor: end < rows.length ? String(end) : null,
  };
}
// Mock only: D5's source, its problems, its variant, the role's capabilities, and reads that only North answers.
