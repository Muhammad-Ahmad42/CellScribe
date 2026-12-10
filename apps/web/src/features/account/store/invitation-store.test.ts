import { describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { deferred } from "@/lib/session/mocks/session-test-kit";

import { credentialProblems as problems } from "../mocks/credential-problems";
import {
  invitationAccepted,
  invitationNew,
} from "../mocks/invitations.fixtures";
import type { InvitationsService } from "../services/invitations-service";
import type { ViewerService } from "../services/viewer-service";
import { createInvitationStore } from "./invitation-store";

const viewers: ViewerService = {
  current: async () => ({ email: invitationNew.email, verified: true }),
  beginSignIn: async () => undefined,
  startSignIn: async () => undefined,
};

function serviceWith(accept: InvitationsService["accept"]) {
  const service: InvitationsService = {
    preview: async () => invitationNew,
    createAccount: async () => undefined,
    accept: vi.fn(accept),
  };
  return service;
}

describe("A2 invitation store", () => {
  it("A2 maps each invitation problem to its state", async () => {
    const cases = [
      [problems.invitationExpired(), "expired"],
      [problems.invitationUsed(), "used"],
      [problems.invitationInvalid(), "invalid"],
    ] as const;
    for (const [error, expected] of cases) {
      const store = createInvitationStore({
        invitations: {
          ...serviceWith(async () => invitationAccepted),
          preview: () => Promise.reject(error),
        },
        viewers,
      });
      await store.getState().load("t");
      expect(store.getState().view).toEqual({
        kind: "problem",
        problem: expected,
      });
    }
  });

  it("A2 maps a refused join by its problem type", async () => {
    const mismatch = serviceWith(() =>
      Promise.reject(problems.emailMismatch()),
    );
    const store = createInvitationStore({ invitations: mismatch, viewers });
    await store.getState().load("t");
    expect(await store.getState().join("t")).toBeNull();
    expect(store.getState().refused).toBe(true);
    const unverified = serviceWith(() =>
      Promise.reject(problems.emailNotVerified()),
    );
    const other = createInvitationStore({ invitations: unverified, viewers });
    expect(await other.getState().join("t")).toEqual({ to: "verify" });
  });

  it("A2 sends one accept request with an Idempotency-Key, even on a double click", async () => {
    const pending = deferred<typeof invitationAccepted>();
    const service = serviceWith(() => pending.promise);
    const store = createInvitationStore({ invitations: service, viewers });
    const first = store.getState().join("t");
    expect(await store.getState().join("t")).toBeNull();
    pending.resolve(invitationAccepted);
    expect(await first).toEqual({
      to: "app",
      workspaceId: invitationAccepted.workspace_id,
    });
    expect(service.accept).toHaveBeenCalledTimes(1);
    expect(vi.mocked(service.accept).mock.calls[0]?.[1]).toMatch(
      /^[0-9a-f-]{36}$/,
    );
  });

  it("A2 stays busy once it has joined or created, so a second press sends nothing", async () => {
    const service = serviceWith(async () => invitationAccepted);
    const create = vi.spyOn(service, "createAccount");
    const store = createInvitationStore({ invitations: service, viewers });
    await store.getState().join("t");
    expect(store.getState().busy).toBe("join");
    expect(await store.getState().join("t")).toBeNull();
    expect(service.accept).toHaveBeenCalledTimes(1);
    const other = createInvitationStore({ invitations: service, viewers });
    const account = { token: "t", name: "Sara", password: "x" };
    expect(await other.getState().createAccount(account)).toBe("verify");
    expect(await other.getState().createAccount(account)).toBeNull();
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("A2 reads the page again when the session ended before the join", async () => {
    const ended = serviceWith(() =>
      Promise.reject(appError("session", { status: 401 })),
    );
    const current = vi.fn(async () => null);
    const store = createInvitationStore({
      invitations: ended,
      viewers: { ...viewers, current },
    });
    expect(await store.getState().join("t")).toBeNull();
    expect(store.getState().view).toMatchObject({
      kind: "ready",
      viewer: null,
    });
    expect(store.getState().banner).toBeNull();
    expect(store.getState().busy).toBeNull();
  });

  it("A2 reuses its key on a retry after the service was unavailable", async () => {
    const service = serviceWith(() => Promise.reject(problems.rateLimited(1)));
    const store = createInvitationStore({ invitations: service, viewers });
    await store.getState().join("t");
    await store.getState().join("t");
    const keys = vi.mocked(service.accept).mock.calls.map((call) => call[1]);
    expect(keys[0]).toBe(keys[1]);
  });
});
// A2's store tests: each problem type to its state, one accept per press with one Idempotency-Key, and the key kept for a retry.
