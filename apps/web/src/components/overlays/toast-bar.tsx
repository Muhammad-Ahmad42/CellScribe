"use client";

import { Toast as RadixToast } from "radix-ui";
import type { HTMLAttributes, ReactNode, Ref } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  circleCheckGlyph,
  circleXGlyph,
  type Glyph,
} from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { inverseActionStyles } from "./inverse-action";

const BAR =
  "flex min-h-bar items-center gap-3 rounded-bar bg-inverse py-2 ps-4 pe-2 text-body text-on-inverse shadow-(--shadow-overlay) outline-none focus-visible:focus-ring";

export type ToastBarAction = {
  label: string;
  altText: string;
  onSelect?: () => void;
};

export type ToastBarProps = HTMLAttributes<HTMLElement> & {
  ref?: Ref<HTMLDivElement>;
  alert?: boolean;
  message: ReactNode;
  icon?: Glyph;
  action?: ToastBarAction;
  detached?: boolean;
};

export function ToastBar({
  ref,
  alert,
  message,
  icon,
  action,
  detached,
  className,
  ...rest
}: ToastBarProps) {
  const classes = mergeClasses(BAR, className);
  const button = action ? (
    <Button
      kind="tertiary"
      size="sm"
      className={inverseActionStyles({ underline: true })}
      onClick={action.onSelect}
    >
      {action.label}
    </Button>
  ) : null;
  const glyph = (
    <Icon glyph={icon ?? (alert ? circleXGlyph : circleCheckGlyph)} />
  );
  if (detached) {
    return (
      <div role={alert ? "alert" : "status"} className={classes} {...rest}>
        {glyph}
        <span className="min-w-0 flex-1">{message}</span>
        {button}
      </div>
    );
  }
  return (
    <div ref={ref} className={classes} {...rest}>
      {glyph}
      <RadixToast.Description className="min-w-0 flex-1">
        {message}
      </RadixToast.Description>
      {action ? (
        <RadixToast.Action altText={action.altText} asChild>
          {button}
        </RadixToast.Action>
      ) : null}
    </div>
  );
}
// The toast's bar (cs-toast): inverse, 48 high at least, with its icon, message and underlined action; drawn detached outside Radix.
