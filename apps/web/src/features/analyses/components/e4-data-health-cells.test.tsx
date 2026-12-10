import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseHealth, openHealth } from "../mocks/load-health-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

const cellsTable = () =>
  within(screen.getByRole("table", { name: /^Cells with findings/ }));

describe("E4 · Cells with findings", () => {
  beforeEach(() => chooseHealth());
  afterEach(() => vi.useRealTimers());

  it("E4 lists the cells with findings with their days and values", async () => {
    openHealth();
    await screen
      .findByRole("checkbox", { name: /^Include NR_0107_2/ }, WAIT)
      .catch(() => undefined);
    await waitFor(
      () => expect(cellsTable().getAllByRole("row")).toHaveLength(19),
      WAIT,
    );
    const first = cellsTable().getByText("NR_0107_2").closest("tr");
    expect(first).toHaveTextContent("0 of 1");
    const second = cellsTable().getByText("NR_0233_1").closest("tr");
    expect(second).toHaveTextContent("1 of 1");
    expect(
      screen.getByText("0 cells left out of the next analysis"),
    ).toBeVisible();
  });

  it("E4 says when no cell has a finding", async () => {
    chooseHealth({ variant: "cellsNone" });
    openHealth();
    await screen.findByText("No cell has a finding", {}, WAIT);
    expect(
      screen.getByText(
        'All 956 cells reported every day, with no outage, "/0" or NIL.',
      ),
    ).toBeVisible();
  });

  it("E4 finds a cell by name and clears the search", async () => {
    const written: string[] = [];
    const { user } = openHealth("", {
      onUrlUpdate: ({ searchParams }) => written.push(searchParams.toString()),
    });
    const field = await screen.findByRole(
      "searchbox",
      { name: "Find a cell" },
      WAIT,
    );
    await user.type(field, "zzz");
    await act(() => vi.advanceTimersByTimeAsync(600));
    await screen.findByText('No cell matches "zzz"', {}, WAIT);
    expect(written).toContain("q=zzz");
    await user.click(screen.getByRole("button", { name: "Clear the search" }));
    await waitFor(
      () => expect(cellsTable().getByText("NR_0107_2")).toBeVisible(),
      WAIT,
    );
    expect(field).toHaveValue("");
  });

  it("E4 narrows the cells to the search in the address", async () => {
    openHealth("?q=0233");
    await waitFor(
      () => expect(cellsTable().getAllByRole("row")).toHaveLength(2),
      WAIT,
    );
    expect(cellsTable().getByText("NR_0233_1")).toBeVisible();
  });

  it("E4 fails the cells alone and keeps the rest of the page", async () => {
    chooseHealth({ variant: "cellsFail" });
    const { user } = openHealth();
    await screen.findByText("Couldn't load the cells", {}, WAIT);
    expect(
      screen.getByRole("heading", { name: /^Data health check/, level: 1 }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "Data health score 92 out of 100" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("Couldn't load the cells", {}, WAIT);
  });
});
// E4's Cells with findings tests: the rows, the empty states, the search written to the address, and a failure of this part alone.
