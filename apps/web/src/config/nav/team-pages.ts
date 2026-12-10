import { inWorkspace } from "./nav-builders";
import type { PageSpec } from "./nav-types";

const underManager = {
  flag: "manager_pages",
  crumbs: ["manager.overview"],
} as const;

export const TEAM_PAGES = {
  "manager.overview": inWorkspace(
    "/manager",
    "managerPages",
    "manager_views.read",
    {
      flag: "manager_pages",
      rail: { group: "field", order: 2, icon: "users" },
      query: ["view"],
    },
  ),
  "manager.workload": inWorkspace(
    "/manager/workload",
    "managerPages",
    "manager_views.read",
    { ...underManager, query: ["sort", "person"] },
  ),
  "manager.operations": inWorkspace(
    "/manager/operations",
    "managerPages",
    "manager_views.read",
    { ...underManager, query: ["period", "view"] },
  ),
  "field.visits": inWorkspace("/field-visits", "fieldVisits", "visits.read", {
    flag: "field",
    rail: { group: "field", order: 1, icon: "map-pin" },
    query: ["day", "person", "state", "change"],
  }),
  "field.session": inWorkspace(
    "/field-sessions/[sessionId]",
    "fieldVisits",
    "field_sessions.read",
    { flag: "field", crumbs: ["field.visits"], query: ["view", "point"] },
  ),
} satisfies Record<string, PageSpec>;
// The manager and field pages of 06b H and K: H1 to H3, and K13 and K14, the field app's two web pages.
