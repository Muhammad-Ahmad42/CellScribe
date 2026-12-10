import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { saveFile } from "@/lib/files/save-file";

import { leaveForProvider } from "../lib/plans-leave";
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
vi.mock("@/lib/files/save-file", () => ({ saveFile: vi.fn() }));
vi.mock("../lib/plans-leave", () => ({
  leaveForProvider: vi.fn(() => true),
}));

const WAIT = { timeout: 4000 };

beforeEach(() => setPlansControls());
afterEach(() => {
  cleanup();
  resetPlans();
  vi.clearAllMocks();
});

const invoiceTable = async () =>
  within(await screen.findByRole("table", { name: "Invoices" }, WAIT));

async function openPanel(plan?: string) {
  const user = userEvent.setup();
  renderPlans();
  await user.click(
    await screen.findByRole("button", { name: "Change plan" }, WAIT),
  );
  if (plan) {
    await user.click(screen.getByRole("combobox", { name: "New plan" }));
    await user.click(await screen.findByRole("option", { name: plan }));
  }
  return user;
}

describe("J18 · Plans and usage writes", () => {
  it("J18 changes the plan", async () => {
    const user = await openPanel("Cloud annual");
    const panel = screen.getByRole("form", { name: "Change plan" });
    expect(within(panel).getByText("$0.40 per cell per month")).toBeVisible();
    expect(within(panel).getByText("5,000 cells")).toBeVisible();
    expect(within(panel).getByText("1 Dec 2026")).toBeVisible();
    await user.click(
      within(panel).getByRole("button", { name: "Change to Cloud annual" }),
    );
    expect(
      await screen.findByText("Plan change requested · Cloud annual", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Cloud annual starts on 1 Dec 2026\./, {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Change plan" })).toBeNull();
    expect(screen.getByRole("button", { name: "Change plan" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("J18 checks the chosen plan", async () => {
    const user = await openPanel();
    await user.click(screen.getByRole("button", { name: "Confirm change" }));
    expect(await screen.findByText("Choose a plan.")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "New plan" }));
    await user.click(
      await screen.findByRole("option", { name: "Cloud monthly" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Change to Cloud monthly" }),
    );
    expect(
      await screen.findByText("You're already on this plan."),
    ).toBeInTheDocument();
  });

  it("J18 keeps the choice when the change fails", async () => {
    setPlansControls(withVariant("plansChangeError"));
    const user = await openPanel("Cloud annual");
    await user.click(
      screen.getByRole("button", { name: "Change to Cloud annual" }),
    );
    expect(
      await screen.findByText("Couldn't change the plan", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "New plan" }),
    ).toHaveTextContent("Cloud annual");
  });

  it("J18 hands payment to the hosted page", async () => {
    const user = await openPanel("Cloud plus");
    await user.click(
      screen.getByRole("button", { name: "Change to Cloud plus" }),
    );
    await waitFor(() =>
      expect(leaveForProvider).toHaveBeenCalledWith(
        "https://pay.example/session/cs_test_plan",
      ),
    );
    expect(screen.queryByLabelText(/card number/i)).toBeNull();
    const user2 = userEvent.setup();
    await user2.click(screen.getByRole("button", { name: /Update card/ }));
    await waitFor(() =>
      expect(leaveForProvider).toHaveBeenCalledWith(
        "https://pay.example/session/cs_test_card",
      ),
    );
  });

  it("J18 handles the return from the payment page", async () => {
    const updates = vi.fn();
    renderPlans({ search: "?payment=updated", onUrlUpdate: updates });
    const neutral = "Back from the payment page. No card change was found.";
    expect(await screen.findByText(neutral, {}, WAIT)).toBeInTheDocument();
    expect(screen.queryByText("Card updated")).toBeNull();
    await waitFor(() => expect(updates).toHaveBeenCalled());
    expect(updates.mock.calls.at(-1)?.[0].searchParams.has("payment")).toBe(
      false,
    );
    expect(screen.getAllByText(neutral)).toHaveLength(1);
    cleanup();
    renderPlans({ search: "?payment=cancelled" });
    expect(
      await screen.findByText("Card not changed", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("J18 downloads an invoice", async () => {
    const user = userEvent.setup();
    renderPlans();
    await user.click(
      (await invoiceTable()).getByRole("button", {
        name: "Download INV-2026-011",
      }),
    );
    await waitFor(() => expect(saveFile).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText("Invoice INV-2026-011 downloaded"),
    ).toBeInTheDocument();
  });

  it("J18 shows a failed download with Retry", async () => {
    setPlansControls(withVariant("plansDownloadError"));
    const user = userEvent.setup();
    renderPlans();
    await user.click(
      (await invoiceTable()).getByRole("button", {
        name: "Download INV-2026-011",
      }),
    );
    expect(
      await screen.findByText("Couldn't download the invoice"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(saveFile).not.toHaveBeenCalled();
  });

  it("J18 shows more invoices", async () => {
    setPlansControls(withVariant("plansInvoicesLong"));
    const user = userEvent.setup();
    renderPlans();
    const table = await screen.findByRole("table", { name: "Invoices" }, WAIT);
    expect(within(table).getAllByRole("row")).toHaveLength(51);
    await user.click(screen.getByRole("button", { name: "Show more" }));
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(61),
    );
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("J18 explains the disabled actions", async () => {
    setPlansControls(withVariant("plansNoBilling"));
    renderPlans();
    const change = await screen.findByRole(
      "button",
      { name: "Change plan" },
      WAIT,
    );
    const card = screen.getByRole("button", { name: /Update card/ });
    const download = within(
      screen.getByRole("table", { name: "Invoices" }),
    ).getByRole("button", { name: "Download INV-2026-011" });
    for (const button of [change, card, download]) {
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).toHaveAccessibleDescription("Ask an organisation admin.");
    }
    change.focus();
    expect(change).toHaveFocus();
  });
});
// Unit tests of J18's writes (J18 §13, AC 6 to 10): the plan change, the hosted pages, downloads and disabled actions.
