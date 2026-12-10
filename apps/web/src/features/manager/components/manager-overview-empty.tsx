"use client";

import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/feedback/empty-state";
import { inboxGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ManagerOverviewWords } from "../lib/manager-overview-words";

type EmptyProps = { workspaceId: string; words: ManagerOverviewWords };

export function ManagerOverviewEmpty({ workspaceId, words }: EmptyProps) {
  const router = useRouter();
  const allowed = useCan("analyses.read", { workspaceId });
  const { title, line, action } = words.empty;
  const common = { icon: inboxGlyph, title, description: line };
  if (!allowed) return <EmptyState {...common} />;
  return (
    <EmptyState
      {...common}
      actionLabel={action}
      onAction={() => router.push(hrefFor("analyses.list", { workspaceId }))}
    />
  );
}
// H1's full-page empty state (H1 §8): no analysed day yet, with a way to the analyses for a person who may read them.
