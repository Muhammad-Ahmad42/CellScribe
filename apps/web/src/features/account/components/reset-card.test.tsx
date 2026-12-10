import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { replaceDocument } from "@/lib/navigation/full-load";

import {
  access,
  renderAuth,
  resetAccountMocks,
  words,
} from "../mocks/auth-test-kit";
import { goodPassword } from "../mocks/password-policy.fixtures";
import { passwordResetService } from "../services";
import { ResetCard } from "./reset-card";

const route = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => route }));

vi.mock(import("@/lib/navigation/full-load"), async (original) => ({
  ...(await original()),
  replaceDocument: vi.fn(),
}));

beforeEach(() => {
  resetAccountMocks();
  route.push.mockClear();
});
afterEach(() => {
  vi.restoreAllMocks();
  resetAccountMocks();
});

const open = (token: string) =>
  renderAuth(
    <ResetCard
      token={token}
      words={words.reset}
      password={words.password}
      access={access}
    />,
  );
const first = () =>
  screen.getByLabelText(words.reset.password, { selector: "input" });
const second = () =>
  screen.getByLabelText(words.reset.confirm, { selector: "input" });
const save = () => screen.getByRole("button", { name: words.reset.save });

async function ready(token = "reset-valid") {
  const user = open(token);
  await screen.findByRole("heading", { name: words.reset.title });
  return user;
}

describe("A5 reset password", () => {
  it("A5 checks the rules as you type", async () => {
    const user = await ready();
    expect(screen.getByLabelText(words.reset.email)).toHaveValue(
      "muhammad.aziz@example.com",
    );
    await user.type(first(), goodPassword);
    await user.type(second(), "tower");
    expect(screen.getAllByText("not met", { exact: false })).toHaveLength(1);
    await user.type(second(), "-signal-2027");
    expect(screen.getByText(words.password.allMet)).toBeInTheDocument();
  });

  it("A5 refuses a common password and keeps the fields", async () => {
    const user = await ready();
    await user.type(first(), "password1234");
    await user.type(second(), "password1234");
    await user.click(save());
    expect(await screen.findByText(words.password.tooCommon)).toBeVisible();
    expect(first()).toHaveValue("password1234");
    expect(second()).toHaveValue("password1234");
  });

  it("A5 saves, signs in, and then shows the link as expired", async () => {
    const user = await ready();
    await user.type(first(), goodPassword);
    await user.type(second(), goodPassword);
    await user.click(save());
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/?notice=passwordSaved"),
    );
    expect(save()).toHaveAttribute("aria-busy", "true");
    cleanup();
    open("reset-valid");
    expect(
      await screen.findByRole("heading", { name: words.reset.expired.title }),
    ).toBeVisible();
  });

  it("A5 shows the expired-link state", async () => {
    open("reset-expired");
    expect(
      await screen.findByRole("heading", { name: "This link has expired" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Send a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("A5 sends one request", async () => {
    const user = await ready();
    const spy = vi.spyOn(passwordResetService, "reset");
    setMockControls({ overrides: { account: "slow" } });
    await user.type(first(), goodPassword);
    await user.type(second(), goodPassword);
    await user.dblClick(save());
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("A5 shows the unavailable states", async () => {
    setMockControls({ overrides: { account: "error" } });
    open("reset-valid");
    expect(await screen.findByText(words.reset.unavailable)).toBeVisible();
    expect(screen.getByText(/Nothing was lost/)).toBeVisible();
    setMockControls({ overrides: {} });
    const user = await ready().catch(() => null);
    expect(user).not.toBeNull();
  });

  it("A5 password fields carry autocomplete", async () => {
    await ready();
    expect(screen.getByLabelText(words.reset.email)).toHaveAttribute(
      "autocomplete",
      "username",
    );
    expect(first()).toHaveAttribute("autocomplete", "new-password");
    expect(second()).toHaveAttribute("autocomplete", "new-password");
  });
});
// A5's unit tests: the rules as you type, a common password, a saved password and its used link, expiry, one request and autocomplete.
