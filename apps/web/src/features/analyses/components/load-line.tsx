"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { formatLongDate } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useLatestLoad } from "../hooks/use-latest-load";
import type { AnalysesWords } from "../lib/analyses-words";
import { lineOf } from "../lib/load-view";
import { ZoneLine } from "./zone-line";

type LoadLineProps = {
  workspaceId: string;
  words: AnalysesWords["line"];
  zone: Pick<AnalysesWords["run"], "zoneHidden" | "zoneTip">;
};

function useLoadPart(workspaceId: string, words: AnalysesWords["line"]) {
  const allowed = useCan("loads.read");
  const { resource } = useLatestLoad(workspaceId, allowed);
  const clock = useZoneClock(workspaceId);
  const load = resource.data?.data[0];
  if (!allowed) return null;
  if (load) return lineOf(load, clock, words);
  const pending = resource.status === "loading" || resource.status === "idle";
  return pending ? (
    <Skeleton className="ms-2 inline-block h-3 w-1/3 align-middle" />
  ) : null;
}

export function LoadLine({ workspaceId, words, zone }: LoadLineProps) {
  const clock = useZoneClock(workspaceId);
  const part = useLoadPart(workspaceId, words);
  return (
    <ZoneLine clock={clock} tip={zone.zoneTip} hidden={zone.zoneHidden}>
      {formatLongDate(clock.now, clock.zone)}
      {part}
    </ZoneLine>
  );
}
// D1's header line in the workspace's zone: "Wednesday 18 Nov 2026 · data for 17 Nov arrived at 06:12", the zone in its tooltip.
