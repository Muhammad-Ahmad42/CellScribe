import { appError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  InvitationsSend,
  InvitationsSent,
  MembershipOptions,
} from "../schemas/invitation-schema";
import { invitationsService } from "../services";

export type OptionsStore = ResourceStore<MembershipOptions>;
export type SendStore = ResourceStore<InvitationsSent>;

export const optionsStoreKey = (organisationId: string) =>
  `invitations.options:${organisationId}`;
export const sendStoreKey = (organisationId: string) =>
  `invitations.send:${organisationId}`;

export function createOptionsStore(organisationId: string): OptionsStore {
  return createResourceStore<MembershipOptions>(
    async () => ({ data: await invitationsService.getOptions(organisationId) }),
    { isEmpty: () => false, invalidatedBy: invitationsService.subscribe },
  );
}

export function createSendStore(): SendStore {
  return createResourceStore<InvitationsSent>(
    async () => {
      throw appError("defect", { title: "A send has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function sendInvitations(
  store: SendStore,
  organisationId: string,
  body: InvitationsSend,
) {
  return store.getState().write(
    "send",
    async (options) => ({
      data: await invitationsService.send(organisationId, body, options),
    }),
    { version: null, body },
  );
}
// O12's stores in the registry that opens it: the workspaces and roles to choose, and the send keyed by its body so a retry reuses its key.
