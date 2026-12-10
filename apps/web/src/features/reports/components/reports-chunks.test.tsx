import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { REPORT_ID } from "../mocks/reports.fixtures";
import {
  holdReferenceMorning,
  renderInPage,
  settled,
  testReportsWords,
  WS,
} from "../mocks/reports-test-kit";
import { ReportHeaderActions } from "./report-header-actions-chunk";
import { ReportSummaryCard } from "./report-summary-card-chunk";

const code = vi.hoisted(() => ({ fails: false }));

function arrive<T>(part: T): T {
  if (code.fails) throw new Error("the chunk did not load");
  return part;
}

vi.mock("./run-report-parts", () => ({
  get ReportSummaryCard() {
    return arrive(() => <p>the card</p>);
  },
  get ReportHeaderActions() {
    return arrive(() => <p>the buttons</p>);
  },
}));

const words = testReportsWords();
const part = { workspaceId: WS, words, access: testAccessWords() };

describe("E6's report parts whose code does not arrive fail alone", () => {
  beforeEach(() => {
    code.fails = true;
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });

  it("E6 says the report can't load beside the rest of the page, and Retry brings each part", async () => {
    renderInPage(
      <>
        <ReportSummaryCard {...part} reportId={REPORT_ID} />
        <ReportHeaderActions {...part} reportId={REPORT_ID} />
        <p>the rest of the page</p>
      </>,
    );
    await settled();
    expect(
      (await screen.findAllByText("Couldn't load the report")).length,
    ).toBe(2);
    expect(screen.getByText("the rest of the page")).toBeInTheDocument();
    code.fails = false;
    const user = userEvent.setup();
    for (const loaded of ["the card", "the buttons"]) {
      const [retry] = screen.getAllByRole("button", { name: "Retry" });
      await user.click(retry!);
      expect(await screen.findByText(loaded)).toBeInTheDocument();
    }
  });
});
// E6's report card and buttons as chunks (P147): each fails for itself with the report's title and Retry.
