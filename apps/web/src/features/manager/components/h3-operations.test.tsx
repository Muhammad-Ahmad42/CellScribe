import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { openOperations, WAIT } from "../mocks/operations-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/manager/operations",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const card = (name: RegExp | string) =>
  screen.findByRole("article", { name }, WAIT);
const period = () => screen.getByRole("combobox", { name: "Period" });

async function choose(label: string) {
  await userEvent.click(period());
  await userEvent.click(await screen.findByRole("option", { name: label }));
}

describe("H3 · Operations", () => {
  it("H3 defaults to 14 days", async () => {
    const { urls } = openOperations();
    expect(await card(/Emails handled/)).toBeVisible();
    expect(period()).toHaveTextContent("Last 14 days");
    expect(urls).toHaveLength(0);
  });

  it("H3 changes the period", async () => {
    const { urls } = openOperations();
    expect(await card(/Emails handled/)).toHaveTextContent("99");
    await choose("Last 7 days");
    await waitFor(() => expect(urls.at(-1)).toBe("?period=7d"));
    await waitFor(() =>
      expect(
        screen.getByRole("article", { name: /Emails handled/ }),
      ).toHaveTextContent("11 Nov to 17 Nov"),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 11 Nov to 17 Nov",
    );
  });

  it("H3 keeps the old figures busy until the new period arrives", async () => {
    openOperations({ scenario: "slow" });
    expect(await card(/Emails handled/)).toHaveTextContent("99");
    await choose("Last 30 days");
    const busy = await waitFor(() => {
      const found = document.querySelector('[aria-busy="true"]');
      expect(found).not.toBeNull();
      return found;
    }, WAIT);
    expect(busy).toHaveTextContent("99");
    await waitFor(
      () =>
        expect(
          screen.getByRole("article", { name: /Emails handled/ }),
        ).toHaveTextContent("19 Oct to 17 Nov"),
      { timeout: 9000 },
    );
  }, 30000);

  it("H3 ignores an unknown period", async () => {
    openOperations({ search: "?period=1y" });
    expect(await card(/Emails handled/)).toHaveTextContent("4 Nov to 17 Nov");
    expect(period()).toHaveTextContent("Last 14 days");
  });

  it("H3 shows the period's figures", async () => {
    openOperations();
    expect(await card(/Emails handled/)).toHaveTextContent("99");
    expect(await card(/Sent on their own/)).toHaveTextContent("60 of 73");
    expect(await card(/Reports on time/)).toHaveTextContent("13 of 14");
    expect(await card(/Reports on time/)).toHaveTextContent("1 late");
    expect(await card(/Data health/)).toHaveTextContent("92");
    expect(
      screen.getByText("Wednesday 18 Nov 2026 · North region"),
    ).toBeVisible();
  });

  it("H3 lists emails by type", async () => {
    openOperations();
    const table = await screen.findByRole(
      "table",
      { name: "Emails by type table" },
      WAIT,
    );
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(8);
    expect(rows[1]).toHaveTextContent("Scheduled KPI report14140");
    expect(rows[7]).toHaveTextContent("Unknown320");
    expect(rows[2]).toHaveTextContent("Analysis request463011");
  });

  it("H3 shows 0 as 0 when no emails arrived", async () => {
    openOperations({ variant: "operationsNoEmails" });
    const handled = await card(/Emails handled/);
    expect(handled).toHaveTextContent("0No emails in this period");
    expect(await card(/Sent on their own/)).toHaveTextContent(
      "No emails in this period",
    );
    const table = screen.getByRole("table", { name: "Emails by type table" });
    expect(within(table).getAllByRole("row")[3]).toHaveTextContent(
      "Customer complaint000",
    );
    expect(within(table).queryAllByRole("link")).toHaveLength(0);
  });

  it("H3 offers a table view of data health", async () => {
    openOperations({ variant: "operationsWithGap" });
    await card(/Data health/);
    await userEvent.click(screen.getByRole("button", { name: "Table" }));
    const table = await screen.findByRole("table", {
      name: "Data health, 4 Nov to 17 Nov",
    });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(15);
    expect(rows.at(-1)).toHaveTextContent("17 Nov92");
    expect(rows[10]).toHaveTextContent("—");
    expect(rows[10]).toHaveTextContent("No data arrived");
  });

  it("H3 explains a late report", async () => {
    openOperations();
    expect(
      await screen.findByText(
        /Daily KPI report · 15 Nov, due 07:00, sent 07:25/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Delivered on time")).toBeVisible();
    expect(screen.getByText("Not delivered")).toBeVisible();
  });
});
// H3 unit tests: the period in the address, the figures, the type rows, the data-health table and the late report.
