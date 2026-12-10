import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { ToasterHost } from "@/components/feedback/toaster-host";
import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { REPORT_ID } from "../mocks/reports.fixtures";
import {
  holdReferenceMorning,
  renderInPage,
  testReportsWords,
  WS,
} from "../mocks/reports-test-kit";
import { reportsService } from "../services";
import { ReportSummaryCard } from "./report-summary-card-chunk";

const words = testReportsWords();
const view = (
  <>
    <ReportSummaryCard
      workspaceId={WS}
      words={words}
      access={testAccessWords()}
      reportId={REPORT_ID}
    />
    <ToasterHost label="Message" regionLabel="Messages" />
  </>
);

const NAME = "Export the report as a PDF";
const dialogOf = () =>
  screen.findByRole("dialog", { name: "Export the report" });
const primary = (name: string) => screen.getByRole("button", { name });

async function openO9() {
  const user = userEvent.setup();
  renderInPage(view);
  const trigger = await screen.findByRole("button", { name: NAME });
  await user.click(trigger);
  await dialogOf();
  return { user, trigger };
}

describe("O9 · Export", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
    URL.createObjectURL = vi.fn(() => "blob:demo");
    URL.revokeObjectURL = vi.fn();
    Element.prototype.hasPointerCapture ??= () => false;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
  });

  it("O9 opens from E6's PDF with PDF and Light, the report's title under the heading", async () => {
    await openO9();
    const dialog = await dialogOf();
    expect(dialog).toHaveTextContent("Daily KPI report · 17 Nov");
    expect(screen.getByRole("radio", { name: "PDF" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "PDF" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(primary("Download PDF")).toBeInTheDocument();
  });

  it("O9 shows the PDF look only for a PDF", async () => {
    const { user } = await openO9();
    await user.click(screen.getByRole("button", { name: "Dark" }));
    await user.click(screen.getByRole("radio", { name: "Excel" }));
    expect(screen.queryByText("PDF look")).toBeNull();
    expect(primary("Download Excel")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "PDF" }));
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("O9 asks for the file with the chosen format and look", async () => {
    const { user } = await openO9();
    const load = vi.spyOn(reportsService, "downloadFile");
    await user.click(screen.getByRole("button", { name: "Dark" }));
    await user.click(primary("Download PDF"));
    await screen.findByText("PDF downloaded · Daily KPI report · 17 Nov");
    expect(load.mock.calls[0]?.[2]).toBe("pdf");
    expect(load.mock.calls[0]?.[3]?.theme).toBe("dark");
  });

  it("O9 asks for Excel with no look, then saves, closes and returns focus", async () => {
    const { user, trigger } = await openO9();
    const load = vi.spyOn(reportsService, "downloadFile");
    await user.click(screen.getByRole("radio", { name: "Excel" }));
    await user.click(primary("Download Excel"));
    await screen.findByText("Excel downloaded · Daily KPI report · 17 Nov");
    expect(load.mock.calls[0]?.[2]).toBe("xlsx");
    expect(load.mock.calls[0]?.[3]?.theme).toBeUndefined();
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("O9 asks once while the file is prepared", async () => {
    const { user } = await openO9();
    const load = vi
      .spyOn(reportsService, "downloadFile")
      .mockReturnValue(new Promise(() => undefined));
    const button = primary("Download PDF");
    await user.click(button);
    await user.click(button);
    expect(load).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Preparing the PDF");
  });

  it.each([
    [
      "a time-out",
      appError("unavailable", { cause: "timeout" }),
      "Couldn't prepare the PDF. The request timed out. Nothing was lost.",
      false,
    ],
    [
      "a 429",
      appError("rate_limited", { status: 429, retryAfter: 30 }),
      "Too many requests. Try again in 30 seconds.",
      true,
    ],
    [
      "a 404",
      appError("not_found", { status: 404 }),
      "This report no longer exists.",
      true,
    ],
    [
      "a 403",
      appError("permission", { status: 403 }),
      "You don't have access to download this report.",
      true,
    ],
    [
      "a 422",
      appError("validation", {
        status: 422,
        type: "/problems/export-too-large",
      }),
      "This report is too large to export at once. Choose a shorter period or fewer cells.",
      false,
    ],
  ])(
    "O9 shows each download failure: %s keeps the choices",
    async (_name, failure, line, disabled) => {
      const { user } = await openO9();
      vi.spyOn(reportsService, "downloadFile").mockRejectedValueOnce(failure);
      await user.click(screen.getByRole("button", { name: "Dark" }));
      await user.click(primary("Download PDF"));
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(line);
      expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      const retry = primary("Download PDF");
      if (disabled) expect(retry).toHaveAttribute("aria-disabled", "true");
      else expect(retry).not.toHaveAttribute("aria-disabled");
      expect(URL.createObjectURL).not.toHaveBeenCalled();
    },
  );

  it.each([["Cancel"], ["Close"], ["Escape"]])(
    "O9 closes without downloading: %s cancels a waiting request",
    async (how) => {
      const { user } = await openO9();
      let signal: AbortSignal | undefined;
      let answer = () => {};
      vi.spyOn(reportsService, "downloadFile").mockImplementation(
        (_ws, _id, _format, options) => {
          signal = options?.signal;
          return new Promise((done) => {
            answer = () => done({ name: "a.pdf", blob: new Blob([]) });
          });
        },
      );
      await user.click(primary("Download PDF"));
      if (how === "Escape") await user.keyboard("{Escape}");
      else await user.click(screen.getByRole("button", { name: how }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      answer();
      await new Promise((done) => setTimeout(done, 20));
      expect(signal?.aborted).toBe(true);
      expect(URL.createObjectURL).not.toHaveBeenCalled();
    },
  );

  it("O9 keeps focus inside the dialog, and the arrow keys move between the radios", async () => {
    const { user } = await openO9();
    const dialog = await dialogOf();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("radio", { name: "Excel" })).toBeChecked();
    for (let step = 0; step < 8; step += 1) await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });
});
// Tests O9 from E6's PDF: its defaults, the look, the request, the busy primary, each failure, closing and the keyboard.
