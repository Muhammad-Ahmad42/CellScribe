"use client";

import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

export function Undescribed(props: ComponentProps<typeof Slot.Root>) {
  const rest = { ...props };
  Reflect.deleteProperty(rest, "aria-describedby");
  return <Slot.Root {...rest} />;
}
// Passes a Tooltip trigger's props to its child without the description, where the tooltip only repeats the control's name (B58).
