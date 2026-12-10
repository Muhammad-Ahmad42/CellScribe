import type { EmailListItem } from "../schemas/emails-schema";
import type { AgentRun, AgentToolCall } from "../schemas/agent-run-schema";

type Type = EmailListItem["email_type"];
type Tool = Omit<AgentToolCall, "state">;
export type Reach = "none" | "partial" | "all";

const FIELDS: Readonly<Record<Type, AgentRun["fields"]>> = {
  kpi_report: {
    cells: { label: "All 956 cells", count: 956 },
    dates: { label: "17 Nov 2026" },
    kpis: ["Every KPI in the files"],
    places: ["North region"],
  },
  analysis_request: {
    cells: { label: "NR_0412_2", count: 1 },
    dates: { label: "Last 7 days" },
    kpis: ["PSCell change success"],
    places: [],
  },
  complaint: {
    cells: { label: "Cells around Sector 7", count: 9 },
    dates: { label: "Since Monday" },
    kpis: ["Call drop rate"],
    places: ["Sector 7, Riverside"],
  },
  alarm_notice: {
    cells: { label: "Cells on ring R-12", count: 23 },
    dates: null,
    kpis: [],
    places: ["Ring R-12"],
  },
  change_completed: {
    cells: { label: "Cells in the change", count: 12 },
    dates: { label: "18 Nov 2026" },
    kpis: [],
    places: [],
  },
  management_request: {
    cells: { label: "All 956 cells", count: 956 },
    dates: { label: "Week 46" },
    kpis: ["Availability", "Call drop rate"],
    places: ["North region"],
  },
  unknown: null,
};

const read = (tool: Tool["tool"], input: string, out: string, ms: number) =>
  ({
    tool,
    access: "read",
    input_summary: input,
    output_summary: out,
    duration_ms: ms,
  }) satisfies Tool;

const DAY = "Daily load · 17 Nov";

const TOOLS: Readonly<Record<Type, readonly Tool[]>> = {
  kpi_report: [
    {
      tool: "ingest_attachment",
      access: "internal_write",
      input_summary: "4 attachments",
      output_summary: "4 files stored · 9.8 MB",
      duration_ms: 3200,
    },
    read("data_health", DAY, "92 of 100 · 956 cells", 400),
    read("rank_worst_cells", DAY, "31 issues · 4 critical", 800),
  ],
  analysis_request: [
    read(
      "explain_cell",
      "NR_0412_2 · PSCell change success",
      "Transport · High · 82%",
      700,
    ),
    read(
      "kpi_trend",
      "NR_0412_2 · 14 days",
      "51.5% against a normal of 74.5%",
      500,
    ),
  ],
  complaint: [
    read("cells_near", "Sector 7, Riverside", "9 cells · ring R-12", 600),
  ],
  alarm_notice: [read("outage_status", "Ring R-12", "23 cells affected", 500)],
  change_completed: [
    {
      tool: "register_change",
      access: "internal_write",
      input_summary: "12 cells",
      output_summary: "Change recorded",
      duration_ms: 300,
    },
  ],
  management_request: [
    read("kpi_trend", "Week 46 · North region", "99.31% availability", 900),
  ],
  unknown: [],
};

export const fieldsOf = (type: Type, reached: boolean) =>
  reached ? structuredClone(FIELDS[type]) : null;

export function toolsOf(type: Type, reach: Reach): AgentToolCall[] {
  const all = TOOLS[type];
  if (reach === "none") return [];
  return all.map((tool, index) => {
    const last = index === all.length - 1;
    const waits = reach === "partial" && last && all.length > 1;
    if (!waits) return { ...tool, state: "done" as const };
    return {
      ...tool,
      output_summary: null,
      duration_ms: null,
      state: "running" as const,
    };
  });
}

export function budgetsOf(
  calls: number,
  reach: Reach,
  limitHit: boolean,
): AgentRun["budgets"] {
  const full = reach === "all";
  return {
    tool_calls: { used: limitHit ? 12 : calls, limit: 12 },
    tokens_in: {
      used: full ? 11820 : reach === "partial" ? 4200 : 600,
      limit: 30000,
    },
    tokens_out: { used: full ? 1240 : 0, limit: 4000 },
  };
}

export const VERSIONS: AgentRun["versions"] = {
  prompt: "reply-3",
  tools: "14",
  model: "Gemini Flash-Lite",
};
// Mock only: the fields, tools, budgets and versions a run shows for each email type, and how far the run got.
