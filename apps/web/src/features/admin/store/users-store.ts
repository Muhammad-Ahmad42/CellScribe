import type { WriteOutcome } from "@/lib/store";

import type {
  OrganisationInvitation,
  OrganisationUser,
} from "../schemas/users-schema";
import { usersService } from "../services";
import type {
  OrganisationInvitationAction,
  UserAction,
} from "../services/users-service";
import type { MoreStore } from "./invitations-store";
import {
  createPagedStore,
  type PagedList,
  type PagedStore,
  type PageRead,
  withItem,
} from "./users-paging";

export type PeopleStore = PagedStore<OrganisationUser>;
export type OrganisationInvitationsStore = PagedStore<OrganisationInvitation>;

export const peopleStoreKey = (organisationId: string) =>
  `users.people:${organisationId}`;
export const organisationInvitationsStoreKey = (organisationId: string) =>
  `users.invitations:${organisationId}`;

export const peopleRead =
  (organisationId: string): PageRead<OrganisationUser> =>
  (limit, cursor) =>
    usersService.listPeople(organisationId, { limit, cursor });

export const invitationsRead =
  (organisationId: string): PageRead<OrganisationInvitation> =>
  (limit, cursor) =>
    usersService.listInvitations(organisationId, { limit, cursor });

export const createPeopleStore = (organisationId: string, more: MoreStore) =>
  createPagedStore(peopleRead(organisationId), more, usersService.subscribe);

export const createOrganisationInvitationsStore = (
  organisationId: string,
  more: MoreStore,
) =>
  createPagedStore(
    invitationsRead(organisationId),
    more,
    usersService.subscribe,
  );

export function changePerson(
  store: PeopleStore,
  organisationId: string,
  userId: string,
  action: UserAction,
): Promise<WriteOutcome<PagedList<OrganisationUser>>> {
  return store.getState().write(
    `${action}:${userId}`,
    async (options) => {
      const answer = await usersService.changePerson(
        organisationId,
        userId,
        action,
        options,
      );
      return withItem(store, answer);
    },
    { version: null, body: { userId, action } },
  );
}

export function changeInvitation(
  store: OrganisationInvitationsStore,
  organisationId: string,
  invitationId: string,
  action: OrganisationInvitationAction,
): Promise<WriteOutcome<PagedList<OrganisationInvitation>>> {
  return store.getState().write(
    `${action}:${invitationId}`,
    async (options) => {
      const answer = await usersService.changeInvitation(
        organisationId,
        invitationId,
        action,
        options,
      );
      return withItem(store, answer);
    },
    { version: null, body: { invitationId, action } },
  );
}
// J3's stores in the organisation's registry: people and invitations by organisation, and the four writes that replace one row.
