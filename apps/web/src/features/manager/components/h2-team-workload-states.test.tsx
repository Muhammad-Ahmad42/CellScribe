import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { accessFor, routeAccess } from "@/lib/navigation";
import { buildMe } from "@/lib/session/mocks/build-me";

import {
  card,
  openWorkload,
  person,
  WAIT,
  WS,
} from "../mocks/team-workload-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/manager/workload",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

afterEach(() => vi.restoreAllMocks());

describe("H2 · Team workload states", () => {
  it("H2 leaves reassign out of the queue without permission", async () => {
    openWorkload({ preset: "manager" });
    expect(await screen.findByText("View only.", {}, WAIT)).toBeVisible();
    await userEvent.click((await person("Omer Farooq")).button);
    await screen.findAllByText("NR_0412_2", {}, WAIT);
    expect(
      screen.queryByRole("button", { name: "Reassign NR_0412_2" }),
    ).toBeNull();
  });

  it("H2 lets a manager reassign when the API allows it", async () => {
    openWorkload({ preset: "manager", variant: "workloadManagerReassigns" });
    await userEvent.click((await person("Omer Farooq")).button);
    const reassign = await screen.findByRole(
      "button",
      { name: "Reassign NR_0412_2" },
      WAIT,
    );
    expect(reassign).not.toHaveAttribute("aria-disabled");
    expect(screen.queryByText("View only.")).not.toBeInTheDocument();
  });

  it("H2 is view only for a viewer", async () => {
    openWorkload({ preset: "viewer" });
    expect(await screen.findByText("View only.", {}, WAIT)).toBeVisible();
    await person("Omer Farooq");
    expect(
      screen.queryByRole("button", { name: "Reassign issues of Omer Farooq" }),
    ).toBeNull();
  });

  it("H2 shows its data states", async () => {
    openWorkload({ scenario: "empty" });
    expect(await screen.findByText("No open work", {}, WAIT)).toBeVisible();
    const line = "Issues and approvals appear here as they are assigned.";
    expect(screen.getByText(line)).toBeVisible();
  });

  it("H2 shows its data states: partial", async () => {
    openWorkload({ scenario: "partial" });
    expect(await screen.findByText("Partial data.", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(
        /3 of 4 files loaded for 17 Nov; issue counts may change/,
      ),
    ).toBeVisible();
  });

  it("H2 shows its data states: stale", async () => {
    openWorkload({ scenario: "stale" });
    expect(await screen.findByText("Stale data.", {}, WAIT)).toBeVisible();
    expect(screen.getByText(/17 Nov 2026 · 06:12/)).toBeVisible();
  });

  it("H2 shows its data states: not enough data", async () => {
    openWorkload({ variant: "workloadNoDecisions" });
    const turnaround = await card(/Approval turnaround/);
    expect(turnaround).toHaveTextContent("—");
    expect(turnaround).toHaveTextContent(
      "No approvals decided in the last 14 days",
    );
    expect(turnaround).toHaveTextContent("Not enough data");
  });

  it("H2 keeps the page working when the queue fails", async () => {
    openWorkload({ variant: "workloadQueueFails" });
    await userEvent.click((await person("Omer Farooq")).button);
    const failed = await screen.findByText(
      "Couldn't load this queue",
      {},
      WAIT,
    );
    expect(failed).toBeVisible();
    expect(await card(/Open issues/)).toHaveTextContent("31");
    expect(screen.getByRole("button", { name: "Sara Nasser" })).toBeVisible();
  });

  it("H2 shows the error and retries", async () => {
    openWorkload({ variant: "workloadFails" });
    const failed = await screen.findByText(
      "Couldn't load team workload",
      {},
      WAIT,
    );
    expect(failed).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("H2 is absent when manager pages are off", () => {
    const off = buildMe({ preset: "manager", workspaceId: WS, release: "mvp" });
    const on = buildMe({ preset: "manager", workspaceId: WS, release: "v1" });
    const entry = navEntry("manager.workload");
    const closed = routeAccess(entry, accessFor(off, { workspaceId: WS }));
    const open = routeAccess(entry, accessFor(on, { workspaceId: WS }));
    expect([closed, open]).toEqual(["missing", "allowed"]);
  });
});
// H2's state tests: view only and its reason, the data states, a queue that fails alone, the error, and the flag off.
