import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import { holdTypedEmail } from "../lib/typed-email";
import { renderAuth, resetAccountMocks, words } from "../mocks/auth-test-kit";
import { passwordResetService } from "../services";
import { ForgotCard } from "./forgot-card";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

beforeEach(resetAccountMocks);
afterEach(() => {
  vi.restoreAllMocks();
  resetAccountMocks();
});

const open = () => renderAuth(<ForgotCard words={words.forgot} />);
const field = () => screen.getByLabelText(words.forgot.email);
const send = () => screen.getByRole("button", { name: words.forgot.send });

async function sentLine(user: ReturnType<typeof open>, address: string) {
  await user.type(field(), address);
  await user.click(send());
  const heading = await screen.findByRole("heading", {
    name: "Check your email",
  });
  return heading.closest("section")?.textContent ?? "";
}

describe("A4 forgot password", () => {
  it("A4 gives the same reply whether or not the address exists", async () => {
    const known = await sentLine(open(), "muhammad.aziz@example.com");
    resetAccountMocks();
    cleanup();
    const unknown = await sentLine(open(), "nobody@example.com");
    expect(known.replace("muhammad.aziz@example.com", "X")).toBe(
      unknown.replace("nobody@example.com", "X"),
    );
  });

  it("A4 carries the email from A1", async () => {
    holdTypedEmail("sara.nasser@example.com");
    open();
    await waitFor(() => expect(field()).toHaveValue("sara.nasser@example.com"));
  });

  it("A4 validates the address and keeps what was typed", async () => {
    const user = open();
    await user.click(send());
    expect(await screen.findByText(words.forgot.emailMissing)).toBeVisible();
    await user.type(field(), "sara@company");
    await user.click(send());
    expect(await screen.findByText(words.forgot.emailMalformed)).toBeVisible();
    expect(field()).toHaveValue("sara@company");
  });

  it("A4 sends one request", async () => {
    setMockControls({ overrides: { account: "slow" } });
    const spy = vi.spyOn(passwordResetService, "request");
    const user = open();
    await user.type(field(), "sara.nasser@example.com");
    await user.dblClick(send());
    expect(send()).toHaveAttribute("aria-busy", "true");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("A4 shows the unavailable banner and keeps the address", async () => {
    setMockControls({ overrides: { account: "error" } });
    const user = open();
    await user.type(field(), "sara.nasser@example.com");
    await user.click(send());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.forgot.failed,
    );
    expect(field()).toHaveValue("sara.nasser@example.com");
  });
});
// A4's unit tests: the same reply for any address, the address carried from A1, validation, one request and the unavailable banner.
