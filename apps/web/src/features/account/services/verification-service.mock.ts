import { accountCall } from "@/features/account/mocks/account-call";
import {
  confirmOf,
  resendOf,
  statusOf,
} from "@/features/account/mocks/verification-answers";

import type { VerificationService } from "./verification-service";

export const verificationService: VerificationService = {
  status: () => accountCall(statusOf),
  confirm: (token) => accountCall(() => confirmOf(token)),
  resend: () => accountCall(resendOf),
};
// The mock verification service (A3 §6): the account source's scenario and variant over the verification fixtures.
