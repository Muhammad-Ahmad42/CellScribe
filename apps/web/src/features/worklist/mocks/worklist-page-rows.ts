import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type { LikelyCause, Severity, Spark } from "../lib/worklist-types";
import type {
  IssueTriage,
  IssueTriageState,
  PersonRef,
  TriageAction,
  WorklistIssueRow,
} from "../lib/worklist-page-types";

export const YOU: PersonRef = { id: MEMBER.id, name: MEMBER.display_name };

const ALLOWED: Record<IssueTriageState, TriageAction[]> = {
  new: ["assign", "watch", "dismiss"],
  assigned: ["assign", "watch", "dismiss"],
  watching: ["assign", "unwatch", "dismiss"],
  dismissed: ["assign", "watch"],
};

export function triageOf(
  issueId: string,
  state: IssueTriageState = "new",
  assignee: PersonRef | null = null,
  version = 1,
): IssueTriage {
  return {
    issue_id: issueId,
    state,
    assignee: state === "assigned" ? assignee : null,
    dismiss_reason: state === "dismissed" ? "known_outage" : null,
    version,
    allowed_actions: ALLOWED[state],
    withheld_actions: [],
  };
}

export const allowedFor = (state: IssueTriageState) => ALLOWED[state];

type Kpi = WorklistIssueRow["kpi"];

export const KPIS = {
  pscell: { code: "pscell_change_sr", name: "PSCell change success" },
  rrc: { code: "rrc_setup_sr", name: "RRC setup success" },
  ho: { code: "ho_sr", name: "Handover success" },
  sgnb: { code: "sgnb_add_sr", name: "SgNB addition success" },
  drop: { code: "call_drop_rate", name: "Call drop rate" },
  dl: { code: "dl_throughput", name: "Downlink throughput" },
} as const;

export function kpiOf(key: keyof typeof KPIS): Kpi {
  const lower = key === "drop";
  const unit = key === "dl" ? "Mbps" : "%";
  return { ...KPIS[key], unit, better: lower ? "lower" : "higher" };
}

export type IssueSpec = {
  id: string;
  rank: number;
  cell: string;
  band?: string;
  kpi: keyof typeof KPIS;
  value: number | null;
  normal: number | null;
  impact: number | null;
  unit: WorklistIssueRow["impact_unit"];
  cause: LikelyCause | null;
  severity: Severity;
  trend: Spark;
  triage?: IssueTriage;
};

export function issueRow(spec: IssueSpec): WorklistIssueRow {
  const [, site = "0000", sector = "1"] = spec.cell.split("_");
  return {
    kind: "issue",
    id: spec.id,
    rank: spec.rank,
    cell: {
      id: Number(`${site}${sector}`),
      name: spec.cell,
      site,
      sector: Number(sector),
      band: spec.band ?? "n78",
    },
    kpi: kpiOf(spec.kpi),
    value: spec.value,
    normal: spec.normal,
    missing_reason: null,
    coverage: null,
    trend: spec.trend,
    likely_cause: spec.cause,
    cause_state: spec.cause ? "named" : "not_enough_data",
    impact_count: spec.impact,
    impact_unit: spec.impact === null ? null : spec.unit,
    severity: spec.severity,
    triage: spec.triage ?? triageOf(spec.id),
  };
}
// Mock only: builders for D2's rows, an issue's triage with what each state allows, the KPIs and you as the signed-in person.
