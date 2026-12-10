import { act, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import {
  approve,
  CHANGED,
  goLive,
  pressApprove,
  rehashedInside,
  WAIT,
} from "../mocks/reply-decide-kit";
import { regulatorDesk } from "../mocks/reply-regulator";
import { bannerText, setReplyControls } from "../mocks/reply-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const { approval } = regulatorDesk;

describe("F5 decides a reply", () => {
  beforeEach(() => setReplyControls());

  it("F5 approves and sends a reply: one decision with its hash and a key, the banner focused, the actions gone", async () => {
    const { sent, call } = await pressApprove();
    await vi.waitFor(
      () =>
        expect(bannerText()).toMatch(/^Approved by you and sent at 08:40\./),
      WAIT,
    );
    expect(sent).toHaveBeenCalledTimes(1);
    expect(call(0)).toEqual({
      id: approval?.id,
      hash: approval?.content_hash,
      key: expect.stringMatching(/^[\da-f-]{36}$/),
    });
    await vi.waitFor(
      () =>
        expect(document.activeElement?.textContent).toMatch(/^Approved by you/),
      WAIT,
    );
    for (const name of ["Approve and send", "Edit", "Reject"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it.each([
    [
      "decisionAlreadyDecided",
      "Someone already decided this reply. It now shows the latest state.",
      true,
      false,
    ],
    ["decisionGone", "This reply no longer exists.", true, false],
    [
      "decisionForbidden",
      "You don't have access to approve this reply.",
      true,
      false,
    ],
    [
      "decisionRateLimited",
      "Too many requests. Try again in 30 seconds.",
      false,
      true,
    ],
    [
      "decisionTimeout",
      "Couldn't approve the reply. The request timed out.",
      false,
      true,
    ],
  ])(
    "F5 handles a failed decision: %s says so, and the reply reloads only when it must",
    async (variant, copy, reloads, inside) => {
      const { read } = await pressApprove(variant, inside);
      expect(await screen.findByText(copy, {}, WAIT)).toBeInTheDocument();
      expect(read).toHaveBeenCalledTimes(reloads ? 2 : 1);
    },
  );

  it("F5 disables Approve after a 403", async () => {
    await pressApprove("decisionForbidden");
    await vi.waitFor(
      async () =>
        expect(await approve()).toHaveAttribute("aria-disabled", "true"),
      WAIT,
    );
  });

  it("F5 shows the changed banner after a 412, and reloads the reply", async () => {
    const { read } = await pressApprove("contentChanged");
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("F5 retries a timed-out decision with the same approval, hash and key", async () => {
    const { user, call } = await pressApprove("decisionTimeout", true);
    const retry = await screen.findByRole("button", { name: "Retry" }, WAIT);
    act(() => setMockControls({ variants: {} }));
    await user.click(retry);
    await vi.waitFor(
      () => expect(bannerText()).toMatch(/^Approved by you and sent/),
      WAIT,
    );
    expect(call(1)).toEqual(call(0));
  });

  it("F5 never signs a new hash on Retry: it shows the changed banner, and the next press sends the hash then shown under a new key", async () => {
    const { user, sent, call } = await pressApprove("decisionTimeout", true);
    const retry = await screen.findByRole("button", { name: "Retry" }, WAIT);
    await goLive(rehashedInside);
    await user.click(retry);
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
    await user.click(await approve());
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(2), WAIT);
    expect(call(1).hash).toBe("sha256:0f0f");
    expect(call(1).key).not.toBe(call(0).key);
  });
});
// Unit tests of F5's decisions (F5 AC4, AC17): one bound request, each failure, and Retry never re-signing; O6 holds external ones.
