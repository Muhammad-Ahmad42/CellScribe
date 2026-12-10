import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { teamWorkloadService } from "../services";
import {
  card,
  names,
  openWorkload,
  person,
  WAIT,
} from "../mocks/team-workload-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/manager/workload",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

afterEach(() => vi.restoreAllMocks());

async function pickSara() {
  await userEvent.click((await person("Omer Farooq")).button);
  await userEvent.click(
    await screen.findByRole("button", { name: "Reassign NR_0412_2" }, WAIT),
  );
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Sara Nasser" }, WAIT),
  );
}

describe("H2 · Team workload", () => {
  it("H2 shows each person's workload", async () => {
    openWorkload();
    const open = await card(/Open issues/);
    expect(open).toHaveTextContent("31");
    expect(open).toHaveTextContent("18 not assigned");
    expect(await card(/Waiting for approval/)).toHaveTextContent("3Oldest 2 h");
    expect(await card(/Approval turnaround/)).toHaveTextContent(
      "45 minMedian, last 14 days",
    );
    expect((await person("Omer Farooq")).row).toHaveTextContent("6102 dissue");
    expect((await person("Muhammad Aziz")).row).toHaveTextContent(
      "0032 happroval1 h",
    );
    expect((await person("Not assigned")).row).toHaveTextContent("18");
    expect(
      screen.getByText("Waiting times to 08:40 · Asia/Riyadh"),
    ).toBeInTheDocument();
  });

  it("H2 shows a dash for missing turnaround", async () => {
    openWorkload();
    const { row } = await person("Omer Farooq");
    const cell = within(row).getAllByRole("cell")[4];
    expect(cell).toHaveTextContent("—");
    expect(cell).toHaveTextContent("No approvals decided in the last 14 days");
    expect(cell?.textContent).not.toMatch(/^0/);
  });

  it("H2 opens one queue at a time", async () => {
    openWorkload();
    await userEvent.click((await person("Omer Farooq")).button);
    const omer = await screen.findByRole(
      "region",
      { name: "Open issues for Omer Farooq" },
      WAIT,
    );
    expect(omer).toHaveTextContent("Open issues · Omer Farooq · 6");
    expect(await within(omer).findByText("NR_0412_2", {}, WAIT)).toBeVisible();
    expect(omer).toHaveTextContent("PSCell change success");
    expect(omer).toHaveTextContent("Critical");
    await userEvent.click((await person("Sara Nasser")).button);
    const sara = { name: "Open issues for Sara Nasser" };
    expect(await screen.findByRole("region", sara, WAIT)).toBeVisible();
    expect(
      screen.queryByRole("region", { name: "Open issues for Omer Farooq" }),
    ).not.toBeInTheDocument();
  });

  it("H2 shows ten of the unassigned queue", async () => {
    openWorkload();
    await userEvent.click((await person("Not assigned")).button);
    const queue = await screen.findByRole(
      "region",
      { name: "Open issues for Not assigned" },
      WAIT,
    );
    const showing = await within(queue).findByText(
      "Showing 10 of 18",
      {},
      WAIT,
    );
    expect(showing).toBeVisible();
    expect(
      within(queue).getByRole("link", { name: "Open all in worklist" }),
    ).toBeVisible();
  });

  it("H2 reassigns an issue", async () => {
    openWorkload();
    const send = vi.spyOn(teamWorkloadService, "reassign");
    await pickSara();
    const done = await screen.findByText(
      "Reassigned NR_0412_2 to Sara Nasser",
      {},
      WAIT,
    );
    expect(done).toBeVisible();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[3].idempotencyKey).toEqual(expect.any(String));
    const omer = { name: "Open issues for Omer Farooq" };
    await waitFor(
      () => expect(screen.getByRole("region", omer)).toHaveTextContent("· 5"),
      WAIT,
    );
    expect(screen.queryByRole("link", { name: "NR_0412_2" })).toBeNull();
    expect((await person("Sara Nasser")).row).toHaveTextContent("5");
    expect(await card(/Open issues/)).toHaveTextContent("31");
  });

  it("H2 handles a changed issue", async () => {
    openWorkload({ variant: "workloadConflict" });
    await pickSara();
    const changed = "Someone changed NR_0412_2. The list has been refreshed.";
    expect(await screen.findByText(changed, {}, WAIT)).toBeVisible();
    expect(
      await screen.findByRole("link", { name: "NR_0412_2" }, WAIT),
    ).toBeVisible();
  });

  it("H2 sorts by one column", async () => {
    openWorkload();
    await person("Omer Farooq");
    expect(names()).toEqual([
      "Omer Farooq",
      "Bilal Ahmed",
      "Sara Nasser",
      "Muhammad Aziz",
      "Not assigned",
    ]);
  });

  it("H2 sorts by one column: the address sets it", async () => {
    openWorkload({ search: "sort=-open_issues" });
    await person("Omer Farooq");
    expect(names()).toEqual([
      "Omer Farooq",
      "Sara Nasser",
      "Bilal Ahmed",
      "Muhammad Aziz",
      "Not assigned",
    ]);
    const sort = screen.getByRole("combobox", { name: "Sort by" });
    expect(sort).toHaveTextContent("Open issues, most first");
  });
});
// H2's tests: the figures, a dash for no turnaround, one queue at a time, reassigning with its conflict, and sorting.
