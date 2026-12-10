import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  KnowledgeDocument,
  KnowledgeDocumentPage,
  KnowledgeFilters,
} from "../schemas/knowledge-schema";
import { knowledgeService } from "../services";

export const KNOWLEDGE_PAGE_SIZE = 50;

export type KnowledgeList = Omit<KnowledgeDocumentPage, "data"> & {
  rows: KnowledgeDocument[];
};

export interface KnowledgeMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type KnowledgeListStore = ResourceStore<KnowledgeList>;
export type KnowledgeMoreStore = StoreApi<KnowledgeMoreState>;

export const knowledgeListKey = (
  workspaceId: string,
  { q, kind }: KnowledgeFilters,
) => `knowledge.list:${workspaceId}:${kind ?? "all"}:${q ?? ""}`;

export const createKnowledgeMoreStore = (): KnowledgeMoreStore =>
  createStore<KnowledgeMoreState>()(() => ({ status: "idle", error: null }));

const listOf = ({ data, ...page }: KnowledgeDocumentPage): KnowledgeList => ({
  ...page,
  rows: data,
});

export function createKnowledgeListStore(
  workspaceId: string,
  filters: KnowledgeFilters,
): KnowledgeListStore {
  return createResourceStore<KnowledgeList>(
    async ({ signal }) => {
      const page = await knowledgeService.listDocuments(
        workspaceId,
        { ...filters, limit: KNOWLEDGE_PAGE_SIZE },
        { signal },
      );
      return { data: listOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: knowledgeService.subscribe,
    },
  );
}

export async function showMoreDocuments(
  store: KnowledgeListStore,
  more: KnowledgeMoreStore,
  workspaceId: string,
  filters: KnowledgeFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.next_cursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await knowledgeService.listDocuments(workspaceId, {
      ...filters,
      cursor,
      limit: KNOWLEDGE_PAGE_SIZE,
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
// D12's list store of one search and kind (D12 §6): its first page, the next page joined at the foot, and a refresh that keeps the rows.
