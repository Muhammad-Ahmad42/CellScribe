import { tokens } from "@cellscribe/tokens";
import type { HTMLAttributes } from "react";

import { logoBarsGlyph } from "@/components/ui/icons";
import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";

const logo = tv({
  base: "inline-grid shrink-0 place-items-center bg-primary text-on-primary",
  variants: {
    size: {
      sm: "size-logo-sm rounded-logo-sm",
      lg: "size-logo-lg rounded-logo-lg shadow-(--shadow-logo-lg)",
      bare: "size-logo-sm bg-transparent text-primary",
    },
  },
  defaultVariants: { size: "sm" },
});

type LogoProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> &
  VariantProps<typeof logo> & { label?: string };

export function Logo({ size, label, className, ...rest }: LogoProps) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={logo({ size, className })}
      {...rest}
    >
      <Icon
        glyph={logoBarsGlyph}
        size={size === "sm" || !size ? "md" : "xl"}
        className={size === "bare" ? "size-logo-sm" : undefined}
        stroke={tokens.logo.stroke}
      />
    </span>
  );
}
// The CellScribe logo (05 §9): the Emerald rounded square with three rising bars, small for the rail and large for sign-in.
