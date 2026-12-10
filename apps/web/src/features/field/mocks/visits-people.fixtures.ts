import type {
  CellMatch,
  ChangeOptions,
  TestPlanList,
  TestPointList,
  VisitPeople,
  VisitPerson,
} from "../schemas/visits-schema";

const person = (n: string, name: string): VisitPerson => ({
  id: `019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a${n}`,
  name,
});

export const HAMZA = person("01", "Hamza Qureshi");
export const OMAR = person("05", "Omar Example");
export const SARA = person("06", "Sara Example");

export const fieldEngineersNorth: VisitPeople = {
  data: [
    HAMZA,
    OMAR,
    SARA,
    person("02", "Sana Iqbal"),
    person("03", "Omar Farooq"),
    person("04", "Bilal Ahmed"),
  ],
  truncated: false,
};

export const fieldEngineersNone: VisitPeople = { data: [], truncated: false };

export const STANDARD_PLAN = {
  id: "019a9a50-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  name: "Standard test",
};

export const testPlansNorth: TestPlanList = {
  data: [
    STANDARD_PLAN,
    { id: "019a9a50-1a2b-7c3d-8e4f-5a6b7c8d9e02", name: "Latency only" },
  ],
};

export const R12_CHANGE_ID = "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01";

export const changesForVisits: ChangeOptions = {
  data: [
    {
      id: R12_CHANGE_ID,
      summary: "X2 link repaired on ring R-12",
      ticket_ref: "CR-2291",
    },
  ],
};

const FIXED: Readonly<Record<string, number>> = {
  NR_0412_1: 4181,
  NR_0412_2: 4182,
  NR_0412_3: 4183,
};

export function cellOf(name: string): CellMatch {
  const [, site = "0000", sector = "1"] = name.split("_");
  const id = FIXED[name] ?? 10_000 + Number(site) * 10 + Number(sector);
  return { id, name, site };
}

const SITES = ["0174", "0227", "0233", "0388", "0412", "0415"];

export const cellCatalogue: readonly CellMatch[] = SITES.flatMap((site) =>
  ["1", "2", "3"].map((sector) => cellOf(`NR_${site}_${sector}`)),
);

export function searchCells(query: string, limit = 10): CellMatch[] {
  const wanted = query.trim().toUpperCase();
  if (!wanted) return [];
  return cellCatalogue
    .filter((cell) => cell.name.includes(wanted) || cell.site.includes(wanted))
    .slice(0, limit);
}

const point = (n: number, place: [number, number], cell: string) => ({
  id: `019a9a60-1a2b-7c3d-8e4f-5a6b7c8d9e0${n}`,
  name: `Point ${n}`,
  lat: place[0],
  lon: place[1],
  near_cell: { id: cellOf(cell).id, name: cell },
});

export const testPointsR12Site0174: TestPointList = {
  change_id: R12_CHANGE_ID,
  data: [
    point(1, [24.7012, 46.662], "NR_0174_1"),
    point(2, [24.7048, 46.6671], "NR_0174_2"),
    point(3, [24.6987, 46.6694], "NR_0174_3"),
    point(4, [24.7021, 46.6643], "NR_0174_1"),
  ],
  not_enough: null,
};

export const testPointsNoPlace: TestPointList = {
  change_id: R12_CHANGE_ID,
  data: [],
  not_enough: { cells_without_place: 2 },
};
// Mock only: K13's field engineers, test plans, changes waiting for tests, cells and the proposed test points (K13 §6).
