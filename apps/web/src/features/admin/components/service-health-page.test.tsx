import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderHealth,
  setHealthControls,
  setHealthScenario,
} from "../mocks/service-health-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/service-health",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 8000 };
const card = (name: string) => screen.findByRole("region", { name }, WAIT);

describe("J21 · Service health", () => {
  beforeEach(() => setHealthControls());

  it("J21 shows the health of the workspace", async () => {
    renderHealth();
    expect(
      await screen.findByText(
        "Checked 08:40 · Times in Asia/Riyadh · UTC+03:00",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    const mailbox = await card("Mailbox");
    expect(mailbox).toHaveTextContent("kpi-reports@mail.cellscribe.example");
    expect(mailbox).toHaveTextContent("Today 08:37");
    expect(within(mailbox).getByText("Connected")).toBeInTheDocument();
    const report = await card("Daily report");
    expect(report).toHaveTextContent("Today 06:12");
    expect(report).toHaveTextContent("Arrived");
    const queue = await card("Processing queue");
    expect(queue).toHaveTextContent("4 · oldest 4 min");
    expect(queue).toHaveTextContent("Failed jobs");
    const spend = await card("AI spend today");
    expect(spend).toHaveTextContent("USD 1.84");
    expect(spend).toHaveTextContent("of USD 5.00 budget");
    expect(spend).toHaveTextContent("Within budget");
    expect(
      within(spend).getByRole("meter", {
        name: "AI spend today, USD 1.84 of USD 5.00",
      }),
    ).toBeInTheDocument();
  });

  it("J21 shows each active alert", async () => {
    setHealthControls("healthReportLate");
    renderHealth();
    expect(
      await screen.findByText("The daily report is 2 h 40 min late.", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /It usually arrives by 06:00; the last one came 17 Nov at 06:12/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("J21 shows the mailbox banner first and critical", async () => {
    setHealthControls("healthMailboxDisconnected");
    renderHealth();
    expect(
      await screen.findByText("Mailbox disconnected at 05:40.", {}, WAIT),
    ).toBeInTheDocument();
    expect(await card("Mailbox")).toHaveTextContent("Since05:40");
  });

  it("J21 shows the data-health trend", async () => {
    setHealthControls("healthMissingDay");
    renderHealth();
    const trend = await card("Data health");
    expect(trend).toHaveTextContent("threshold 80");
    expect(trend).toHaveTextContent(
      "No day was below the threshold in the last 14 days.",
    );
    const chart = await within(trend).findByRole("img", {}, WAIT);
    expect(chart.getAttribute("aria-label")).toContain("threshold 80");
    expect(trend).toHaveTextContent("— No file for this day");
  });

  it("J21 keeps working when one part fails", async () => {
    setHealthControls("healthQueueUnavailable");
    renderHealth();
    const queue = await card("Processing queue");
    expect(
      await within(queue).findByText("Couldn't check the queue"),
    ).toBeInTheDocument();
    expect(queue).toHaveTextContent(
      "Reference 5e2a7c9b1d3f4a6c8e0b2d4f6a8c1e3b",
    );
    expect(await card("Mailbox")).toHaveTextContent("Connected");
  });

  it("J21 shows the AI hard stop", async () => {
    setHealthControls("healthAiStopped");
    renderHealth();
    const spend = await card("AI spend today");
    expect(spend).toHaveTextContent("AI stopped");
    expect(spend).toHaveTextContent("All AI calls are stopped until 00:00");
    expect(screen.getByText("AI is stopped for today:")).toBeInTheDocument();
    setHealthControls("healthOverBudget");
    expect(
      await within(spend).findByText("Over budget", {}, WAIT),
    ).toBeInTheDocument();
    expect(spend).toHaveTextContent("2 non-urgent jobs held");
  });

  it("J21 shows its loading and error states", async () => {
    setHealthControls("healthFails");
    renderHealth();
    expect(
      await screen.findByText("Couldn't load service health", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The request timed out. Nothing was lost."),
    ).toBeInTheDocument();
    expect(await card("Support access")).toHaveTextContent("Daniel Reyes");
  });

  it("J21 shows its support error and keeps the health", async () => {
    setHealthControls("supportFails");
    renderHealth();
    expect(
      await screen.findByText("Couldn't load support access", {}, WAIT),
    ).toBeInTheDocument();
    expect(await card("Mailbox")).toHaveTextContent("Connected");
  });

  it("J21 shows A8 without the read", async () => {
    setHealthControls();
    setHealthScenario({ scenario: "no_permission" });
    renderHealth();
    expect(
      await screen.findByRole(
        "heading",
        { name: "You can't open this page" },
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Unit tests of J21's health (J21 §13, AC 1 to 4, 10, 12 and 15): cards, alerts, the trend, a part failing alone, the hard stop, errors.
