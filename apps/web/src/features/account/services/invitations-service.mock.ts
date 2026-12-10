import { accountCall } from "@/features/account/mocks/account-call";
import {
  acceptOf,
  createAccountOf,
  previewOf,
} from "@/features/account/mocks/invitation-answers";

import type { InvitationsService } from "./invitations-service";

export const invitationsService: InvitationsService = {
  preview: (token) => accountCall(() => previewOf(token)),
  accept: (token, key) => accountCall(() => acceptOf(token, key)),
  createAccount: (account) => accountCall(() => createAccountOf(account)),
};
// The mock invitations service (A2 §6): the account source's scenario and variant over the invitation fixtures.
