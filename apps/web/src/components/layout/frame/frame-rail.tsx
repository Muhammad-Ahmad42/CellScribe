"use client";

import Link from "next/link";

import {
  Rail,
  type RailEntry,
  type RenderRailItem,
} from "@/components/layout/rail";
import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { RAIL_GROUPS } from "@/config/navigation";

import type { FrameItem, FrameModel } from "./frame-model";
import { fillWords, type FrameWords } from "./frame-words";
import { RailPill } from "./rail-pill";
import { type ApprovalsBadge, useApprovalsBadge } from "./use-approvals-badge";
import { RAIL_GLYPHS } from "@/components/layout/rail-glyphs";
import { RailWaves } from "@/components/layout/rail-waves";

type FrameRailProps = {
  model: FrameModel;
  words: FrameWords;
  compact?: boolean;
  className?: string;
};

function entryOf(item: FrameItem, badge: ApprovalsBadge, compact: boolean) {
  const counted = item.area === "approvals";
  const entry: RailEntry = {
    id: item.area,
    label: item.label,
    href: item.href,
    icon: RAIL_GLYPHS[item.icon],
    current: item.current,
    count: counted ? badge.count : undefined,
    countLabel: counted ? badge.countLabel : undefined,
  };
  if (!item.current) return entry;
  const layoutId = compact ? "icon-rail-pill" : "rail-pill";
  return { ...entry, pill: <RailPill layoutId={layoutId} /> };
}

function tooltipFor(
  words: FrameWords,
  badge: ApprovalsBadge,
  compact: boolean,
) {
  const render: RenderRailItem = (entry, item) => {
    if (compact) {
      const tip =
        entry.id === "approvals" && badge.count
          ? fillWords(words.iconTooltip, {
              label: entry.label,
              count: badge.count,
            })
          : entry.label;
      return (
        <DeferredTooltip content={tip} side="end">
          {item}
        </DeferredTooltip>
      );
    }
    if (entry.id !== "approvals" || !badge.failed) return item;
    return (
      <DeferredTooltip content={words.counts.approvals.tooltip}>
        {item}
      </DeferredTooltip>
    );
  };
  return render;
}

export function FrameRail({
  model,
  words,
  compact = false,
  className,
}: FrameRailProps) {
  const badge = useApprovalsBadge(words);
  const entries = model.items.map((item) => ({
    group: item.group,
    entry: entryOf(item, badge, compact),
  }));
  const inGroup = (group: string) =>
    entries.filter((each) => each.group === group).map(({ entry }) => entry);
  return (
    <Rail
      label={words.main}
      home={model.home}
      groups={RAIL_GROUPS.filter((group) => group !== "foot").map(inGroup)}
      foot={inGroup("foot")}
      link={Link}
      compact={compact}
      art={compact ? null : <RailWaves />}
      renderItem={tooltipFor(words, badge, compact)}
      className={className}
    />
  );
}
// The rail at 1280 and up, or the icon rail from 1024, with the current pill sliding and the icon names in tooltips (C1 §4.1, §10).
