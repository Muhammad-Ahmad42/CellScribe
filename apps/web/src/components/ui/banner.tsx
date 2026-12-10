import type { ComponentProps, ReactNode } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";
import type { Glyph } from "@/components/ui/icons";

const banner = tv({
  slots: {
    root: "flex items-start gap-banner rounded-md px-banner-inline py-3 text-secondary text-text",
    mark: "mt-icon-nudge",
  },
  variants: {
    tone: {
      warning: { root: "bg-warning-soft", mark: "text-warning" },
      critical: { root: "bg-critical-soft", mark: "text-critical" },
      info: { root: "bg-tint", mark: "text-primary-text" },
      success: { root: "bg-success-soft", mark: "text-success" },
    },
    compact: { true: { root: "px-3 py-banner-compact" } },
    nudge: { always: {}, phone: { mark: "tablet:mt-0" } },
  },
  defaultVariants: { tone: "info", nudge: "always" },
});

type BannerProps = Omit<ComponentProps<"div">, "children"> &
  VariantProps<typeof banner> & {
    icon: Glyph;
    className?: string;
    children: ReactNode;
  };

export function Banner({
  tone,
  compact,
  nudge,
  icon,
  className,
  children,
  ...rest
}: BannerProps) {
  const styles = banner({ tone, compact, nudge });
  return (
    <div className={styles.root({ className })} {...rest}>
      <Icon glyph={icon} className={styles.mark()} />
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  );
}
// The Banner (cs-banner): a tinted line with its icon, in four tones, with the screens' compact padding.
