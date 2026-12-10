import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import {
  renderRoles,
  setRolesControls,
  testRolesAccess,
  testRolesWords,
} from "../mocks/roles-test-kit";
import { RolesPage } from "./roles-page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/roles",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const page = <RolesPage words={testRolesWords} access={testRolesAccess} />;

describe("J4 · Roles and permissions states", () => {
  beforeEach(() => setRolesControls());

  it("J4 shows its states: loading", () => {
    setRolesControls({ scenario: "slow" });
    renderRoles(page);
    expect(
      screen.getByRole("heading", { name: "Roles and permissions" }),
    ).toBeVisible();
    expect(
      screen.getByRole("region", { name: "The eight roles" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading the roles")).toBeInTheDocument();
  });

  it("J4 shows its states: error with Retry", async () => {
    setRolesControls({ scenario: "error" });
    renderRoles(page);
    expect(
      await screen.findByText("Couldn't load the roles", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("The server ran into a problem. Nothing was lost."),
    ).toBeVisible();
    setMockControls({ scenario: "default" });
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("table", { name: "What each role can do" }, WAIT),
    ).toBeVisible();
  });

  it("J4 shows its states: rate limited", async () => {
    setRolesControls({ scenario: "error", variants: { admin: "rateLimited" } });
    renderRoles(page);
    expect(
      await screen.findByText("Couldn't load the roles", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText(/Too many requests\. Try again in 30 seconds\./),
    ).toBeVisible();
  });

  it("J4 shows its states: Access denied in place on 403", async () => {
    setRolesControls({ scenario: "no_permission" });
    renderRoles(page);
    expect(
      await screen.findByRole(
        "heading",
        { name: "You can't open this page" },
        WAIT,
      ),
    ).toBeVisible();
  });

  it("J4 opens read only for a person with no organisation capability", async () => {
    renderRoles(page, meFixtures.twoWorkspaces);
    expect(
      await screen.findByRole("table", { name: "What each role can do" }, WAIT),
    ).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
// Unit tests of J4's states (J4 §8, AC 7): loading, error and Retry, rate limited, A8 on 403, and the read-only view for any member.
