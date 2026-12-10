import type { AnchorHTMLAttributes } from "react";

import { buttonStyles } from "@/components/ui/button";

type SkipLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href" | "children"
> & { label: string; target?: string };

export function SkipLink({
  label,
  target = "main",
  className,
  ...rest
}: SkipLinkProps) {
  return (
    <a
      href={`#${target}`}
      className={buttonStyles({
        kind: "secondary",
        size: "sm",
        className: [
          "fixed start-3 top-3 z-(--z-skip) not-focus:sr-only",
          className,
        ],
      })}
      {...rest}
    >
      {label}
    </a>
  );
}
// The skip link (C1, P57): the first tab stop, hidden until focused, then a small secondary button at the top start corner.
