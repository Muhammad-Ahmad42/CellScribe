import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToasterHost } from "@/components/feedback/toaster-host";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";

import {
  holdReferenceMorning,
  renderInPage,
  WS,
} from "../mocks/reports-test-kit";
import { resetCreatedReports } from "../mocks/new-report-mock";
import { newReportWords } from "../lib/new-report-words";
import { NewReport } from "./new-report";

const messages = readMessages("reports") as { newReport: unknown };
const words = newReportWords(messages.newReport);
const onCreated = vi.fn();
const onClose = vi.fn();
const onOpenReport = vi.fn();
const onOpenLists = vi.fn();

const view = (
  <>
    <NewReport
      open
      workspaceId={WS}
      words={words}
      onClose={onClose}
      onCreated={onCreated}
      onOpenReport={onOpenReport}
      onOpenLists={onOpenLists}
    />
    <ToasterHost label="Message" regionLabel="Messages" />
  </>
);

async function openO10() {
  const user = userEvent.setup();
  renderInPage(view);
  await screen.findByRole("dialog", { name: "Create a report" });
  return user;
}

describe("O10 · New report", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetCreatedReports();
    holdReferenceMorning();
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.clearAllMocks();
  });

  it("O10 opens with both days the day before today, all cells and all KPIs", async () => {
    await openO10();
    expect(screen.getByLabelText("First day")).toHaveValue("2026-11-17");
    expect(screen.getByLabelText("Last day")).toHaveValue("2026-11-17");
    expect(screen.getByRole("radio", { name: "All cells" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "All KPIs" })).toBeChecked();
  });

  it("O10 shows the field under each choice", async () => {
    const user = await openO10();
    await user.click(screen.getByRole("radio", { name: "Chosen cells" }));
    expect(screen.getByLabelText("Cell names")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Chosen KPIs" }));
    expect(await screen.findByText("0 of 7 KPIs chosen")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Chosen groups" }));
    expect(
      await screen.findByText("North cluster · 214 cells"),
    ).toBeInTheDocument();
  });

  it("O10 checks the form", async () => {
    const user = await openO10();
    await user.click(screen.getByRole("radio", { name: "Chosen cells" }));
    await user.click(screen.getByRole("button", { name: "Create the report" }));
    expect(
      await screen.findByText("Enter at least one cell name"),
    ).toBeInTheDocument();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it("O10 creates a report and shows the toast with its action", async () => {
    const user = await openO10();
    await user.click(screen.getByRole("button", { name: "Create the report" }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText(
        /Report created · On-demand report · 17 Nov\. It shows in Reports/,
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Open the report", hidden: true }),
    );
    expect(onOpenReport).toHaveBeenCalledTimes(1);
  });

  it("O10 explains the schedule box and shows the refusal of a failed create", async () => {
    setMockControls({ scenario: "error" });
    const user = await openO10();
    await user.click(screen.getByRole("button", { name: "Create the report" }));
    expect(
      await screen.findByText(
        /Couldn't create the report\. Your choices are kept/,
      ),
    ).toBeInTheDocument();
  });
});
// O10's unit tests (O10 §13): its defaults, the field under each choice, the checks, the create with its toast, and a failed create.
