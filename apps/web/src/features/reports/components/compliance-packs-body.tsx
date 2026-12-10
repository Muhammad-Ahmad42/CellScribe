"use client";

import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/feedback/empty-state";
import { hrefFor } from "@/lib/navigation";
import type { ZoneClock } from "@/lib/format";

import type { useCompliancePacks } from "../hooks/use-compliance-packs";
import { CompliancePackListCard } from "./compliance-pack-list-card";
import {
  CompliancePackView,
  type CompliancePackViewProps,
} from "./compliance-pack-view";
import { CompliancePacksSkeleton } from "./compliance-packs-skeleton";

type CompliancePacksBodyProps = Omit<
  CompliancePackViewProps,
  "packId" | "clock"
> & {
  packId: string | null;
  clock: ZoneClock;
  packs: ReturnType<typeof useCompliancePacks>;
};

export function CompliancePacksBody(props: CompliancePacksBodyProps) {
  const { workspaceId, packId, packs, words, ...view } = props;
  const router = useRouter();
  const { resource } = packs;
  const list = resource.data;
  if (!list) return <CompliancePacksSkeleton />;
  if (resource.status === "empty" || !packId) {
    return (
      <EmptyState
        title={words.empty.title}
        description={words.empty.line}
        actionLabel={words.empty.action}
        onAction={() => router.push(hrefFor("reports.list", { workspaceId }))}
      />
    );
  }
  return (
    <div className="flex flex-wrap items-start gap-page-region">
      <CompliancePackListCard
        workspaceId={workspaceId}
        list={list}
        selected={packId}
        words={words}
        onMore={packs.showMore}
      />
      <div className="min-w-0 grow-2 basis-detail-main">
        <CompliancePackView
          key={packId}
          {...view}
          {...{ workspaceId, packId, words }}
        />
      </div>
    </div>
  );
}
// G3's body (G3 §4, §8): the loading skeleton, the empty state, or the Packs card beside the selected pack's column.
