import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { FrameError } from "./frame-error";
import { renderInSession, testFrameWords } from "./frame-test-kit";

const words = testFrameWords();

afterEach(() => vi.useRealTimers());

describe("C1 frame error, rate limited (C1 §8, 06 §6.2)", () => {
  it("C1 keeps Retry disabled until the 429's wait has passed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fake = fakeSession(meFixtures.managerV1);
    fake.service.getMe.mockRejectedValue(problemFixtures.rateLimited);
    renderInSession(<FrameError words={words} />, { service: fake.service });
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds."),
    ).toBeVisible();
    const retry = screen.getByRole("button", { name: "Retry" });
    expect(retry).toBeDisabled();
    act(() => vi.advanceTimersByTime(29_000));
    expect(retry).toBeDisabled();
    act(() => vi.advanceTimersByTime(1_000));
    expect(retry).toBeEnabled();
  });

  it("C1 offers Retry at once for any other failure", async () => {
    const fake = fakeSession(meFixtures.managerV1);
    fake.service.getMe.mockRejectedValue(problemFixtures.unavailable);
    renderInSession(<FrameError words={words} />, { service: fake.service });
    expect(
      await screen.findByText("Couldn't load your workspaces"),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });
});
// Tests the frame's error form after a 429: Retry waits for retryAfter with the card's words, and any other failure retries at once.
