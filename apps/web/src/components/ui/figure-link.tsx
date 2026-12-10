import type { ButtonHTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const figureLink = tv({
  base: "cursor-pointer border-0 bg-transparent p-0 text-start tabular-nums focus-visible:focus-ring",
  variants: {
    variant: {
      default: "text-inherit figure-link",
      note: "figure-note text-text",
      reply:
        "mx-figure-ref-margin inline figure-ref px-1 text-prose-figure text-text",
    },
    open: {
      true: "rounded-figure-link-open bg-accent-soft",
    },
  },
  defaultVariants: { variant: "default" },
});

type FigureLinkProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof figureLink>;

export function FigureLink({
  variant,
  open,
  className,
  ...rest
}: FigureLinkProps) {
  return (
    <button
      type="button"
      aria-expanded={Boolean(open)}
      className={figureLink({ variant, open, className })}
      {...rest}
    />
  );
}
// The FigureLink (cs-fig, fig, fref): a checked figure that opens its source, as a dotted link, a note figure or a reply figure.
