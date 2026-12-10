import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { signInAccounts } from "@/lib/session/mocks/sign-in.fixtures";

import {
  access,
  renderAuth,
  resetAccountMocks,
  words,
} from "../mocks/auth-test-kit";
import { goodPassword } from "../mocks/password-policy.fixtures";
import { InvitationCard } from "./invitation-card";

const route = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => route }));

beforeEach(() => {
  resetAccountMocks();
  route.push.mockClear();
});
afterEach(resetAccountMocks);

const open = (token: string) =>
  renderAuth(
    <InvitationCard
      token={token}
      words={words.invitation}
      password={words.password}
      access={access}
    />,
  );

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });

describe("A2 accept invitation", () => {
  it("A2 shows who invited you, the workspace and the role", async () => {
    open("inv-new");
    await heading("Join North region");
    expect(
      screen.getByText("Layla Haddad invited you as Engineer."),
    ).toBeVisible();
    const email = screen.getByLabelText(words.invitation.email);
    expect(email).toHaveValue(signInAccounts.unverified.email);
    expect(email).toHaveAttribute("readonly");
  });

  it("A2 checks the password rules as you type", async () => {
    const user = open("inv-new");
    await heading("Join North region");
    expect(screen.getByText(/At least 12 characters/)).toBeVisible();
    await user.type(screen.getByLabelText("Password"), "short");
    expect(screen.getAllByText("not met", { exact: false })).toHaveLength(1);
    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), goodPassword);
    expect(screen.getByText(words.password.allMet)).toBeInTheDocument();
    await user.type(screen.getByLabelText(words.invitation.name), "Sara");
    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText(words.password.rulesUnmet)).toBeVisible();
    expect(screen.getByLabelText(words.invitation.name)).toHaveValue("Sara");
  });

  it("A2 opens A3 after Create account", async () => {
    const user = open("inv-new");
    await heading("Join North region");
    await user.type(
      screen.getByLabelText(words.invitation.name),
      "Sara Nasser",
    );
    await user.type(screen.getByLabelText("Password"), goodPassword);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith("/verify-email"),
    );
  });

  it("A2 refuses a common password and keeps what was typed", async () => {
    const user = open("inv-new");
    await heading("Join North region");
    await user.type(screen.getByLabelText(words.invitation.name), "Sara");
    await user.type(screen.getByLabelText("Password"), "password1234");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText(words.password.tooCommon)).toBeVisible();
    expect(screen.getByLabelText(words.invitation.name)).toHaveValue("Sara");
  });

  it("A2 shows the expired, used and not-valid states", async () => {
    open("inv-expired");
    await heading("This invitation has expired");
    expect(screen.getByText(words.invitation.expired.line)).toBeVisible();
  });

  it("A2 shows the used state with Go to sign in", async () => {
    open("inv-used");
    await heading("This invitation was already used");
    expect(screen.getByRole("link", { name: "Go to sign in" })).toBeVisible();
  });

  it("A2 shows the not-valid state for an unknown token", async () => {
    open("nonsense");
    await heading("This invitation link isn't valid");
  });

  it("A2 shows the existing-account state", async () => {
    open("inv-existing");
    await heading("Join South region");
    expect(
      screen.getByText(
        `You already have a CellScribe account for ${signInAccounts.active.email}.`,
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Sign in to join" }),
    ).toBeVisible();
  });

  it("A2 shows the other-address warning and its sign-out button", async () => {
    setMockControls({ variants: { account: "viewerActive" } });
    open("inv-new");
    await heading("Join North region");
    expect(
      screen.getByText(
        `This invitation is for ${signInAccounts.unverified.email}, but you're signed in as ${signInAccounts.active.email}.`,
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Sign out and continue" }),
    ).toBeVisible();
  });

  it("A2 shows the load error and retries", async () => {
    setMockControls({ overrides: { account: "error" } });
    const user = open("inv-new");
    expect(await screen.findByText(words.invitation.unavailable)).toBeVisible();
    setMockControls({ overrides: {} });
    await user.click(screen.getByRole("button", { name: access.retry }));
    await heading("Join North region");
  });

  it("A2 shows the skeleton under scenario slow", async () => {
    setMockControls({ overrides: { account: "slow" } });
    open("inv-new");
    expect(await screen.findByRole("status")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});
// A2's unit tests: the invitation states, the rules as you type, the problems and the load error, over the mock services.
