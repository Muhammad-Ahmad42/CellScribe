"use client";

import { Tabs as RadixTabs } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { tv } from "@/lib/styling/variants";

export type TabItem = {
  value: string;
  label: ReactNode;
  content?: ReactNode;
  disabled?: boolean;
  demo?: "hover" | "focus" | "pressed";
};

const tabs = tv({
  slots: {
    list: "relative flex gap-1 border-b border-border pointer-coarse:-mt-2 pointer-coarse:pt-2",
    tab: "-mb-hairline h-control border-b-(length:--tab-indicator) border-transparent px-3 text-control whitespace-nowrap text-text-muted transition-colors ground-text focus-visible:focus-ring disabled:cursor-not-allowed disabled:text-text-disabled aria-selected:border-primary aria-selected:text-text max-laptop:focus-visible:-outline-offset-(--spacing-1) pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-top-2 pointer-coarse:after:-bottom-(--tab-indicator)",
    panel: "focus-visible:focus-ring",
  },
});

const styles = tabs();

type TabsProps = Omit<
  ComponentProps<typeof RadixTabs.Root>,
  "children" | "orientation"
> & {
  label: string;
  items: readonly TabItem[];
  listClassName?: string;
  panelClassName?: string;
};

export function Tabs({
  label,
  items,
  listClassName,
  panelClassName,
  className,
  ...rest
}: TabsProps) {
  return (
    <RadixTabs.Root className={className} {...rest}>
      <RadixTabs.List
        aria-label={label}
        className={styles.list({ className: listClassName })}
      >
        {items.map((item) => (
          <RadixTabs.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            data-demo={item.demo}
            className={styles.tab()}
          >
            {item.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {items.map((item) => (
        <RadixTabs.Content
          key={item.value}
          value={item.value}
          className={styles.panel({ className: panelClassName })}
        >
          {item.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}
// The tabs (cs-tabs, cs-tab) on Radix: a labelled tab list with the Emerald underline on the selected tab, and one panel per tab.
