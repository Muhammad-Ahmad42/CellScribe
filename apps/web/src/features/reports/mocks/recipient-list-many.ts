import type { ListDetail } from "../schemas/recipient-list-admin-schema";
import { ALI, YOU } from "./recipient-list-admin.fixtures";

const COUNT = 52;

const idOf = (index: number) =>
  `019a9d00-0000-7000-8000-${String(index).padStart(12, "0")}`;

export function manyLists(): ListDetail[] {
  return Array.from({ length: COUNT }, (_, index) => ({
    id: idOf(index + 1),
    name: `Cluster ${String(index + 1).padStart(2, "0")} team`,
    audience: "internal",
    status: "approved",
    member_count: 0,
    used_by: [],
    change: null,
    last_change: {
      applied_at: "2026-10-20T08:00:00Z",
      proposed_by: ALI,
      approved_by: YOU,
    },
    version: 1,
    allowed_actions: [],
    withheld_actions: [],
  }));
}
// Mock only: 52 more lists for the long variant, so "Show more lists" shows past the first page of 50.
