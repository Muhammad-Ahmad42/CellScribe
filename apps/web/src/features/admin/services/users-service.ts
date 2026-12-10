import type { WriteOptions } from "@/lib/store";

import type {
  OrganisationInvitation,
  OrganisationInvitationPage,
  OrganisationUser,
  OrganisationUserPage,
} from "../schemas/users-schema";
import type { InvitationListQuery } from "./invitations-service";

export type UserAction = "deactivate" | "reactivate";
export type OrganisationInvitationAction = "resend" | "withdraw";

export interface UsersService {
  listPeople(
    organisationId: string,
    query: InvitationListQuery,
  ): Promise<OrganisationUserPage>;
  changePerson(
    organisationId: string,
    userId: string,
    action: UserAction,
    options: WriteOptions,
  ): Promise<OrganisationUser>;
  listInvitations(
    organisationId: string,
    query: InvitationListQuery,
  ): Promise<OrganisationInvitationPage>;
  changeInvitation(
    organisationId: string,
    invitationId: string,
    action: OrganisationInvitationAction,
    options: WriteOptions,
  ): Promise<OrganisationInvitation>;
  subscribe?(listener: () => void): () => void;
}
// J3's service (J3 §6): the organisation's people and invitations page by page, deactivate and reactivate, resend and withdraw.
