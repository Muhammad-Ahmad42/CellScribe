import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  renderJ8,
  setJ8Controls,
  targetOf,
  withJ8Controls,
} from "../mocks/file-formats-test-kit";
import { UPLOADS_SOURCE } from "../mocks/file-formats-sources.fixtures";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const choose = async (header: string, option: string) => {
  const user = userEvent.setup();
  await user.click(await targetOf(header));
  await user.click(await screen.findByRole("option", { name: option }));
};

describe("J8 · File formats and mapping", () => {
  withJ8Controls();

  it("J8 switches sources through the address", async () => {
    const { onUrlUpdate } = renderJ8();
    const tabs = await screen.findByRole("tablist", { name: "Sources" });
    const mailbox = within(tabs).getByRole("tab", { name: "Watched mailbox" });
    expect(mailbox).toHaveAttribute("aria-selected", "true");
    expect(
      await screen.findByText("Columns in KPI_NR_17Nov.xlsx"),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(within(tabs).getByRole("tab", { name: "Uploads" }));
    expect(
      await screen.findByText("No file from this source yet"),
    ).toBeInTheDocument();
    const last = onUrlUpdate.mock.calls.at(-1)?.[0];
    expect(last?.queryString).toContain(`source=${UPLOADS_SOURCE}`);
  });

  it("J8 opens the source the address names", async () => {
    renderJ8(`?source=${UPLOADS_SOURCE}`);
    expect(
      await screen.findByText("Columns show here once a file arrives."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Upload files" }),
    ).toBeInTheDocument();
  });

  it("J8 lists the columns of the last file with their state", async () => {
    setJ8Controls("fileFormatsUnmapped");
    renderJ8();
    expect(
      await screen.findByText(/3 columns in the last file aren't mapped\./),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Received 18 Nov 2026 · 06:12 · read as Huawei NR daily · mapping version 3",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Show" })).toHaveTextContent(
      "All 20",
    );
    expect(screen.getByText("Not in this file")).toBeInTheDocument();
    expect(screen.getByText("Mapped in version 2")).toBeInTheDocument();
    expect(screen.getByText("Ignored")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: "Show" }));
    await user.click(
      await screen.findByRole("option", { name: "Not mapped 3" }),
    );
    await waitFor(() =>
      expect(screen.queryByText("Cell Name")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Avg CQI")).toBeInTheDocument();
  });

  it("J8 shows the default mapping with its footer", async () => {
    renderJ8();
    expect(
      await screen.findByText("16 of 16 columns mapped"),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Show" })).toHaveTextContent(
      "All 16",
    );
    expect(screen.getAllByText("Mapped")).toHaveLength(16);
    expect(
      await screen.findByText(
        "Sum of PSCell Change Successes ÷ sum of PSCell Change Attempts",
      ),
    ).toBeInTheDocument();
  });

  it("J8 maps a column and checks the mapping rules", async () => {
    renderJ8();
    await screen.findByText("16 of 16 columns mapped");
    await choose("Call Drops", "Ignore this column");
    const status = await screen.findByText(
      "Call Drops mapped to Ignore this column",
    );
    expect(status).toHaveAttribute("role", "status");
    expect(
      await screen.findByText("Map the denominator too, or neither"),
    ).toBeInTheDocument();
    await choose("Cell Name", "Date");
    expect(
      await screen.findByText(
        "Map one column to the cell name and one to the date",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Date is already mapped to Date"),
    ).toBeInTheDocument();
  });
});
// J8's unit tests (J8 §13, AC 1 to 3): the source tabs through the address, the columns with their pills, and the mapping rules.
