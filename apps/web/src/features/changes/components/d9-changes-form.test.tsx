import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dropAllDrafts } from "@/lib/drafts";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  openChanges,
  registerButton,
  rowOf,
  WAIT,
} from "../mocks/changes-test-kit";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/",
}));

const ENGINEER = { ...DEFAULT_CONTROLS, rolePreset: "engineer" };

async function openForm() {
  const opened = openChanges();
  await rowOf("X2 link repaired on ring R-12");
  await opened.user.click(await registerButton());
  const form = await screen.findByRole("form", { name: "Register a change" });
  return { ...opened, form };
}

describe("D9 · Changes · register", () => {
  beforeEach(() => {
    setMockControls(ENGINEER);
    holdReferenceMorning();
    dropAllDrafts();
    push.mockReset();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D9 opens the form with focus on What changed", async () => {
    const { form } = await openForm();
    expect(
      within(form).getByRole("textbox", { name: "What changed" }),
    ).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Register a change" }),
    ).toBeNull();
  });

  it("D9 shows validation messages under the fields", async () => {
    const { user, form } = await openForm();
    const summary = within(form).getByRole("textbox", { name: "What changed" });
    await user.type(summary, "x".repeat(201));
    await user.clear(within(form).getByRole("spinbutton", { name: "Window" }));
    await user.type(
      within(form).getByRole("spinbutton", { name: "Window" }),
      "31",
    );
    await user.click(
      within(form).getByRole("button", { name: "Register change" }),
    );
    for (const message of [
      "Keep it to 200 characters.",
      "Add at least one cell.",
      "Enter the date of the change.",
      "Enter the time of the change, such as 14:00.",
      "Enter a whole number of days from 1 to 30.",
    ]) {
      expect(await within(form).findByText(message)).toBeVisible();
    }
    expect(summary).toHaveValue("x".repeat(201));
    expect(summary).toHaveAttribute("aria-invalid", "true");
  });

  it("D9 puts a 422 cell on Cells", async () => {
    setMockControls({
      ...ENGINEER,
      variants: { changes: "changesUnknownCell" },
    });
    const { user, form } = await openForm();
    await user.type(
      within(form).getByRole("textbox", { name: "What changed" }),
      "Tilt +1° on NR_0412_2",
    );
    const cells = within(form).getByRole("combobox", { name: "Cells" });
    await user.type(cells, "NR_0412_2");
    await user.click(
      await screen.findByRole("option", { name: "NR_0412_2" }, WAIT),
    );
    expect(
      within(form).getByRole("list", { name: "Chosen cells" }),
    ).toHaveTextContent("NR_0412_2");
    const date = form.querySelector<HTMLInputElement>('input[name="date"]');
    const time = form.querySelector<HTMLInputElement>('input[name="time"]');
    await user.type(date as HTMLInputElement, "2026-11-17");
    await user.type(time as HTMLInputElement, "14:00");
    await user.click(
      within(form).getByRole("button", { name: "Register change" }),
    );
    expect(
      await within(form).findByText(
        "No cell called NR_0412_2 in this workspace.",
        {},
        WAIT,
      ),
    ).toBeVisible();
    expect(push).not.toHaveBeenCalled();
  });

  it("D9 shows the failure banner and keeps the entries", async () => {
    setMockControls({
      ...ENGINEER,
      variants: { changes: "changesRegisterTimeout" },
    });
    const { user, form } = await openForm();
    await user.type(
      within(form).getByRole("textbox", { name: "What changed" }),
      "PCI change",
    );
    const cells = within(form).getByRole("combobox", { name: "Cells" });
    await user.type(cells, "NR_0174");
    await screen.findByRole("option", { name: "NR_0174_1" }, WAIT);
    await user.keyboard("{Enter}");
    await user.type(
      form.querySelector('input[name="date"]') as HTMLElement,
      "2026-11-17",
    );
    await user.type(
      form.querySelector('input[name="time"]') as HTMLElement,
      "14:00",
    );
    await user.click(
      within(form).getByRole("button", { name: "Register change" }),
    );
    const banner = await within(form).findByRole("alert", {}, WAIT);
    expect(banner).toHaveTextContent(
      "Couldn't register the change. The request timed out. Nothing was lost, and your entries are kept.",
    );
    expect(
      within(form).getByRole("textbox", { name: "What changed" }),
    ).toHaveValue("PCI change");
  });
});
// Unit tests of D9's register form (D9 §13): focus on open, the field messages, a 422 cell on Cells, the failure banner.
