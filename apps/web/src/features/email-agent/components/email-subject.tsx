"use client";

import Link from "next/link";
import { useId } from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { EmailRowView } from "../lib/email-row-view";

type EmailSubjectProps = {
  row: EmailRowView;
  canOpen: boolean;
  reason: string;
  className?: string;
};

export function EmailSubject({
  row,
  canOpen,
  reason,
  className,
}: EmailSubjectProps) {
  const reasonId = useId();
  const { text, label } = row.subject;
  if (canOpen) {
    return (
      <DeferredTooltip content={text}>
        <Link
          href={row.href}
          aria-label={label}
          className={`block rounded-sm py-1 font-medium text-primary-text focus-visible:focus-ring ${className ?? ""}`}
        >
          <span className="line-clamp-2">{text}</span>
        </Link>
      </DeferredTooltip>
    );
  }
  return (
    <DeferredTooltip content={reason}>
      <span
        tabIndex={0}
        aria-describedby={reasonId}
        className={`line-clamp-2 rounded-sm font-medium focus-visible:focus-ring ${className ?? ""}`}
      >
        {text}
        <VisuallyHidden id={reasonId}>{reason}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// An email's subject (F2 §4, §7): the link to F3 with a tooltip, or plain text with its reason when the role cannot open it.
