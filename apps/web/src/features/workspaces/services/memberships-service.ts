import type { WriteOptions } from "@/lib/store";

import type {
  Membership,
  MembershipCreate,
  MembershipEnded,
  MembershipOptions,
  MembershipPage,
  PersonContact,
} from "../schemas/workspace-access-schema";

export interface MembershipListQuery {
  workspace: string | null;
  limit: number;
  cursor: string | null;
}

export interface MembershipsService {
  list(
    organisationId: string,
    query: MembershipListQuery,
  ): Promise<MembershipPage>;
  options(organisationId: string): Promise<MembershipOptions>;
  candidates(
    organisationId: string,
    workspaceId: string,
  ): Promise<PersonContact[]>;
  add(
    organisationId: string,
    body: MembershipCreate,
    options: WriteOptions,
  ): Promise<Membership>;
  changeRole(
    organisationId: string,
    membershipId: string,
    role: string,
    options: WriteOptions,
  ): Promise<Membership>;
  end(
    organisationId: string,
    membershipId: string,
    options: WriteOptions,
  ): Promise<MembershipEnded>;
  subscribe?(listener: () => void): () => void;
}
// The memberships service (I2 §6): a page of current access, the form's choices and people, and the add, role change and removal.
