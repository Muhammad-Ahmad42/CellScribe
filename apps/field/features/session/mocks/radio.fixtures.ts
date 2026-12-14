import type { Neighbour, RadioReading, ServingCell } from "../schemas/radio";

const TAKEN = "2026-11-18T05:40:00Z";

const servingNr: ServingCell = {
  name: "NR_0412_2",
  pci: 226,
  band: "n78",
  arfcn: 636666,
  tac: 4120,
  cell_id: 1688203,
  rsrp: -88,
  rsrq: -11,
  sinr: 14,
  csi_rsrp: -86,
  csi_rsrq: -10,
  csi_sinr: 15,
  cqi: null,
  timing_advance: 7,
};

const neighboursNr: Neighbour[] = [
  { rat: "nr", pci: 225, band: "n78", name: "NR_0412_1", rsrp: -95, rsrq: -13 },
  {
    rat: "nr",
    pci: 227,
    band: "n78",
    name: "NR_0412_3",
    rsrp: -101,
    rsrq: -15,
  },
  { rat: "nr", pci: 318, band: "n78", name: null, rsrp: -108, rsrq: -17 },
];

const nrSa: RadioReading = {
  taken_at: TAKEN,
  rat: "nr",
  mode: "sa",
  serving: servingNr,
  neighbours: neighboursNr,
  missing: { cqi: "notReported" },
};

const nsaAnchorOnly: RadioReading = {
  taken_at: TAKEN,
  rat: "lte",
  mode: "nsa",
  serving: {
    ...servingNr,
    name: null,
    pci: 112,
    band: "B3",
    arfcn: 1300,
    rsrp: -92,
    rsrq: -10,
    sinr: 9,
    csi_rsrp: null,
    csi_rsrq: null,
    csi_sinr: null,
    cqi: 10,
    timing_advance: 3,
  },
  neighbours: [
    { rat: "lte", pci: 113, band: "B3", name: null, rsrp: -99, rsrq: -12 },
  ],
  missing: {
    csi_rsrp: "notReported",
    csi_rsrq: "notReported",
    csi_sinr: "notReported",
  },
};

const noSignal: RadioReading = {
  taken_at: TAKEN,
  rat: "none",
  mode: "unknown",
  serving: null,
  neighbours: [],
  missing: {},
};

export const radioFixtures = {
  nrSa,
  nsaAnchorOnly,
  noNeighbours: { ...nrSa, neighbours: [] },
  noSignal,
  notInList: {
    ...nrSa,
    serving: { ...servingNr, name: null, pci: 431 },
  },
  phoneStateRefused: {
    ...nrSa,
    mode: "unknown",
    missing: { cqi: "notReported", mode: "needsPhoneState" },
  },
} satisfies Record<string, RadioReading>;

export type RadioFixture = keyof typeof radioFixtures;

const DRIFT = [0, -1, 1, 0, -2, 1] as const;

export function readingAt(
  base: RadioReading,
  tick: number,
  takenAt: string,
): RadioReading {
  const drift = DRIFT[tick % DRIFT.length] ?? 0;
  const serving = base.serving
    ? {
        ...base.serving,
        rsrp: base.serving.rsrp === null ? null : base.serving.rsrp + drift,
      }
    : null;
  return { ...base, serving, taken_at: takenAt };
}
// Radio fixtures (K4 §6): Site 0412's NR SA cell with three neighbours, the LTE anchor only, no signal, and a cell outside the visit.
