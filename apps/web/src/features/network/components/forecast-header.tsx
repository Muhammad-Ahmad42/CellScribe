import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate, formatDayWithYear } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { ForecastWords } from "../lib/forecast-words";
import type { ForecastList } from "../store/forecasts-store";

type ForecastHeaderProps = {
  workspaceId: string;
  list: ForecastList | null;
  zone: string;
  words: ForecastWords;
};

function metaOf(list: ForecastList, zone: string, words: ForecastWords) {
  const day = list.as_of_day;
  if (!day) return fillTemplate(words.metaNone, { zone });
  return fillTemplate(words.meta, { day: formatDayWithYear(day), zone });
}

export function ForecastHeader(props: ForecastHeaderProps) {
  const { workspaceId, list, zone, words } = props;
  const crumbs = [
    {
      label: words.networkHealth,
      href: hrefFor("network.health", { workspaceId }),
    },
    { label: words.title },
  ];
  return (
    <PageHeader
      crumbs={<Breadcrumbs label={words.crumbs} items={crumbs} link={Link} />}
      title={words.title}
      description={
        list ? metaOf(list, zone, words) : <Skeleton className="h-4 w-1/2" />
      }
    />
  );
}
// D8's header (D8 §4): the crumbs "Network health › Capacity forecast", the title and the meta line with the forecast's day and zone.
