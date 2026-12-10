import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import {
  renderJ2,
  switchOf,
  withControls,
} from "../mocks/notification-preferences-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

async function saveWith(variant: string) {
  setMockControls({ variants: { account: variant } });
  renderJ2();
  const user = userEvent.setup();
  await user.click(await switchOf("Alerts"));
  await user.click(await screen.findByRole("button", { name: "Save changes" }));
}

describe("J2 reaches every state", () => {
  withControls();

  it("J2 shows skeleton rows while loading", async () => {
    setMockControls({ scenario: "slow" });
    renderJ2();
    const card = await screen.findByRole("region", { name: "Email" });
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(within(card).queryByRole("switch")).toBeNull();
  });

  it("J2 shows the error in the card with Retry", async () => {
    setMockControls({
      overrides: { account: "error" },
      variants: { account: "timeout" },
    });
    renderJ2();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load your notification settings");
    expect(alert).toHaveTextContent("Nothing was lost.");
    expect(within(alert).getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("J2 shows the empty state", async () => {
    setMockControls({ scenario: "empty" });
    renderJ2();
    expect(
      await screen.findByText("Nothing to choose yet"),
    ).toBeInTheDocument();
  });

  it("J2 shows Access denied in place when the read answers 403", async () => {
    setMockControls({ overrides: { account: "no_permission" } });
    renderJ2();
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeInTheDocument();
  });

  it("J2 shows the time-out banner on a save that times out", async () => {
    await saveWith("preferencesSaveTimeout");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request timed out. Try again; nothing will be saved twice.",
    );
  });

  it("J2 turns the Switches read-only when the save answers 403", async () => {
    await saveWith("preferencesSaveForbidden");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You can't change these settings.",
    );
    expect(await switchOf("Alerts")).toHaveAttribute("aria-disabled", "true");
  });

  it("J2 shows an alert toast when the save is rate limited", async () => {
    await saveWith("preferencesSaveRateLimited");
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds."),
    ).toBeInTheDocument();
  });
});
// Tests that each J2 state of §8 is reached through the scenario switcher: loading, error, empty, no permission and failed saves.
