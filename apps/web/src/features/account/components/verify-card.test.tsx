import { act, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { replaceDocument } from "@/lib/navigation/full-load";

import {
  access,
  renderAuth,
  resetAccountMocks,
  words,
} from "../mocks/auth-test-kit";
import { holdPending } from "../mocks/mock-credentials";
import { verificationService } from "../services";
import { VerifyCard } from "./verify-card";

const route = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => route,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock(import("@/lib/navigation/full-load"), async (original) => ({
  ...(await original()),
  replaceDocument: vi.fn(),
}));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  resetAccountMocks();
  route.push.mockClear();
  route.replace.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  resetAccountMocks();
});

const open = (token: string | null = null) =>
  renderAuth(<VerifyCard token={token} words={words.verify} access={access} />);

const resend = () => screen.findByRole("button", { name: /^Resend/ });
const wait = (seconds: number) =>
  act(() => vi.advanceTimersByTimeAsync(seconds * 1000));

describe("A3 verify email", () => {
  it("A3 counts down before a resend", async () => {
    holdPending("sara.nasser@example.com", "/invitations/inv-new");
    open();
    const button = await resend();
    expect(button).toHaveAccessibleName("Resend in 1:00");
    expect(button).toHaveAttribute("aria-disabled", "true");
    await wait(61);
    expect(await resend()).toHaveAccessibleName("Resend the link");
    act(() => screen.getByRole("button", { name: /^Resend/ }).click());
    expect(
      await screen.findByText("We sent a new link to sara.nasser@example.com."),
    ).toBeVisible();
    expect(await resend()).toHaveAccessibleName("Resend in 1:00");
    expect(await resend()).toBe(button);
  });

  it("A3 confirms a link once, however often the card mounts", async () => {
    const confirm = vi.spyOn(verificationService, "confirm");
    renderAuth(
      <StrictMode>
        <VerifyCard token="verify-valid" words={words.verify} access={access} />
      </StrictMode>,
    );
    await screen.findByRole("heading", { name: "Email confirmed" });
    expect(confirm).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });

  it("A3 waits for Retry-After after a 429", async () => {
    setMockControls({ variants: { account: "resendRateLimited" } });
    holdPending("sara.nasser@example.com", null);
    open();
    await resend();
    await wait(61);
    act(() => screen.getByRole("button", { name: /^Resend/ }).click());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /^Resend/ }),
      ).toHaveAccessibleName("Resend in 5:00"),
    );
    expect(screen.getByText(words.verify.resendFailed)).toBeVisible();
  });

  it("A3 announces the resend once, and nothing each second", async () => {
    holdPending("sara.nasser@example.com", null);
    open();
    await resend();
    expect(screen.queryByText(words.verify.canResend)).toBeNull();
    await wait(30);
    expect(screen.queryByText(words.verify.canResend)).toBeNull();
    await wait(31);
    expect(screen.getAllByText(words.verify.canResend)).toHaveLength(1);
  });

  it("A3 confirms a valid link and continues to the waiting sign-in", async () => {
    holdPending("sara.nasser@example.com", "/invitations/inv-new");
    const user = open("verify-valid");
    expect(
      await screen.findByRole("heading", { name: "Email confirmed" }),
    ).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Continue to CellScribe" }),
    );
    expect(replaceDocument).toHaveBeenCalledWith("/invitations/inv-new");
  });

  it("A3 opens A1 from a confirmed link when nothing waits", async () => {
    const user = open("verify-valid");
    await screen.findByRole("heading", { name: "Email confirmed" });
    await user.click(
      screen.getByRole("button", { name: "Continue to CellScribe" }),
    );
    expect(route.push).toHaveBeenCalledWith("/sign-in");
  });

  it("A3 refuses an expired or unknown link", async () => {
    open("verify-expired");
    expect(
      await screen.findByRole("heading", { name: "This link can't be used" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Go to sign in" })).toBeVisible();
  });

  it("A3 with nothing waiting opens A1", async () => {
    setMockControls({ variants: { account: "verifyNothingWaiting" } });
    open();
    await waitFor(() => expect(route.replace).toHaveBeenCalledWith("/sign-in"));
  });

  it("A3 shows the unavailable states", async () => {
    setMockControls({ overrides: { account: "error" } });
    open("verify-valid");
    expect(await screen.findByText(words.verify.unavailable)).toBeVisible();
    expect(screen.getByText(words.verify.cause.server)).toBeVisible();
    expect(screen.queryByText(/Nothing was lost/)).toBeNull();
  });
});
// A3's unit tests: the countdown, a 429's wait, one announcement, the link results, nothing waiting and the unavailable state.
