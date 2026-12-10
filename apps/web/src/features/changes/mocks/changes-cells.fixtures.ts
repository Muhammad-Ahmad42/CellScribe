import type { CellMatch } from "../schemas/changes-schema";

const FIXED: Readonly<Record<string, number>> = {
  NR_0412_1: 4181,
  NR_0412_2: 4182,
  NR_0412_3: 4183,
  NR_0291_3: 4291,
};

export function cellOf(name: string): CellMatch {
  const [, site = "0000", sector = "1"] = name.split("_");
  const id = FIXED[name] ?? 10_000 + Number(site) * 10 + Number(sector);
  return { id, name, site };
}

const RING_SITES = ["0412", "0413", "0415", "0418", "0421", "0425", "0427"];
const OTHER_SITES = ["0174", "0291", "0533", "0614", "0702", "0815", "0931"];
const SECTORS = ["1", "2", "3"];

const namesOf = (sites: readonly string[]) =>
  sites.flatMap((site) => SECTORS.map((sector) => `NR_${site}_${sector}`));

const ringNames = [
  "NR_0412_2",
  ...namesOf([...RING_SITES, "0430"]).filter((name) => name !== "NR_0412_2"),
].slice(0, 23);

export const ringR12 = ringNames.map(cellOf);

export const cellCatalogue: readonly CellMatch[] = [
  ...new Set([...namesOf([...RING_SITES, "0430"]), ...namesOf(OTHER_SITES)]),
]
  .sort()
  .map(cellOf);

export const cellSearchNr04: readonly CellMatch[] = [
  "NR_0412_2",
  "NR_0412_1",
  "NR_0413_3",
  "NR_0415_1",
].map(cellOf);

export function searchCells(query: string, limit = 10): CellMatch[] {
  const wanted = query.trim().toUpperCase();
  if (!wanted) return [];
  if (wanted === "NR_04") return [...cellSearchNr04];
  return cellCatalogue
    .filter((cell) => cell.name.includes(wanted))
    .slice(0, limit);
}
// D9's cells (D9 §6): ring R-12's 23 cells with NR_0412_2 first, the workspace's catalogue, and the "NR_04" search of the Inputs board.
