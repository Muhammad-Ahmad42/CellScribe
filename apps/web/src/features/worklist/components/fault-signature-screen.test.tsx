import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  testFaultSignatureWords,
  testSignatureAccess,
} from "../mocks/fault-signature-test-kit";
import {
  renderWorklist,
  type RenderOptions,
  setWorklistControls,
  WS,
} from "../mocks/worklist-test-kit";
import { FaultSignatureScreen } from "./fault-signature-screen";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/fault-signatures",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

const open = (options: RenderOptions = {}) =>
  renderWorklist(
    <FaultSignatureScreen
      workspaceId={WS}
      words={testFaultSignatureWords}
      accessWords={testSignatureAccess}
    />,
    options,
  );

const grid = () =>
  within(screen.getByRole("table", { name: "Fault signatures" }));

const disclosures = () =>
  grid().getAllByRole("button", { name: /cells? today|count unavailable/ });

const first = () =>
  grid().getByRole("button", { name: /^Transport · X2 degradation/ });

const rowOf = (name: RegExp) =>
  grid().getByRole("button", { name }).closest("tr");

beforeEach(() => {
  setWorklistControls();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

describe("D7 fault signatures", () => {
  it("D7 lists fault signatures sorted by today's count", async () => {
    open();
    await screen.findByRole("table", { name: "Fault signatures" }, WAIT);
    const list = disclosures().map((button) => button.textContent);
    expect(list[0]).toBe("Transport · X2 degradation");
    expect(list).toHaveLength(8);
    const first = rowOf(/^Transport · X2 degradation/);
    expect(first).toHaveTextContent("23 cells");
    expect(first).toHaveTextContent("4 times");
    expect(first).toHaveTextContent("17 Nov 2026");
    expect(screen.getByText(/Counts to 17 Nov 2026 · 23:00/)).toBeVisible();
  });

  it("D7 filters by family through the address", async () => {
    const onUrlUpdate = vi.fn();
    open({ onUrlUpdate });
    await screen.findByRole("table", {}, WAIT);
    await userEvent.click(screen.getByRole("combobox", { name: "Family" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Transport" }),
    );
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).toContain(
      "family=transport",
    );
    await waitFor(() => expect(disclosures()).toHaveLength(1));
    expect(screen.getByRole("status")).toHaveTextContent("Showing 1 rule");
  });

  it("D7 shows a rule's KPI conditions", async () => {
    open();
    await screen.findByRole("table", {}, WAIT);
    await userEvent.click(first());
    const panel = await grid().findByRole("region", {
      name: "Transport · X2 degradation",
    });
    expect(within(panel).getByText("3 conditions")).toBeVisible();
    expect(within(panel).getByText("X2 setup success")).toBeVisible();
    expect(within(panel).getByText("Below 95%")).toBeVisible();
    expect(await within(panel).findByText("NR_0412_2", {}, WAIT)).toBeVisible();
  });

  it("D7 never shows a missing count as zero", async () => {
    setWorklistControls({ scenario: "partial" });
    open();
    await screen.findByText("Some counts are missing.", {}, WAIT);
    const row = rowOf(/^Coverage · Weak coverage/);
    expect(row).not.toHaveTextContent(/\b0\b/);
    expect(row).toHaveTextContent("Couldn't count this rule.");
    const never = rowOf(/^Power · Site power loss, 0 cells/);
    expect(never).toHaveTextContent("0 cells");
    expect(never).toHaveTextContent("0 times");
  });

  it("D7 shows the stale banner", async () => {
    setWorklistControls({ scenario: "stale" });
    open();
    expect(await screen.findByText("Counts may be out of date.", {}, WAIT));
    expect(screen.getByText(/The last data arrived 15 Nov · /)).toBeVisible();
  });

  it("D7 shows access denied without the capability", async () => {
    setWorklistControls({ scenario: "no_permission" });
    open();
    expect(await screen.findByText("You can't open this page", {}, WAIT));
  });

  it("D7 shows the error state and retries", async () => {
    setWorklistControls({ scenario: "error" });
    open();
    expect(
      await screen.findByText("Couldn't load the fault signatures", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText(/Nothing was lost\./)).toBeVisible();
    setWorklistControls({ scenario: "default" });
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByRole("table", {}, WAIT);
  });

  it("D7 shows its empty-filter form", async () => {
    setWorklistControls({ scenario: "empty" });
    open({ search: "?family=power" });
    expect(
      await screen.findByText("No rules in Power", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear filter" })).toBeVisible();
  });

  it("D7 says when a rule's issues fail and keeps the table", async () => {
    setWorklistControls({ variants: { worklist: "signatureIssuesFail" } });
    open();
    await screen.findByRole("table", {}, WAIT);
    await userEvent.click(first());
    expect(
      await grid().findByText("Couldn't load the issues", {}, WAIT),
    ).toBeVisible();
    expect(disclosures()).toHaveLength(8);
  });
});
// D7's screen tests: the list, family filter, conditions, missing counts, stale, denied, error and empty forms.
