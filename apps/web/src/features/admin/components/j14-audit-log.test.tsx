import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderAudit, setAuditControls } from "../mocks/audit-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/audit-log",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const table = () => screen.findByRole("table", {}, WAIT);

describe("J14 · Audit log", () => {
  beforeEach(() => setAuditControls());

  it("J14 lists audit events newest first", async () => {
    renderAudit();
    const rows = within(await table()).getAllByRole("row");
    const first = rows[1];
    expect(first).toHaveTextContent("18 Nov · 08:36:40");
    expect(first).toHaveTextContent("You");
    expect(first).toHaveTextContent("Changed the daily report schedule");
    expect(first).toHaveTextContent("48,236");
    expect(rows[2]).toHaveTextContent("CellScribe");
    expect(rows[2]).toHaveTextContent("48,235");
    expect(screen.getByText("Showing 24 events")).toBeInTheDocument();
  });

  it("J14 pages 50 at a time and appends with the cursor", async () => {
    setAuditControls({ variant: "auditLong" });
    renderAudit();
    expect(
      await screen.findByText("Showing 50 events", {}, WAIT),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show more events" }));
    expect(
      await screen.findByText("Showing 100 events", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("J14 narrows to one run with the Only chip", async () => {
    renderAudit({
      search: "?actor=agent:019b8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    });
    expect(
      await screen.findByText("Showing 9 events", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remove the filter: only Email agent · Daily KPI report, 18 Nov",
      }),
    ).toBeInTheDocument();
  });

  it("J14 drops an unknown filter value", async () => {
    renderAudit({ search: "?kind=nonsense&actor=root&since=2026-13-40" });
    expect(
      await screen.findByText("Showing 24 events", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Clear the filters" }),
    ).toBeNull();
  });

  it("J14 opens an event in the drawer", async () => {
    renderAudit({ search: "?event=48228" });
    const drawer = await screen.findByRole(
      "dialog",
      { name: "Event 48,228" },
      WAIT,
    );
    expect(
      await within(drawer).findByText("Gemini Flash-Lite", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText("18 Nov 2026 · 06:52:15 Asia/Riyadh"),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText(/2026-11-18T03:52:15\.\d{3}Z/),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByRole("button", {
        name: "Copy the previous event's hash",
      }),
    ).toBeInTheDocument();
    expect(within(drawer).getByText("Position")).toBeInTheDocument();
    expect(
      within(drawer).getByRole("button", { name: "Show only CellScribe" }),
    ).toBeInTheDocument();
  });

  it("J14 follows the prompt retention rule", async () => {
    renderAudit({ search: "?event=48228" });
    const drawer = await screen.findByRole("dialog", {}, WAIT);
    expect(
      await within(drawer).findByText("Kept until 16 Feb 2027", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText(/<b>Check the backhaul<\/b>/),
    ).toBeInTheDocument();
    expect(drawer.querySelector("b")).toBeNull();
  });

  it("J14 shows the removed text with its version and hash kept", async () => {
    setAuditControls({ variant: "auditTextRemoved" });
    renderAudit({ search: "?event=48228" });
    const drawer = await screen.findByRole("dialog", {}, WAIT);
    expect(
      await within(drawer).findByText(
        /Prompt and output text was removed on 8 Nov 2026, after 90 days/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(within(drawer).getByText("note-3")).toBeInTheDocument();
    expect(within(drawer).getByText("Hashes")).toBeInTheDocument();
  });

  it("J14 shows a dash with its reason", async () => {
    renderAudit();
    const row = within(await table()).getAllByRole("row")[2];
    expect(
      within(row as HTMLElement).getByRole("img", {
        name: "No target: this event is about the whole workspace",
      }),
    ).toHaveTextContent("—");
  });

  it("J14 says an unknown event is not in the log", async () => {
    renderAudit({ search: "?event=99" });
    await waitFor(
      () =>
        expect(
          screen.getByText("No event 99 in this workspace's log."),
        ).toBeInTheDocument(),
      WAIT,
    );
  });
});
// Unit tests for J14 (J14 §13: 1 to 5, 10): the rows, paging, the run filter, unknown values, the drawer, retention and the dash.
