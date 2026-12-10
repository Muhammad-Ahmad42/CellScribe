import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";
import { bellGlyph, logOutGlyph, userGlyph } from "@/components/ui/icons";

import { Menu } from "./menu";
import { MenuItem } from "./menu-item";
import { MenuLabel } from "./menu-label";
import { MenuSeparator } from "./menu-separator";
import { renderOverlay } from "./overlay-test-kit";

function show(onSelect = vi.fn()) {
  renderOverlay(
    <Menu trigger={<Button>Your account</Button>} label="Account" wide>
      <MenuLabel>Signed in as Muhammad Ahmad</MenuLabel>
      <MenuItem icon={userGlyph} onSelect={onSelect}>
        Profile
      </MenuItem>
      <MenuItem asChild icon={bellGlyph}>
        <a href="#preferences">Notification preferences</a>
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={logOutGlyph}>Sign out</MenuItem>
    </Menu>,
  );
  return onSelect;
}

describe("Menu (Navigation and Glass boards)", () => {
  it("opens a named glass menu from its trigger", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Your account" }));
    const menu = await screen.findByRole("menu", { name: "Account" });
    expect(menu.className).toContain("glass");
    expect(menu.className).toContain("w-menu-wide");
    expect(menu).toHaveAttribute("data-glass-overlay", "menu");
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    expect(screen.getByRole("separator").className).toContain("bg-glass-line");
    expect(screen.getByText("Signed in as Muhammad Ahmad").className).toContain(
      "text-label",
    );
  });

  it("draws a link item as an anchor with its Mist icon inside", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Your account" }));
    const link = await screen.findByRole("menuitem", {
      name: "Notification preferences",
    });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "#preferences");
    expect(link.querySelector("svg")?.getAttribute("class")).toContain(
      "text-text-muted",
    );
  });

  it("moves with the arrows, chooses with Enter and closes", async () => {
    const user = userEvent.setup();
    const onSelect = show();
    screen.getByRole("button", { name: "Your account" }).focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    const profile = screen.getByRole("menuitem", { name: "Profile" });
    expect(profile).toHaveAttribute("data-highlighted");
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("menuitem", { name: "Notification preferences" }),
    ).toHaveAttribute("data-highlighted");
    await user.keyboard("{ArrowUp}{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    show();
    const trigger = screen.getByRole("button", { name: "Your account" });
    await user.click(trigger);
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("Glass board: draws the menu open in place, with a pinned hover row", () => {
    const { container } = renderOverlay(
      <Menu inline label="Your account" className="absolute">
        <MenuItem asChild icon={userGlyph}>
          <a href="#profile">Profile</a>
        </MenuItem>
        <MenuItem asChild icon={bellGlyph} data-demo="hover">
          <a href="#preferences">Notification preferences</a>
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={logOutGlyph}>Sign out</MenuItem>
      </Menu>,
    );
    const menu = screen.getByRole("menu", { name: "Your account" });
    expect(container).toContainElement(menu);
    expect(menu.className).toContain("glass");
    expect(menu).not.toHaveAttribute("data-glass-overlay");
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    const pinned = screen.getByRole("menuitem", {
      name: "Notification preferences",
    });
    expect(pinned.tagName).toBe("A");
    expect(pinned).toHaveAttribute("data-demo", "hover");
  });

  it("draws an item outside a menu as a plain row that still chooses", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderOverlay(
      <>
        <MenuItem asChild size="sheet">
          <a href="#north">North region</a>
        </MenuItem>
        <MenuItem onSelect={onSelect}>Sign out</MenuItem>
        <MenuItem disabled onSelect={onSelect}>
          Delete
        </MenuItem>
      </>,
    );
    expect(screen.queryByRole("menuitem")).toBeNull();
    const link = screen.getByRole("link", { name: "North region" });
    expect(link.className).toContain("h-sheet-item");
    await user.click(screen.getByText("Sign out"));
    expect(onSelect).toHaveBeenCalledOnce();
    const off = screen.getByText("Delete");
    expect(off).toHaveAttribute("aria-disabled", "true");
    await user.click(off);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("Glass board: a menu drawn in place is one tab stop, with arrow keys between its items", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderOverlay(
      <Menu inline label="Your account">
        <MenuItem asChild icon={userGlyph}>
          <a href="#profile">Profile</a>
        </MenuItem>
        <MenuItem icon={bellGlyph}>Preferences</MenuItem>
        <MenuItem icon={logOutGlyph} onSelect={onSelect}>
          Sign out
        </MenuItem>
      </Menu>,
    );
    await user.tab();
    expect(screen.getByRole("menu")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveFocus();
    await user.keyboard("{End}");
    const signOut = screen.getByRole("menuitem", { name: "Sign out" });
    expect(signOut).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveFocus();
    await user.keyboard("{ArrowUp}{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("describes the menu by an element inside it, open or drawn in place", async () => {
    const user = userEvent.setup();
    const menu = (inline: boolean) => (
      <Menu
        {...(inline ? { inline } : { trigger: <Button>Your account</Button> })}
        label="Your account"
        describedBy={inline ? "head-inline" : "head-live"}
      >
        <MenuLabel id={inline ? "head-inline" : "head-live"}>
          Muhammad Aziz, Manager · North region
        </MenuLabel>
        <MenuItem>Profile</MenuItem>
      </Menu>
    );
    renderOverlay(
      <>
        {menu(true)}
        {menu(false)}
      </>,
    );
    expect(
      screen.getByRole("menu", { name: "Your account" }),
    ).toHaveAccessibleDescription("Muhammad Aziz, Manager · North region");
    await user.click(screen.getByRole("button", { name: "Your account" }));
    const open = await screen.findAllByRole("menu", { name: "Your account" });
    expect(open.at(-1)).toHaveAttribute("aria-describedby", "head-live");
    expect(open.at(-1)).toHaveAccessibleDescription(
      "Muhammad Aziz, Manager · North region",
    );
  });

  it("has no description unless one is named", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Your account" }));
    const menu = await screen.findByRole("menu", { name: "Account" });
    expect(menu).not.toHaveAttribute("aria-describedby");
  });
});
// Unit tests of the Menu with its items, label and separator: naming, a description, link items, keyboard, closing and drawing in place.
