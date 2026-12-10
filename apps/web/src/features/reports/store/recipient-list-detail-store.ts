import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  ListChangeCreate,
  ListDecision,
  ListDetail,
  ListMember,
} from "../schemas/recipient-list-admin-schema";
import { recipientListAdminService as service } from "../services";
import type { MoreStore } from "./reports-list-store";

export interface ListView {
  detail: ListDetail;
  members: ListMember[];
  nextCursor: string | null;
}

export type ListViewStore = ResourceStore<ListView>;

export const listViewKey = (workspaceId: string, listId: string) =>
  `reports.recipient-list:${workspaceId}:${listId}`;

export const etagOf = (version: number) => `"${version}"`;

export function createListViewStore(
  workspaceId: string,
  listId: string,
): ListViewStore {
  return createResourceStore<ListView>(async ({ signal }) => {
    const [detail, page] = await Promise.all([
      service.get(workspaceId, listId, { signal }),
      service.members(workspaceId, listId, null, { signal }),
    ]);
    return {
      data: { detail, members: page.data, nextCursor: page.next_cursor },
      version: etagOf(detail.version),
    };
  });
}

export async function showMoreMembers(
  store: ListViewStore,
  more: MoreStore,
  workspaceId: string,
) {
  const { data } = store.getState().resource;
  if (!data?.nextCursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const listId = data.detail.id;
    const page = await service.members(workspaceId, listId, data.nextCursor);
    const { resource } = store.getState();
    if (resource.data) {
      const members = [...resource.data.members, ...page.data];
      const next = { ...resource.data, members, nextCursor: page.next_cursor };
      store.setState({ resource: { ...resource, data: next } });
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export const proposeChange = (
  store: ListViewStore,
  workspaceId: string,
  listId: string,
  body: ListChangeCreate,
) =>
  store.getState().write(
    "propose",
    async (options) => {
      await service.proposeChange(workspaceId, listId, body, options);
      return null;
    },
    { body },
  );

export const decideChange = (
  store: ListViewStore,
  workspaceId: string,
  approvalId: string,
  body: ListDecision,
) =>
  store.getState().write(
    `decide ${approvalId}`,
    async (options) => {
      await service.decide(workspaceId, approvalId, body, options);
      return null;
    },
    { body, version: null },
  );

export const withdrawChange = (
  store: ListViewStore,
  workspaceId: string,
  changeId: string,
) =>
  store.getState().write(
    `withdraw ${changeId}`,
    async (options) => {
      await service.withdraw(workspaceId, changeId, options);
      return null;
    },
    { version: null },
  );
// One list in J11's drawer (J11 §6): the list with its waiting change, its members by page, and the change's propose, decide and withdraw.
