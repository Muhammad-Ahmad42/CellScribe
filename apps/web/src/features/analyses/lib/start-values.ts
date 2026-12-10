import type { Run } from "../schemas/run-schema";
import type { StartValues } from "../schemas/start-analysis-schema";
import type { LoadDayPage } from "../schemas/start-reads-schema";

export interface StartQuery {
  first_day: string | null;
  last_day: string | null;
  exclude: number[] | null;
  run: string | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const dayOr = (value: string | null, fallback: string) =>
  value && DAY.test(value) ? value : fallback;

function scopeOf(run: Run | null): Partial<StartValues> {
  if (!run) return {};
  const { cells, kpi_slots: slots } = run.scope;
  const kpis = slots
    ? { kpis: "chosen" as const, kpiSlots: slots.map(String) }
    : {};
  const days = { firstDay: run.day, lastDay: run.day };
  if (cells.kind === "group") {
    return { ...days, ...kpis, cells: "group", groupId: cells.group_id };
  }
  if (cells.kind === "list") {
    return {
      ...days,
      ...kpis,
      cells: "list",
      cellNames: cells.names.join(", "),
    };
  }
  return { ...days, ...kpis, cells: "all" };
}

export function startBaseline(
  page: LoadDayPage | null,
  query: StartQuery,
  run: Run | null,
): StartValues {
  const newest = page?.data[0]?.day ?? "";
  const fromRun = scopeOf(run);
  const firstDay = dayOr(query.first_day, fromRun.firstDay ?? newest);
  return {
    data: newest ? "loaded" : "files",
    firstDay,
    lastDay: dayOr(query.last_day, fromRun.lastDay ?? firstDay),
    cells: fromRun.cells ?? "all",
    groupId: fromRun.groupId ?? "",
    cellNames: fromRun.cellNames ?? "",
    kpis: fromRun.kpis ?? "all",
    kpiSlots: fromRun.kpiSlots ?? [],
  };
}

export function typedIn(
  values: StartValues,
  baseline: StartValues,
): Partial<StartValues> {
  const changed = Object.entries(values).filter(
    ([key, value]) =>
      JSON.stringify(value) !==
      JSON.stringify(baseline[key as keyof StartValues]),
  );
  return Object.fromEntries(changed) as Partial<StartValues>;
}
// E2's starting values (E2 §6): the newest loaded day, all cells and KPIs, then the address, a copied run, and what was typed since.
