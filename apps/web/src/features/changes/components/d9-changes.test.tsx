import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { X2_REPAIR_ID } from "../mocks/changes-named.fixtures";
import {
  changeRows,
  holdReferenceMorning,
  openChanges,
  registerButton,
  rowOf,
  WAIT,
  WS,
} from "../mocks/changes-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

describe("D9 · Changes", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D9 lists registered changes", async () => {
    openChanges();
    const table = await screen.findByRole(
      "table",
      { name: "Registered changes" },
      WAIT,
    );
    const heads = within(table).getAllByRole("columnheader");
    expect(heads.map((head) => head.textContent)).toEqual([
      "Change",
      "Cells",
      "Done",
      "Window",
      "Verdict",
    ]);
    expect(heads[2]).toHaveAttribute("aria-sort", "descending");
    expect(screen.getByText(/Times in Asia\/Riyadh\./)).toBeInTheDocument();
    const x2 = await rowOf("X2 link repaired on ring R-12");
    expect(x2).toHaveTextContent("23 cells");
    expect(x2).toHaveTextContent("18 Nov 2026 · 07:00");
    expect(x2).toHaveTextContent("3 days");
    expect(x2).toHaveTextContent("to 21 Nov · 07:00");
    const rows = await changeRows();
    expect(rows).toHaveLength(50);
    expect(screen.getByText("Showing 50 of 60 changes")).toBeVisible();
  });

  it("D9 shows a pill for every verdict state", async () => {
    openChanges();
    const passed = await rowOf("X2 link repaired on ring R-12");
    expect(within(passed).getByText("Passed")).toBeVisible();
    expect(within(passed).getByText("Accepted")).toBeVisible();
    const failed = await rowOf("Tilt +2° on NR_0291_3");
    expect(within(failed).getByText("Failed")).toBeVisible();
    expect(within(failed).getByText("Not accepted yet")).toBeVisible();
    const few = await rowOf("Handover offset on NR_0614_3");
    expect(within(few).getByText("Not enough data")).toBeVisible();
    const waiting = await rowOf("Antenna swap on NR_0533_1");
    expect(within(waiting).getByText("Waiting for the window")).toBeVisible();
    expect(within(waiting).getByText("Judged 22 Nov · 09:00")).toBeVisible();
    const rows = await changeRows();
    const text = rows.map((row) => row.textContent ?? "").join("\n");
    expect(text).toContain("Checking");
    expect(text).toContain("Planned for 25 Nov 2026 · 10:00");
  });

  it("D9 filters changes by verdict through the address", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openChanges({ onUrlUpdate });
    const verdict = await screen.findByRole(
      "combobox",
      { name: "Verdict" },
      WAIT,
    );
    expect(verdict).toHaveTextContent("All · 60");
    await user.click(verdict);
    await user.click(
      await screen.findByRole("option", { name: "Passed · 21" }),
    );
    const last = onUrlUpdate.mock.lastCall?.[0] as { queryString: string };
    expect(last.queryString).toBe("?verdict=pass");
    await screen.findByText("Showing 21 of 21 changes", {}, WAIT);
  });

  it("D9 opens the same list from the address", async () => {
    openChanges({ search: "?verdict=fail" });
    await screen.findByText("Showing 17 of 17 changes", {}, WAIT);
    expect(screen.getByRole("combobox", { name: "Verdict" })).toHaveTextContent(
      "Failed · 17",
    );
    const rows = await changeRows();
    expect(rows.every((row) => row.textContent?.includes("Failed"))).toBe(true);
  });

  it("D9 explains the disabled register button", async () => {
    openChanges();
    await rowOf("X2 link repaired on ring R-12");
    const button = await registerButton();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription("Engineers register changes");
  });

  it("D9 links a change to its email", async () => {
    openChanges();
    const x2 = await rowOf("X2 link repaired on ring R-12");
    expect(x2).toHaveTextContent("CR-2291 · from the change email");
    const link = within(x2).getByRole("link", { name: "change email" });
    expect(link).toHaveAttribute(
      "href",
      `/w/${WS}/email-agent/emails/019a8e05-3c4d-7e5f-8a6b-7c8d9e0f1a01`,
    );
    const summary = within(x2).getByRole("link", {
      name: "X2 link repaired on ring R-12",
    });
    expect(summary).toHaveAttribute("href", `/w/${WS}/changes/${X2_REPAIR_ID}`);
    const tilt = await rowOf("Tilt +2° on NR_0291_3");
    expect(tilt).toHaveTextContent("CR-2304 · by Muhammad Aziz");
  });
});
// Unit tests of D9's list (D9 §13): columns and zone, every verdict pill, chips in the address, the withheld button, the email link.
