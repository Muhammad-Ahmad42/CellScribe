import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LIMIT_MS } from "@/config/session";
import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { replaceDocument } from "@/lib/navigation/full-load";
import { SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { ToastProvider } from "@/lib/toasts";

import { messagesOf } from "./message-test-kit";
import { renderOverlay } from "./overlay-test-kit";
import { SessionEndingHost } from "./session-ending-dialog";
import { sessionEndingWords } from "./session-ending-words";

const route = vi.hoisted(() => ({
  pathname: "/w/abc/approvals",
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useRouter: () => ({ push: vi.fn(), replace: route.replace }),
}));

vi.mock(import("@/lib/navigation/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  replaceDocument: vi.fn(),
}));

const words = sessionEndingWords(messagesOf("shell"), messagesOf("states"));

function renderEnding(secondsLeft = 120, { atLimit = false } = {}) {
  const fake = fakeSession(meFixtures.twoWorkspaces);
  const now = Date.now();
  const ends = now + secondsLeft * 1000;
  renderOverlay(
    <SessionProvider
      service={fake.service}
      initial={{
        status: "ready",
        me: meFixtures.twoWorkspaces,
        expiresAt: ends,
        limitAt: atLimit ? ends : now + LIMIT_MS,
        now,
      }}
    >
      <ToastProvider>
        <SessionEndingHost words={words} />
      </ToastProvider>
    </SessionProvider>,
  );
  return fake;
}

beforeEach(() => {
  route.pathname = "/w/abc/approvals";
  route.replace.mockClear();
  vi.mocked(replaceDocument).mockClear();
});
afterEach(() => vi.useRealTimers());

describe("O14 · session ending", () => {
  it("O14 opens two minutes before the session ends", async () => {
    renderEnding();
    const dialog = await screen.findByRole("alertdialog", {
      name: "Your session ends in 2:00",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Unsaved edits are kept.");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Stay signed in" }),
      ).toHaveFocus(),
    );
  });

  it("O14 keeps the person signed in, and Escape does the same", async () => {
    const user = userEvent.setup();
    const fake = renderEnding();
    await user.click(
      await screen.findByRole("button", { name: "Stay signed in" }),
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(fake.service.markActive).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "You're still signed in.",
    );
  });

  it("O14 stays signed in on Escape", async () => {
    const user = userEvent.setup();
    const fake = renderEnding();
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(fake.service.markActive).toHaveBeenCalledTimes(1);
  });

  it("O14 reports a failed renewal and keeps counting", async () => {
    const user = userEvent.setup();
    const fake = renderEnding();
    fake.service.markActive.mockRejectedValue(problemFixtures.timeout);
    await user.click(
      await screen.findByRole("button", { name: "Stay signed in" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't keep you signed in. The request timed out. Try again.",
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("O14 leads to A6 when the renewal finds the session lost", async () => {
    const user = userEvent.setup();
    const fake = renderEnding();
    fake.service.markActive.mockRejectedValue(
      appError("session", { status: 401 }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Stay signed in" }),
    );
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith(
        "/session-expired?returnTo=%2Fw%2Fabc%2Fapprovals",
      ),
    );
  });

  it("O14 announces the time left sparingly", async () => {
    renderEnding(60);
    await screen.findByRole("alertdialog");
    expect(screen.getByText("1 minute left.")).toHaveClass("sr-only");
  });

  it("O14 counts down from the session's end and ends at 0:00", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderEnding(3);
    expect(
      await screen.findByRole("alertdialog", {
        name: "Your session ends in 0:03",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("30 seconds left.")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(
      screen.getByRole("alertdialog", { name: "Your session ends in 0:02" }),
    ).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(route.replace).toHaveBeenCalledWith(
      "/session-expired?returnTo=%2Fw%2Fabc%2Fapprovals",
    );
  });

  it("O14 shows the session's time limit", async () => {
    const user = userEvent.setup();
    const fake = renderEnding(120, { atLimit: true });
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveAccessibleDescription(
      "This session has reached its 12-hour limit. Sign in again when it ends; unsaved edits are kept.",
    );
    await user.click(screen.getByRole("button", { name: "Keep working" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(fake.service.markActive).not.toHaveBeenCalled();
  });

  it("O14 signs out and leads to A1", async () => {
    const user = userEvent.setup();
    const fake = renderEnding();
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(fake.service.signOut).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/sign-in"),
    );
    expect(route.replace).not.toHaveBeenCalled();
  });

  it("O14 stays out of the sign-in pages", async () => {
    route.pathname = "/sign-in";
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderEnding(1);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(route.replace).not.toHaveBeenCalled();
  });

  it("O14 keeps the page's query in returnTo, never its hash", async () => {
    window.history.pushState(
      null,
      "",
      "/w/abc/approvals?tab=mine&page=2#row-3",
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderEnding(1);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(route.replace).toHaveBeenCalledWith(
      "/session-expired?returnTo=%2Fw%2Fabc%2Fapprovals%3Ftab%3Dmine%26page%3D2",
    );
    window.history.pushState(null, "", "/");
  });
});
// Tests O14: opening at 2:00, renewing by button or Escape, failed and lost renewals, spoken marks, the count, the limit, sign-out.
