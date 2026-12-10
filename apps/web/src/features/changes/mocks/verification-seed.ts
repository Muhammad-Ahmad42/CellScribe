import type {
  ChangeCell,
  KpiRef,
  VerificationKpi,
  VerificationSeries,
} from "../lib/verification-types";

const HOUR_MS = 60 * 60 * 1000;
const DAY_HOURS = 24;

const CENTRES: Readonly<Record<string, number>> = {
  dl_throughput: 58.7,
  rrc_setup_sr: 99,
  call_drop_rate: 0.64,
};

export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export const round = (value: number, places: number) =>
  Number(value.toFixed(places));

export const placesOf = (kpi: KpiRef) =>
  kpi.code === "call_drop_rate" ? 2 : 1;

export const spreadOf = (kpi: KpiRef) =>
  kpi.unit === "%" ? (kpi.code === "call_drop_rate" ? 0.06 : 0.9) : 3;

export const kpi = (
  code: string,
  name: string,
  unit: string,
  better: KpiRef["better"] = "higher",
): KpiRef => ({ code, name, unit, better });

export const PSCELL = kpi("pscell_change_sr", "PSCell change success", "%");
export const AVAILABILITY = kpi("availability", "Availability", "%");
export const RRC = kpi("rrc_setup_sr", "RRC setup success", "%");
export const DROPS = kpi("call_drop_rate", "Call drop rate", "%", "lower");
export const THROUGHPUT = kpi("dl_throughput", "Downlink throughput", "Mbps");

export function ringCells(sites: string[], count: number, first: number) {
  const all = sites.flatMap((site, index) =>
    [1, 2, 3].map((sector) => ({
      id: first + index * 3 + sector,
      name: `NR_${site}_${sector}`,
    })),
  );
  const lead = all.find((cell) => cell.id === first + 2) ?? all[0];
  const rest = all.filter((cell) => cell !== lead);
  return [lead, ...rest].filter(Boolean).slice(0, count) as ChangeCell[];
}

function hourValues(
  centre: number,
  count: number,
  kpiRef: KpiRef,
  seed: number,
) {
  const random = seeded(seed);
  const spread = spreadOf(kpiRef);
  const places = placesOf(kpiRef);
  let carried = 0;
  return Array.from({ length: count }, (_, hour) => {
    const daily = Math.sin((2 * Math.PI * (hour % DAY_HOURS)) / DAY_HOURS);
    const noise = hour % 2 === 0 ? (random() - 0.5) * spread : -carried;
    carried = noise;
    return round(centre + daily * spread * 0.6 + noise, places);
  });
}

export function hourlySeries(
  row: VerificationKpi,
  from: string,
  hours: { before: number; after: number; missing?: number[] },
  seed: number,
): VerificationSeries {
  const start = Date.parse(from);
  const centre = row.before ?? CENTRES[row.kpi.code] ?? 0;
  const before = hourValues(centre, hours.before, row.kpi, seed);
  const after = hourValues(row.after ?? centre, hours.after, row.kpi, seed + 1);
  const values = [...before, ...after];
  const thin = row.after === null;
  return {
    kpi_code: row.kpi.code,
    before_average: centre,
    points: values.map((value, index) => ({
      period_start: new Date(start + index * HOUR_MS).toISOString(),
      value:
        hours.missing?.includes(index) || (thin && index >= hours.before + 6)
          ? null
          : value,
      window: index < hours.before ? "before" : "after",
    })),
  };
}
// Mock only: a fixed-seed generator, D10's KPIs and ring cells, and hourly series whose noise cancels, so each window averages its figure.
