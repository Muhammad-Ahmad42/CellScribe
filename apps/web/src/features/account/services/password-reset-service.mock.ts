import { accountCall } from "@/features/account/mocks/account-call";
import {
  linkOf,
  requestOf,
  resetOf,
} from "@/features/account/mocks/reset-answers";

import type { PasswordResetService } from "./password-reset-service";

export const passwordResetService: PasswordResetService = {
  request: () => accountCall(requestOf),
  checkLink: (token) => accountCall(() => linkOf(token)),
  reset: (change) => accountCall(() => resetOf(change)),
};
// The mock password reset service (A4 §6, A5 §6): the account source's scenario over the reset fixtures.
