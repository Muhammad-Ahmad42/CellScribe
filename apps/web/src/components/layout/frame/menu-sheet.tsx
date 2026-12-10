"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";

import { NavItem } from "@/components/layout/nav-item";
import { Sheet } from "@/components/overlays/sheet";
import { mergeClasses } from "@/lib/styling/variants";

import type { FrameItem } from "./frame-model";
import type { FrameWords } from "./frame-words";
import { useApprovalsBadge } from "./use-approvals-badge";

type MenuSheetProps = {
  side: "start" | "bottom";
  items: readonly FrameItem[];
  words: FrameWords;
  trigger: ReactNode;
};

export function MenuSheet({ side, items, words, trigger }: MenuSheetProps) {
  const [open, setOpen] = useState(true);
  const badge = useApprovalsBadge(words);
  return (
    <Sheet
      side={side}
      title={words.wordmark}
      label={words.menu}
      closeLabel={words.closeMenu}
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
    >
      <nav aria-label={words.main} className="flex flex-col gap-rail-items">
        {items.map((item) => {
          const counted = item.area === "approvals";
          return (
            <NavItem
              key={item.area}
              link={Link}
              size="touch"
              href={item.href}
              label={item.label}
              current={item.current}
              count={counted ? badge.count : undefined}
              countLabel={counted ? badge.countLabel : undefined}
              onClick={() => setOpen(false)}
              className={mergeClasses(side === "bottom" && "h-sheet-item")}
            />
          );
        })}
      </nav>
    </Sheet>
  );
}
// The menu sheet (C1 §10), loaded on its first opening: from the inline start or the foot; it traps focus and closes on a choice.
