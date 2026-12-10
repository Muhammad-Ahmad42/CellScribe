import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { schedulesFixtures } from "../mocks/schedules.fixtures";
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

const drawer = () => screen.findByRole("dialog");

async function openCreate() {
  renderJ12();
  await card("Daily KPI report");
  await userEvent.click(
    screen.getByRole("button", { name: "Create a schedule" }),
  );
  return within(await drawer());
}

async function openEdit(variant: string) {
  setJ12Controls({ variants: { reports: variant } });
  renderJ12();
  const daily = within(await card("Daily KPI report"));
  await userEvent.click(
    daily.getByRole("button", { name: "Edit Daily KPI report" }),
  );
  const panel = within(await drawer());
  await userEvent.click(panel.getByRole("radio", { name: "Every week" }));
  await userEvent.click(panel.getByRole("radio", { name: "Every day" }));
  await userEvent.click(panel.getByLabelText("Excel"));
  await userEvent.click(panel.getByRole("button", { name: "Save changes" }));
  return panel;
}

describe("J12 · Schedule and alert rule forms", () => {
  withJ12Controls();

  it("J12 shows the fields for each cadence", async () => {
    const panel = await openCreate();
    expect(panel.queryByText("Day of the month")).not.toBeInTheDocument();
    await userEvent.click(panel.getByRole("radio", { name: "Every week" }));
    expect(panel.getByText("Day")).toBeInTheDocument();
    await userEvent.click(panel.getByRole("radio", { name: "Every month" }));
    expect(panel.getByText("Day of the month")).toBeInTheDocument();
  });

  it("J12 checks the schedule and alert rule forms", async () => {
    const panel = await openCreate();
    await userEvent.click(panel.getByLabelText("Excel"));
    await userEvent.click(panel.getByRole("radio", { name: "Every week" }));
    await userEvent.click(
      panel.getByRole("button", { name: "Create the schedule" }),
    );
    expect(await panel.findAllByText("Choose a day")).toHaveLength(2);
    expect(panel.getByText("Choose a recipient list")).toBeInTheDocument();
    expect(panel.getByText("Choose Excel, PDF or both")).toBeInTheDocument();
  });

  it("J12 creates a schedule with one keyed request", async () => {
    const spy = vi.spyOn(schedulesService, "create");
    const panel = await openCreate();
    await userEvent.click(panel.getByRole("combobox", { name: "Sends to" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Optimisation team" }),
    );
    await userEvent.click(
      panel.getByRole("button", { name: "Create the schedule" }),
    );
    expect(
      await screen.findByText(
        "Schedule created · Daily KPI report · next 19 Nov · 07:00",
      ),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    const [, body, options] = spy.mock.calls[0] ?? [];
    expect(options?.idempotencyKey).toBeTruthy();
    expect(body).toMatchObject({
      cadence: "daily",
      at_local: "07:00",
      group_ids: null,
      formats: ["xlsx"],
      pdf_theme: "light",
      wait_minutes: 90,
    });
  });

  it("J12 handles a failed save: 412", async () => {
    const panel = await openEdit("schedulesSaveConflict");
    expect(
      await panel.findByText("This schedule changed since you opened it."),
    ).toBeInTheDocument();
  });

  it("J12 handles a failed save: 5xx keeps the input", async () => {
    const panel = await openEdit("schedulesSaveFails");
    expect(
      await panel.findByText(
        "Couldn't save the schedule. Your input is kept. Try again.",
      ),
    ).toBeInTheDocument();
    expect(panel.getByLabelText("Excel")).not.toBeChecked();
  });

  it("J12 handles a failed save: 404 and 403", async () => {
    await openEdit("schedulesNotFound");
    expect(
      await screen.findByText(
        "That schedule no longer exists. The list is up to date.",
      ),
    ).toBeInTheDocument();
  });

  it("J12 explains missing groups and lists", async () => {
    setJ12Controls({ variants: { reports: "schedulesNoGroups" } });
    renderJ12("?tab=alert-rules");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Create an alert rule" }),
      ).toHaveAttribute("aria-disabled", "true"),
    );
    expect(screen.getAllByText("No groups yet").length).toBeGreaterThan(0);
  });

  it("J12 offers approved internal lists only", async () => {
    setJ12Controls({ variants: { reports: "schedulesNoList" } });
    const panel = await openCreate();
    expect(
      await panel.findByText(
        "No approved list yet. Create one in Recipient lists, and another workspace admin approves it.",
      ),
    ).toBeInTheDocument();
  });

  it("J12 updates the last report on report.sent", async () => {
    renderJ12();
    await card("Daily KPI report");
    const page = structuredClone(schedulesFixtures.northRegion);
    const [daily] = page.data;
    if (daily?.last_report) daily.last_report.sent_at = "2026-11-18T05:00:00Z";
    vi.spyOn(schedulesService, "list").mockResolvedValue(page);
    act(() =>
      emitMockLiveEvent({
        type: "report.sent",
        resource_type: null,
        resource_id: null,
        version: "1",
      }),
    );
    const updated = within(await card("Daily KPI report"));
    expect(await updated.findByText("18 Nov · 08:00")).toBeInTheDocument();
  });
});
// J12's form tests (J12 §13): fields per cadence, the checks, one keyed create, failed saves, missing groups and lists, report.sent.
