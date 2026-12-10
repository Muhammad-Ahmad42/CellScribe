"use client";

import Link from "next/link";

import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { Button } from "@/components/ui/button";
import { formatClock, formatInstantDayWithYear } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { fill } from "../lib/cell-page-figures";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageStaleProps = {
  workspaceId: string;
  stale: NonNullable<CellDetail["stale"]>;
  zone: string;
  words: CellPageWords["stale"];
};

export function CellPageStale({
  workspaceId,
  stale,
  zone,
  words,
}: CellPageStaleProps) {
  const canOpen = useCan("sources.read", { workspaceId });
  const at = stale.last_file_at;
  const values = {
    date: formatInstantDayWithYear(at, zone),
    time: formatClock(at, zone),
    zone,
  };
  const line = stale.usual_at
    ? fill(words.line, { ...values, usual: stale.usual_at })
    : fill(words.lineNoUsual, values);
  return (
    <BannerGround>
      <StaleBanner lead={words.lead}>
        <span className="inline-flex flex-wrap items-center gap-2">
          {line}
          {canOpen ? (
            <Button asChild kind="tertiary" size="sm">
              <Link href={hrefFor("settings.dataSources", { workspaceId })}>
                {words.open}
              </Link>
            </Button>
          ) : null}
        </span>
      </StaleBanner>
    </BannerGround>
  );
}
// D5's stale banner under the tabs (D5 §8): when the last file came, the usual time in the zone, and "Open data sources" (J7).
