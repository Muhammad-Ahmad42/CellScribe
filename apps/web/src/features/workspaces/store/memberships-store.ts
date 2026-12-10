import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  Membership,
  MembershipOptions,
  PersonContact,
} from "../schemas/workspace-access-schema";
import { membershipsService } from "../services";

export const MEMBERSHIPS_PAGE_SIZE = 50;

export interface MembershipList {
  items: Membership[];
  nextCursor: string | null;
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type MembershipListStore = ResourceStore<MembershipList>;
export type MembershipMoreStore = StoreApi<MoreState>;

export const membershipsStoreKey = (
  organisationId: string,
  workspace: string | null,
) => `workspaces.memberships:${organisationId}:${workspace ?? "all"}`;

export function createMembershipMoreStore(): MembershipMoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted: MEMBERSHIPS_PAGE_SIZE,
  }));
}

async function readItems(
  organisationId: string,
  workspace: string | null,
  wanted: number,
): Promise<MembershipList> {
  const read = (cursor: string | null) =>
    membershipsService.list(organisationId, {
      workspace,
      limit: MEMBERSHIPS_PAGE_SIZE,
      cursor,
    });
  let page = await read(null);
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor };
}

export function createMembershipListStore(
  organisationId: string,
  workspace: string | null,
  more: MembershipMoreStore,
): MembershipListStore {
  return createResourceStore<MembershipList>(
    async () => ({
      data: await readItems(organisationId, workspace, more.getState().wanted),
    }),
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: membershipsService.subscribe,
    },
  );
}

export function accessOptionsSource(
  organisationId: string,
): ReadSource<MembershipOptions> {
  return {
    key: `workspaces.memberships.options:${organisationId}`,
    events: [],
    create: () =>
      createResourceStore(
        async () => ({
          data: await membershipsService.options(organisationId),
        }),
        { isEmpty: () => false, invalidatedBy: membershipsService.subscribe },
      ),
  };
}

export function candidatesSource(
  organisationId: string,
  workspaceId: string,
): ReadSource<PersonContact[]> {
  return {
    key: `workspaces.memberships.candidates:${organisationId}:${workspaceId}`,
    events: [],
    create: () =>
      createResourceStore(
        async () => ({
          data: await membershipsService.candidates(
            organisationId,
            workspaceId,
          ),
        }),
        { invalidatedBy: membershipsService.subscribe },
      ),
  };
}
// I2's stores in the organisation's registry: the memberships read so far per filter, "Show more", the form's choices and people.
