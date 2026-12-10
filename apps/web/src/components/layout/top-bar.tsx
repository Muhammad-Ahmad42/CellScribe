import type { HTMLAttributes, ReactNode } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const topBar = tv({
  base: "flex items-center gap-3 border-b transition-colors",
  variants: {
    shell: {
      true: "h-topbar-phone px-4 tablet:h-auto tablet:min-h-topbar-app tablet:px-6 tablet:py-3 desktop:px-page-inline wide:px-[max(var(--spacing-page-inline),calc((100%-var(--container-page-wide))/2+var(--spacing-page-inline)))]",
      false: "h-topbar px-6",
    },
    scrolled: {
      false: "border-transparent bg-topbar",
      true: "rounded-none glass border-x-0 border-t-0 shadow-[inset_0_var(--spacing-hairline)_0_var(--color-glass-edge)] [body:has([data-glass-overlay])_&]:backdrop-filter-none",
    },
  },
  defaultVariants: { shell: true, scrolled: false },
});

type TopBarProps = HTMLAttributes<HTMLElement> &
  VariantProps<typeof topBar> & { actions?: ReactNode };

export function TopBar({
  shell,
  scrolled,
  actions,
  className,
  children,
  ...rest
}: TopBarProps) {
  return (
    <header className={topBar({ shell, scrolled, className })} {...rest}>
      {children}
      {actions ? (
        <div className="ms-auto flex items-center gap-3">{actions}</div>
      ) : null}
    </header>
  );
}
// The top bar (cs-topbar): start content, then the end group; 64 high in the shell, 48 on phones; from 1600 its row meets main's edges.
