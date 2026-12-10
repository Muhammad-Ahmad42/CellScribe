import type {
  HeatmapRowData,
  HeatmapSquare,
} from "../schemas/network-health-schema";

export const HEALTH_DAYS = Array.from(
  { length: 14 },
  (_, index) => `2026-11-${String(4 + index).padStart(2, "0")}`,
);

const KPIS = [
  {
    code: "pscell_change_sr",
    name: "PSCell change success",
    unit: "%",
    better: "higher" as const,
    normal: 74.5,
  },
  {
    code: "dl_throughput",
    name: "Downlink throughput",
    unit: "Mbps",
    better: "higher" as const,
    normal: 47,
  },
  {
    code: "call_drop_rate",
    name: "Call drop rate",
    unit: "%",
    better: "lower" as const,
    normal: 0.6,
  },
];

const FIRST_LEVELS = "00010000100133";

function nextOf(start: number) {
  let state = start;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

function cellSquare(
  index: number,
  level: number,
  critical: boolean,
  kpiAt: number,
): HeatmapSquare {
  const kpi = KPIS[kpiAt % KPIS.length] ?? KPIS[0]!;
  const fall = level === 3 ? 0.69 : level === 2 ? 0.85 : 0.94;
  const value = Number((kpi.normal * fall).toFixed(1));
  const worst =
    level === 0
      ? null
      : {
          kpi: {
            code: kpi.code,
            name: kpi.name,
            unit: kpi.unit,
            better: kpi.better,
          },
          value: level === 3 && kpiAt === 0 ? 51.5 : value,
          normal: kpi.normal,
        };
  return {
    day: HEALTH_DAYS[index] ?? "",
    level,
    critical,
    gap: null,
    normal_days: null,
    below: null,
    total: null,
    worst,
  };
}

function levelsFor(index: number, random: () => number): string {
  if (index === 0) return FIRST_LEVELS;
  return Array.from({ length: 14 }, () => {
    const roll = random();
    return roll > 0.93 ? "3" : roll > 0.88 ? "2" : roll > 0.8 ? "1" : "0";
  }).join("");
}

function cellRow(index: number, random: () => number): HeatmapRowData {
  const site = index === 0 ? 412 : 100 + index * 7;
  const sector = index === 0 ? 2 : (index % 3) + 1;
  const levels = levelsFor(index, random);
  return {
    kind: "cell",
    id: index === 0 ? 4182 : 4200 + index,
    name: `NR_${String(site).padStart(4, "0")}_${sector}`,
    squares: [...levels].map((level, day) =>
      cellSquare(day, Number(level), index === 0 && day === 13, index),
    ),
  };
}

export function healthCellRows(count: number): HeatmapRowData[] {
  const random = nextOf(412);
  return Array.from({ length: count }, (_, index) => cellRow(index, random));
}
// Mock only: D6's cells of a group by day from a fixed seed (D6 §6, `heatmapNorthCells`), NR_0412_2 first with its far-below-normal days.
