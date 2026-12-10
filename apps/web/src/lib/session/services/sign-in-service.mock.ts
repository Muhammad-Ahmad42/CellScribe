import { runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import {
  answerCompanySignIn,
  answerSignIn,
  SIGN_IN_SOURCE,
} from "../mocks/sign-in-answers";
import type { SignInService } from "./sign-in-service";

function call<T>(produce: () => T): Promise<T> {
  return scenarioFor(SIGN_IN_SOURCE) === "no_permission"
    ? Promise.resolve(produce())
    : runMock(SIGN_IN_SOURCE, produce);
}

export const signInService: SignInService = {
  signIn: (credentials) => call(() => answerSignIn(credentials)),
  signInWithCompany: () => call(answerCompanySignIn),
};
// The mock sign-in (A1 §3, 06 §5): the account source's scenario and variant; no permission, empty and partial answer as default.
