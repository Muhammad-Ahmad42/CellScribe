import { type AppError, signalFailure } from "@/lib/errors";
import { type MockShapes, problemFixtures, runMock } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { type WorklistVariant, worklistVariant } from "./variants";
import { worklistProblems } from "./worklist-problems";

export const SOURCE = "worklist";

export const variant = () => worklistVariant(variantFor(SOURCE));

export const isMvp = () => getMockControls().release === "mvp";

export function failWith(error: AppError): never {
  const problem = structuredClone(error);
  signalFailure(problem, { url: null, method: null, source: SOURCE });
  throw problem;
}

export function failIf(wanted: WorklistVariant, error?: AppError) {
  if (variant() === wanted) failWith(error ?? problemFixtures.unavailable);
}

export function read<T>(
  workspaceId: string,
  produce: () => T,
  shapes: MockShapes<T> = {},
) {
  const here = workspaceId === NORTH.id;
  return runMock(
    SOURCE,
    () => (here ? produce() : failWith(worklistProblems.notFound)),
    here ? shapes : {},
  );
}

export function offsetOf(cursor: string | null | undefined): number {
  const offset = Number(cursor ?? 0);
  return Number.isInteger(offset) && offset > 0 ? offset : 0;
}
// Mock only: the worklist source's variant and release, a failure on demand, page offsets, and reads that only North's data answers.
