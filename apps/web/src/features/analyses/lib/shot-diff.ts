import { ballTarget } from "./shot-fate";
import { spread } from "./shot-path";
import type { UploadRow } from "../store/upload-rows";

const GAP = 44;
const FALLBACK = 0.3;

export type Ghost = { key: string; name: string; x: number; target: number };

export function newLaunches(
  rows: readonly UploadRow[],
  known: Record<string, number>,
  base: number | null,
  width: number,
): Record<string, number> {
  const fresh = rows.filter((row) => !(row.key in known));
  const from = base ?? width * FALLBACK;
  return Object.fromEntries(
    fresh.map((row, at) => [
      row.key,
      spread(from, at, fresh.length, GAP, width),
    ]),
  );
}

export function justScored(
  before: readonly UploadRow[],
  rows: readonly UploadRow[],
): string[] {
  return rows
    .filter((row) => row.state.kind === "received")
    .filter((row) => {
      const was = before.find((each) => each.key === row.key);
      return was !== undefined && was.state.kind !== "received";
    })
    .map((row) => row.key);
}

export function stoppedWhileFlying(
  before: readonly UploadRow[],
  rows: readonly UploadRow[],
  xs: Record<string, number>,
): Ghost[] {
  return before
    .filter(
      (was) =>
        was.state.kind === "uploading" &&
        !rows.some((row) => row.key === was.key),
    )
    .map((was) => ({
      key: was.key,
      name: was.name,
      x: xs[was.key] ?? 0,
      target: ballTarget(was.state) ?? 0,
    }));
}
// The shot's changes between two lists of rows: new launch points, files that just scored, files stopped while flying.
