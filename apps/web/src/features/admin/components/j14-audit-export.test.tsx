import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NORTH } from "@/lib/session/mocks/mock-directory";

import { auditCsvOf } from "../mocks/audit-csv";
import { auditFixtures } from "../mocks/audit.fixtures";
import { renderAudit, setAuditControls } from "../mocks/audit-test-kit";
import { auditService } from "../services";

const saved = vi.hoisted(() => ({
  files: [] as { name: string; blob: Blob }[],
}));

vi.mock("@/lib/files/save-file", () => ({
  saveFile: (file: { name: string; blob: Blob }) => saved.files.push(file),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/audit-log",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const exportButton = () =>
  screen.findByRole("button", { name: "Export the list" }, WAIT);

describe("J14 · Export and states", () => {
  beforeEach(() => {
    saved.files = [];
    setAuditControls();
  });

  it("J14 exports the filtered events as CSV", async () => {
    renderAudit({ search: "?kind=approval" });
    expect(
      await screen.findByText("Showing 3 events", {}, WAIT),
    ).toBeInTheDocument();
    fireEvent.click(await exportButton());
    expect(
      await screen.findByText("Export ready · 3 events", {}, WAIT),
    ).toBeInTheDocument();
    const [file] = saved.files;
    expect(file?.name).toBe("audit-log-2026-11-18.csv");
    const text = await file?.blob.text();
    const lines = text?.split("\r\n") ?? [];
    expect(lines[0]).toBe(
      "Event,Time (UTC, ISO 8601),Time (Asia/Riyadh),Who,Who kind,What,Kind,Target,Previous hash,Hash".replace(
        "Time (UTC, ISO 8601)",
        '"Time (UTC, ISO 8601)"',
      ),
    );
    expect(lines).toHaveLength(4);
    expect(text).not.toContain("Check the backhaul");
  });

  it("J14 guards formula cells in the export", () => {
    const [entry] = auditFixtures.referenceMorning;
    const hostile = { ...entry!, label: "=HYPERLINK(1)" };
    expect(auditCsvOf([hostile], NORTH.time_zone)).toContain("'=HYPERLINK(1)");
  });

  it("J14 sends every matching event, not only the loaded pages", async () => {
    setAuditControls({ variant: "auditLong" });
    const file = await auditService.exportCsv(NORTH.id, {});
    const text = await file.blob.text();
    expect(text.split("\r\n")).toHaveLength(501);
  });

  it("J14 says when an export is too large", async () => {
    setAuditControls({ variant: "auditExportTooLarge" });
    renderAudit();
    fireEvent.click(await exportButton());
    expect(
      await screen.findByText(
        "Too many events to export at once. Choose a shorter period.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("J14 shows its empty and error states", async () => {
    setAuditControls({ scenario: "empty" });
    const { unmount } = renderAudit();
    expect(
      await screen.findByText("No events yet", {}, WAIT),
    ).toBeInTheDocument();
    expect(await exportButton()).toHaveAttribute("aria-disabled", "true");
    unmount();
    renderAudit({ search: "?kind=support" });
    expect(
      await screen.findByText("No events match these filters", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("J14 shows the list's error with its cause", async () => {
    setAuditControls({ variant: "auditListFails" });
    renderAudit();
    expect(
      await screen.findByText("Couldn't load the audit log", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText(/The request timed out/)).toBeInTheDocument();
  });

  it("J14 shows a rate-limited read", async () => {
    setAuditControls({ variant: "auditListRateLimited" });
    renderAudit();
    expect(
      await screen.findByText(
        /Too many requests. Try again in 30 seconds/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Unit tests for J14's export and states (J14 §13: 8, 9): the CSV and its columns, formula guard, too large, empty, error and 429.
