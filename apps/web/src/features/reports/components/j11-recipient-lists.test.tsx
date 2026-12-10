import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { holdReferenceMorning } from "@/lib/reads/mocks/page-test-kit";

import { LIST_IDS } from "../mocks/recipient-list-admin.fixtures";
import {
  renderLists,
  resetLists,
  testListWords,
  withListVariant,
} from "../mocks/recipient-list-test-kit";

const words = testListWords();

beforeEach(() => holdReferenceMorning());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetLists();
});

const card = (name: string) =>
  screen.findByRole("article", { name }).then((found) => within(found));

describe("J11 Recipient lists", () => {
  it("J11 lists recipient lists with what uses them", async () => {
    renderLists();
    const optimisation = await card("Optimisation team");
    expect(optimisation.getByText("Internal list")).toBeInTheDocument();
    expect(
      optimisation.getByText("4 members · used by Daily KPI report and 4 more"),
    ).toBeInTheDocument();
    expect(
      optimisation.getByText("Approved by you on 12 Nov 2026"),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Lists · 3" })).toBeVisible();
    expect(
      screen.getByText("Times in Asia/Riyadh · UTC+03:00"),
    ).toBeInTheDocument();
    const ran = await card("RAN optimisation");
    expect(ran.getByText("Change waiting")).toBeInTheDocument();
    expect(
      ran.getByText("Proposed by Ali Example · waiting 28 min"),
    ).toBeInTheDocument();
    expect(screen.getByText("1 change waits for you.")).toBeInTheDocument();
  });

  it("J11 opens a list in the drawer with its members and what uses it", async () => {
    renderLists(`?list=${LIST_IDS.optimisation}`);
    const drawer = await screen.findByRole("dialog", {
      name: "Optimisation team",
    });
    const inside = within(drawer);
    expect(await inside.findByText("Members · 4")).toBeInTheDocument();
    expect(inside.getAllByText("Opted out").length).toBeGreaterThan(0);
    expect(
      inside.getByRole("link", { name: "Daily KPI report" }),
    ).toBeVisible();
    expect(
      inside.getByText(
        "Last changed 12 Nov 2026 · proposed by Ali Example, approved by you",
      ),
    ).toBeInTheDocument();
  });

  it("J11 stops an author approving their own change", async () => {
    withListVariant("recipientListOwnChange");
    renderLists(`?list=${LIST_IDS.optimisation}`);
    const drawer = await screen.findByRole("dialog", {
      name: "Optimisation team",
    });
    const approve = await within(drawer).findByRole("button", {
      name: words.change.approve,
    });
    expect(approve).toHaveAttribute("aria-disabled", "true");
    expect(approve).toHaveAccessibleDescription(
      "You proposed this change, so another workspace admin approves it.",
    );
    expect(
      within(drawer).getByRole("button", { name: words.change.withdraw }),
    ).toBeEnabled();
  });

  it("J11 allows one waiting change per list", async () => {
    renderLists(`?list=${LIST_IDS.ran}`);
    const drawer = await screen.findByRole("dialog", {
      name: "RAN optimisation",
    });
    const edit = await within(drawer).findByRole("button", {
      name: words.drawer.edit,
    });
    expect(edit).toHaveAttribute("aria-disabled", "true");
    expect(edit).toHaveAccessibleDescription(
      "A change to this list is waiting for approval.",
    );
  });

  it("J11 says when no one else can approve", async () => {
    withListVariant("recipientListNoOtherAdmin");
    renderLists(`?list=${LIST_IDS.optimisation}`);
    expect(
      await screen.findByText(words.change.noOtherLead),
    ).toBeInTheDocument();
  });

  it("J11 approves another admin's change", async () => {
    const user = userEvent.setup();
    renderLists(`?list=${LIST_IDS.ran}`);
    const drawer = await screen.findByRole("dialog", {
      name: "RAN optimisation",
    });
    await user.click(
      await within(drawer).findByRole("button", { name: words.change.approve }),
    );
    expect(
      await screen.findByText("Change approved · RAN optimisation"),
    ).toBeInTheDocument();
    expect(
      await within(drawer).findByText("Approved by you at 08:40."),
    ).toBeInTheDocument();
    expect(within(drawer).getAllByText("Hina Example").length).toBeGreaterThan(
      0,
    );
    expect(within(drawer).queryByText("bilal.ahmed@example.com")).toBeNull();
  });

  it("J11 shows external lists from V1", async () => {
    withListVariant("listsV1");
    setMockControls({ release: "mvp" });
    renderLists();
    await card("Optimisation team");
    expect(
      screen.queryByRole("article", { name: "Regulator desk" }),
    ).toBeNull();
    cleanup();
    setMockControls({ release: "v1" });
    renderLists();
    const regulator = await card("Regulator desk");
    expect(regulator.getByText("Outside your company")).toBeInTheDocument();
  });

  it("J11 shows view only and Access denied", async () => {
    renderLists("", "viewer");
    expect(await screen.findByText(words.viewOnly.lead)).toBeInTheDocument();
    const create = screen.getByRole("button", { name: words.create });
    expect(create).toHaveAttribute("aria-disabled", "true");
    cleanup();
    setMockControls({ scenario: "no_permission" });
    renderLists();
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: words.title })).toBeNull(),
    );
  });
});
// Unit tests for J11 (J11 §13): the cards, the drawer, the author's withheld approval, one waiting change, approve, V1 and access.
