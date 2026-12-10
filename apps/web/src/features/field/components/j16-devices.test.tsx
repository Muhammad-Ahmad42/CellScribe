import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { setMockControls } from "@/lib/mock/controls";

import {
  devicesTable,
  issueFor,
  openDevices,
  WAIT,
  withDevicesControls,
} from "../mocks/devices-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const CODE = "K7Q2-M9XD";

describe("J16 · Devices", () => {
  withDevicesControls();

  it("J16 is not found with the flag off", () => {
    expect(navEntry("settings.devices").flag).toBe("field");
  });

  it("J16 lists the devices", async () => {
    openDevices();
    const table = await devicesTable();
    expect(table.getByText("Pixel 8")).toBeVisible();
    expect(table.getAllByText("Android 14 · 1.2.0").length).toBeGreaterThan(0);
    expect(table.getByText("Hamza Qureshi")).toBeVisible();
    expect(table.getByText("Today 05:48")).toBeVisible();
    expect(table.getByText("16 Nov 2026 · 21:10")).toBeVisible();
    expect(table.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getByText(/Times in Asia\/Riyadh/)).toBeVisible();
  });

  it("J16 flags silent devices", async () => {
    setMockControls({ scenario: "partial" });
    openDevices();
    const table = await devicesTable();
    expect(table.getAllByText("Silent for 5 days").length).toBeGreaterThan(0);
    expect(table.getAllByText("Silent for 3 days").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        "2 devices haven't reached CellScribe for 3 days or more.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Data on them may be missing.")).toBeVisible();
  });

  it("J16 tells never seen from silent", async () => {
    openDevices();
    const table = await devicesTable();
    const row = table.getByText("Galaxy A54").closest("tr") as HTMLElement;
    expect(within(row).getByText(/Not seen yet/)).toBeInTheDocument();
    expect(within(row).queryByText(/Silent for/)).toBeNull();
    expect(
      row.querySelector(
        '[title="This phone hasn\'t reached CellScribe since it enrolled."]',
      ),
    ).not.toBeNull();
  });

  it("J16 shows a new code once", async () => {
    openDevices();
    await devicesTable();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Issue a code" }));
    await user.click(screen.getByRole("button", { name: "Issue code" }));
    expect(await screen.findByText("Choose a person.")).toBeVisible();
    await user.click(screen.getByRole("combobox", { name: "Owner" }));
    await user.click(await screen.findByRole("option", { name: "Sana Iqbal" }));
    await user.click(screen.getByRole("button", { name: "Issue code" }));
    const field = await screen.findByLabelText("One-time code", {}, WAIT);
    expect(field).toHaveValue(CODE);
    expect(
      screen.getByText("It works once and won't be shown again."),
    ).toBeInTheDocument();
    expect(screen.getByText("Code issued · Sana Iqbal")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I've shared it" }));
    await waitFor(() =>
      expect(screen.queryByLabelText("One-time code")).toBeNull(),
    );
    expect(screen.queryByDisplayValue(CODE)).toBeNull();
    expect(document.body.textContent).not.toContain(CODE);
  });

  it("J16 clears the code when its dialog is closed another way", async () => {
    openDevices();
    await devicesTable();
    const user = await issueFor("Omar Farooq");
    await screen.findByLabelText("One-time code", {}, WAIT);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByDisplayValue(CODE)).toBeNull());
    expect(document.body.textContent).not.toContain(CODE);
  });

  it("J16 explains the disabled actions", async () => {
    setMockControls({ rolePreset: "manager" });
    openDevices();
    await devicesTable();
    const issue = screen.getByRole("button", { name: "Issue a code" });
    expect(issue).toHaveAttribute("aria-disabled", "true");
    expect(issue).toHaveAccessibleDescription(
      "Issuing a code needs the Workspace admin role.",
    );
    const revoke = screen.getAllByRole("button", {
      name: "Revoke Hamza Qureshi's Pixel 8",
    })[0];
    expect(revoke).toHaveAttribute("aria-disabled", "true");
    expect(revoke).toHaveAccessibleDescription(
      "Revoking a device needs the Workspace admin role.",
    );
    revoke?.focus();
    expect(revoke).toHaveFocus();
  });
});
// J16's tests: the list, silent and never-seen devices, the one-time code that leaves the page, and the disabled actions.
