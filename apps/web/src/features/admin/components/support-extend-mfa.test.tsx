import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderHealth,
  setHealthControls,
} from "../mocks/service-health-test-kit";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/service-health",
  useParams: () => ({}),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

describe("J21 · Support access, the fresh check on extend", () => {
  beforeEach(() => {
    push.mockReset();
    setHealthControls("supportExtendMfaRequired");
  });

  it("J21 asks for a fresh check before extending and keeps the choice", async () => {
    renderHealth();
    const frame = await screen.findByRole(
      "region",
      { name: "Support access" },
      WAIT,
    );
    const user = userEvent.setup();
    await user.click(
      await within(frame).findByRole(
        "button",
        { name: "Extend access for Daniel Reyes" },
        WAIT,
      ),
    );
    const week = within(frame).getByRole("button", { name: "7 days from now" });
    await user.click(week);
    await user.click(
      within(frame).getByRole("button", { name: "Extend access" }),
    );
    expect(
      await within(frame).findByText(
        "Extending support access needs a two-step check from the last 5 minutes.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(week).toHaveAttribute("aria-pressed", "true");
    await user.click(
      within(frame).getByRole("button", { name: "Verify again" }),
    );
    expect(push).toHaveBeenCalledWith(
      expect.stringContaining(
        "returnTo=%2Fw%2Fnorth%2Fsettings%2Fservice-health",
      ),
    );
  });
});
// Unit test of J21's extend (S3): an mfa-required answer shows "Confirm it's you first." and "Verify again" goes to sign-in and back.
