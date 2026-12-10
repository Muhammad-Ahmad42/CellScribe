"use client";

import Link from "next/link";

import { TOUCH_AREA } from "@/components/ui/touch-target";
import { mergeClasses } from "@/lib/styling/variants";

import { useReviewHref } from "../hooks/use-review-href";
import { waitingOf } from "../lib/approval-text";
import type { HomeApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import { SpokenTime } from "./spoken-time";

type WaitingForYouRowsProps = {
  items: readonly Approval[];
  words: HomeApprovalWords;
  now: number;
};

export function WaitingForYouRows({
  items,
  words,
  now,
}: WaitingForYouRowsProps) {
  const hrefOf = useReviewHref();
  return (
    <ul className="flex flex-col gap-stack-tight text-secondary pointer-coarse:gap-0">
      {items.map((item) => {
        const href = hrefOf(item);
        const waiting = waitingOf(words.time, item.requested_at, now);
        const label = (
          <>
            <span className="font-medium">
              {words.types[item.subject_type].one}
            </span>
            {` · ${item.label}`}
          </>
        );
        return (
          <li
            key={item.id}
            className="flex justify-between gap-3 pointer-coarse:min-h-target-touch pointer-coarse:items-center"
          >
            {href ? (
              <Link
                href={href}
                className={mergeClasses(
                  TOUCH_AREA,
                  "rounded-sm text-text no-underline hover:underline focus-visible:focus-ring",
                )}
              >
                {label}
              </Link>
            ) : (
              <span>{label}</span>
            )}
            <SpokenTime
              dateTime={waiting.iso}
              shown={waiting.short}
              spoken={waiting.long}
              className="text-text-muted tabular-nums"
            />
          </li>
        );
      })}
    </ul>
  );
}
// D1's three oldest items (D1 §4.2): "Type · label" linking to each item's page, and how long it waits; rows of 44 on coarse pointers.
