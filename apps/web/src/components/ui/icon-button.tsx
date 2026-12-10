import type { ComponentProps } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

import { Avatar } from "./avatar";
import { Icon, type IconSize } from "./icon";
import type { Glyph } from "@/components/ui/icons";
import { TOUCH_TARGET } from "./touch-target";

export const iconButtonStyles = tv({
  base: `${TOUCH_TARGET} relative inline-grid size-control place-items-center rounded-md border border-transparent bg-transparent text-text-muted no-underline transition-colors hover:bg-surface-2 hover:text-text focus-visible:focus-ring disabled:opacity-(--opacity-disabled) aria-disabled:opacity-(--opacity-disabled)`,
  variants: {
    size: {
      xs: "size-target-pointer rounded-control-sm",
      sm: "size-control-sm rounded-control-sm",
      md: "",
    },
    outline: { true: "border-border-strong bg-surface-1 text-text" },
    tone: {
      default: "",
      rail: "text-rail-text hover:bg-rail-hover hover:text-rail-text-strong",
    },
    current: {
      true: "rounded-full bg-nav-active text-on-nav-active hover:bg-nav-active hover:text-on-nav-active",
    },
    account: { true: "w-account-button" },
  },
  defaultVariants: { size: "md", tone: "default" },
});

type Content =
  { icon: Glyph; avatar?: undefined } | { avatar: string; icon?: undefined };

type IconButtonProps = Omit<ComponentProps<"button">, "children"> &
  Omit<VariantProps<typeof iconButtonStyles>, "account"> &
  Content & {
    label: string;
    iconSize?: IconSize;
    dot?: boolean;
  };

export function IconButton({
  icon,
  avatar,
  label,
  iconSize,
  dot,
  size,
  outline,
  tone,
  current,
  className,
  ...rest
}: IconButtonProps) {
  const account = avatar !== undefined;
  return (
    <button
      type="button"
      aria-label={account ? undefined : label}
      className={iconButtonStyles({
        size,
        outline,
        tone,
        current,
        account,
        className,
      })}
      {...rest}
    >
      {account ? <Avatar initials={avatar} label={label} /> : null}
      {icon ? <Icon glyph={icon} size={iconSize} /> : null}
      {dot ? (
        <span
          aria-hidden="true"
          className="absolute end-dot-offset top-dot-offset size-dot rounded-full bg-critical shadow-(--shadow-dot-ring)"
        />
      ) : null}
    </button>
  );
}
// The IconButton (cs-iconbtn): labelled; three sizes, outline, rail tone and current pill, dot, account form and disabled look.
