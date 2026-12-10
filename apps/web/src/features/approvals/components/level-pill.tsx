"use client";

import { mailGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { fillWords } from "@/lib/approvals";

import { useApprovalRules } from "../hooks/use-approval-rules";
import type { ApprovalWords } from "../lib/approval-words";

export function LevelPill({ words }: { words: ApprovalWords["level"] }) {
  const { status, data } = useApprovalRules().resource;
  if (data) {
    const level = words[data.autonomy];
    return (
      <Pill tone="outline" icon={mailGlyph}>
        {fillWords(words.pill, { level })}
      </Pill>
    );
  }
  return status === "error" ? null : (
    <Skeleton className="h-pill w-12 rounded-full" />
  );
}
// The email agent's level in E7's header (E7 §4.1): an outline pill, its place held while the rules load, and nothing when they fail.
