import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { replaceDocument } from "@/lib/navigation/full-load";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { resetMockSignIn } from "@/lib/session/mocks/sign-in-answers";
import {
  demoPassword,
  signInAccounts,
  signInReference,
} from "@/lib/session/mocks/sign-in.fixtures";
import { deferred } from "@/lib/session/mocks/session-test-kit";
import { type SignInAnswer, signInService } from "@/lib/session/services";

import {
  emailInput,
  passwordInput,
  renderSignIn,
  settingsLoaded,
  submitButton,
  testSignInWords as words,
  typeAndSubmit,
} from "../mocks/sign-in-test-kit";

const route = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: route.push, replace: vi.fn() }),
}));

vi.mock(import("@/lib/navigation/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  replaceDocument: vi.fn(),
}));

const { active, unverified, disabled, locked } = signInAccounts;
const companyButton = () =>
  screen.findByRole("button", { name: words.company });

beforeEach(() => {
  resetMockSignIn();
  route.push.mockClear();
  vi.mocked(replaceDocument).mockClear();
  window.history.replaceState(null, "", "/sign-in");
});

afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("A1 sign-in card (A1 §8)", () => {
  it("A1 shows the wrong-password message and keeps the email", async () => {
    const user = renderSignIn();
    await typeAndSubmit(user, active.email, "not-the-password");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.wrongCredentials,
    );
    expect(emailInput()).toHaveValue(active.email);
    expect(passwordInput()).toHaveValue("");
    await waitFor(() => expect(passwordInput()).toHaveFocus());
  });

  it("A1 gives the same message for an unknown email", async () => {
    const user = renderSignIn();
    await typeAndSubmit(user, "nobody@example.com", demoPassword);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.wrongCredentials,
    );
    expect(passwordInput()).toHaveValue("");
    await waitFor(() => expect(passwordInput()).toHaveFocus());
  });

  it("A1 hides company sign-in when single_sign_on is off", async () => {
    renderSignIn({ singleSignOn: false });
    await settingsLoaded();
    expect(screen.queryByRole("button", { name: words.company })).toBeNull();
    expect(screen.queryByText(words.or)).toBeNull();
  });

  it("A1 shows company sign-in when single_sign_on is on", async () => {
    renderSignIn();
    expect(await companyButton()).toBeEnabled();
    expect(screen.getByText(words.or)).toBeInTheDocument();
  });

  it("A1 shows the unavailable banner and sends one request", async () => {
    setMockControls({ overrides: { account: "error" } });
    const user = renderSignIn();
    await typeAndSubmit(user, active.email, demoPassword);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.unavailable,
    );
    expect(emailInput()).toHaveValue(active.email);
    expect(passwordInput()).toHaveValue(demoPassword);
    const answer = deferred<SignInAnswer>();
    const call = vi.spyOn(signInService, "signIn");
    call.mockReturnValue(answer.promise);
    await user.dblClick(submitButton());
    expect(call).toHaveBeenCalledTimes(1);
    expect(submitButton()).toHaveAttribute("aria-busy", "true");
    expect(emailInput()).toBeDisabled();
    expect(await companyButton()).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(words.signingIn);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("A1 signs in and returns to the page asked for", async () => {
    window.history.replaceState(null, "", "/sign-in?returnTo=/account");
    const user = renderSignIn();
    await typeAndSubmit(user, active.email, demoPassword);
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/account"),
    );
    expect(submitButton()).toHaveAttribute("aria-busy", "true");
  });

  it("A1 sends an unverified address to A3, and disabled or locked to A7", async () => {
    const user = renderSignIn();
    await typeAndSubmit(user, unverified.email, demoPassword);
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith("/verify-email"),
    );
    const reference = `&reference=${signInReference}`;
    for (const [account, reason] of [
      [disabled, "disabled"],
      [locked, "locked"],
    ] as const) {
      cleanup();
      resetMockSignIn();
      const again = renderSignIn();
      await typeAndSubmit(again, account.email, demoPassword);
      await waitFor(() =>
        expect(route.push).toHaveBeenLastCalledWith(
          `/sign-in-failed?reason=${reason}${reference}`,
        ),
      );
    }
  });
});
// Unit tests of A1's card: AC3, AC4 and AC10, and where each answer leads (AC5, AC6), on the mock sign-in and stated settings.
