import { inWorkspace } from "./nav-builders";
import type { PageSpec } from "./nav-types";

export const ENGINEER_PAGES = {
  "home.overview": inWorkspace(
    "",
    "home",
    { anyOf: ["loads.read", "reports.read", "approvals.read", "issues.read"] },
    { rail: { group: "overview", order: 1, icon: "house" }, bottomBar: 1 },
  ),
  "worklist.issues": inWorkspace("/issues", "worklist", "issues.read", {
    flag: "web_workspace",
    rail: { group: "overview", order: 2, icon: "list" },
    query: [
      "day",
      "sort",
      "issue",
      "q",
      "signature",
      "group",
      "band",
      "severity",
      "kpi",
      "cause",
    ],
  }),
  "worklist.episode": inWorkspace(
    "/episodes/[episodeId]",
    "worklist",
    "issues.read",
    {
      flag: "web_workspace",
      crumbs: ["worklist.issues"],
      query: ["kpi", "view"],
    },
  ),
  "worklist.issue": inWorkspace(
    "/issues/[issueId]",
    "analyses",
    "issues.read",
    {
      crumbs: ["analyses.list", "analyses.results"],
      query: ["figure", "from"],
    },
  ),
  "network.cell": inWorkspace(
    "/cells/[cellId]",
    "networkHealth",
    "cells.read",
    {
      flag: "web_workspace",
      crumbs: ["network.health"],
      query: ["tab", "kpi", "period", "view", "day"],
    },
  ),
  "network.health": inWorkspace(
    "/network-health",
    "networkHealth",
    "cells.read",
    {
      flag: "web_workspace",
      rail: { group: "overview", order: 3, icon: "layout-grid" },
      query: ["view", "group", "issue"],
    },
  ),
  "worklist.faultSignatures": inWorkspace(
    "/fault-signatures",
    "worklist",
    "fault_signatures.read",
    { query: ["family", "sort"] },
  ),
  "network.forecasts": inWorkspace(
    "/forecasts",
    "networkHealth",
    "forecasts.read",
    {
      flag: "web_workspace",
      crumbs: ["network.health"],
      query: ["group", "cell", "view"],
    },
  ),
  "changes.list": inWorkspace("/changes", "changes", "changes.read", {
    flag: "changes",
    rail: { group: "work", order: 5, icon: "arrow-left-right" },
    query: ["verdict"],
  }),
  "changes.verification": inWorkspace(
    "/changes/[changeId]",
    "changes",
    "changes.read",
    {
      flag: "changes",
      crumbs: ["changes.list"],
      query: ["verification", "kpi", "view"],
    },
  ),
  "ask.questions": inWorkspace("/ask", "ask", "questions.ask", {
    flag: "ask",
    rail: { group: "assist", order: 1, icon: "message-square" },
    query: ["issue", "figure"],
  }),
  "knowledge.documents": inWorkspace(
    "/knowledge-base",
    "knowledgeBase",
    "knowledge.read",
    {
      flag: "knowledge_base",
      rail: { group: "assist", order: 2, icon: "book-open" },
      query: ["q", "kind"],
    },
  ),
  "changes.energySavings": inWorkspace(
    "/energy-savings",
    "energySavings",
    "energy_savings.read",
    {
      flag: "energy_advisor",
      rail: { group: "work", order: 6, icon: "calendar-clock" },
      query: ["candidate", "sort"],
    },
  ),
  "changes.proposal": inWorkspace(
    "/change-proposals/[proposalId]",
    "energySavings",
    "change_proposals.read",
    {
      flag: "change_proposals",
      crumbs: ["changes.energySavings"],
      query: ["from"],
    },
  ),
} satisfies Record<string, PageSpec>;
// The engineer pages of 06b D: D1 to D14 with their view capability, flag, rail place, crumbs and URL state.
