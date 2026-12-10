import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  holdReferenceMorning,
  renderVisits,
  resetVisits,
  WS,
  withVariant,
} from "../mocks/visits-test-kit";
import { R12_CHANGE_ID } from "../mocks/visits-people.fixtures";
import { visitsService } from "../services";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };
type User = ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  resetVisits();
  holdReferenceMorning();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetVisits();
});

const form = () => screen.findByRole("form", { name: "Plan a visit" }, WAIT);

async function openForm(user: User) {
  const header = () =>
    screen.getAllByRole("button", { name: "Plan a visit" })[0] as HTMLElement;
  await waitFor(
    () => expect(header()).not.toHaveAttribute("aria-disabled"),
    WAIT,
  );
  await user.click(header());
  return within(await form());
}

async function addCell(
  user: User,
  scope: ReturnType<typeof within>,
  name: string,
) {
  await user.type(scope.getByRole("combobox", { name: "Cells" }), name);
  await user.click(await screen.findByRole("option", { name }, WAIT));
}

async function fillAll(user: User, scope: ReturnType<typeof within>) {
  await addCell(user, scope, "NR_0412_1");
  await user.type(
    scope.getByRole("textbox", { name: "Reason" }),
    "Check coverage",
  );
  await user.type(scope.getByLabelText("Due by"), "09:00");
  await user.click(scope.getByRole("combobox", { name: "Test plan" }));
  await user.click(
    await screen.findByRole("option", { name: "Standard test" }),
  );
}

describe("K13 · Field visits, plan form", () => {
  it("K13 plans a visit", async () => {
    const user = userEvent.setup();
    const plan = vi.spyOn(visitsService, "plan");
    renderVisits(WS);
    const scope = await openForm(user);
    await fillAll(user, scope);
    await user.click(scope.getByRole("button", { name: "Plan visit" }));
    expect(await screen.findByText("Visit planned · Site 0412, 18 Nov", {}, WAIT)).toBeInTheDocument();
    expect(plan).toHaveBeenCalledTimes(1);
    expect(plan.mock.calls[0]?.[2].idempotencyKey).toBeTruthy();
    const region = await screen.findByRole(
      "region",
      { name: "Not assigned" },
      WAIT,
    );
    expect(
      within(region).getAllByText("Check coverage").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("form", { name: "Plan a visit" })).toBeNull();
  });

  it("K13 keeps the input when a check fails", async () => {
    const user = userEvent.setup();
    renderVisits(WS);
    const scope = await openForm(user);
    await user.type(
      scope.getByRole("textbox", { name: "Reason" }),
      "Check coverage",
    );
    await user.click(scope.getByRole("button", { name: "Plan visit" }));
    expect(await scope.findByText("Add at least one cell.")).toBeVisible();
    expect(scope.getByText("Enter the time, such as 09:30.")).toBeVisible();
    expect(scope.getByText("Choose a test plan.")).toBeVisible();
    expect(scope.getByRole("textbox", { name: "Reason" })).toHaveValue(
      "Check coverage",
    );
  });

  it("K13 plans a validation visit from D10", async () => {
    const user = userEvent.setup();
    renderVisits(WS, { search: `?change=${R12_CHANGE_ID}` });
    const scope = within(await form());
    const kind = scope.getByRole("button", {
      name: "Change validation",
      pressed: true,
    });
    expect(kind).toBeVisible();
    expect(scope.getByRole("textbox", { name: "Reason" })).toHaveValue(
      "Change validation",
    );
    await addCell(user, scope, "NR_0174_1");
    expect(await screen.findAllByText("Point 4", {}, WAIT)).toHaveLength(2);
    expect(screen.getAllByText("24.7012, 46.6620")).toHaveLength(2);
  });

  it("K13 plans a visit without test points", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsChangeNoPlace"));
    renderVisits(WS, { search: `?change=${R12_CHANGE_ID}` });
    const scope = within(await form());
    await addCell(user, scope, "NR_0174_1");
    expect(
      (await screen.findAllByText("Not enough data", {}, WAIT)).length,
    ).toBe(2);
    await user.type(scope.getByLabelText("Due by"), "09:00");
    await user.click(scope.getByRole("combobox", { name: "Test plan" }));
    await user.click(
      await screen.findByRole("option", { name: "Standard test" }),
    );
    await user.click(scope.getByRole("button", { name: "Plan visit" }));
    expect(await screen.findByText(/^Visit planned · Site 0174/, {}, WAIT)).toBeInTheDocument();
  });
});
describe("K13 · Field visits, plan failures", () => {
  it("K13 keeps the entries when planning fails", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsPlanFails"));
    renderVisits(WS);
    const scope = await openForm(user);
    await fillAll(user, scope);
    await user.click(scope.getByRole("button", { name: "Plan visit" }));
    expect(
      await screen.findByText(/Couldn.t plan the visit\. CellScribe didn.t answer\. Nothing was lost/, {}, WAIT),
    ).toBeInTheDocument();
    expect(scope.getByRole("textbox", { name: "Reason" })).toHaveValue("Check coverage");
  });

  it("K13 shows the wait when planning is rate limited", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsPlanRateLimited"));
    renderVisits(WS);
    const scope = await openForm(user);
    await fillAll(user, scope);
    await user.click(scope.getByRole("button", { name: "Plan visit" }));
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds.", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("K13 places a refused cell and engineer on their fields", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsPlanRefused"));
    renderVisits(WS);
    const scope = await openForm(user);
    await fillAll(user, scope);
    await user.click(scope.getByRole("combobox", { name: "Field engineer (optional)" }));
    await user.click(await screen.findByRole("option", { name: "Sara Example" }));
    await user.click(scope.getByRole("button", { name: "Plan visit" }));
    expect(await scope.findByText("No cell called NR_0412_1 in this workspace.")).toBeInTheDocument();
    expect(scope.getByText("Sara Example isn't a field engineer here any more. Choose someone else.")).toBeInTheDocument();
  });

  it("K13 says when there are no field engineers", async () => {
    const user = userEvent.setup();
    resetVisits(withVariant("visitsNoEngineers"));
    renderVisits(WS);
    const scope = await openForm(user);
    expect(
      await scope.findByText(/^No field engineers in this workspace yet\. Plan the visit now/),
    ).toBeInTheDocument();
  });
});
// Unit tests of K13's plan form (K13 §13, criteria 4 to 6): planning once with a key, kept input, the four points, no points and failures.
