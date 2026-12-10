import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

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

const revokeName = "Revoke Hamza Qureshi's Pixel 8";

describe("J16 · Devices, states and writes", () => {
  withDevicesControls();

  it("J16 shows its states", async () => {
    setMockControls({ scenario: "empty" });
    openDevices();
    expect(await screen.findByText("No devices yet", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(/Issue a code and give it to a field engineer/),
    ).toBeVisible();
  });

  it("J16 shows its error state with Retry", async () => {
    setMockControls({ scenario: "error" });
    openDevices();
    expect(
      await screen.findByText("Couldn't load the devices", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("J16 shows access denied in place", async () => {
    setMockControls({ scenario: "no_permission" });
    openDevices();
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });

  it("J16 says so when issuing a code fails", async () => {
    setMockControls({ variants: { field: "devicesIssueFails" } });
    openDevices();
    await devicesTable();
    await issueFor("Hamza Qureshi");
    expect(
      await screen.findByText("Couldn't issue a code", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("One-time code")).toBeNull();
  });

  it("J16 revokes a device only after the owner's name is typed", async () => {
    openDevices();
    await devicesTable();
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: revokeName })[0]!);
    const confirm = await screen.findByRole("button", {
      name: "Revoke device",
    });
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    await user.click(confirm);
    expect(screen.getAllByText("Pixel 8").length).toBeGreaterThan(0);
    await user.type(
      screen.getByLabelText("Type Hamza Qureshi to confirm"),
      "Hamza Qureshi",
    );
    await user.click(screen.getByRole("button", { name: "Revoke device" }));
    expect(
      await screen.findByText(
        "Device revoked · Hamza Qureshi's Pixel 8",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    await vi.waitFor(
      () =>
        expect(
          screen.queryAllByRole("button", { name: revokeName }),
        ).toHaveLength(0),
      WAIT,
    );
  });

  it("J16 keeps the device when the confirmation is cancelled", async () => {
    openDevices();
    await devicesTable();
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: revokeName })[0]!);
    await user.click(
      await screen.findByRole("button", { name: "Keep the device" }),
    );
    await vi.waitFor(
      () => expect(screen.queryByRole("alertdialog")).toBeNull(),
      WAIT,
    );
    expect(
      screen.getAllByRole("button", { name: revokeName }).length,
    ).toBeGreaterThan(0);
  });
});
// J16's tests: empty, error and no-permission states, a failed code, and revoking only after the owner's name is typed.
