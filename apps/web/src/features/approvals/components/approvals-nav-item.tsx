"use client";

import type { ComponentProps } from "react";

import { NavItem } from "@/components/layout/nav-item";
import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { displayCount, fillCount } from "@/lib/counts";

import { useApprovalsCount } from "../hooks/use-approvals-count";

export interface ApprovalsWords {
  waiting: string;
  notLoaded: string;
  tooltip: string;
}

type ApprovalsNavItemProps = Omit<
  ComponentProps<typeof NavItem>,
  "count" | "countLabel"
> & {
  words: ApprovalsWords;
  enabled?: boolean;
};

export function ApprovalsNavItem({
  words,
  enabled = true,
  ...item
}: ApprovalsNavItemProps) {
  const view = useApprovalsCount(enabled);
  const failed = view.kind === "error";
  const some = view.kind === "some";
  return (
    <DeferredTooltip content={words.tooltip} open={failed ? undefined : false}>
      <NavItem
        {...item}
        count={failed ? "–" : some ? displayCount(view.count) : undefined}
        countLabel={
          failed
            ? words.notLoaded
            : some
              ? fillCount(words.waiting, view.count)
              : undefined
        }
      />
    </DeferredTooltip>
  );
}
// The Approvals rail item with its count: hidden at 0 and while loading, "99+" above 99, "–" with a tooltip when the count failed to load.
