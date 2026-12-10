"use client";

import {
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  useId,
} from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import { Button } from "./button";
import { DescribedButton } from "./described-button";
import { useHidesWithheld } from "./hide-withheld";
import { useFocusHold } from "./use-focus-hold";

export type ActionButtonProps = Omit<
  ComponentProps<typeof Button>,
  "disabled"
> & {
  allowed: boolean;
  reason?: ReactNode;
};

const holdBack = (event: MouseEvent<HTMLElement>) => event.preventDefault();

export function ActionButton({
  allowed,
  reason,
  onClick,
  ...rest
}: ActionButtonProps) {
  const reasonId = useId();
  const { handlers, tip } = useFocusHold(rest);
  const hidden = useHidesWithheld();
  if (allowed) return <Button onClick={onClick} {...rest} />;
  if (hidden) return null;
  const asleep = { ...rest, "aria-disabled": true, onClick: holdBack } as const;
  if (reason === undefined || reason === null) return <Button {...asleep} />;
  const described = [rest["aria-describedby"], reasonId];
  return (
    <>
      <DeferredTooltip content={reason} {...tip}>
        <DescribedButton
          {...asleep}
          {...handlers}
          describedBy={described.filter(Boolean).join(" ")}
        />
      </DeferredTooltip>
      <span id={reasonId} hidden>
        {reason}
      </span>
    </>
  );
}
// A Button that may not be allowed (06 §8): then aria-disabled, still focusable, always described by its reason, with a Tooltip too.
