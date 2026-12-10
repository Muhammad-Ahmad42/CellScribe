"use client";

import { type FocusEvent, type ReactNode, useRef } from "react";

import { mergeClasses } from "@/lib/styling/variants";

import { useOverflow } from "./use-overflow";

function showFocused({ target }: FocusEvent<HTMLElement>) {
  if (!target.matches(":focus-visible")) return;
  target.scrollIntoView({ inline: "nearest", block: "nearest" });
}

type TableScrollerProps = {
  label?: string;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
};

export function TableScroller({
  label,
  labelledBy,
  className,
  children,
}: TableScrollerProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const overflows = useOverflow(scroller);
  const region = {
    tabIndex: 0,
    role: (label ?? labelledBy) ? "region" : undefined,
    "aria-label": label,
    "aria-labelledby": label ? undefined : labelledBy,
  };
  return (
    <div
      ref={scroller}
      className={mergeClasses("relative overflow-x-auto", className)}
      onFocus={showFocused}
      {...(overflows && region)}
    >
      {children}
    </div>
  );
}
// The scroller of tables and long lists (D1-Q3, E7 §12): a tab stop and a named region while it overflows, with focus kept in view.
