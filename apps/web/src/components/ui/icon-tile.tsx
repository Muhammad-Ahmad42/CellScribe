import type { HTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";
import type { Glyph } from "@/components/ui/icons";

const iconTile = tv({
  base: "grid size-icon-tile shrink-0 place-items-center rounded-md bg-icon-tile text-primary-text",
  variants: {
    size: { md: "", lg: "size-icon-tile-lg rounded-control-lg" },
  },
  defaultVariants: { size: "md" },
});

type IconTileProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof iconTile> & {
    icon: Glyph;
    label?: string;
  };

export function IconTile({
  icon,
  label,
  size,
  className,
  ...rest
}: IconTileProps) {
  return (
    <span className={iconTile({ size, className })} {...rest}>
      <Icon glyph={icon} size={size === "lg" ? "xl" : "lg"} label={label} />
    </span>
  );
}
// The IconTile (ap-ic): a tile with an icon naming an item's kind.
