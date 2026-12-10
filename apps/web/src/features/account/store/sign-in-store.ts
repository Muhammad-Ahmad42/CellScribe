import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import {
  type SignInAnswer,
  type SignInCredentials,
  type SignInService,
  signInService,
} from "@/lib/session/services";

import {
  nextOf,
  type SignInNext,
  type SignInStatus,
  type SignInVia,
} from "../lib/sign-in-next";

export const SIGN_IN_KEY = "account.sign-in";

export interface SignInState {
  status: SignInStatus;
  via: SignInVia | null;
  signIn(credentials: SignInCredentials): Promise<SignInNext | null>;
  signInWithCompany(): Promise<SignInNext | null>;
  reset(): void;
}

export type SignInStore = StoreApi<SignInState>;

type Set = SignInStore["setState"];
type Get = SignInStore["getState"];
type OnFailure = (error: AppError) => SignInNext | null;

const IDLE = { status: "idle", via: null } as const;

async function run(
  [set, get]: [Set, Get],
  via: SignInVia,
  call: () => Promise<SignInAnswer>,
  onFailure: OnFailure,
): Promise<SignInNext | null> {
  if (get().status === "submitting") return null;
  set({ status: "submitting", via });
  try {
    const next = nextOf(await call());
    if (!next) set({ status: "wrong_credentials", via: null });
    return next;
  } catch (failure) {
    return onFailure(asAppError(failure));
  }
}

export function createSignInStore(
  service: SignInService = signInService,
): SignInStore {
  return createStore<SignInState>()((set, get) => ({
    ...IDLE,
    signIn: (credentials) =>
      run(
        [set, get],
        "password",
        () => service.signIn(credentials),
        () => {
          set({ status: "unavailable", via: null });
          return null;
        },
      ),
    signInWithCompany: () =>
      run(
        [set, get],
        "company",
        () => service.signInWithCompany(),
        (error) => ({
          to: "failed",
          reason: "company_sign_in_failed",
          reference: error.traceId,
        }),
      ),
    reset: () => set(IDLE),
  }));
}
// A1's sign-in store (06 §6): one attempt at a time, the wrong-password and unavailable states, and the next page; busy while it leaves.
