import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderPlans,
  resetPlans,
  setPlansControls,
  withVariant,
} from "../mocks/plans-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/plans",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const card = (name: string) => screen.findByRole("region", { name }, WAIT);

beforeEach(() => setPlansControls());
afterEach(() => {
  cleanup();
  resetPlans();
});

describe("J18 · Plans and usage", () => {
  it("J18 shows the plan", async () => {
    renderPlans();
    const plan = within(await card("Plan"));
    expect(plan.getByText("Cloud monthly")).toBeVisible();
    expect(plan.getByText("Active")).toBeVisible();
    expect(plan.getByText("1 Nov to 30 Nov 2026")).toBeVisible();
    expect(plan.getByText("1 Dec 2026")).toBeVisible();
    expect(plan.getByText("$0.50 per cell per month")).toBeVisible();
    const limits = within(await card("Feature limits"));
    expect(limits.getByText("1,596 of 5,000 cells")).toBeVisible();
    expect(limits.getByText("Included")).toBeVisible();
    const bar = limits.getAllByRole("progressbar")[0];
    expect(bar).toHaveAttribute("aria-valuenow", "1596");
    expect(bar).toHaveAttribute("aria-valuemax", "5000");
    const payment = within(await card("Payment method"));
    expect(
      payment.getByText("Visa ending 4242 · Expires 08/2028"),
    ).toBeVisible();
    expect(payment.queryByRole("textbox")).toBeNull();
  });

  it("J18 shows usage by period through the address", async () => {
    renderPlans();
    const usage = within(await card("Usage"));
    const table = await usage.findByRole("table", {
      name: "Usage by workspace",
    });
    expect(within(table).getByText("North region")).toBeVisible();
    expect(within(table).getByText("956")).toBeVisible();
    expect(within(table).getByText("1,596")).toBeVisible();
    cleanup();
    renderPlans({ search: "?period=2026-10" });
    const october = await screen.findByRole(
      "table",
      { name: "Usage by workspace" },
      WAIT,
    );
    expect(within(october).getByText("940")).toBeVisible();
    expect(within(october).getByText("1,550")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveTextContent(
      "October 2026",
    );
  });

  it("J18 tells zero from missing", async () => {
    setPlansControls(withVariant("plansUsagePartial"));
    renderPlans();
    const table = await screen.findByRole(
      "table",
      { name: "Usage by workspace" },
      WAIT,
    );
    const south = within(table).getByRole("row", { name: /South region/ });
    expect(
      within(south).getAllByText("Not counted yet").length,
    ).toBeGreaterThan(0);
    expect(within(south).getByText("640")).toBeVisible();
    expect(within(south).queryByText("0")).toBeNull();
    expect(south).toHaveTextContent("—");
  });

  it("J18 shows its states: pilot", async () => {
    setPlansControls(withVariant("plansPilot"));
    renderPlans();
    expect(
      await screen.findByText("Your pilot ends on 17 Dec 2026.", {}, WAIT),
    ).toBeVisible();
    const plan = within(await card("Plan"));
    expect(plan.getAllByText("Pilot")).toHaveLength(2);
    expect(plan.getByRole("button", { name: "Choose a plan" })).toBeVisible();
    expect(plan.getByText("Pilot ends")).toBeVisible();
  });

  it("J18 shows its states: pending, payment due and invoice billing", async () => {
    setPlansControls(withVariant("plansChangePending"));
    renderPlans();
    expect(
      await screen.findByText(/Cloud annual starts on 1 Dec 2026\./, {}, WAIT),
    ).toBeVisible();
    const change = screen.getByRole("button", { name: "Change plan" });
    expect(change).toHaveAttribute("aria-disabled", "true");
    expect(change).toHaveAccessibleDescription("A change is already waiting.");
    cleanup();
    setPlansControls(withVariant("plansPastDue"));
    renderPlans();
    expect(
      await screen.findByText("The last payment didn't go through.", {}, WAIT),
    ).toBeVisible();
    expect(screen.getAllByText("Payment due").length).toBeGreaterThan(0);
    cleanup();
    setPlansControls(withVariant("plansInvoiceBilled"));
    renderPlans();
    const payment = within(await card("Payment method"));
    expect(payment.getByText("Billed by invoice")).toBeVisible();
    expect(payment.queryByRole("button", { name: /Update card/ })).toBeNull();
    expect(screen.getAllByText("Invoice").length).toBeGreaterThan(0);
  });

  it("J18 shows its states: no plan, partial usage and empty invoices", async () => {
    setPlansControls(withVariant("plansNoPlan"));
    renderPlans();
    expect(
      await screen.findByText("No plan on this organisation", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("Self-hosted installs run on a licence file."),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Open licence" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Usage" })).toBeNull();
    cleanup();
    setPlansControls(withVariant("plansUsagePartial"));
    renderPlans();
    expect(
      await screen.findByText(
        "Usage for 17 Nov 2026 isn't counted yet.",
        {},
        WAIT,
      ),
    ).toBeVisible();
    cleanup();
    setPlansControls(withVariant("plansInvoicesEmpty"));
    renderPlans();
    const invoices = within(await card("Invoices"));
    expect(await invoices.findByText("No invoices yet")).toBeVisible();
    expect(
      invoices.getByText(
        "Your first invoice appears after your first billing date.",
      ),
    ).toBeVisible();
  });

  it("J18 shows its states: loading and a card that fails alone", async () => {
    setPlansControls({ scenario: "slow" });
    renderPlans();
    expect(
      screen.getByRole("heading", { name: "Plans and usage" }),
    ).toBeVisible();
    expect(document.querySelector("[aria-busy='true']")).not.toBeNull();
    cleanup();
    setPlansControls(withVariant("plansInvoicesError"));
    renderPlans();
    const invoices = within(await card("Invoices"));
    expect(
      await invoices.findByText("Couldn't load the invoices", {}, WAIT),
    ).toBeVisible();
    expect(invoices.getByRole("button", { name: "Retry" })).toBeVisible();
    expect(within(await card("Plan")).getByText("Cloud monthly")).toBeVisible();
  });
});
// Unit tests of J18's reads (J18 §13, AC 3 to 5 and 11): the plan, usage by period, a missing figure, and each state's copy.
