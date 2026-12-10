"use client";

import { DropdownMenu, Slot } from "radix-ui";
import {
  useContext,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";

import { Icon } from "@/components/ui/icon";
import type { Glyph } from "@/components/ui/icons";
import type { VariantProps } from "@/lib/styling/variants";

import { MenuHost, type MenuHostKind } from "./menu";
import { menuItemStyles } from "./menu-panel";

type MenuItemProps = ComponentProps<typeof DropdownMenu.Item> &
  VariantProps<typeof menuItemStyles> & {
    icon?: Glyph;
    trailing?: ReactNode;
  };

type RowProps = Omit<
  MenuItemProps,
  "icon" | "trailing" | "size" | "className" | "children" | "textValue"
>;

function inPlace(
  host: MenuHostKind,
  { onSelect, onClick, disabled, ...rest }: RowProps,
) {
  const attributes = { ...rest };
  Reflect.deleteProperty(attributes, "asChild");
  return {
    ...attributes,
    role: host === "inline" ? "menuitem" : undefined,
    tabIndex: -1,
    "aria-disabled": disabled || undefined,
    "data-disabled": disabled ? "" : undefined,
    onClick: (event: MouseEvent<HTMLDivElement>) => {
      onClick?.(event);
      if (!disabled) onSelect?.(event.nativeEvent);
    },
  };
}

export function MenuItem({
  icon,
  trailing,
  size,
  className,
  children,
  textValue,
  ...rest
}: MenuItemProps) {
  const host = useContext(MenuHost);
  const styles = menuItemStyles({ size, className });
  const lead = icon ? <Icon glyph={icon} className="text-text-muted" /> : null;
  const end = trailing ? (
    <span className="ms-auto flex">{trailing}</span>
  ) : null;
  if (host === "menu") {
    return (
      <DropdownMenu.Item className={styles} textValue={textValue} {...rest}>
        {lead}
        <Slot.Slottable>{children}</Slot.Slottable>
        {end}
      </DropdownMenu.Item>
    );
  }
  const Row = rest.asChild ? Slot.Root : "div";
  return (
    <Row className={styles} {...inPlace(host, rest)}>
      {lead}
      <Slot.Slottable>{children}</Slot.Slottable>
      {end}
    </Row>
  );
}
// The MenuItem (cs-menu-item): a 36 or 48 high row with a Mist icon and trailing mark; drawn in place outside a live menu.
