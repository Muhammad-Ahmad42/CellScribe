import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate, formatDayWithYear } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { NetworkHealthWords } from "../lib/network-health-words";
import { HealthLink } from "./health-link";

type NetworkHealthHeaderProps = {
  workspaceId: string;
  day: string | null;
  loaded: boolean;
  zone: string;
  group: string | null;
  words: NetworkHealthWords;
};

export function NetworkHealthHeader(props: NetworkHealthHeaderProps) {
  const { workspaceId, day, loaded, zone, group, words } = props;
  const line = day
    ? fillTemplate(words.line, { day: formatDayWithYear(day), zone })
    : fillTemplate(words.lineNone, { zone });
  const search: Record<string, string> = group ? { group } : {};
  return (
    <PageHeader
      title={words.title}
      description={loaded ? line : <Skeleton className="h-4 w-1/2" />}
      actions={
        <HealthLink
          chevron
          href={hrefFor("network.forecasts", { workspaceId }, search)}
          label={words.openForecast}
          capability="forecasts.read"
          reason={words.needsRole}
        />
      }
    />
  );
}
// D6's header (D6 §4): the title, the line naming the day and the zone, and "Open the capacity forecast" with the group kept.
