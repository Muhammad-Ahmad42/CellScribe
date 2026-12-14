import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import {
  type InvitationProblem,
  invitationProblemOf,
  isProblem,
  type PasswordProblem,
  passwordProblemOf,
  PROBLEM,
} from "../lib/problem-types";
import { invitationsService, viewerService } from "../services";
import type {
  InvitationPreview,
  InvitationsService,
  NewAccount,
} from "../services/invitations-service";
import type { Viewer, ViewerService } from "../services/viewer-service";

export const INVITATION_KEY = "account.invitation";

export type SettledProblem = Extract<
  InvitationProblem,
  "expired" | "used" | "invalid"
>;

export type InvitationView =
  | { kind: "loading" }
  | { kind: "ready"; preview: InvitationPreview; viewer: Viewer | null }
  | { kind: "problem"; problem: SettledProblem }
  | { kind: "error"; error: AppError };

export type InvitationBanner = "create_failed" | "join_failed" | null;
export type InvitationBusy = "create" | "join" | null;
export type JoinNext =
  { to: "app"; workspaceId: string | null } | { to: "verify" };

export interface InvitationState {
  view: InvitationView;
  busy: InvitationBusy;
  banner: InvitationBanner;
  refused: boolean;
  passwordProblem: PasswordProblem | null;
  load(token: string): Promise<void>;
  createAccount(account: NewAccount): Promise<"verify" | null>;
  join(token: string): Promise<JoinNext | null>;
  beginSignIn(email: string): Promise<void>;
}

export type InvitationStore = StoreApi<InvitationState>;

interface Deps {
  invitations: InvitationsService;
  viewers: ViewerService;
}

interface Context {
  deps: Deps;
  set: InvitationStore["setState"];
  get: InvitationStore["getState"];
  key: { current: string | null };
}

const SETTLED: readonly InvitationProblem[] = ["expired", "used", "invalid"];
const RETRIED = ["unavailable", "rate_limited"];

function viewOfFailure(error: AppError): InvitationView {
  const problem = invitationProblemOf(error);
  if (problem && SETTLED.includes(problem)) {
    return { kind: "problem", problem: problem as SettledProblem };
  }
  return { kind: "error", error };
}

async function guarded<T>(
  { set, get }: Context,
  busy: Exclude<InvitationBusy, null>,
  run: () => Promise<T | null>,
): Promise<T | null> {
  if (get().busy) return null;
  set({ busy, banner: null, passwordProblem: null, refused: false });
  let done: T | null = null;
  try {
    done = await run();
    return done;
  } finally {
    if (done === null) set({ busy: null });
  }
}

async function load({ deps, set }: Context, token: string) {
  set({ view: { kind: "loading" } });
  try {
    const [preview, viewer] = await Promise.all([
      deps.invitations.preview(token),
      deps.viewers.current(),
    ]);
    set({ view: { kind: "ready", preview, viewer } });
  } catch (failure) {
    set({ view: viewOfFailure(asAppError(failure)) });
  }
}

function afterCreateFailure({ set, get }: Context, error: AppError) {
  const { view } = get();
  const problem = passwordProblemOf(error);
  if (isProblem(error, PROBLEM.accountExists) && view.kind === "ready") {
    const preview = { ...view.preview, account_exists: true };
    set({ view: { ...view, preview } });
  } else if (problem) set({ passwordProblem: problem });
  else set({ banner: "create_failed" });
}

async function createAccount(context: Context, account: NewAccount) {
  return guarded(context, "create", async () => {
    try {
      await context.deps.invitations.createAccount(account);
      return "verify" as const;
    } catch (failure) {
      afterCreateFailure(context, asAppError(failure));
      return null;
    }
  });
}

async function afterJoinFailure(
  context: Context,
  token: string,
  error: AppError,
): Promise<JoinNext | null> {
  const { set } = context;
  const problem = invitationProblemOf(error);
  if (error.kind === "session") {
    await load(context, token);
    return null;
  }
  if (problem === "unverified") return { to: "verify" };
  if (problem === "mismatch") set({ refused: true });
  else if (problem) set({ view: viewOfFailure(error) });
  else set({ banner: "join_failed" });
  return null;
}

async function join(context: Context, token: string) {
  const { deps, key } = context;
  return guarded(context, "join", async (): Promise<JoinNext | null> => {
    key.current ??= crypto.randomUUID();
    try {
      const joined = await deps.invitations.accept(token, key.current);
      key.current = null;
      return { to: "app", workspaceId: joined.workspace_id };
    } catch (failure) {
      const error = asAppError(failure);
      if (!RETRIED.includes(error.kind)) key.current = null;
      return afterJoinFailure(context, token, error);
    }
  });
}

export function createInvitationStore(
  deps: Deps = { invitations: invitationsService, viewers: viewerService },
): InvitationStore {
  const key: Context["key"] = { current: null };
  return createStore<InvitationState>()((set, get) => {
    const context: Context = { deps, set, get, key };
    return {
      view: { kind: "loading" },
      busy: null,
      banner: null,
      refused: false,
      passwordProblem: null,
      load: (token) => load(context, token),
      createAccount: (account) => createAccount(context, account),
      join: (token) => join(context, token),
      beginSignIn: (email) => deps.viewers.beginSignIn(email),
    };
  });
}
// A2's store (A2 §7, §8): the preview and who is signed in, one request at a time (busy until it leaves), one key per join, each problem.
