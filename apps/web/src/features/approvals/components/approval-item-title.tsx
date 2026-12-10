"use client";

import Link from "next/link";

import { TOUCH_AREA } from "@/components/ui/touch-target";
import { mergeClasses } from "@/lib/styling/variants";

import type { Approval } from "../schemas/approval-schema";

export const titleIdOf = (item: Approval) => `approval-title-${item.id}`;

type ApprovalItemTitleProps = { item: Approval; href: string | null };

export function ApprovalItemTitle({ item, href }: ApprovalItemTitleProps) {
  const id = titleIdOf(item);
  if (!href) {
    return (
      <span id={id} tabIndex={-1} className="font-semibold">
        {item.title}
      </span>
    );
  }
  return (
    <Link
      id={id}
      href={href}
      className={mergeClasses(
        TOUCH_AREA,
        "rounded-sm font-semibold text-text no-underline hover:underline focus-visible:focus-ring",
      )}
    >
      {item.title}
    </Link>
  );
}
// A card's title (E7 §4.2): a link to the item's page with no underline until hover, or plain text when the page is not allowed.
