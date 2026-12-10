import type { EpisodeCell, EpisodeKpi } from "../lib/episode-types";
import { episodeFixtures } from "./episode.fixtures";

type KpiRef = Omit<EpisodeKpi, "cell_count">;

const [PSCELL, SGNB, THROUGHPUT] = episodeFixtures.ringR12.kpis.map(
  ({ code, name, unit, better }): KpiRef => ({ code, name, unit, better }),
) as [KpiRef, KpiRef, KpiRef];

const NOT_COUNTED = {
  code: "zero_division",
  text: "/0 in the source",
} as const;

type Drawn = [
  string,
  number,
  string,
  KpiRef,
  number,
  number,
  number,
  EpisodeCell["impact_unit"],
];

const DRAWN: Drawn[] = [
  [
    "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
    4182,
    "NR_0412_2",
    PSCELL,
    51.5,
    74.5,
    4812,
    "failed",
  ],
  [
    "019a8c3e-ae67-7085-8263-72ce9fb0d206",
    4151,
    "NR_0415_1",
    THROUGHPUT,
    22,
    58,
    4130,
    "users",
  ],
  [
    "019a8c3e-b012-7c21-8a3f-9d1e2c4b6a07",
    4181,
    "NR_0412_1",
    PSCELL,
    58.2,
    75.1,
    3940,
    "failed",
  ],
  [
    "019a8c3e-c123-7d32-9b40-ae2f3d5c7b08",
    4133,
    "NR_0413_3",
    SGNB,
    88.4,
    97.6,
    2615,
    "failed",
  ],
];

const drawnCell = ([
  issue,
  id,
  name,
  kpi,
  value,
  normal,
  count,
  unit,
]: Drawn): EpisodeCell => ({
  issue_id: issue,
  cell: {
    id,
    name,
    site: name.slice(3, 7),
    sector: Number(name.slice(-1)),
    band: "n78",
  },
  kpi,
  value,
  normal,
  missing_reason: null,
  impact_count: count,
  impact_unit: unit,
  severity: "critical",
});

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const NORMALS = new Map([
  [PSCELL.code, 74.5],
  [SGNB.code, 97.6],
  [THROUGHPUT.code, 58],
]);

function generated(
  rank: number,
  kpi: KpiRef,
  ceiling: number,
  next: () => number,
): EpisodeCell {
  const normal = NORMALS.get(kpi.code) ?? 74.5;
  const site = 420 + Math.floor(next() * 380);
  const sector = 1 + Math.floor(next() * 3);
  const name = `NR_${String(site).padStart(4, "0")}_${sector}`;
  const missing = rank === 11;
  const fall = normal * (0.05 + next() * 0.2);
  const places = kpi.unit === "Mbps" ? 0 : 10;
  return {
    issue_id: `019a8c3f-${String(rank).padStart(4, "0")}-7b00-8c00-d0e0f0a0b0${String(rank % 100).padStart(2, "0")}`,
    cell: {
      id: 5000 + rank,
      name,
      site: name.slice(3, 7),
      sector,
      band: "n78",
    },
    kpi,
    value: missing ? null : Math.round((normal - fall) * places) / places,
    normal,
    missing_reason: missing ? NOT_COUNTED : null,
    impact_count: Math.max(40, Math.round(ceiling * (1 - rank / 240))),
    impact_unit: kpi.unit === "Mbps" ? "users" : "failed",
    severity: rank < 9 ? "critical" : rank < 40 ? "major" : "minor",
  };
}

function members(count: number, kpis: KpiRef[], seed: number, ceiling: number) {
  const next = seeded(seed);
  return Array.from({ length: count }, (_, index) =>
    generated(
      index + DRAWN.length + 1,
      kpis[index % kpis.length] ?? PSCELL,
      ceiling,
      next,
    ),
  );
}

export const episodeCellsFixtures = {
  ringR12Members: [
    ...DRAWN.map(drawnCell),
    ...members(19, [PSCELL, SGNB, PSCELL, THROUGHPUT], 1207, 2400),
  ],
  episode214Members: [
    drawnCell(DRAWN[0] as Drawn),
    ...members(213, [PSCELL], 214, 3900),
  ],
} satisfies Record<string, EpisodeCell[]>;
// D3's cells (D3 §6): ring R-12's 23, E6's four rows first and one missing value, and the 214-cell episode's, on a fixed seed.
