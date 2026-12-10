import { fireEvent, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { resetMockSignIn } from "@/lib/session/mocks/sign-in-answers";
import { signInService } from "@/lib/session/services";

import { dropTypedEmail, typedEmail } from "../lib/typed-email";
import {
  emailInput,
  passwordInput,
  renderSignIn,
  signInTree,
  submitButton,
  testSignInWords as words,
  typeAndSubmit,
} from "../mocks/sign-in-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const showButton = () => screen.getByRole("button", { name: /password$/ });

beforeEach(() => resetMockSignIn());
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("A1 sign-in form (A1 §8, §12)", () => {
  it("A1 validates the email and password fields", async () => {
    const call = vi.spyOn(signInService, "signIn");
    const user = renderSignIn();
    await user.click(submitButton());
    expect(screen.getByText(words.emailMissing)).toBeInTheDocument();
    expect(screen.getByText(words.passwordMissing)).toBeInTheDocument();
    expect(emailInput()).toHaveFocus();
    expect(emailInput()).toHaveAttribute("aria-invalid", "true");
    expect(passwordInput()).toHaveAccessibleDescription(words.passwordMissing);
    await typeAndSubmit(user, "sara@company", "");
    expect(emailInput()).toHaveAccessibleDescription(words.emailMalformed);
    expect(emailInput()).toHaveValue("sara@company");
    expect(emailInput()).toHaveFocus();
    await user.type(emailInput(), ".com");
    await user.click(submitButton());
    expect(screen.queryByText(words.emailMalformed)).toBeNull();
    expect(passwordInput()).toHaveFocus();
    expect(emailInput()).toHaveValue("sara@company.com");
    expect(call).not.toHaveBeenCalled();
  });

  it("A1 show-password toggle", async () => {
    const call = vi.spyOn(signInService, "signIn");
    const user = renderSignIn();
    await user.type(emailInput(), "sara.nasser@example.com");
    await user.type(passwordInput(), "typed");
    expect(passwordInput()).toHaveAttribute("type", "password");
    expect(showButton()).toHaveAccessibleName(words.showPassword);
    expect(showButton()).toHaveAttribute("aria-pressed", "false");
    await user.click(showButton());
    expect(passwordInput()).toHaveAttribute("type", "text");
    expect(showButton()).toHaveAccessibleName(words.hidePassword);
    expect(showButton()).toHaveAttribute("aria-pressed", "true");
    expect(showButton()).toHaveFocus();
    expect(showButton()).toHaveAttribute("type", "button");
    expect(call).not.toHaveBeenCalled();
  });

  it("A1 credential fields carry autocomplete", async () => {
    const user = renderSignIn();
    expect(emailInput()).toHaveAttribute("type", "email");
    expect(emailInput()).toHaveAttribute("autocomplete", "username");
    expect(emailInput()).toHaveAttribute("autocapitalize", "none");
    expect(emailInput()).toHaveAttribute("spellcheck", "false");
    expect(passwordInput()).toHaveAttribute("autocomplete", "current-password");
    await user.click(emailInput());
    await user.paste("muhammad.aziz@example.com");
    await user.click(passwordInput());
    await user.paste("pasted-password");
    expect(emailInput()).toHaveValue("muhammad.aziz@example.com");
    expect(passwordInput()).toHaveValue("pasted-password");
  });

  it("A1 posts, with Sign in disabled until the page is hydrated", () => {
    const html = renderToString(signInTree());
    const submit = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0];
    expect(html).toMatch(/<form[^>]* method="post"/);
    expect(submit).toContain(' disabled=""');
    renderSignIn();
    expect(submitButton()).toBeEnabled();
  });

  it("A1 carries the typed email to A4 in memory, never in the address", async () => {
    const user = renderSignIn();
    await user.type(emailInput(), " sara.nasser@example.com ");
    const link = screen.getByRole("link", { name: words.forgotPassword });
    expect(link).toHaveAttribute("href", "/forgot-password");
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(typedEmail()).toBe("sara.nasser@example.com");
    dropTypedEmail();
    expect(typedEmail()).toBeNull();
  });
});
// Unit tests of A1's form: field checks and focus (AC7), the show-password toggle (AC8), autocomplete and paste (AC9), and A4's email.
