import type { HTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const avatar = tv({
  base: "inline-grid size-avatar shrink-0 place-items-center rounded-full text-badge",
  variants: {
    tone: {
      primary: "bg-primary text-on-primary",
      neutral: "bg-surface-3 text-text",
    },
  },
  defaultVariants: { tone: "primary" },
});

type AvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> &
  VariantProps<typeof avatar> & {
    initials: string;
    label?: string;
  };

export function Avatar({
  initials,
  label,
  tone,
  className,
  ...rest
}: AvatarProps) {
  return (
    <span
      className={avatar({ tone, className })}
      role={label ? "img" : undefined}
      aria-label={label}
      {...rest}
    >
      <span aria-hidden={label ? true : undefined}>{initials}</span>
    </span>
  );
}
// The Avatar (cs-avatar): initials in a round mark, Emerald or neutral.
