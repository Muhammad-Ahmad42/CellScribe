import type { ButtonHTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

import { TOUCH_AREA } from "./touch-target";

const sourceLink = tv({
  base: `${TOUCH_AREA} inline-flex cursor-pointer items-center gap-source-link-gap border border-border-strong bg-transparent font-mono whitespace-nowrap text-primary-text hover:bg-surface-2 focus-visible:focus-ring`,
  variants: {
    size: {
      md: "h-source-link rounded-source-link px-source-link-pad text-source-link",
      sm: "h-source-link-sm rounded-sm px-2 text-source-link-sm",
    },
  },
  defaultVariants: { size: "md" },
});

type SourceLinkProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof sourceLink>;

export function SourceLink({ size, className, ...rest }: SourceLinkProps) {
  return (
    <button
      type="button"
      className={sourceLink({ size, className })}
      {...rest}
    />
  );
}
// The SourceLink (src): a small mono button naming a source file and row, in two sizes.
