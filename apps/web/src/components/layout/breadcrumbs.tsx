import { Fragment, type HTMLAttributes } from "react";

import { TOUCH_AREA } from "@/components/ui/touch-target";
import { mergeClasses } from "@/lib/styling/variants";

import type { LinkComponent } from "./nav-item";

export type Crumb = { label: string; href?: string };

type BreadcrumbsProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  label: string;
  items: readonly Crumb[];
  leading?: boolean;
  link?: LinkComponent;
};

const SEPARATOR = "/";

export function Breadcrumbs({
  label,
  items,
  leading,
  link,
  className,
  ...rest
}: BreadcrumbsProps) {
  const Anchor = link ?? "a";
  const last = items.length - 1;
  return (
    <nav
      aria-label={label}
      data-crumbs=""
      className={mergeClasses(
        "flex flex-wrap items-center gap-crumbs text-body text-text-muted",
        className,
      )}
      {...rest}
    >
      {items.map((item, index) => (
        <Fragment key={`${index}-${item.label}`}>
          {index > 0 || leading ? (
            <span aria-hidden="true">{SEPARATOR}</span>
          ) : null}
          {index === last || !item.href ? (
            <span
              aria-current={index === last ? "page" : undefined}
              className={index === last ? "font-medium text-text" : undefined}
            >
              {item.label}
            </span>
          ) : (
            <Anchor
              href={item.href}
              className={mergeClasses(
                TOUCH_AREA,
                "rounded-sm text-text-muted no-underline focus-visible:focus-ring",
              )}
            >
              {item.label}
            </Anchor>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
// The breadcrumbs (cs-crumbs): links split by slashes, a leading slash after the workspace button, the last crumb current, marked for main.
