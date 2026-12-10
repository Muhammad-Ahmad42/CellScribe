import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  renderActionLibrary,
  resetActionLibrary,
  testActionLibraryWords,
  withActionLibrary,
  withActionLibraryVariant,
} from "../mocks/action-library-test-kit";

const words = testActionLibraryWords();

const card = (name: string) => screen.findByRole("region", { name });

beforeEach(() => withActionLibrary());

afterEach(() => {
  cleanup();
  resetActionLibrary();
});

describe("J13 Action library", () => {
  it("J13 groups actions by cause", async () => {
    renderActionLibrary();
    const x2 = await card("Transport · X2 link degraded");
    expect(within(x2).getByText("2 actions")).toBeInTheDocument();
    expect(within(x2).getAllByRole("listitem")).toHaveLength(2);
    const mobility = await card("Mobility · missing neighbour relation");
    expect(within(mobility).getByText(words.card.none)).toBeInTheDocument();
    const titles = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(titles).toEqual([
      "Transport · X2 link degraded",
      "Mobility · missing neighbour relation",
      "Radio · uplink interference",
    ]);
    expect(
      screen.getByRole("combobox", { name: "Cause family" }),
    ).toHaveTextContent("All causes · 2");
  });

  it("J13 shows an action as the note shows it", async () => {
    withActionLibraryVariant("actionLibraryWithHints");
    renderActionLibrary();
    await card("Transport · X2 link degraded");
    for (const text of [
      "Transport team · procedure TR-07",
      "Handover offset: Check the offset after the relation is added; change it only if handovers still fail",
      "Changed by you on 17 Nov 2026",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getAllByText("RAN optimisation")).toHaveLength(2);
    expect(screen.getAllByText("Added by you on 12 Nov 2026")).toHaveLength(2);
    await userEvent
      .setup()
      .click(screen.getByRole("combobox", { name: "Cause family" }));
    expect(
      await screen.findByRole("option", { name: "Mobility · 1" }),
    ).toBeInTheDocument();
  });

  it("J13 is view only without manage", async () => {
    withActionLibrary({ rolePreset: "manager" });
    renderActionLibrary();
    await card("Transport · X2 link degraded");
    expect(screen.getByText(words.viewOnly.line)).toBeInTheDocument();
    const add = screen.getByRole("button", { name: words.add });
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveAccessibleDescription(
      "Workspace admins change the action library.",
    );
    expect(
      screen.queryByRole("button", {
        name: "Edit Check the X2 transport link on ring R-12",
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /^Add an action for/ }),
    ).toBeNull();
  });

  it("J13 shows Back to setup when opened from the checklist", async () => {
    renderActionLibrary("?from=setup");
    expect(
      await screen.findByRole("link", { name: words.backToSetup }),
    ).toBeInTheDocument();
    cleanup();
    withActionLibrary({ rolePreset: "manager" });
    renderActionLibrary("?from=setup");
    await card("Transport · X2 link degraded");
    expect(screen.queryByRole("link", { name: words.backToSetup })).toBeNull();
  });

  it("J13 shows its loading, empty and error states", async () => {
    withActionLibrary({ scenario: "empty" });
    renderActionLibrary();
    expect(await screen.findByText(words.empty.title)).toBeInTheDocument();
    expect(screen.getByText(words.empty.line)).toBeInTheDocument();
    cleanup();
    withActionLibraryVariant("actionLibraryNoCauses");
    renderActionLibrary();
    expect(await screen.findByText(words.noCauses.title)).toBeInTheDocument();
    cleanup();
    withActionLibrary({ scenario: "error" });
    renderActionLibrary();
    expect(await screen.findByText(words.errorTitle)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    cleanup();
    withActionLibraryVariant("rateLimited", { scenario: "error" });
    renderActionLibrary();
    expect(
      await screen.findByText(/Too many requests. Try again in 30 seconds./),
    ).toBeInTheDocument();
    cleanup();
    withActionLibrary({ scenario: "slow" });
    const { container } = renderActionLibrary();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it("J13 keeps actions whose cause left the list", async () => {
    withActionLibraryVariant("actionLibraryOrphaned");
    renderActionLibrary();
    const orphans = await card(words.card.orphanTitle);
    expect(
      within(orphans).getByText("Check the microwave link's fade margin"),
    ).toBeInTheDocument();
    expect(
      within(orphans).getByText("Cause backhaul_microwave_fade"),
    ).toBeInTheDocument();
  });

  it("J13 shows no retired actions with the switch on", async () => {
    renderActionLibrary("?retired=1");
    expect(
      await screen.findByText(words.toolbar.noRetired),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: words.toolbar.retired }),
    ).toBeChecked();
  });
});
// Unit tests of J13's reads (J13 §13): cards by cause, the row as D4 shows it, view only, Back to setup, states and orphans.
