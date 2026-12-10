import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import {
  isProblem,
  type PasswordProblem,
  passwordProblemOf,
  PROBLEM,
} from "../lib/problem-types";
import { passwordResetService } from "../services";
import type { PasswordResetService } from "../services/password-reset-service";

export const RESET_KEY = "account.reset";

export type ResetView =
  | { kind: "loading" }
  | { kind: "form"; email: string }
  | { kind: "expired" }
  | { kind: "error"; error: AppError };

export interface ResetState {
  view: ResetView;
  saving: boolean;
  banner: boolean;
  passwordProblem: PasswordProblem | null;
  check(token: string): Promise<void>;
  save(token: string, password: string): Promise<boolean>;
}

export type ResetStore = StoreApi<ResetState>;

type Set = ResetStore["setState"];

async function check(service: PasswordResetService, set: Set, token: string) {
  set({ view: { kind: "loading" } });
  try {
    const link = await service.checkLink(token);
    set({
      view:
        link.state === "valid"
          ? { kind: "form", email: link.email }
          : { kind: "expired" },
    });
  } catch (failure) {
    set({ view: { kind: "error", error: asAppError(failure) } });
  }
}

function afterFailure(set: Set, error: AppError) {
  const problem = passwordProblemOf(error);
  if (isProblem(error, PROBLEM.resetLinkExpired)) {
    set({ view: { kind: "expired" } });
  } else if (problem) set({ passwordProblem: problem });
  else set({ banner: true });
}

async function save(
  service: PasswordResetService,
  [set, saving]: [Set, () => boolean],
  token: string,
  password: string,
) {
  if (saving()) return false;
  set({ saving: true, banner: false, passwordProblem: null });
  try {
    await service.reset({ token, password });
    return true;
  } catch (failure) {
    set({ saving: false });
    afterFailure(set, asAppError(failure));
    return false;
  }
}

export function createResetStore(
  service: PasswordResetService = passwordResetService,
): ResetStore {
  return createStore<ResetState>()((set, get) => ({
    view: { kind: "loading" },
    saving: false,
    banner: false,
    passwordProblem: null,
    check: (token) => check(service, set, token),
    save: (token, password) =>
      save(service, [set, () => get().saving], token, password),
  }));
}
// A5's store (A5 §7, §8): the link checked, one save at a time (busy until it leaves), the expired state, the common-password messages.
