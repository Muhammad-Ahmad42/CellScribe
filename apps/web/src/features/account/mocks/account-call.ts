import { runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { ACCOUNT_SOURCE } from "./mock-credentials";

export function accountCall<T>(produce: () => T | Promise<T>): Promise<T> {
  return scenarioFor(ACCOUNT_SOURCE) === "no_permission"
    ? Promise.resolve(produce())
    : runMock(ACCOUNT_SOURCE, produce);
}
// Mock only: one call under the account source's scenario; no permission, empty and partial answer as default (A2 §8, A3 §8).
