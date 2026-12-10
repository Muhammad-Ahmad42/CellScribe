import type { WriteOptions } from "@/lib/store";

import type {
  ListChange,
  ListChangeCreate,
  ListCreate,
  ListDecision,
  ListDetail,
  ListMemberPage,
  ListRowPage,
} from "../schemas/recipient-list-admin-schema";

export interface AdminReadOptions {
  signal?: AbortSignal;
}

export interface RecipientListAdminService {
  list(
    workspaceId: string,
    cursor: string | null,
    options?: AdminReadOptions,
  ): Promise<ListRowPage>;
  get(
    workspaceId: string,
    listId: string,
    options?: AdminReadOptions,
  ): Promise<ListDetail>;
  members(
    workspaceId: string,
    listId: string,
    cursor: string | null,
    options?: AdminReadOptions,
  ): Promise<ListMemberPage>;
  getChange(
    workspaceId: string,
    changeId: string,
    options?: AdminReadOptions,
  ): Promise<ListChange>;
  create(
    workspaceId: string,
    body: ListCreate,
    options: WriteOptions,
  ): Promise<ListDetail>;
  proposeChange(
    workspaceId: string,
    listId: string,
    body: ListChangeCreate,
    options: WriteOptions,
  ): Promise<ListChange>;
  withdraw(
    workspaceId: string,
    changeId: string,
    options: WriteOptions,
  ): Promise<ListChange>;
  decide(
    workspaceId: string,
    approvalId: string,
    body: ListDecision,
    options: WriteOptions,
  ): Promise<void>;
}
// The recipient list admin service (J11 §6.1, contract Part C): the lists, one list, its members and a change, and the four writes.
