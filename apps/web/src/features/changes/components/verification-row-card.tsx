import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

type VerificationRowCardProps = {
  name: ReactNode;
  mark: ReactNode;
  line: string;
  extra?: string;
};

export function VerificationRowCard({
  name,
  mark,
  line,
  extra,
}: VerificationRowCardProps) {
  return (
    <Card
      asChild
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <li>
        <span className="flex items-center justify-between gap-2">
          {name}
          {mark}
        </span>
        <span className="text-secondary tabular-nums">{line}</span>
        {extra ? (
          <span className="text-meta text-text-muted tabular-nums">
            {extra}
          </span>
        ) : null}
      </li>
    </Card>
  );
}
// A result row on a phone (D10 §10): its name with the result pill, then "Before · After · Change", then its test line in Mist.
