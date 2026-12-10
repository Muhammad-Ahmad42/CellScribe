import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  AssigneeList,
  WorklistPage,
  WorklistQuery,
} from "../lib/worklist-page-types";
import { worklistPageService } from "../services";

export const PAGE_SIZE = 25;

const staleOf = (page: WorklistPage) =>
  page.stale
    ? {
        lastArrivedAt: page.stale.last_file_at,
        expectedBy: page.stale.usual_at,
      }
    : null;

const partialOf = (page: WorklistPage) =>
  page.partial ? { missing: page.partial.missing ?? [] } : null;

export const worklistKey = (query: WorklistQuery) =>
  `worklist.page:${JSON.stringify(query)}`;

export function createWorklistStore(
  workspaceId: string,
  query: WorklistQuery,
): ResourceStore<WorklistPage> {
  return createResourceStore(
    async () => {
      const data = await worklistPageService.listWorklist(workspaceId, query);
      return { data, stale: staleOf(data), partial: partialOf(data) };
    },
    {
      isEmpty: (page) => page.data.length === 0,
      invalidatedBy: worklistPageService.subscribe,
    },
  );
}

export function createAssigneesStore(
  workspaceId: string,
): ResourceStore<AssigneeList> {
  return createResourceStore(
    async () => ({
      data: await worklistPageService.listAssignees(workspaceId),
    }),
    { isEmpty: (list) => list.data.length === 0 },
  );
}

export function watchWorklistChanges(listener: () => void): () => void {
  return worklistPageService.onChanged?.(listener) ?? (() => undefined);
}
// D2's stores (D2 §6): one ranked page per query with its stale and partial marks, the triage team, and the mock's changed signal.
