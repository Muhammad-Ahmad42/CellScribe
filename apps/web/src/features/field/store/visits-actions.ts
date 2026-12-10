import { asAppError, type AppError } from "@/lib/errors";

import type { VisitsFilters } from "../schemas/visits-filters";
import type { Visit } from "../schemas/visits-schema";
import { visitsService } from "../services";
import type { VisitsListStore, VisitsMoreStore } from "./visits-store";

export type VisitsOutcome<T> =
  { ok: true; value: T } | { ok: false; error: AppError };

export async function showMoreVisits(
  store: VisitsListStore,
  more: VisitsMoreStore,
  workspaceId: string,
  filters: VisitsFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.next_cursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await visitsService.list(workspaceId, {
      ...filters,
      cursor,
    });
    const { resource } = store.getState();
    if (!resource.data) return;
    const rows = [...resource.data.rows, ...page.data];
    const data = { ...resource.data, rows, next_cursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export async function assignVisit(
  store: VisitsListStore,
  workspaceId: string,
  visit: Visit,
  assigneeId: string,
): Promise<VisitsOutcome<null>> {
  const outcome = await store.getState().write(
    `assign ${visit.id}`,
    async (options) => {
      await visitsService.assign(workspaceId, visit.id, assigneeId, options);
      return null;
    },
    { version: `"${visit.version}"`, body: { assignee_id: assigneeId } },
  );
  return outcome.ok ? { ok: true, value: null } : outcome;
}
// K13's actions on its list store: "Show more" with the cursor, and an assignment keyed and versioned by the visit it changes.
