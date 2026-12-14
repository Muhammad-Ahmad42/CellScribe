import type { TestResult } from "../schemas/results";
import { TEST_ORDER, type TestKind, type TestPoint } from "../schemas/session";

export function orderedTests(tests: readonly TestKind[]): TestKind[] {
  return TEST_ORDER.filter((kind) => tests.includes(kind));
}

export function latestFor(
  results: TestResult[],
  pointId: string,
  kind: TestKind,
): TestResult | null {
  const rows = results.filter(
    (row) => row.point_id === pointId && row.kind === kind && !row.replaced,
  );
  return rows.at(-1) ?? null;
}

export function remainingAt(
  results: TestResult[],
  pointId: string,
  tests: TestKind[],
): TestKind[] {
  return tests.filter(
    (kind) => latestFor(results, pointId, kind)?.state !== "done",
  );
}

export function isPointDone(
  results: TestResult[],
  pointId: string,
  tests: TestKind[],
): boolean {
  return tests.length > 0 && remainingAt(results, pointId, tests).length === 0;
}

export function isPointStarted(
  results: TestResult[],
  pointId: string,
): boolean {
  return results.some((row) => row.point_id === pointId && !row.replaced);
}

export function nextPoint(
  points: TestPoint[],
  results: TestResult[],
  tests: TestKind[],
): TestPoint | null {
  return points.find((point) => !isPointDone(results, point.id, tests)) ?? null;
}
export function withResult(
  results: TestResult[],
  result: TestResult,
): TestResult[] {
  const earlier = results.map((row) =>
    row.point_id === result.point_id && row.kind === result.kind
      ? { ...row, replaced: true }
      : row,
  );
  return [...earlier, result];
}
// The script's rules on the phone: the tests in run order, the latest result per test, what remains at a point, and the next point.
