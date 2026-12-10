"use client";

import { tokens } from "@cellscribe/tokens";
import { AnimatePresence, m } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { createContext, type ReactNode } from "react";

import { useMotionPreset } from "@/lib/motion/use-motion-preset";
import { tv } from "@/lib/styling/variants";

import { onInlineMenuKey } from "./inline-menu-keys";
import { FLOATING_PANEL, MENU_PANEL } from "./menu-panel";
import { useInertBehind } from "./use-inert-behind";
import { useOpenState, type OpenStateProps } from "./use-open-state";

export type MenuHostKind = "menu" | "inline" | "none";

export const MenuHost = createContext<MenuHostKind>("none");

const menu = tv({
  base: [
    FLOATING_PANEL,
    MENU_PANEL,
    "max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto",
  ],
  variants: { wide: { true: "w-menu-wide" } },
});

type MenuOpening =
  | { inline?: false; trigger: ReactNode }
  | { inline: true; trigger?: undefined };

type MenuProps = OpenStateProps &
  MenuOpening & {
    label: string;
    describedBy?: string;
    align?: "start" | "center" | "end";
    side?: "top" | "bottom";
    wide?: boolean;
    className?: string;
    children: ReactNode;
  };

export function Menu({
  trigger,
  inline,
  label,
  describedBy,
  align = "start",
  side = "bottom",
  wide,
  className,
  children,
  ...state
}: MenuProps) {
  const [open, setOpen] = useOpenState(state);
  const preset = useMotionPreset("menu", open);
  useInertBehind(open && !inline);
  if (inline) {
    return (
      <div
        role="menu"
        aria-label={label}
        aria-describedby={describedBy}
        tabIndex={0}
        onKeyDown={onInlineMenuKey}
        className={menu({
          wide,
          className: ["focus-visible:focus-ring", className],
        })}
      >
        <MenuHost.Provider value="inline">{children}</MenuHost.Provider>
      </div>
    );
  }
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal forceMount>
        <AnimatePresence>
          {open ? (
            <DropdownMenu.Content
              key="menu"
              asChild
              forceMount
              align={align}
              side={side}
              collisionPadding={tokens.overlay.collisionPadding}
              aria-label={label}
              aria-labelledby={undefined}
              aria-describedby={describedBy}
              data-glass-overlay="menu"
            >
              <m.div {...preset} className={menu({ wide, className })}>
                <MenuHost.Provider value="menu">{children}</MenuHost.Provider>
              </m.div>
            </DropdownMenu.Content>
          ) : null}
        </AnimatePresence>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
// The Menu (cs-menu) on Radix DropdownMenu: a trigger and its glass list; inline draws it open in place as one tab stop.
