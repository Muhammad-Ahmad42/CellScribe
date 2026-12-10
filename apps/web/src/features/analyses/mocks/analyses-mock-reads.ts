import { appError, signalFailure } from "@/lib/errors";
import { type MockShapes, runMock } from "@/lib/mock";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { SOURCE } from "./analyses-mock-variant";

const NOT_FOUND = appError("not_found", {
  status: 404,
  title: "Not found",
  traceId: "4c1e7a9b3d5f80216a4b8c0d2e6f7183",
});

export function failNotFound(): never {
  const problem = structuredClone(NOT_FOUND);
  signalFailure(problem, { url: null, method: null, source: SOURCE });
  throw problem;
}

export const isNorth = (workspaceId: string) => workspaceId === NORTH.id;

export function readNorth<T>(
  workspaceId: string,
  produce: () => T,
  shapes: MockShapes<T> = {},
): Promise<T> {
  const here = isNorth(workspaceId);
  return runMock(
    SOURCE,
    () => (here ? produce() : failNotFound()),
    here ? shapes : {},
  );
}
// Mock only: analyses reads that only North's data answers; in any other workspace they are not found (404).
