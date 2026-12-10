"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cardStyles } from "@/components/ui/card";
import { chevronDownGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { NavGroup } from "./nav-group";
import { type LinkComponent, NavItem } from "./nav-item";

export interface SettingsMenuEntry {
  id: string;
  label: string;
  href: string;
  current?: boolean;
}

export interface SettingsMenuGroup {
  id: string;
  title: string;
  entries: readonly SettingsMenuEntry[];
}

type SettingsMenuProps = {
  label: string;
  groups: readonly SettingsMenuGroup[];
  form: "column" | "disclosure";
  currentLabel?: string;
  link?: LinkComponent;
  className?: string;
};

const DISCLOSURE =
  "[&>svg]:transition-transform [&>svg]:duration-(--dur-fast) [&>svg]:ease-(--ease-enter) aria-expanded:[&>svg]:rotate-180";

const panel = (className?: string) =>
  cardStyles({ className: ["flex flex-col gap-rail-items p-3", className] });

function list(groups: readonly SettingsMenuGroup[], link?: LinkComponent) {
  return groups.map((group) => (
    <NavGroup key={group.id} label={group.title}>
      {group.entries.map(({ id, ...entry }) => (
        <NavItem key={id} link={link} {...entry} />
      ))}
    </NavGroup>
  ));
}

function keepCurrentInView(menu: HTMLElement | null) {
  const item = menu?.querySelector<HTMLElement>("[aria-current='page']");
  if (menu && item) menu.scrollTop = item.offsetTop - menu.clientHeight / 2;
}

export function SettingsMenu({
  label,
  groups,
  form,
  currentLabel,
  link,
  className,
}: SettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const column = useRef<HTMLElement>(null);
  useEffect(() => keepCurrentInView(column.current), [currentLabel]);
  if (form === "column") {
    return (
      <nav
        ref={column}
        aria-label={label}
        className={panel(mergeClasses("w-rail shrink-0", className))}
      >
        {list(groups, link)}
      </nav>
    );
  }
  return (
    <div className={mergeClasses("flex flex-col gap-2", className)}>
      <Button
        block
        trailingIcon={chevronDownGlyph}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((shown) => !shown)}
        className={DISCLOSURE}
      >
        {currentLabel ?? label}
      </Button>
      <nav id={listId} aria-label={label} hidden={!open} className={panel()}>
        {list(groups, link)}
      </nav>
    </div>
  );
}
// The settings menu (P71): grouped settings pages in a 240-wide panel from 1024, or a list under a disclosure Button naming the page below.
