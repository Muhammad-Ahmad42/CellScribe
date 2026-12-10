import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dropAllDrafts } from "@/lib/drafts";
import { replaceDocument } from "@/lib/navigation/full-load";
import { sessionService } from "@/lib/session/services";
import { readMockViewer, setMockViewer } from "@/lib/session/mocks/mock-viewer";
import { signInAccounts } from "@/lib/session/mocks/sign-in.fixtures";

import {
  access,
  renderAuth,
  resetAccountMocks,
  words,
} from "../mocks/auth-test-kit";
import { InvitationCard } from "./invitation-card";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock(import("@/lib/navigation/full-load"), async (original) => ({
  ...(await original()),
  replaceDocument: vi.fn(),
}));

beforeEach(() => {
  resetAccountMocks();
  vi.mocked(replaceDocument).mockClear();
});
afterEach(() => {
  vi.restoreAllMocks();
  resetAccountMocks();
  dropAllDrafts();
});

const open = () =>
  renderAuth(
    <InvitationCard
      token="inv-new"
      words={words.invitation}
      password={words.password}
      access={access}
    />,
  );
const button = (name: string) => screen.findByRole("button", { name });

describe("A2's moves (A2 §7)", () => {
  it("A2 joins, for the invited address in any case, and opens the start page by a full load", async () => {
    setMockViewer(signInAccounts.unverified.email.toUpperCase());
    const user = open();
    await user.click(await button("Join the workspace"));
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/?notice=joined"),
    );
  });

  it("A2 signs out through the session and comes back to the invitation", async () => {
    setMockViewer("someone.else@example.com");
    const signOut = vi.spyOn(sessionService, "signOut");
    const user = open();
    await user.click(await button("Sign out and continue"));
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/invitations/inv-new"),
    );
    expect(signOut).toHaveBeenCalledOnce();
    expect(readMockViewer()).toBeNull();
  });

  it("A2 says so when signing out fails", async () => {
    setMockViewer("someone.else@example.com");
    vi.spyOn(sessionService, "signOut").mockRejectedValue(new Error("down"));
    const user = open();
    await user.click(await button("Sign out and continue"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.invitation.signOutFailed,
    );
    expect(replaceDocument).not.toHaveBeenCalled();
  });
});
// A2's moves: the join and its full load, sign out and continue through the one session flow, and a sign-out that fails.
