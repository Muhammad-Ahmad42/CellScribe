import type { PackCell } from "../schemas/compliance-pack-schema";

const TOP: Readonly<Record<number, readonly [string, number, number][]>> = {
  1: [
    ["NR_0388_1", 97.1, 0.12],
    ["NR_0415_1", 97.4, 0.09],
    ["NR_0233_1", 97.8, 0.07],
  ],
  3: [
    ["NR_0412_2", 2.4, 0.08],
    ["NR_0127_3", 1.9, 0.05],
  ],
  4: [],
};

const COUNTS: Readonly<Record<number, number>> = { 1: 37, 3: 14, 4: 0 };

function filler(slot: number, rank: number): [string, number, number] {
  const site = String(100 + ((rank * 37) % 800)).padStart(4, "0");
  const name = `NR_${site}_${(rank % 3) + 1}`;
  const value = slot === 1 ? 98 + rank * 0.02 : 1.5 - rank * 0.03;
  const drag = Math.max(0.01, 0.06 - rank * 0.0015);
  return [name, Math.round(value * 10) / 10, Math.round(drag * 100) / 100];
}

export function packCellsFor(slot: number): PackCell[] {
  const count = COUNTS[slot] ?? 0;
  const top = TOP[slot] ?? [];
  return Array.from({ length: count }, (_, index) => {
    const rank = index + 1;
    const [name, value, drag] = top[index] ?? filler(slot, rank);
    const missing = slot === 1 && rank === 9;
    return {
      rank,
      cell: { id: 1000 + slot * 100 + rank, name },
      value: missing ? null : value,
      missing_reason: missing
        ? { code: "outage", text: "Out of service for the whole period" }
        : null,
      drag,
    };
  });
}
// Mock only: the cells pulling each KPI of week 46 down, worst first: 37 for availability, led by NR_0388_1, one with a missing value.
