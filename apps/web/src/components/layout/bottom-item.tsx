import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

import { Icon } from "@/components/ui/icon";
import type { Glyph } from "@/components/ui/icons";
import { TOUCH_TARGET } from "@/components/ui/touch-target";
import { tv } from "@/lib/styling/variants";

import type { LinkComponent } from "./nav-item";

const bottomItem = tv({
  slots: {
    root: `${TOUCH_TARGET} group relative flex min-w-bottom-item flex-col items-center justify-center gap-bottom-label rounded-bottom-item text-bottom-item text-text-muted no-underline focus-visible:focus-ring aria-[current=page]:text-primary-text data-current:text-primary-text`,
    pill: "grid h-bottom-icon-height w-bottom-icon-width place-items-center rounded-full group-aria-[current=page]:bg-primary-soft-strong group-data-current:bg-primary-soft-strong",
  },
  variants: {
    narrow: { true: { root: "min-w-control", pill: "w-control" } },
  },
});

type Shared = {
  label: string;
  icon: Glyph;
  current?: boolean;
  narrow?: boolean;
  className?: string;
};

type LinkItemProps = Shared &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "className"> & {
    href: string;
    link?: LinkComponent;
  };

type ButtonItemProps = Shared &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">;

type BottomItemProps = LinkItemProps | ButtonItemProps;

function content(icon: Glyph, label: string, narrow?: boolean) {
  return (
    <>
      <span className={bottomItem({ narrow }).pill()}>
        <Icon glyph={icon} size="lg" />
      </span>
      {label}
    </>
  );
}

export function BottomItem(props: BottomItemProps) {
  if ("href" in props) {
    const { label, icon, current, narrow, className, link, ...anchor } = props;
    const Anchor = link ?? "a";
    return (
      <Anchor
        aria-current={current ? "page" : undefined}
        className={bottomItem({ narrow }).root({ className })}
        {...anchor}
      >
        {content(icon, label, narrow)}
      </Anchor>
    );
  }
  const { label, icon, current, narrow, className, ...button } = props;
  return (
    <button
      type="button"
      data-current={current ? "" : undefined}
      className={bottomItem({ narrow }).root({ className })}
      {...button}
    >
      {content(icon, label, narrow)}
    </button>
  );
}
// A bottom-bar item (cs-bottom-ic): an icon pill over a label, as a link or as More's button, lit without aria-current (P153).
