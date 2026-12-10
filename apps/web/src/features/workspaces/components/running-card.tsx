"use client";

import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";

type RunningCardProps = {
  label: string;
  tint?: boolean;
  children: ReactNode;
};

export function RunningCard({ label, tint, children }: RunningCardProps) {
  const labelId = useId();
  return (
    <Card asChild padding="compact" tone={tint ? "tint" : "default"}>
      <section
        aria-labelledby={labelId}
        className="flex flex-col items-start gap-stack-tight"
      >
        <h2 id={labelId} className="text-label tracking-label text-text-muted">
          {label}
        </h2>
        {children}
      </section>
    </Card>
  );
}
// One of B7's three cards (B7 §4): its Mist label as a heading, then what runs; the first report's is tinted.
