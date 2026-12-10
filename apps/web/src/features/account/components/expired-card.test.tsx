import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionData } from "@/lib/session";
import { setMockControls } from "@/lib/mock/controls";
import { sessionFixtures } from "@/lib/session/mocks/session.fixtures";

import {
  access,
  renderAuth,
  resetAccountMocks,
  words,
} from "../mocks/auth-test-kit";
import { ExpiredCard } from "./expired-card";

const route = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => route }));

beforeEach(() => {
  resetAccountMocks();
  route.push.mockClear();
  route.replace.mockClear();
});
afterEach(resetAccountMocks);

const RETURN = "/w/ws_019a8c3e/approvals";
const limitWords = {
  ...words.expired,
  limit: words.expired.limit.replace("{hours}", "12"),
};

const open = (
  session: Partial<SessionData>,
  returnTo: string | null = RETURN,
) =>
  renderAuth(
    <ExpiredCard
      words={limitWords}
      access={access}
      returnTo={returnTo}
      pageTitle={returnTo ? "Approvals" : null}
    />,
    session,
  );

describe("A6 session expired", () => {
  it("A6 shows the idle reason after O14 runs out", async () => {
    open(sessionFixtures.expiredIdle);
    expect(await screen.findByText(words.expired.idle)).toBeVisible();
  });

  it("A6 shows the lost reason when the check fails", async () => {
    open(sessionFixtures.expiredLost);
    expect(await screen.findByText(words.expired.lost)).toBeVisible();
  });

  it("A6 shows the limit reason after 12 hours", async () => {
    open(sessionFixtures.expiredLimit);
    expect(
      await screen.findByText(/Your session reached its 12-hour limit/),
    ).toBeVisible();
  });

  it("A6 shows the page you were on and returns to it", async () => {
    const user = open(sessionFixtures.expiredIdle);
    expect(await screen.findByText("Approvals")).toBeVisible();
    expect(screen.getByText(RETURN)).toBeVisible();
    expect(screen.getByText(words.expired.help)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Sign in again" }));
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith(
        `/sign-in?returnTo=${encodeURIComponent(RETURN)}`,
      ),
    );
  });

  it("A6 leaves the page row out without a returnTo", async () => {
    open(sessionFixtures.expiredIdle, null);
    await screen.findByText(words.expired.idle);
    expect(screen.queryByText(words.expired.pageLabel)).toBeNull();
    expect(screen.queryByText(words.expired.help)).toBeNull();
  });

  it("A6 tells the person what happens to unsaved work", async () => {
    open(sessionFixtures.expiredIdle);
    const note = await screen.findByText(/Text you typed and had not saved/);
    expect(note.textContent).not.toMatch(/\d+ (minutes|hours|seconds)/);
  });

  it("A6 moves focus to the heading", async () => {
    open(sessionFixtures.expiredIdle);
    const heading = await screen.findByRole("heading", {
      name: "You were signed out",
    });
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it("A6 shows an error when sign-in cannot start", async () => {
    setMockControls({ overrides: { account: "error" } });
    const user = open(sessionFixtures.expiredIdle);
    await user.click(
      await screen.findByRole("button", { name: "Sign in again" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't start sign-in",
    );
    expect(route.push).not.toHaveBeenCalled();
  });

  it("A6 sends a signed-in person on to the page", async () => {
    open(sessionFixtures.ready);
    await waitFor(() => expect(route.replace).toHaveBeenCalledWith(RETURN));
  });
});
// A6's unit tests: each reason, the page row and its returnTo, the draft note, focus, a failed start and a valid session sent on.
