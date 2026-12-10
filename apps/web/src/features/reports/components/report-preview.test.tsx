import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { previewWords } from "../lib/report-preview-words";
import { reportsWords } from "../lib/reports-words";
import { REPORT_ID } from "../mocks/reports.fixtures";
import {
  holdReferenceMorning,
  renderInPage,
  settled,
  WS,
} from "../mocks/reports-test-kit";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";
import { ReportPreviewBody } from "./report-preview-body";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/reports",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const tree = readMessages("reports") as { preview: unknown };
const words = {
  reports: reportsWords(tree),
  preview: previewWords(tree.preview),
};
const WAIT = { timeout: 4000 };

async function show(
  search = "",
  variant?: string,
  scenario?: "empty" | "error",
) {
  setMockControls({
    scenario: scenario ?? "default",
    variants: variant ? { reports: variant } : {},
  });
  renderInPage(
    <NuqsTestingAdapter searchParams={search}>
      <ReportPreviewBody
        workspaceId={WS}
        reportId={REPORT_ID}
        page="Report preview"
        listLabel="Reports"
        words={words}
        access={testAccessWords()}
      />
    </NuqsTestingAdapter>,
  );
  await settled();
}

describe("G2 report preview", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("G2 shows the report's header, state and summary", async () => {
    await show();
    expect(
      await screen.findByRole("heading", { level: 1, ...WAIT }),
    ).toHaveTextContent("Daily KPI report · 17 Nov");
    expect(screen.getByText("Sent 07:00")).toBeVisible();
    expect(
      screen.getByText(/Daily · 17 Nov 2026 · all cells · built 06:44/),
    ).toBeVisible();
    const summary = screen.getByRole("list", { name: "Summary" });
    expect(summary).toHaveTextContent("92 of 100");
    expect(summary).toHaveTextContent("956 of 956 cells reported");
    expect(summary).toHaveTextContent("4 critical · 11 major · 16 minor");
    expect(summary).toHaveTextContent("9 approved · 6 pending review");
    expect(summary).toHaveTextContent("32 cells folded into 2 rows");
  });

  it("G2 switches sheets through the address", async () => {
    await show("sheet=episodes");
    const tabs = await screen.findByRole("tablist", {
      name: "Sheets",
      ...WAIT,
    });
    expect(within(tabs).getAllByRole("tab")).toHaveLength(9);
    expect(within(tabs).getByRole("tab", { name: "Episodes" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      await screen.findByText("Transport drop · R-12", {}, WAIT),
    ).toBeVisible();
  });

  it("G2 draws each cell type as the report was sent", async () => {
    await show();
    const table = await screen.findByRole("table", {}, WAIT);
    expect(table).toHaveTextContent("51.5% vs 74.5%");
    expect(within(table).getByText("4,812 failed")).toBeVisible();
    expect(within(table).getAllByText("High · 82%").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("Critical").length).toBeGreaterThan(0);
    expect(within(table).getByText("Not enough data")).toBeVisible();
    expect(
      within(table).getByRole("link", { name: "NR_0412_2" }),
    ).toBeVisible();
    expect(screen.getByText("Showing 9 of 9 rows")).toBeVisible();
  });

  it("G2 loads more rows with the cursor", async () => {
    await show("sheet=data-health");
    expect(
      await screen.findByText("Showing 50 of 117 rows", {}, WAIT),
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Show more rows" }),
    );
    expect(
      await screen.findByText("Showing 100 of 117 rows", {}, WAIT),
    ).toBeVisible();
  });

  it("G2 shows the operator's name and logo", async () => {
    await show();
    expect(await screen.findByText("Sample Telecom", {}, WAIT)).toBeVisible();
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
  });

  it.each([
    [
      "heldForApproval",
      "Waiting for review",
      "Waiting for the assigned reviewer since 06:52.",
    ],
    ["sendFailed", "Not sent", "Couldn't send the report."],
    ["buildFailed", "Build failed", "This report couldn't be built."],
    ["generating", "Generating", "This report is being built."],
    ["dataChanged", "Sent 07:00", "Data changed after sending."],
  ])("G2 shows each send state: %s", async (variant, pill, lead) => {
    await show("", variant);
    expect(await screen.findByText(pill, {}, WAIT)).toBeVisible();
    expect(screen.getAllByText(lead).length).toBeGreaterThan(0);
  });

  it("G2 keeps working when one sheet fails", async () => {
    await show("", "sheetFails");
    expect(
      await screen.findByText("Couldn't load this sheet", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
  });

  it("G2 shows its empty sheets", async () => {
    await show("", undefined, "empty");
    expect(
      await screen.findByText("No issues on PSCell change success", {}, WAIT),
    ).toBeVisible();
    expect(screen.getAllByText("None found").length).toBeGreaterThan(0);
  });
});
// G2's unit tests: header and summary, sheets, cell types, cursor paging, branding, each send state, a failing sheet and the empty report.
