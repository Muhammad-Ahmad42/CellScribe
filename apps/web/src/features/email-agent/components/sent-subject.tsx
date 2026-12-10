"use client";

import Link from "next/link";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { SentRowView } from "../lib/sent-reply-row-view";

type SentSubjectProps = { row: SentRowView; className?: string };

export function SentSubject({ row, className }: SentSubjectProps) {
  return (
    <DeferredTooltip content={row.subject}>
      <Link
        href={row.href}
        className={`block rounded-sm py-1 font-medium text-primary-text focus-visible:focus-ring ${className ?? ""}`}
      >
        <span className="line-clamp-2">{row.subject}</span>
      </Link>
    </DeferredTooltip>
  );
}
// A sent reply's subject (F6 §4, §7): the link to F5 with a tooltip for a long one.
