import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { OrganisationWorkspace } from "../schemas/organisation-workspaces-schema";
import { organisationWorkspacesService as service } from "../services";

export const WORKSPACES_PAGE_SIZE = 50;

export interface WorkspaceList {
  items: OrganisationWorkspace[];
  nextCursor: string | null;
}

export interface WorkspaceMore {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type WorkspaceListStore = ResourceStore<WorkspaceList>;
export type WorkspaceMoreStore = StoreApi<WorkspaceMore>;

export const workspaceListKey = (organisationId: string) =>
  `workspaces.organisation-list:${organisationId}`;

export const createWorkspaceMoreStore = (): WorkspaceMoreStore =>
  createStore<WorkspaceMore>()(() => ({
    status: "idle",
    error: null,
    wanted: WORKSPACES_PAGE_SIZE,
  }));

async function readItems(organisationId: string, wanted: number) {
  let page = await service.listWorkspaces(organisationId);
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await service.listWorkspaces(organisationId, page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor };
}

export function createWorkspaceListStore(
  organisationId: string,
  more: WorkspaceMoreStore,
): WorkspaceListStore {
  return createResourceStore<WorkspaceList>(
    async () => ({
      data: await readItems(organisationId, more.getState().wanted),
    }),
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: service.subscribe,
    },
  );
}

export async function showMoreWorkspaces(
  store: WorkspaceListStore,
  more: WorkspaceMoreStore,
  organisationId: string,
): Promise<number> {
  const { data } = store.getState().resource;
  const cursor = data?.nextCursor;
  if (!data || !cursor || more.getState().status === "loading") return 0;
  more.setState({ status: "loading", error: null });
  try {
    const page = await service.listWorkspaces(organisationId, cursor);
    const items = [...data.items, ...page.data];
    const { resource } = store.getState();
    const next = { items, nextCursor: page.next_cursor };
    store.setState({ resource: { ...resource, data: next } });
    more.setState({ status: "idle", wanted: items.length });
    return page.data.length;
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
    return 0;
  }
}

export function assignMeAdmin(
  store: WorkspaceListStore,
  organisationId: string,
  workspaceId: string,
  userId: string,
) {
  return store
    .getState()
    .write(`assign-admin:${workspaceId}`, async (options) => {
      const row = await service.assignMeAdmin(
        organisationId,
        workspaceId,
        userId,
        options,
      );
      const { data } = store.getState().resource;
      if (!data) return null;
      const items = data.items.map((item) => (item.id === row.id ? row : item));
      return { data: { ...data, items } };
    });
}
// I1's workspaces store (I1 §6): pages of 50 read in order, "Show more" joined at the foot, and the admin assignment replacing its row.
