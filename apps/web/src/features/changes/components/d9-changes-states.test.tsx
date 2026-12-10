import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  openChanges,
  rowOf,
  WAIT,
} from "../mocks/changes-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const controls = (changes: Partial<MockControls>) =>
  setMockControls({ ...DEFAULT_CONTROLS, ...changes });

describe("D9 · Changes · states", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D9 shows its empty state", async () => {
    controls({ scenario: "empty", rolePreset: "engineer" });
    openChanges();
    expect(
      await screen.findByText("No changes registered yet", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Register a change" }),
    ).toHaveLength(2);
  });

  it("D9 hides the empty state's button without changes.register", async () => {
    controls({ scenario: "empty" });
    openChanges();
    await screen.findByText("No changes registered yet", {}, WAIT);
    expect(
      screen.getAllByRole("button", { name: "Register a change" }),
    ).toHaveLength(1);
  });

  it("D9 shows its filtered empty state", async () => {
    controls({ variants: { changes: "changesNoneMatch" } });
    openChanges({ search: "?verdict=not_enough_data" });
    expect(
      await screen.findByText("No changes with this verdict", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Show all changes" }),
    ).toBeVisible();
    expect(
      screen.getByRole("combobox", { name: "Verdict" }),
    ).toHaveTextContent("Not enough data · 0");
  });

  it("D9 shows its error state and keeps the side card", async () => {
    controls({ scenario: "error" });
    openChanges();
    expect(
      await screen.findByText("Couldn't load the changes", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    expect(
      screen.getByRole("complementary", { name: "How a change is judged" }),
    ).toBeVisible();
  });

  it("D9 shows the rate-limited line", async () => {
    controls({ scenario: "error", variants: { changes: "rateLimited" } });
    openChanges();
    expect(
      await screen.findByText(
        /Too many requests\. Try again in 30 seconds\./,
        {},
        WAIT,
      ),
    ).toBeVisible();
  });

  it("D9 shows access denied in place", async () => {
    controls({ scenario: "no_permission" });
    openChanges();
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });

  it("D9 adds the next page with Show more", async () => {
    const { user } = openChanges();
    await rowOf("X2 link repaired on ring R-12");
    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(
      await screen.findByText("Showing 60 of 60 changes", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText("10 more changes loaded")).toBeInTheDocument();
  });

  it("D9 offers Retry when Show more fails", async () => {
    controls({ variants: { changes: "changesMoreFails" } });
    const { user } = openChanges();
    await rowOf("X2 link repaired on ring R-12");
    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(
      await screen.findByText("Couldn't load more changes.", {}, WAIT),
    ).toBeVisible();
  });
});
// Unit tests of D9's states (D9 §8, §13): empty, filtered empty, error, rate limited, access denied, Show more and its failure.
