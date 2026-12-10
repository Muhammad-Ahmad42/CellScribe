import type { CellRow } from "../schemas/sites-schema";
import { SITE_GROUPS as G } from "./sites-groups.fixtures";

const SEED = 412;
const AZIMUTHS = [0, 120, 240] as const;

function nextOf(start: number) {
  let state = start;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

function longCell(index: number, random: () => number): CellRow {
  const site = 500 + Math.floor(index / 3);
  const sector = (index % 3) + 1;
  const code = String(site).padStart(4, "0");
  const east = site % 2 === 0;
  return {
    id: 6000 + index,
    name: `NR_${code}_${sector}`,
    rat: "NR",
    band: "n78",
    pci: 600 + index,
    eci: null,
    nci: 4_404_290_000 + index,
    arfcn: 632_628,
    sector,
    azimuth_deg: AZIMUTHS[sector - 1] ?? null,
    site: {
      id: `019a6f46-2c3d-7e4f-8a5b-6c7d8e9f${code}`,
      code,
      lat: Number((24.6 + random() * 0.3).toFixed(4)),
      lon: Number((46.6 + random() * 0.3).toFixed(4)),
    },
    region: G.central,
    cluster: east ? G.riyadhEast : G.north,
    neighbour_count: Math.floor(random() * 10),
    first_seen: "2026-03-03",
    last_seen: "2026-11-17",
    version: 1,
  };
}

export function topologyLong(): CellRow[] {
  const random = nextOf(SEED);
  return Array.from({ length: 60 }, (_, index) => longCell(index, random));
}
// Mock only: J9's 60 cells from a fixed seed (J9 §6.1, `topologyLong`), so "Show more" reads a second page of ten.
