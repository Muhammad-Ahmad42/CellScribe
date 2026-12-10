import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { accessFor, routeAccess } from "@/lib/navigation";
import { buildMe } from "@/lib/session/mocks/build-me";

import { openChange, WAIT, WS } from "../mocks/verification-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/changes/x",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name }, WAIT);

describe("D10 · Change verification", () => {
  it("D10 is not found with the flag off or for an unknown change", async () => {
    const scope = { workspaceId: WS };
    const entry = navEntry("changes.verification");
    const mvp = buildMe({
      preset: "engineer",
      workspaceId: WS,
      release: "mvp",
    });
    expect(routeAccess(entry, accessFor(mvp, scope))).toBe("missing");
    openChange({ changeId: "not-a-change" });
    expect(
      await screen.findByRole("heading", { name: "Page not found" }, WAIT),
    ).toBeInTheDocument();
  });

  it("D10 is not found for a change the workspace does not hold", async () => {
    openChange({ variant: "changeNotFound" });
    expect(
      await screen.findByRole("heading", { name: "Page not found" }, WAIT),
    ).toBeInTheDocument();
  });

  it("D10 shows before and after per KPI", async () => {
    openChange();
    await heading("X2 link repaired on ring R-12");
    const table = await screen.findByRole(
      "table",
      { name: "Before and after by KPI" },
      WAIT,
    );
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(6);
    const first = within(rows[1] as HTMLElement);
    expect(first.getByText("PSCell change success")).toBeInTheDocument();
    expect(first.getByText("Should improve")).toBeInTheDocument();
    expect(first.getByText("74.5%")).toBeInTheDocument();
    expect(first.getByText("92.0%")).toBeInTheDocument();
    expect(first.getByText("+17.5 points")).toBeInTheDocument();
    expect(first.getByText("Two-proportion · p 0.001")).toBeInTheDocument();
    expect(first.getAllByText("68,420 · 29,310 attempts")).toHaveLength(2);
    expect(first.getByText("Improved")).toBeInTheDocument();
  });

  it("D10 shows before and after per cell", async () => {
    openChange({ search: "?kpi=dl_throughput" });
    const table = await screen.findByRole(
      "table",
      { name: "Before and after by cell, Downlink throughput" },
      WAIT,
    );
    expect(within(table).getAllByRole("row")).toHaveLength(24);
    expect(
      await screen.findByRole("img", {
        name: /Downlink throughput across 23 cells/,
      }),
    ).toBeInTheDocument();
  });

  it("D10 shows the reference cell with its figures from the facts", async () => {
    openChange();
    const table = await screen.findByRole(
      "table",
      { name: "Before and after by cell, PSCell change success" },
      WAIT,
    );
    const row = within(table).getByRole("row", { name: /NR_0412_2/ });
    expect(row).toHaveTextContent("51.5%");
    expect(row).toHaveTextContent("90.8%");
    expect(row).toHaveTextContent("+39.3 points");
  });

  it("D10 shows the verdict with its confidence", async () => {
    openChange();
    const verdict = await screen.findByRole(
      "region",
      { name: "Verdict" },
      WAIT,
    );
    expect(await within(verdict).findByText("Passed")).toBeInTheDocument();
    expect(
      within(verdict).getByRole("img", { name: "How sure: High, 94 percent" }),
    ).toHaveTextContent("High · 94%");
    expect(verdict).toHaveTextContent("PSCell change success · Improved");
    expect(verdict).toHaveTextContent("4 held · 0 worse beyond tolerance");
    expect(verdict).toHaveTextContent("21 Nov 2026 · 07:05 Asia/Riyadh");
    expect(verdict).toHaveTextContent("Not accepted yet");
  });

  it("D10 shows how the change was compared", async () => {
    openChange();
    const method = await screen.findByRole(
      "region",
      { name: "How it was compared" },
      WAIT,
    );
    expect(method).toHaveTextContent("11 Nov · 07:00 to 18 Nov · 07:00");
    expect(method).toHaveTextContent(
      "18 Nov · 07:00 to 21 Nov · 07:00, 3 days",
    );
    expect(method).toHaveTextContent("Ratio of sums, two-proportion test");
    expect(method).toHaveTextContent("Mann–Whitney test on hourly values");
  });

  it("D10 shows the chart as a table", async () => {
    openChange({ search: "?view=table" });
    const table = await screen.findByRole(
      "table",
      {
        name: "PSCell change success by hour, before and after the change",
      },
      WAIT,
    );
    expect(within(table).getAllByRole("row")).toHaveLength(241);
  });
});
// Tests D10's header, results, verdict, method and chart table, as its acceptance criteria 1 to 5 and 12 name them.
