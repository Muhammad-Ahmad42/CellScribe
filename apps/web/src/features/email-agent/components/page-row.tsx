"use client";

import Link from "next/link";

import type { Capability } from "@/config/capabilities";
import { RuleRow } from "@/components/ui/rule-row";
import { useCan } from "@/lib/session";

type PageRowProps = {
  href: string;
  capability: Capability;
  name: string;
  line: string;
};

export function PageRow({ href, capability, name, line }: PageRowProps) {
  const allowed = useCan(capability);
  if (!allowed) return null;
  return (
    <RuleRow
      described
      item={
        <Link
          href={href}
          className="rounded-sm font-medium text-primary-text focus-visible:focus-ring"
        >
          {name}
        </Link>
      }
      approver={line}
    />
  );
}
// One row of F1's pages card (F1 §4): the page's link at the start and its line at the end; hidden without the page's capability.
