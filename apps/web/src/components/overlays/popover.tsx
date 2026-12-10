"use client";

import { tokens } from "@cellscribe/tokens";
import { AnimatePresence, m } from "motion/react";
import { Popover as RadixPopover } from "radix-ui";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";

import { useMotionPreset } from "@/lib/motion/use-motion-preset";
import { tv } from "@/lib/styling/variants";

import { FLOATING_PANEL, MENU_PANEL } from "./menu-panel";
import { useOpenState, type OpenStateProps } from "./use-open-state";

const popover = tv({
  base: [
    FLOATING_PANEL,
    MENU_PANEL,
    "max-h-(--radix-popover-content-available-height)",
  ],
  variants: { wide: { true: "w-menu-wide" } },
});

type PopoverProps = OpenStateProps & {
  trigger: ReactNode;
  label: string;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom";
  wide?: boolean;
  onOpenAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
  className?: string;
  children: ReactNode;
};

export function Popover({
  trigger,
  label,
  align = "start",
  side = "bottom",
  wide,
  className,
  children,
  onOpenAutoFocus,
  onEscapeKeyDown,
  onKeyDown,
  ...state
}: PopoverProps) {
  const [open, setOpen] = useOpenState(state);
  const preset = useMotionPreset("menu", open);
  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal forceMount>
        <AnimatePresence>
          {open ? (
            <RadixPopover.Content
              key="popover"
              asChild
              forceMount
              align={align}
              side={side}
              collisionPadding={tokens.overlay.collisionPadding}
              aria-label={label}
              data-glass-overlay="menu"
              onOpenAutoFocus={onOpenAutoFocus}
              onEscapeKeyDown={onEscapeKeyDown}
              onKeyDown={onKeyDown}
            >
              <m.div {...preset} className={popover({ wide, className })}>
                {children}
              </m.div>
            </RadixPopover.Content>
          ) : null}
        </AnimatePresence>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
// The Popover on Radix Popover, in the menu's glass look (Navigation board), fading at the menu duration.
