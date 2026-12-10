import type { LoadCell, LoadCellPage } from "../schemas/load-health-schema";

const SITES = [
  [107, 2],
  [233, 1],
  [41, 3],
  [512, 1],
  [618, 2],
  [702, 3],
  [88, 1],
  [145, 2],
  [299, 1],
  [377, 3],
  [430, 2],
  [455, 1],
  [521, 3],
  [666, 2],
  [731, 1],
  [804, 2],
  [912, 3],
  [977, 1],
] as const;

const name = (site: number, sector: number) =>
  `NR_${String(site).padStart(4, "0")}_${sector}`;

function cellAt(index: number): LoadCell {
  const [site, sector] = SITES[index] ?? [0, 1];
  const missing = index === 0 ? 1 : 0;
  return {
    cell_id: 4000 + site,
    name: name(site, sector),
    days_expected: 1,
    days_reported: 1 - missing,
    missing_days: missing,
    outage_days: index === 1 ? 1 : 0,
    slash_zero: index === 1 ? 3 : (index % 4) + 1,
    nil: index % 5 === 2 ? 1 : 0,
  };
}

const byFindings = (a: LoadCell, b: LoadCell) =>
  b.missing_days - a.missing_days ||
  b.outage_days - a.outage_days ||
  a.name.localeCompare(b.name);

const ALL: readonly LoadCell[] = SITES.map((_, index) => cellAt(index)).sort(
  byFindings,
);

export const LOAD_CELL_COUNT = ALL.length;

export function cellsFrom(
  offset: number,
  limit: number,
  find: string,
): LoadCellPage {
  const needle = find.trim().toLowerCase();
  const matching = ALL.filter((cell) =>
    cell.name.toLowerCase().includes(needle),
  );
  const end = Math.min(offset + limit, matching.length);
  return {
    data: structuredClone(matching.slice(offset, end)),
    next_cursor: end < matching.length ? String(end) : null,
  };
}

export const loadCellsFixtures = {
  findings: cellsFrom(0, ALL.length, ""),
  none: { data: [], next_cursor: null } satisfies LoadCellPage,
};
// The cells with findings of the 17 Nov load (E4 §6): 18 cells by a fixed rule, NR_0107_2 and NR_0233_1 first, and the empty page.
