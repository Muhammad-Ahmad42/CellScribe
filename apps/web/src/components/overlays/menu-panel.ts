import { tv } from "@/lib/styling/variants";

export const MENU_SURFACE = "rounded-md glass p-menu-pad";

export const MENU_PANEL = `flex min-w-menu-min flex-col gap-menu-stack ${MENU_SURFACE} text-text`;

export const FLOATING_PANEL =
  "z-(--z-overlay) outline-none data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1";

export const menuItemStyles = tv({
  base: "flex h-menu-item w-full cursor-pointer items-center gap-menu-item-pad rounded-sm border-0 bg-transparent px-menu-item-pad text-start text-body text-text no-underline transition-colors outline-none select-none hover:bg-primary-soft focus-visible:focus-ring data-disabled:cursor-not-allowed data-disabled:text-text-disabled data-highlighted:bg-primary-soft",
  variants: { size: { md: "", sheet: "h-sheet-item" } },
  defaultVariants: { size: "md" },
});
// The menu's shared classes for server and client: the panel (cs-menu) and the item recipe (cs-menu-item).
