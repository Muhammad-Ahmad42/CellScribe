import type {
  CellIssue,
  CellIssuePage,
  CellIssueVerdict,
} from "../lib/cell-page-types";
import { ISSUE_NR04122, ISSUE_SGNB } from "./cell-page-cells.fixtures";
import { kpisNr, KPI_NORMALS } from "./cell-page-kpis.fixtures";
import { dayBefore, round1, seeded } from "./cell-page-seed";

const AZIZ = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};
const SARA = { id: "019a6e8d-5c3a-7d92-8e47-1b6f3a9c2d84", name: "Sara Qasim" };

const TRANSPORT = {
  code: "x2_link_fault",
  family: "Transport",
  name: "X2 link degraded",
  confidence_pct: 82,
  confidence_word: "High",
};
const MOBILITY = {
  code: "missing_neighbour",
  family: "Mobility",
  name: "Missing neighbour relation",
  confidence_pct: 61,
  confidence_word: "Medium",
};
const RADIO = {
  code: "uplink_interference",
  family: "Radio",
  name: "Uplink interference",
  confidence_pct: 44,
  confidence_word: "Low",
};

const verdict = (
  kind: CellIssueVerdict["verdict"],
  by = AZIZ,
  right: CellIssueVerdict["right_cause"] = null,
): CellIssueVerdict => ({
  verdict: kind,
  right_cause: right,
  by,
  at: "2026-11-18T05:40:00Z",
});

const [pscell, sgnb] = kpisNr.data;
const PSCELL = {
  code: "pscell_change_sr",
  name: "PSCell change success",
  unit: "%",
  better: "higher",
} as const;

const first: CellIssue[] = [
  {
    id: ISSUE_NR04122,
    day: "2026-11-17",
    kpi: PSCELL,
    value: 51.5,
    normal: 74.5,
    missing_reason: null,
    cause: TRANSPORT,
    cause_state: "named",
    verdict: verdict("accepted"),
    severity: "critical",
    state: "assigned",
  },
  {
    id: ISSUE_SGNB,
    day: "2026-11-17",
    kpi: { ...PSCELL, code: "sgnb_add_sr", name: "SgNB addition success" },
    value: 91.2,
    normal: 97.6,
    missing_reason: null,
    cause: TRANSPORT,
    cause_state: "named",
    verdict: null,
    severity: "major",
    state: "new",
  },
  {
    id: "019a8b2e-4e01-7a30-8b0d-1c6e3f5a7d90",
    day: "2026-11-16",
    kpi: PSCELL,
    value: 63.8,
    normal: 74.5,
    missing_reason: null,
    cause: TRANSPORT,
    cause_state: "named",
    verdict: verdict("rejected", SARA, {
      code: "missing_neighbour",
      name: "Missing neighbour relation",
    }),
    severity: "major",
    state: "watching",
  },
];

const CAUSES = [MOBILITY, RADIO, TRANSPORT, null] as const;
const VERDICTS = [
  verdict("accepted", SARA),
  verdict("rejected"),
  verdict("not_sure", SARA),
  null,
  null,
] as const;

function generated(index: number, random: () => number): CellIssue {
  const kpi = index % 3 === 0 ? sgnb : pscell;
  const code = kpi?.code ?? "pscell_change_sr";
  const normal = KPI_NORMALS[code]?.median ?? 74.5;
  const cause = CAUSES[index % CAUSES.length] ?? null;
  return {
    id: `019a7a${String(10 + index).padStart(2, "0")}-3c4d-7e5f-8a6b-7c8d9e0f1a2b`,
    day: dayBefore("2026-11-10", index * 2),
    kpi: { ...PSCELL, code, name: kpi?.name ?? PSCELL.name },
    value: index === 4 ? null : round1(normal - 4 - random() * 8),
    normal,
    missing_reason:
      index === 4 ? { code: "zero_division", text: "/0 in the source" } : null,
    cause,
    cause_state: cause ? "named" : index % 2 ? "not_enough_data" : "none",
    verdict: cause ? (VERDICTS[index % VERDICTS.length] ?? null) : null,
    severity: index % 5 === 0 ? "major" : "minor",
    state: index % 4 === 0 ? "dismissed" : "new",
  };
}

const random = seeded(4182);

export const historyNr04122: CellIssue[] = [
  ...first,
  ...Array.from({ length: 59 }, (_, index) => generated(index, random)),
];

export const historyEmpty: CellIssuePage = { data: [], next_cursor: null };
// D5's issue history (D5 §6): 17 Nov's issues and 16 Nov's first, then 59 older ones on a fixed seed, with every verdict form.
