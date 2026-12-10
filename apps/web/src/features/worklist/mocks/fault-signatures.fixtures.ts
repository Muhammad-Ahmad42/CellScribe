import type {
  SignaturePage,
  SignatureRule,
} from "../lib/fault-signature-types";

const AS_OF = "2026-11-17T20:00:00Z";
const DAY = "2026-11-17";

const rule = (
  id: string,
  family: SignatureRule["family"],
  name: string,
  kpis: [string, string][],
  counts: [number, number, string | null],
): SignatureRule => ({
  id: `019a6f6${id}`,
  code: name.toLowerCase().replaceAll(" ", "_"),
  family,
  name,
  kpis: kpis.map(([kpi_name, condition]) => ({ kpi_name, condition })),
  fired_cells_today: counts[0],
  fired_90d: counts[1],
  last_fired_day: counts[2],
  counts_missing: null,
  version: 1,
});

const x2: SignatureRule = {
  ...rule(
    "0-3b4c-7d5e-8f60-718293a4b5c6",
    "transport",
    "X2 degradation",
    [
      ["PSCell change success", "More than 10 points below normal"],
      ["X2 setup success", "Below 95%"],
      ["SgNB addition success", "Falls in the same hour"],
    ],
    [23, 4, DAY],
  ),
  code: "x2_degradation",
  version: 3,
};

const rules: SignatureRule[] = [
  x2,
  rule(
    "1-4c5d-7e6f-9a71-8293a4b5c6d7",
    "mobility",
    "Handover failure burst",
    [
      ["Handover success", "Below 92%"],
      ["Call drop rate", "Above 2%"],
    ],
    [11, 9, DAY],
  ),
  rule(
    "2-5d6e-7f70-8b82-93a4b5c6d7e8",
    "interference",
    "Uplink interference",
    [
      ["Uplink SINR", "Below 3 dB"],
      ["RRC setup success", "Below 97%"],
    ],
    [7, 12, DAY],
  ),
  rule(
    "3-6e7f-7081-9c93-a4b5c6d7e8f9",
    "capacity",
    "PRB saturation",
    [
      ["PRB utilisation", "Above 90%"],
      ["Downlink throughput", "Below normal"],
    ],
    [5, 31, "2026-11-16"],
  ),
  rule(
    "4-7f80-7192-8da4-b5c6d7e8f90a",
    "retainability",
    "Drop burst",
    [
      ["Call drop rate", "Above 2%"],
      ["Handover success", "Falls in the same hour"],
    ],
    [3, 6, "2026-11-15"],
  ),
  rule(
    "5-8091-72a3-9eb5-c6d7e8f90a1b",
    "coverage",
    "Weak coverage",
    [
      ["Downlink RSRP", "Below -110 dBm"],
      ["Downlink throughput", "Below normal"],
    ],
    [2, 18, "2026-11-12"],
  ),
  rule(
    "6-91a2-73b4-8fc6-d7e8f90a1b2c",
    "accessibility",
    "Access failure",
    [
      ["RRC setup success", "Below 97%"],
      ["Accessibility", "Below 98%"],
    ],
    [1, 2, "2026-11-03"],
  ),
  rule(
    "7-a2b3-74c5-9ad7-e8f90a1b2c3d",
    "power",
    "Site power loss",
    [
      ["Availability", "Below 90%"],
      ["RRC setup success", "Falls in the same hour"],
    ],
    [0, 0, null],
  ),
];

const base = { next_cursor: null, as_of: AS_OF, stale: null };

const sample: SignaturePage = { ...base, data: rules };

const empty: SignaturePage = { ...base, data: [] };

const uncounted = (item: SignatureRule): SignatureRule => ({
  ...item,
  fired_cells_today: null,
  fired_90d: null,
  last_fired_day: null,
  counts_missing: { code: "not_counted", text: "Couldn't count this rule." },
});

const partial: SignaturePage = {
  ...base,
  data: rules.map((item) =>
    ["coverage", "accessibility"].includes(item.family)
      ? uncounted(item)
      : item,
  ),
};

const stale: SignaturePage = {
  ...sample,
  as_of: "2026-11-15T20:00:00Z",
  stale: { last_file_at: "2026-11-15T03:12:00Z", usual_at: "06:00" },
};

export const faultSignaturesFixtures = {
  faultSignaturesSample: sample,
  faultSignaturesEmpty: empty,
  faultSignaturesPartial: partial,
  faultSignaturesStale: stale,
  faultSignaturesNeverFired: rules.filter((item) => item.fired_90d === 0),
};
// Mock only: the export's rule and a placeholder per other family (Q1; B14), and the empty, partial and stale forms.
