import type {
  TopologyImport,
  TopologyRejectedRow,
} from "../schemas/sites-import-schema";
import type { CellRow } from "../schemas/sites-schema";
import { SITE_GROUPS as G } from "./sites-groups.fixtures";

export const SITES_IMPORT_ID = "019a8f10-3b4c-7d5e-8f6a-7b8c9d0e1f20";

const base: TopologyImport = {
  id: SITES_IMPORT_ID,
  file_name: "sites-north.csv",
  size_bytes: 48_213,
  state: "imported",
  started_at: "2026-11-18T07:35:00Z",
  finished_at: "2026-11-18T07:36:00Z",
  imported_by: {
    id: "019a6f30-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    name: "Muhammad Aziz",
  },
  sites: 319,
  cells: 959,
  groups: 5,
  rows_rejected: 0,
  reason: null,
  sites_added: 1,
  cells_updated: 3,
};

export const importResultClean: TopologyImport = base;

export const importResultWithErrors: TopologyImport = {
  ...base,
  rows_rejected: 3,
};

const reject = (
  row: number,
  column: string,
  code: TopologyRejectedRow["reason"]["code"],
  text: string,
): TopologyRejectedRow => ({ row, column, reason: { code, text } });

export const importRejects: TopologyRejectedRow[] = [
  reject(14, "azimuth", "bad_azimuth", "Azimuth must be 0 to 359."),
  reject(27, "latitude", "bad_coordinates", "Latitude must be -90 to 90."),
  reject(41, "cell_name", "missing_cell_name", "Cell name is missing."),
];

const added = (id: number, sector: number, azimuth: number): CellRow => ({
  id,
  name: `NR_0921_${sector}`,
  rat: "NR",
  band: "n78",
  pci: 700 + sector,
  eci: null,
  nci: 4_404_285_000 + id,
  arfcn: 632_628,
  sector,
  azimuth_deg: azimuth,
  site: {
    id: "019a6f45-1b2c-7d3e-8f4a-5b6c7d8e0921",
    code: "0921",
    lat: 24.7752,
    lon: 46.7381,
  },
  region: G.central,
  cluster: G.north,
  neighbour_count: 3,
  first_seen: "2026-11-18",
  last_seen: "2026-11-18",
  version: 1,
});

export const importedCells: CellRow[] = [
  added(9211, 1, 10),
  added(9212, 2, 130),
  added(9213, 3, 250),
];
// Mock only: J9's import results (J9 §6.2): clean, or with three skipped rows and their reasons, and Site 0921's three cells it adds.
