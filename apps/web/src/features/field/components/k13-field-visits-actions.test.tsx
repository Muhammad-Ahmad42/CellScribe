import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  holdReferenceMorning,
  renderVisits,
  resetVisits,
  WS,
  withVariant,
} from "../mocks/visits-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };

beforeEach(() => {
  resetVisits();
  holdReferenceMorning();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  resetVisits();
});

async function table(name: string) {
  const region = await screen.findByRole("region", { name }, WAIT);
  return within(within(region).getByRole("table"));
}

async function assignTo(
  user: ReturnType<typeof userEvent.setup>,
  who: string,
  name: string,
) {
  const owner = await table(who);
  await waitFor(
    () =>
      expect(owner.getByRole("button", { name })).not.toHaveAttribute(
        "aria-disabled",
      ),
    WAIT,
  );
  await user.click(owner.getByRole("button", { name }));
}

describe("K13 · Field visits, assigning", () => {
  it("K13 assigns and reassigns a visit", async () => {
    const user = userEvent.setup();
    renderVisits(WS);
    await assignTo(user, "Not assigned", "Assign the visit to Site 0415");
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Omar Example" }),
    );
    expect(
      await screen.findByText("Assigned to Omar Example · Site 0415", {}, WAIT),
    ).toBeInTheDocument();
    const omar = await table("Omar Example");
    expect(omar.getByText("Site 0415")).toBeInTheDocument();
    await assignTo(user, "Hamza Qureshi", "Reassign the visit to Site 0412");
    expect(
      await screen.findByRole("menuitemradio", {
        name: "Hamza Qureshi",
        checked: true,
      }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("menuitemradio", { name: "Sara Example" }),
    );
    expect(
      await screen.findByText("Assigned to Sara Example · Site 0412", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("K13 says when a visit has sessions now (409)", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsAssignHasSessions"));
    renderVisits(WS);
    await assignTo(user, "Hamza Qureshi", "Reassign the visit to Site 0412");
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Sara Example" }),
    );
    expect(
      await screen.findByText(
        "This visit has sessions now, so it stays with Hamza Qureshi.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("K13 says when a visit changed (412)", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsAssignChanged"));
    renderVisits(WS);
    await assignTo(user, "Hamza Qureshi", "Reassign the visit to Site 0412");
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Sara Example" }),
    );
    expect(
      await screen.findByText(
        "This visit changed since you opened the page. It now shows the latest.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("K13 shows a failed assignment with a retry", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsAssignFails"));
    renderVisits(WS);
    await assignTo(user, "Not assigned", "Assign the visit to Site 0415");
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Omar Example" }),
    );
    expect(
      await screen.findByText("Couldn't assign the visit", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
// Unit tests of K13's assign (K13 §13, criterion 7): moving a visit between engineers, and the 409, 412 and failure copy.
