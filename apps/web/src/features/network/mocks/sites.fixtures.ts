import type { CellRow, GroupRef } from "../schemas/sites-schema";
import { SITE_GROUPS as G } from "./sites-groups.fixtures";

type Place = { code: string; lat: number | null; lon: number | null };

const SITES: Readonly<Record<string, Place>> = {
  "0412": { code: "0412", lat: 24.7136, lon: 46.6753 },
  "0415": { code: "0415", lat: 24.7291, lon: 46.7012 },
  "0233": { code: "0233", lat: 24.6517, lon: 46.7189 },
  "1107": { code: "1107", lat: 26.4207, lon: 50.0888 },
  "1110": { code: "1110", lat: null, lon: null },
};

const siteId = (code: string) =>
  `019a6f45-1b2c-7d3e-8f4a-5b6c7d8e${code.padStart(4, "0")}`;

type CellSeed = {
  id: number;
  name: string;
  rat: CellRow["rat"];
  band: string | null;
  pci: number | null;
  sector: number | null;
  azimuth: number | null;
  site: string | null;
  groups: [GroupRef | null, GroupRef | null];
  neighbours: number;
};

export function cellOf(seed: CellSeed): CellRow {
  const place = seed.site ? SITES[seed.site] : undefined;
  const nr = seed.rat === "NR";
  return {
    id: seed.id,
    name: seed.name,
    rat: seed.rat,
    band: seed.band,
    pci: seed.pci,
    eci: nr || seed.pci === null ? null : 50_000_000 + seed.id,
    nci: nr ? 4_404_281_260 + seed.id : null,
    arfcn: nr ? 632_628 : seed.band ? 1_300 : null,
    sector: seed.sector,
    azimuth_deg: seed.azimuth,
    site: place ? { id: siteId(place.code), ...place } : null,
    region: seed.groups[0],
    cluster: seed.groups[1],
    neighbour_count: seed.neighbours,
    first_seen: "2026-03-03",
    last_seen: "2026-11-17",
    version: 2,
  };
}

const C = [G.central, G.north] as [GroupRef, GroupRef];
const R = [G.central, G.riyadhEast] as [GroupRef, GroupRef];
const E = [G.eastern, G.dammamPort] as [GroupRef, GroupRef];

const seed = (
  id: number,
  name: string,
  rest: Omit<CellSeed, "id" | "name">,
): CellSeed => ({ id, name, ...rest });

const nr = (sector: number, azimuth: number | null) => ({
  rat: "NR" as const,
  band: "n78",
  sector,
  azimuth,
});

export const topologySample: CellRow[] = [
  seed(4181, "NR_0412_1", {
    ...nr(1, 0),
    pci: 225,
    site: "0412",
    groups: C,
    neighbours: 6,
  }),
  seed(4182, "NR_0412_2", {
    ...nr(2, 120),
    pci: 226,
    site: "0412",
    groups: C,
    neighbours: 7,
  }),
  seed(4183, "NR_0412_3", {
    ...nr(3, 240),
    pci: 227,
    site: "0412",
    groups: C,
    neighbours: 5,
  }),
  seed(4191, "NR_0415_1", {
    ...nr(1, 30),
    pci: 312,
    site: "0415",
    groups: C,
    neighbours: 4,
  }),
  seed(4192, "NR_0415_2", {
    ...nr(2, null),
    pci: 313,
    site: "0415",
    groups: C,
    neighbours: 0,
  }),
  seed(2331, "LTE_0233_1", {
    rat: "LTE",
    band: "B3",
    sector: 1,
    azimuth: 60,
    pci: 88,
    site: "0233",
    groups: R,
    neighbours: 9,
  }),
  seed(2332, "LTE_0233_2", {
    rat: "LTE",
    band: null,
    sector: 2,
    azimuth: 180,
    pci: null,
    site: "0233",
    groups: R,
    neighbours: 8,
  }),
  seed(1171, "UMTS_1107_1", {
    rat: "UMTS",
    band: "U2100",
    sector: 1,
    azimuth: 90,
    pci: null,
    site: "1107",
    groups: E,
    neighbours: 3,
  }),
  seed(1172, "GSM_1107_2", {
    rat: "GSM",
    band: "G900",
    sector: 2,
    azimuth: 270,
    pci: null,
    site: "1107",
    groups: [G.eastern, null],
    neighbours: 2,
  }),
  seed(1101, "NR_1110_1", {
    ...nr(1, 45),
    pci: 402,
    site: "1110",
    groups: [null, null],
    neighbours: 1,
  }),
].map(cellOf);

export const topologyNoSite: CellRow[] = [
  ...topologySample,
  cellOf(
    seed(4421, "NR_0442_1", {
      ...nr(1, 15),
      pci: 501,
      site: null,
      groups: C,
      neighbours: 0,
    }),
  ),
  cellOf(
    seed(4422, "NR_0442_2", {
      ...nr(2, 135),
      pci: 502,
      site: null,
      groups: C,
      neighbours: 0,
    }),
  ),
].sort((a, b) => a.name.localeCompare(b.name));

export const topologyNoIdentity: CellRow[] = topologySample.map((row) => ({
  ...row,
  eci: null,
  nci: null,
  arfcn: null,
}));
// Mock only: J9's cells (J9 §6.1): Site 0412's n78 cells, LTE, 3G and 2G, gaps, a real zero, cells with no site, no identities.
