import type { AnchorHTMLAttributes, ComponentType, ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import type { Glyph } from "@/components/ui/icons";
import { TOUCH_TARGET } from "@/components/ui/touch-target";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { tv, type VariantProps } from "@/lib/styling/variants";

export type LinkComponent = ComponentType<
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
>;

const navItem = tv({
  slots: {
    root: `${TOUCH_TARGET} relative flex h-nav-item items-center gap-nav-icon rounded-control-lg px-3 text-control whitespace-nowrap text-rail-text no-underline transition-colors focus-visible:focus-ring`,
    count:
      "ms-auto h-nav-count min-w-nav-count rounded-full bg-rail-count px-nav-count-pad text-center text-count text-rail-text-strong",
  },
  variants: {
    current: {
      true: {
        root: "bg-nav-active text-on-nav-active shadow-(--shadow-nav-active) [&>svg]:text-primary",
        count: "bg-nav-count-current text-on-nav-active",
      },
      false: { root: "hover:bg-rail-hover hover:text-rail-text-strong" },
    },
    size: { md: {}, touch: { root: "h-control-touch" } },
    compact: { true: { root: "size-control justify-center px-0" } },
    pilled: { true: { root: "relative isolate" } },
  },
  compoundVariants: [
    { compact: true, current: false, class: { root: "rounded-md" } },
    {
      pilled: true,
      current: true,
      class: { root: "bg-transparent shadow-none" },
    },
  ],
  defaultVariants: { current: false, size: "md" },
});

type NavItemProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> &
  Omit<VariantProps<typeof navItem>, "pilled"> & {
    href: string;
    label: string;
    icon?: Glyph;
    count?: string;
    countLabel?: string;
    pill?: ReactNode;
    link?: LinkComponent;
  };

function words(label: string, countLabel?: string, compact?: boolean) {
  if (countLabel) {
    return (
      <>
        {compact ? null : <span aria-hidden="true">{label}</span>}
        <VisuallyHidden>{label + countLabel}</VisuallyHidden>
      </>
    );
  }
  return compact ? <VisuallyHidden>{label}</VisuallyHidden> : label;
}

export function NavItem({
  label,
  icon,
  count,
  countLabel,
  current,
  size,
  compact,
  pill,
  link,
  className,
  ...rest
}: NavItemProps) {
  const Anchor = link ?? "a";
  const pilled = Boolean(pill);
  const styles = navItem({ current, size, compact, pilled });
  return (
    <Anchor
      aria-current={current ? "page" : undefined}
      className={styles.root({ className })}
      {...rest}
    >
      {pill}
      {icon ? <Icon glyph={icon} size="lg" /> : null}
      {words(label, countLabel, compact)}
      {count && !compact ? (
        <span aria-hidden="true" className={styles.count()}>
          {count}
        </span>
      ) : null}
    </Anchor>
  );
}
// A rail area (cs-nav-item, cs-nav-count): its icon, the current pill or a sliding one passed in, a count, and the touch and icon forms.
