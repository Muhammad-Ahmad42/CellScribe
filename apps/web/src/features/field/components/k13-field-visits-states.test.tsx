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

const planButton = () =>
  screen.getAllByRole("button", { name: "Plan a visit" })[0] as HTMLElement;

describe("K13 · Field visits, who sees what", () => {
  it("K13 shows a field engineer their own visits", async () => {
    resetVisits({ rolePreset: "field_engineer" });
    renderVisits(WS);
    expect(
      await screen.findByRole("region", { name: "Hamza Qureshi" }, WAIT),
    ).toBeVisible();
    expect(screen.queryByRole("region", { name: "Omar Example" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Engineer" })).toBeNull();
    expect(screen.getByText(/^Your visits, by day\./)).toBeVisible();
    await waitFor(
      () => expect(planButton()).toHaveAttribute("aria-disabled", "true"),
      WAIT,
    );
  });

  it("K13 explains the disabled planning actions", async () => {
    resetVisits({ rolePreset: "viewer" });
    renderVisits(WS);
    const region = await screen.findByRole(
      "region",
      { name: "Hamza Qureshi" },
      WAIT,
    );
    const reassign = within(within(region).getByRole("table")).getAllByRole(
      "button",
      { name: /^Reassign the visit/ },
    )[0] as HTMLElement;
    expect(reassign).toHaveAttribute("aria-disabled", "true");
    expect(reassign.getAttribute("aria-describedby")).toBeTruthy();
    await waitFor(
      () => expect(planButton()).toHaveAttribute("aria-disabled", "true"),
      WAIT,
    );
    const described = planButton().getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)).toHaveTextContent(
      "Engineers plan and assign visits",
    );
  });
});

describe("K13 · Field visits, states", () => {
  it("K13 shows its states", async () => {
    resetVisits({ scenario: "error" });
    renderVisits(WS);
    expect(
      await screen.findByText("Couldn't load the visits", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    cleanup();
    resetVisits({ scenario: "empty" });
    renderVisits(WS);
    expect(
      await screen.findByText("No field visits yet", {}, WAIT),
    ).toBeVisible();
    cleanup();
    resetVisits({ scenario: "no_permission" });
    renderVisits(WS);
    expect(
      await screen.findByRole(
        "heading",
        { name: /can't open this page|Access denied/i },
        WAIT,
      ),
    ).toBeVisible();
  });

  it("K13 pages the visits with Show more", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsLong"));
    renderVisits(WS);
    const more = await screen.findByRole("button", { name: "Show more" }, WAIT);
    const region = screen.getByRole("region", { name: "Hamza Qureshi" });
    const before = within(within(region).getByRole("table")).getAllByRole(
      "row",
    ).length;
    await user.click(more);
    await waitFor(
      () =>
        expect(
          within(
            within(
              screen.getByRole("region", { name: "Hamza Qureshi" }),
            ).getByRole("table"),
          ).getAllByRole("row").length,
        ).toBeGreaterThan(before),
      WAIT,
    );
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("K13 explains how field visits work", async () => {
    renderVisits(WS);
    expect(
      await screen.findByRole("region", { name: "Hamza Qureshi" }, WAIT),
    ).toBeVisible();
    expect(screen.getByText("How field visits work")).toBeVisible();
    expect(screen.getByText("Phones keep 7 days of sessions")).toBeVisible();
  });
});
// Unit tests of K13's access and states (K13 §13, criteria 9 to 11): a field engineer, disabled actions, states and paging.
