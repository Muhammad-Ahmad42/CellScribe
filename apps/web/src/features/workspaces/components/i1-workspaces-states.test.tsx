import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdControls,
  renderWorkspaces,
  rowOf,
  WAIT,
} from "../mocks/organisation-workspaces-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

describe("I1 · Workspaces states", () => {
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("I1 shows its states: empty", async () => {
    holdControls({ overrides: { workspaces: "empty" } });
    renderWorkspaces();
    expect(
      await screen.findByText("No workspaces yet", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("Create the first workspace for Sample Telecom."),
    ).toBeInTheDocument();
  });

  it("I1 shows its states: error", async () => {
    holdControls({ overrides: { workspaces: "error" } });
    renderWorkspaces();
    expect(
      await screen.findByText("Couldn't load the workspaces", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("I1 shows its states: rate limited", async () => {
    holdControls({
      overrides: { workspaces: "error" },
      variants: { workspaces: "rateLimited" },
    });
    renderWorkspaces();
    expect(
      await screen.findByText(
        /Too many requests. Try again in 30 seconds./,
        {},
        WAIT,
      ),
    ).toBeVisible();
  });

  it("I1 shows its states: slow", async () => {
    holdControls({ overrides: { workspaces: "slow" } });
    const { container } = renderWorkspaces();
    expect(
      container.querySelector("[data-workspaces-skeleton]"),
    ).not.toBeNull();
    expect(await rowOf("North region")).toBeInTheDocument();
  });

  it("I1 shows its states: no permission", async () => {
    holdControls({ overrides: { workspaces: "no_permission" } });
    renderWorkspaces();
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });

  it("I1 shows its states: stale", async () => {
    holdControls({ overrides: { workspaces: "stale" } });
    renderWorkspaces();
    expect(await rowOf("North region")).toHaveTextContent("Last data 15 Nov");
  });

  it("I1 loads the next 50 with Show more", async () => {
    holdControls({ variants: { workspaces: "workspacesLong" } });
    renderWorkspaces();
    const user = userEvent.setup();
    await rowOf("North region 01");
    expect(screen.queryByText("Central region 53")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(await rowOf("Coast region 54")).toBeInTheDocument();
    expect(
      await screen.findByText("10 more workspaces loaded"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });
});
// Unit tests of I1's states (I1 §8, criterion 10): empty, error, rate limited, slow, no permission, stale, and "Show more".
