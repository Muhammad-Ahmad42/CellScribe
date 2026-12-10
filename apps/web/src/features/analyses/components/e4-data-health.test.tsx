import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseHealth, openHealth, WS } from "../mocks/load-health-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const heading = (name: string) =>
  screen.findByRole("heading", { name, level: 1 }, WAIT);

function figure(label: string) {
  const term = screen.getByText(label, { selector: "dt" });
  return term.nextElementSibling;
}

describe("E4 · Data health check", () => {
  beforeEach(() => chooseHealth());
  afterEach(() => vi.useRealTimers());

  it("E4 shows the score and the six data-health figures", async () => {
    openHealth();
    await heading("Data health check · 17 Nov");
    expect(
      screen.getByText(
        "4 files · 944 of 956 cells reported · data health 92 of 100",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "Data health score 92 out of 100" }),
    ).toBeVisible();
    expect(figure("/0 values")).toHaveTextContent("0.4% of cells");
    expect(figure("Missing cell-days")).toHaveTextContent("12");
    expect(figure("Outages")).toHaveTextContent("18.1% of cell-days");
    expect(figure("Late files")).toHaveTextContent("0");
    expect(figure("Duplicates refused")).toHaveTextContent("1");
    expect(figure("NIL values")).toHaveTextContent("0.2% of cells");
  });

  it("E4 shows a dash with its reason for a missing score", async () => {
    chooseHealth({ variant: "loadFailed" });
    openHealth();
    await heading("Data health check · 17 Nov");
    const reason = "Not scored: the file couldn't be read";
    expect(screen.getByRole("img", { name: reason })).toBeVisible();
    expect(figure("Outages")).toHaveTextContent(reason);
    expect(figure("Outages")).not.toHaveTextContent("0");
  });

  it("E4 lists each file with its own checks", async () => {
    chooseHealth({ variant: "lateFiles" });
    openHealth();
    await heading("Data health check · 17 Nov");
    const files = within(screen.getByRole("table", { name: /^Files/ }));
    const row = (name: string) => files.getByText(name).closest("tr");
    expect(files.getAllByText("Loaded")).toHaveLength(2);
    expect(row("KPI_NR_17Nov.xlsx")).toHaveTextContent("Upload");
    expect(row("KPI_NR_17Nov.xlsx")).toHaveTextContent("06:12");
    expect(row("KPI_NR_17Nov.xlsx")).toHaveTextContent("12,082");
    expect(row("KPI_NR_17Nov.xlsx")).toHaveTextContent("0 rejected");
    expect(row("KPI_NR_17Nov.xlsx")).toHaveTextContent("94 of 100");
    expect(row("kpi_daily_17nov.csv")).toHaveTextContent("Late");
    expect(row("KPI_NR_17Nov_mobility.xlsx")).toHaveTextContent(
      "Replaced at 06:50 by KPI_NR_17Nov_mobility_v2.xlsx",
    );
    expect(row("KPI_NR_16Nov.xlsx")).toHaveTextContent(
      "Already loaded on 17 Nov at 06:12, so it was refused",
    );
  });

  it("E4 shows the partial data strip", async () => {
    chooseHealth({ scenario: "partial" });
    openHealth();
    await screen.findByText("3 of 4 files loaded.", {}, WAIT);
    expect(
      screen.getByText("The ranking may change when the last file arrives.", {
        exact: false,
      }),
    ).toBeVisible();
    const files = within(screen.getByRole("table", { name: /^Files/ }));
    expect(files.getByText("Not received")).toBeVisible();
    expect(files.getByText("Expected by 07:30")).toBeVisible();
  });

  it("E4 marks data health below the threshold", async () => {
    chooseHealth({ variant: "belowThreshold" });
    openHealth();
    await heading("Data health check · 17 Nov");
    expect(screen.getByText("Below threshold")).toBeVisible();
    expect(
      screen.getByText("Data health is below the workspace threshold."),
    ).toBeVisible();
    expect(
      screen.getByText(
        "74 of 100, against a threshold of 80. Check the files before you continue.",
        { exact: false },
      ),
    ).toBeVisible();
  });

  it("E4 shows what a load still being checked will hold", async () => {
    chooseHealth({ variant: "checking" });
    openHealth();
    await screen.findByText("Checking the files.", {}, WAIT);
    expect(screen.getAllByText("Checking").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Loading rows").length).toBeGreaterThan(0);
    const action = screen.getByRole("button", { name: "Continue to analysis" });
    expect(action).toHaveAttribute("aria-disabled", "true");
    expect(action).toHaveAccessibleDescription(
      "Data health appears when the check ends",
    );
  });

  it("E4 points a replaced load to the current one", async () => {
    chooseHealth({ variant: "superseded" });
    openHealth();
    await screen.findByText("A corrected file replaced this one.", {}, WAIT);
    expect(
      screen.getByText(
        "KPI_NR_17Nov_corrected.xlsx arrived on 18 Nov at 08:12.",
        {
          exact: false,
        },
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open the current data health" }),
    ).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/loads/019a8c62-1d2e-7f30-8a41-b5c6d7e8f902`,
    );
  });
});
// E4's page tests: the score and figures, the files and their pills, the partial, below-threshold, checking and replaced states.
