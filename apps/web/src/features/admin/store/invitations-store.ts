import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import { INVITATIONS_PAGE_SIZE } from "../lib/list-sizes";
import type { Invitation, WithheldAction } from "../schemas/invitation-schema";
import { invitationsService } from "../services";

export interface InvitationList {
  items: Invitation[];
  nextCursor: string | null;
  withheld: WithheldAction[];
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type InvitationListStore = ResourceStore<InvitationList>;
export type MoreStore = StoreApi<MoreState>;

export const invitationsStoreKey = (workspaceId: string) =>
  `invitations.list:${workspaceId}`;

export function createMoreStore(): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted: INVITATIONS_PAGE_SIZE,
  }));
}

async function readItems(
  workspaceId: string,
  wanted: number,
): Promise<InvitationList> {
  const read = (limit: number, cursor: string | null) =>
    invitationsService.list(workspaceId, { limit, cursor });
  let page = await read(Math.min(wanted, INVITATIONS_PAGE_SIZE), null);
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(INVITATIONS_PAGE_SIZE, page.next_cursor);
    items.push(...page.data);
  }
  return {
    items,
    nextCursor: page.next_cursor,
    withheld: page.withheld_actions,
  };
}

export function createInvitationListStore(
  workspaceId: string,
  more: MoreStore,
): InvitationListStore {
  return createResourceStore<InvitationList>(
    async () => ({
      data: await readItems(workspaceId, more.getState().wanted),
    }),
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: invitationsService.subscribe,
    },
  );
}
// B6's invitations of one workspace in its registry: the pages read so far, the next cursor, and the actions the API withholds.
