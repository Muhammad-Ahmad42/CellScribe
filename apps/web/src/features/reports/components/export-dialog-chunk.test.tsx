import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { ToasterHost } from "@/components/feedback/toaster-host";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  renderInPage,
  testReportsWords,
  WS,
} from "../mocks/reports-test-kit";
import { ExportPdfButton } from "./export-pdf-button";

vi.mock("./export-dialog", () => ({
  get ExportDialog(): never {
    throw new Error("the chunk did not load");
  },
}));

describe("O9's code does not arrive", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });

  it("O9 says it couldn't open, in the reports' words, and stays closed", async () => {
    renderInPage(
      <>
        <ExportPdfButton
          workspaceId={WS}
          reportId="r"
          title="Daily KPI report · 17 Nov"
          words={testReportsWords()}
          access={testAccessWords()}
        />
        <ToasterHost label="Message" regionLabel="Messages" />
      </>,
    );
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "Export the report as a PDF" }),
    );
    await screen.findByText("Couldn't open the export form.");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
// Tests O9's failed load (B69): a toast in the reports' words, and no dialog.
