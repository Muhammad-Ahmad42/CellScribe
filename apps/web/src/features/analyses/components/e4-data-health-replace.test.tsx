import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  chooseHealth,
  fileNamed,
  openHealth,
  WS,
} from "../mocks/load-health-test-kit";
import { progressWords } from "../mocks/start-upload-test-kit";
import { UploadProgressHost } from "./upload-progress-host";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/ws/analyses/loads/x",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const NAME = "KPI_NR_17Nov.xlsx";

function open() {
  return openHealth("", {
    extra: <UploadProgressHost workspaceId={WS} words={progressWords} />,
  });
}

async function chooseReplacement(file: File) {
  const [input] = await screen.findAllByLabelText(
    `Choose the replacement for ${NAME}`,
    {},
    WAIT,
  );
  if (!input) throw new Error("No chooser");
  fireEvent.change(input, { target: { files: [file] } });
}

describe("E4 · Replace a file", () => {
  beforeEach(() => chooseHealth());
  afterEach(() => vi.useRealTimers());

  it("E4 replaces a file after confirming", async () => {
    open();
    await chooseReplacement(fileNamed("KPI_NR_17Nov_fixed.xlsx"));
    const dialog = await screen.findByRole(
      "alertdialog",
      {
        name: `Replace ${NAME}?`,
      },
      WAIT,
    );
    expect(dialog).toHaveTextContent(
      'The new file replaces its rows for 17 Nov. The days are analysed again, and reports already sent are marked "data changed after sending".',
    );
    fireEvent.click(screen.getByRole("button", { name: "Replace the file" }));
    expect(
      await screen.findByText(
        "Replacement started · KPI_NR_17Nov_fixed.xlsx",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findAllByText("Replaces KPI_NR_17Nov.xlsx", {}, WAIT),
    ).not.toHaveLength(0);
    const done = /^KPI_NR_17Nov_fixed\.xlsx replaced · Data health \d+ of 100$/;
    for (let second = 0; second < 20 && !screen.queryByText(done); second++) {
      await act(() => vi.advanceTimersByTimeAsync(1000));
    }
    expect(screen.getByText(done)).toBeInTheDocument();
  });

  it("E4 keeps the current file when the confirmation is closed", async () => {
    open();
    await chooseReplacement(fileNamed("KPI_NR_17Nov_fixed.xlsx"));
    await screen.findByRole("alertdialog", { name: `Replace ${NAME}?` }, WAIT);
    fireEvent.click(
      screen.getByRole("button", { name: "Keep the current file" }),
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(
      () =>
        expect(
          screen.getAllByRole("button", { name: `Replace ${NAME}` })[0],
        ).toHaveFocus(),
      WAIT,
    );
    expect(screen.queryByText(/Replacement started/)).toBeNull();
  });

  it("E4 refuses a replacement of the wrong type or size before asking", async () => {
    open();
    await chooseReplacement(fileNamed("notes.txt"));
    expect(
      await screen.findByText("Use a CSV or XLSX file.", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await chooseReplacement(fileNamed("big.csv", 60));
    expect(
      await screen.findByText("Larger than the 50 MB limit.", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
// E4's Replace tests: the chooser, O13's short form, the upload through the uploads store with O11, and the browser's checks first.
