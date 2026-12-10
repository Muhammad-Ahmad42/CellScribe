"use client";

import { tokens } from "@cellscribe/tokens";
import { Direction, Tooltip as RadixTooltip } from "radix-ui";
import { type ReactNode, useContext } from "react";

import { SharedTooltips } from "./tooltip-provider";
import { Undescribed } from "./undescribed";
import { useOpenState, type OpenStateProps } from "./use-open-state";

type TooltipProps = OpenStateProps & {
  content: ReactNode;
  side?: "top" | "end" | "bottom" | "start";
  describes?: boolean;
  onEscape?: () => void;
  children: ReactNode;
};

type Side = NonNullable<TooltipProps["side"]>;

function physicalSide(side: Side, direction: "ltr" | "rtl") {
  if (side === "top" || side === "bottom") return side;
  return (side === "start") === (direction === "ltr") ? "left" : "right";
}

export function Tooltip({
  content,
  side = "top",
  describes = true,
  onEscape,
  children,
  ...state
}: TooltipProps) {
  const [open, setOpen] = useOpenState(state);
  const physical = physicalSide(side, Direction.useDirection());
  const shared = useContext(SharedTooltips);
  const root = (
    <RadixTooltip.Root open={open} onOpenChange={setOpen}>
      <RadixTooltip.Trigger asChild>
        {describes ? children : <Undescribed>{children}</Undescribed>}
      </RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={physical}
          collisionPadding={tokens.overlay.collisionPadding}
          onEscapeKeyDown={onEscape}
          className="z-(--z-overlay) max-w-(--radix-tooltip-content-available-width) rounded-tooltip bg-inverse px-tooltip-inline py-tooltip-block text-label wrap-break-word text-on-inverse shadow-(--shadow-raised) transition-opacity duration-(--dur-menu) ease-(--ease-enter) data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1 starting:opacity-0"
        >
          {content}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
  return shared ? root : <RadixTooltip.Provider>{root}</RadixTooltip.Provider>;
}
// The Tooltip on Radix Tooltip: the inverse label of the Navigation board on a logical side, fading in at the menu duration in CSS.
