import { inWorkspace } from "./nav-builders";
import type { PageSpec } from "./nav-types";

const underAnalyses = { crumbs: ["analyses.list"] } as const;

export const ANALYSIS_PAGES = {
  "analyses.list": inWorkspace("/analyses", "analyses", "analyses.read", {
    rail: { group: "work", order: 1, icon: "activity" },
    query: ["state", "trigger", "day"],
  }),
  "analyses.start": inWorkspace("/analyses/new", "analyses", "analyses.run", {
    ...underAnalyses,
    query: ["first_day", "last_day", "exclude", "run"],
  }),
  "analyses.uploads": inWorkspace(
    "/analyses/uploads",
    "analyses",
    "files.upload",
    { ...underAnalyses, query: ["from"] },
  ),
  "analyses.dataHealth": inWorkspace(
    "/analyses/loads/[loadId]",
    "analyses",
    "loads.read",
    { ...underAnalyses, query: ["from", "exclude", "q"] },
  ),
  "analyses.progress": inWorkspace(
    "/analyses/[runId]/progress",
    "analyses",
    "analyses.read",
    underAnalyses,
  ),
  "analyses.results": inWorkspace(
    "/analyses/[runId]",
    "analyses",
    "analyses.read",
    { ...underAnalyses, query: ["severity", "figure", "group"] },
  ),
  "approvals.queue": inWorkspace("/approvals", "approvals", "approvals.read", {
    rail: { group: "work", order: 2, icon: "square-check", count: "approvals" },
    bottomBar: 2,
    query: ["tab", "type"],
  }),
  "reports.list": inWorkspace("/reports", "reports", "reports.read", {
    rail: { group: "work", order: 4, icon: "file-text" },
    bottomBar: 3,
    query: ["kind", "state", "day"],
  }),
  "reports.preview": inWorkspace(
    "/reports/[reportId]",
    "reports",
    "reports.read",
    { crumbs: ["reports.list"], query: ["figure", "sheet", "from"] },
  ),
  "reports.compliancePacks": inWorkspace(
    "/compliance-packs",
    "reports",
    "compliance_packs.read",
    {
      flag: "compliance_packs",
      crumbs: ["reports.list"],
      query: ["pack", "kpi", "from"],
    },
  ),
} satisfies Record<string, PageSpec>;
// The analysis flow and reports of 06b E and G: E1 to E7 and G1 to G3, with Approvals' count and the bottom bar's places.
