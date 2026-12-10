import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderActionLibrary,
  resetActionLibrary,
  testActionLibraryWords,
  withActionLibrary,
  withActionLibraryVariant,
} from "../mocks/action-library-test-kit";
import { libraryActionsService } from "../services";

const words = testActionLibraryWords();
const X2 = "Transport · X2 link degraded";
const CHECK = "Check the X2 transport link on ring R-12";

const card = (name: string) => screen.findByRole("region", { name });

beforeEach(() => withActionLibrary());

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetActionLibrary();
});

async function openEdit() {
  const user = userEvent.setup();
  renderActionLibrary();
  await card(X2);
  await user.click(screen.getByRole("button", { name: `Edit ${CHECK}` }));
  const form = screen.getByRole("form", { name: `Edit action ${CHECK}` });
  const owner = within(form).getByRole("textbox", { name: "Owner" });
  await user.clear(owner);
  await user.type(owner, "Transport desk");
  return { user, form, owner };
}

describe("J13 Action library writes", () => {
  it("J13 adds an action", async () => {
    const create = vi.spyOn(libraryActionsService, "create");
    const user = userEvent.setup();
    renderActionLibrary();
    await card(X2);
    await user.click(
      screen.getByRole("button", { name: `Add an action for ${X2}` }),
    );
    const form = screen.getByRole("form", { name: words.form.newTitle });
    await user.type(
      within(form).getByRole("textbox", { name: "Action" }),
      "Swap the SFP on the ring",
    );
    await user.type(
      within(form).getByRole("textbox", { name: "Owner" }),
      "Field operations",
    );
    expect(
      within(form).getByText(
        "On a note: Swap the SFP on the ring · Field operations",
      ),
    ).toBeInTheDocument();
    await user.click(
      within(form).getByRole("button", { name: "Add the action" }),
    );
    expect(
      await screen.findByText("Action added · Swap the SFP on the ring"),
    ).toBeInTheDocument();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]?.[2].idempotencyKey).toBeTruthy();
    expect(within(await card(X2)).getByText("3 actions")).toBeInTheDocument();
  });

  it("J13 saves an edit and keeps input after a conflict", async () => {
    const update = vi.spyOn(libraryActionsService, "update");
    const { user, form } = await openEdit();
    await user.click(
      within(form).getByRole("button", { name: "Save the action" }),
    );
    expect(
      await screen.findByText(`Action saved · ${CHECK}`),
    ).toBeInTheDocument();
    expect(update.mock.calls[0]?.[3].ifMatch).toBe('"1"');
    expect(screen.getByText("Transport desk · procedure TR-07")).toBeVisible();
    cleanup();
    resetActionLibrary();
    withActionLibraryVariant("actionLibraryConflict");
    const again = await openEdit();
    await again.user.click(
      within(again.form).getByRole("button", { name: "Save the action" }),
    );
    expect(await screen.findByText(words.conflict.lead)).toBeInTheDocument();
    expect(again.owner).toHaveValue("Transport desk");
  });

  it("J13 retires an action after confirming", async () => {
    const user = userEvent.setup();
    renderActionLibrary();
    await card(X2);
    await user.click(screen.getByRole("button", { name: `Retire ${CHECK}` }));
    const dialog = await screen.findByRole("alertdialog", {
      name: words.retire.title,
    });
    await user.click(
      within(dialog).getByRole("button", { name: words.retire.confirm }),
    );
    expect(
      await screen.findByText(`Action retired · ${CHECK}`),
    ).toBeInTheDocument();
    expect(screen.queryByText(CHECK)).toBeNull();
    cleanup();
    renderActionLibrary("?retired=1");
    expect(await screen.findByText(CHECK)).toBeInTheDocument();
    expect(screen.getByText(words.row.retired)).toBeInTheDocument();
  });

  it("J13 validates the action form", async () => {
    const user = userEvent.setup();
    renderActionLibrary();
    await card(X2);
    await user.click(screen.getByRole("button", { name: words.add }));
    const form = screen.getByRole("form", { name: words.form.newTitle });
    await user.type(
      within(form).getByRole("textbox", { name: "Action" }),
      "Go",
    );
    await user.click(
      within(form).getByRole("button", { name: words.form.addHint }),
    );
    await user.click(
      within(form).getByRole("button", { name: "Add the action" }),
    );
    for (const rule of [
      words.rules.causeMissing,
      words.rules.actionShort,
      words.rules.ownerMissing,
      words.rules.hintMissing,
    ]) {
      expect(await within(form).findByText(rule)).toBeInTheDocument();
    }
    expect(within(form).getByRole("textbox", { name: "Action" })).toHaveValue(
      "Go",
    );
    expect(document.activeElement?.getAttribute("aria-invalid")).toBe("true");
  });
});
// Unit tests of J13's writes (J13 §13): add with its key, save with If-Match and a 412 kept, retire through O13, and the rules.
