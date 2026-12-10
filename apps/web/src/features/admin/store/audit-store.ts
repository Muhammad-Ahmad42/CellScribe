import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  AuditEntry,
  AuditEntryPage,
  AuditFilters,
} from "../schemas/audit-schema";
import { auditService } from "../services";

export const AUDIT_PAGE_SIZE = 50;

export interface AuditList {
  items: AuditEntry[];
  nextCursor: string | null;
  total: number;
  actorLabel: string | null;
}

export interface AuditMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type AuditListStore = ResourceStore<AuditList>;
export type AuditMoreStore = StoreApi<AuditMoreState>;

export const auditListKey = (workspaceId: string, filters: AuditFilters) =>
  [
    "admin.audit",
    workspaceId,
    filters.actor ?? "anyone",
    filters.kind ?? "all",
    filters.since ?? "any",
    filters.until ?? "any",
  ].join(":");

export function createAuditMoreStore(): AuditMoreStore {
  return createStore<AuditMoreState>()(() => ({ status: "idle", error: null }));
}

const listOf = (page: AuditEntryPage): AuditList => ({
  items: page.data,
  nextCursor: page.next_cursor,
  total: page.total,
  actorLabel: page.actor_label ?? null,
});

export function createAuditListStore(
  workspaceId: string,
  filters: AuditFilters,
): AuditListStore {
  return createResourceStore<AuditList>(
    async ({ signal }) => ({
      data: listOf(await auditService.list(workspaceId, filters, { signal })),
    }),
    { isEmpty: (list) => list.items.length === 0 },
  );
}

export function exportAuditEvents(workspaceId: string, filters: AuditFilters) {
  return auditService.exportCsv(workspaceId, filters);
}

function join(store: AuditListStore, page: AuditEntryPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { ...resource.data, items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
}

export async function showMoreAudit(
  store: AuditListStore,
  more: AuditMoreStore,
  workspaceId: string,
  filters: AuditFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await auditService.list(workspaceId, { ...filters, cursor });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, page);
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// J14's events for one filter set (J14 §6): the first 50, the next page joined by its cursor, and Refresh reading the first again.
