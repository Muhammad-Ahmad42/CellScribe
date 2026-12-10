import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

import { renderOverlay } from "./overlay-test-kit";
import { SearchMenu } from "./search-menu";
import type { SearchMenuOption } from "./use-search-menu";

const regions: SearchMenuOption[] = [
  {
    value: "north",
    label: "North region",
    detail: " · Manager",
    current: true,
    name: "North region, Manager, current workspace",
  },
  { value: "south", label: "South region", detail: " · Viewer" },
  { value: "central", label: "Central region", detail: " · Engineer" },
];

function show(variant: "popover" | "sheet" = "popover", onChoose = vi.fn()) {
  renderOverlay(
    <SearchMenu
      variant={variant}
      trigger={<Button>North region</Button>}
      label="Workspaces"
      searchLabel="Find a workspace"
      placeholder="Find a workspace"
      options={regions}
      onChoose={onChoose}
      noMatch={(query) => `No workspace matches "${query}".`}
      shownStatus={(count) => `${count} shown`}
    />,
  );
  return onChoose;
}

async function openMenu() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "North region" }));
  return { user, search: await screen.findByRole("combobox") };
}

describe("SearchMenu's cut names (O1 §4.1, B58)", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(["popover", "sheet"] as const)(
    "O1 names the highlighted option in a tooltip while it is cut: %s",
    async (variant) => {
      vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(300);
      vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(120);
      show(variant);
      const user = userEvent.setup();
      if (variant === "popover") await openMenu();
      else await user.click(screen.getByRole("combobox"));
      await user.keyboard("{ArrowDown}");
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "North region, Manager, current workspace",
      );
      await user.keyboard("{ArrowDown}");
      await waitFor(() =>
        expect(screen.getByRole("tooltip")).toHaveTextContent("South region"),
      );
    },
  );

  it("O1 keeps the highlighted option's tooltip when the pointer rests on another", async () => {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(300);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(120);
    show();
    const { user } = await openMenu();
    await user.hover(screen.getByRole("option", { name: /^North region/ }));
    await user.keyboard("{ArrowDown}");
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(screen.getByRole("tooltip")).toHaveTextContent("South region");
  });

  it("O1 Escape on a cut option clears the search, then closes the menu", async () => {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(300);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(120);
    show();
    const { user, search } = await openMenu();
    await user.keyboard("north");
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(search).toHaveValue("");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());
  });

  it("O1 shows no tooltip for an option that fits", async () => {
    show();
    const { user } = await openMenu();
    await user.keyboard("{ArrowDown}");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});

describe("SearchMenu (O1, P95)", () => {
  it("O1 idle: focuses the search and lists every option, the current one checked", async () => {
    show();
    const { search } = await openMenu();
    expect(search).toHaveFocus();
    expect(search).toHaveAccessibleName("Find a workspace");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveAccessibleName(
      "North region, Manager, current workspace",
    );
    expect(options[0]?.querySelector("svg")).not.toBeNull();
  });

  it("O1 filtered: typing narrows the list, highlights the first match and counts it", async () => {
    show();
    const { user, search } = await openMenu();
    await user.type(search, "sou");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(search).toHaveAttribute("aria-activedescendant", options[0]?.id);
    expect(screen.getByRole("status")).toHaveTextContent("1 shown");
  });

  it("O1 no match: one Mist line takes the list's place and the text stays", async () => {
    show();
    const { user, search } = await openMenu();
    await user.type(search, "zz");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByText('No workspace matches "zz".')).toBeInTheDocument();
    expect(search).toHaveValue("zz");
  });

  it("O1 keyboard: arrows move from the search and Enter chooses", async () => {
    const onChoose = show();
    const { user } = await openMenu();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onChoose).toHaveBeenCalledWith("south");
  });

  it("O1 Escape clears the text first, then closes", async () => {
    show();
    const { user, search } = await openMenu();
    await user.type(search, "sou");
    await user.keyboard("{Escape}");
    expect(search).toHaveValue("");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());
  });

  it("O1 phone: the sheet form draws two-line rows of the sheet's height", async () => {
    const onChoose = show("sheet");
    const user = userEvent.setup();
    const option = screen.getByRole("option", { name: /South region/ });
    expect(option.className).toContain("h-sheet-item");
    await user.click(option);
    expect(onChoose).toHaveBeenCalledWith("south");
  });
});
// Unit tests of the SearchMenu (P95): idle, filtered and no match, the keyboard, Escape, and the sheet form.
