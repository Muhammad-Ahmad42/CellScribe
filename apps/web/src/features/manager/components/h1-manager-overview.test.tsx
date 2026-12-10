import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { accessFor, routeAccess } from "@/lib/navigation";
import { buildMe } from "@/lib/session/mocks/build-me";

import { openOverview, WAIT, WS } from "../mocks/manager-overview-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/manager",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const card = (name: RegExp | string) =>
  screen.findByRole("article", { name }, WAIT);

describe("H1 · Manager overview", () => {
  it("H1 is absent when manager pages are off", () => {
    const off = buildMe({ preset: "manager", workspaceId: WS, release: "mvp" });
    const on = buildMe({ preset: "manager", workspaceId: WS, release: "v1" });
    const entry = navEntry("manager.overview");
    expect(routeAccess(entry, accessFor(off, { workspaceId: WS }))).toBe(
      "missing",
    );
    expect(routeAccess(entry, accessFor(on, { workspaceId: WS }))).toBe(
      "allowed",
    );
  });

  it("H1 shows health figures with units and dashes", async () => {
    openOverview();
    const availability = await card(/Availability/);
    expect(availability).toHaveTextContent("99.2%");
    expect(availability).toHaveTextContent("Target 99.0%");
    expect(await card(/Critical issues/)).toHaveTextContent("4of 31 issues");
    expect(await card(/Major issues/)).toHaveTextContent("11of 31 issues");
    expect(await card(/Users affected/)).toHaveTextContent("1,760");
    expect(await card(/Attempts affected/)).toHaveTextContent("4,812");
    expect(
      screen.getByText(
        "Wednesday 18 Nov 2026 · North region · data for 17 Nov",
      ),
    ).toBeInTheDocument();
  });

  it("H1 shows a dash with its reason for a missing count", async () => {
    openOverview({ variant: "overviewNoCounters" });
    const users = await card(/Users affected/);
    expect(users).toHaveTextContent("No counters in the source");
    expect(users).not.toHaveTextContent("0");
  });

  it("H1 offers a table view of the trends", async () => {
    openOverview();
    await card(/Availability/);
    await userEvent.click(screen.getByRole("button", { name: "Table" }));
    const table = await screen.findByRole("table", {
      name: "Workspace health, 4 Nov to 17 Nov",
    });
    expect(within(table).getAllByRole("row")).toHaveLength(15);
    const last = within(table).getAllByRole("row").at(-1);
    expect(last).toHaveTextContent("17 Nov99.2%411");
    expect(last).toHaveTextContent("1,7604,812");
  });

  it("H1 is view only for a viewer", async () => {
    openOverview({ preset: "viewer" });
    expect(await card(/Availability/)).toHaveTextContent("99.2%");
    expect(screen.getByText("View only.")).toBeInTheDocument();
    expect(
      screen.getByText("Ask an admin for the manager role to approve."),
    ).toBeInTheDocument();
  });

  it("H1 keeps the page working when one card fails", async () => {
    openOverview({ variant: "overviewImpactFails" });
    expect(await card(/Availability/)).toHaveTextContent("99.2%");
    const failed = await screen.findAllByText(
      "Couldn't load workspace health",
      {},
      WAIT,
    );
    expect(failed).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(2);
    expect(
      screen.getByRole("heading", { name: "Manager overview" }),
    ).toBeVisible();
  });

  it("H1 shows partial, stale, empty and not enough data", async () => {
    const first = openOverview({ scenario: "partial" });
    expect(await screen.findByText("Partial data.", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(
        /3 of 4 files loaded for 17 Nov; the figures may change\./,
      ),
    ).toBeVisible();
    first.unmount();
    const second = openOverview({ scenario: "stale" });
    expect(await screen.findByText("Stale data.", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(/The last file arrived 17 Nov 2026 · 06:12\./),
    ).toBeVisible();
    second.unmount();
    const third = openOverview({ scenario: "empty" });
    expect(await screen.findByText("No data yet", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(
        "Workspace health appears here after the first analysis.",
      ),
    ).toBeVisible();
    third.unmount();
    openOverview({ variant: "overviewNotEnough" });
    expect(await screen.findByText("5 of 14 days", {}, WAIT)).toBeVisible();
    expect(screen.getAllByText("Not enough data")).toHaveLength(5);
  });

  it("H1 shows the whole error with Retry when the read fails", async () => {
    openOverview({ variant: "overviewFails" });
    expect(
      await screen.findByText("Couldn't load workspace health", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});
// H1 unit tests: the flag, the figures and dashes, the table view, view only, a card failing alone and each data state.
