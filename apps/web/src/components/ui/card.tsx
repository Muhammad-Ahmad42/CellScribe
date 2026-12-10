import { Slot } from "radix-ui";
import type { HTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

export const cardStyles = tv({
  base: "min-w-0 rounded-lg border border-border bg-panel p-4 shadow-(--shadow-panel)",
  variants: {
    tone: {
      default: "",
      tint: "border-card-tint-edge bg-card-tint shadow-(--shadow-panel-flat)",
      flat: "shadow-(--shadow-panel-flat)",
      accent: "border-card-accent",
    },
    edge: {
      none: "",
      primary: "border-s-(length:--spacing-kpi-accent) border-s-primary",
      critical: "border-s-(length:--spacing-kpi-accent) border-s-critical",
      warning: "border-s-(length:--spacing-kpi-accent) border-s-warning",
      neutral: "border-s-(length:--spacing-kpi-accent) border-s-neutral",
      info: "border-s-(length:--spacing-kpi-accent) border-s-info",
    },
    nested: { false: "panel-backdrop", true: "panel-backdrop-none" },
    clickable: {
      true: "transition-shadow hover:shadow-(--shadow-overlay) focus-visible:focus-ring",
    },
    padding: {
      default: "",
      screen: "px-card-inline py-card-block",
      compact: "px-card-compact-inline py-4",
      side: "px-card-inline py-4",
      none: "p-0",
    },
  },
  defaultVariants: {
    tone: "default",
    padding: "default",
    nested: false,
    edge: "none",
  },
});

type CardProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof cardStyles> & { asChild?: boolean };

export function Card({
  tone,
  padding,
  edge,
  clickable,
  nested,
  asChild,
  className,
  ...rest
}: CardProps) {
  const Element = asChild ? Slot.Root : "div";
  return (
    <Element
      className={cardStyles({ tone, padding, edge, clickable, nested, className })}
      {...rest}
    />
  );
}
// The Card (cs-card): default, tint, flat and accent, a status edge at the start (P243), the paddings, a clickable lift, a nested form.
