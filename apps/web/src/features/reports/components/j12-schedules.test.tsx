import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  card,
  renderJ12,
  setJ12Controls,
  withJ12Controls,
} from "../mocks/schedules-test-kit";
import { schedulesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/schedules",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

describe("J12 · Schedules and alert rules", () => {
  withJ12Controls();

  it("J12 lists schedules with their next time", async () => {
    renderJ12();
    const daily = within(await card("Daily KPI report"));
    expect(daily.getByText("Daily report")).toBeInTheDocument();
    expect(daily.getByText("Active")).toBeInTheDocument();
    expect(
      daily.getByText(
        "Every day at 07:00 · All cells · to Optimisation team · Excel and PDF",
      ),
    ).toBeInTheDocument();
    expect(daily.getByText("19 Nov · 07:00")).toBeInTheDocument();
    expect(daily.getByText("18 Nov · 07:00")).toBeInTheDocument();
    const weekly = within(await card("Weekly KPI report"));
    expect(
      weekly.getByText(
        "Every Monday at 07:00 · All cells · to Optimisation team · Excel",
      ),
    ).toBeInTheDocument();
    const monthly = within(await card("Monthly KPI report"));
    expect(
      monthly.getByText(
        "On the 1st of each month at 07:00 · All cells · to Optimisation team · PDF",
      ),
    ).toBeInTheDocument();
    expect(monthly.getByText("1 Dec · 07:00")).toBeInTheDocument();
    const paused = within(await card("North cluster weekly"));
    expect(paused.getByText("Paused")).toBeInTheDocument();
    expect(
      paused.getByText("Paused by Ali Example on 10 Nov"),
    ).toBeInTheDocument();
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
    expect(screen.getByRole("tab", { name: /Schedules.*4/ })).toBeVisible();
  });

  it("J12 lists alert rules with their limits", async () => {
    renderJ12("?tab=alert-rules");
    const north = within(
      await card("North cluster · PSCell change success below 70%"),
    );
    expect(
      north.getByText("Checked each day · to RAN optimisation"),
    ).toBeInTheDocument();
    expect(north.getByText("18 Nov · 06:45")).toBeInTheDocument();
    const south = within(await card("South cluster · Call drop rate above 2%"));
    expect(south.getByText("Not sent yet")).toBeInTheDocument();
    const central = within(await card("Central · DL throughput below 50 Mbps"));
    expect(
      central.getByText("Paused by Ali Example on 12 Nov"),
    ).toBeInTheDocument();
  });

  it("J12 keeps its tab in the URL", async () => {
    renderJ12("?tab=alert-rules");
    expect(
      await screen.findByRole("button", { name: "Create an alert rule" }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: /Schedules/ }));
    expect(
      await screen.findByRole("button", { name: "Create a schedule" }),
    ).toBeVisible();
  });

  it("J12 opens Schedules for an unknown tab", async () => {
    renderJ12("?tab=other");
    expect(await card("Daily KPI report")).toBeInTheDocument();
  });

  it("J12 pauses and resumes a schedule", async () => {
    const spy = vi.spyOn(schedulesService, "setPaused");
    renderJ12();
    const daily = within(await card("Daily KPI report"));
    await userEvent.click(
      daily.getByRole("button", { name: "Pause Daily KPI report" }),
    );
    expect(
      await screen.findByText("Schedule paused · Daily KPI report"),
    ).toBeInTheDocument();
    expect(spy.mock.calls[0]?.[3].ifMatch).toBe('"3"');
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(
      await screen.findByText(
        "Schedule resumed · Daily KPI report · next 19 Nov · 07:00",
      ),
    ).toBeInTheDocument();
    expect(spy.mock.calls[1]?.[2]).toBe(false);
    expect(spy.mock.calls[1]?.[3].ifMatch).toBe('"4"');
  });

  it("J12 shows view only and Access denied", async () => {
    setJ12Controls({ rolePreset: "manager" });
    renderJ12();
    expect(await screen.findByText("View only.")).toBeInTheDocument();
    const daily = within(await card("Daily KPI report"));
    expect(
      daily.queryByRole("button", { name: "Pause Daily KPI report" }),
    ).toBeNull();
    await userEvent.click(
      daily.getByRole("button", { name: "Edit Daily KPI report" }),
    );
    expect(
      await screen.findByText(
        "View only. These settings can't be changed with your role.",
      ),
    ).toBeInTheDocument();
  });

  it("J12 shows A8 without schedules.read", async () => {
    setJ12Controls({ scenario: "no_permission" });
    renderJ12();
    await waitFor(() =>
      expect(screen.queryByRole("article")).not.toBeInTheDocument(),
    );
    expect(await screen.findByRole("heading", { level: 1 })).toBeVisible();
  });

  it("J12 shows its empty and error states", async () => {
    setJ12Controls({ scenario: "empty" });
    renderJ12();
    expect(await screen.findByText("No schedules yet")).toBeInTheDocument();
  });

  it("J12 shows its error state", async () => {
    setJ12Controls({ scenario: "error" });
    renderJ12();
    expect(
      await screen.findByText("Couldn't load the schedules"),
    ).toBeInTheDocument();
  });

  it("J12 shows the empty alert rules", async () => {
    setJ12Controls({ variants: { reports: "schedulesNoRules" } });
    renderJ12("?tab=alert-rules");
    expect(await screen.findByText("No alert rules yet")).toBeInTheDocument();
  });
});
// J12's list tests (J12 §13): schedules and rules on their cards, the tab in the URL, pause with Undo, view only, A8, empty and error.
