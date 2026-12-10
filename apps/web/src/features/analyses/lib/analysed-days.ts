import type { StartValues } from "../schemas/start-analysis-schema";
import type { LoadDay } from "../schemas/start-reads-schema";

export type Analysed =
  | { kind: "one"; day: string; files: number }
  | { kind: "several"; count: number }
  | null;

export function analysedOf(
  values: StartValues,
  days: readonly LoadDay[],
  excluded: readonly number[],
): Analysed {
  const wholeDay =
    values.data === "loaded" &&
    values.cells === "all" &&
    values.kpis === "all" &&
    excluded.length === 0;
  if (!wholeDay || !values.firstDay || !values.lastDay) return null;
  const chosen = days.filter(
    ({ day }) => day >= values.firstDay && day <= values.lastDay,
  );
  const done = chosen.filter(({ run }) => run?.state === "done");
  const [first] = done;
  if (!first) return null;
  if (chosen.length === 1) {
    return { kind: "one", day: first.day, files: first.file_count };
  }
  return { kind: "several", count: done.length };
}
// Which chosen days already hold a finished run (E2 §8, Q2): only when the scope is the whole day, all cells, all KPIs, none left out.
