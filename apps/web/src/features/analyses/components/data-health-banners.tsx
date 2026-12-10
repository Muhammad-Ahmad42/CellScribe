"use client";

import Link from "next/link";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleXGlyph } from "@/components/ui/icons";
import type { ZoneClock } from "@/lib/format";
import { useCan } from "@/lib/session";

import { bannersOf } from "../lib/load-health-banners";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";

type DataHealthBannersProps = {
  workspaceId: string;
  load: LoadHealth;
  clock: ZoneClock;
  words: LoadHealthWords["banners"];
  failure: string | null;
};

export function DataHealthBanners(props: DataHealthBannersProps) {
  const { failure, ...rest } = props;
  const mayMap = useCan("sources.read");
  const mayRead = useCan("loads.read");
  const banners = bannersOf({ ...rest, access: { mayMap, mayRead } });
  return (
    <>
      {banners.map((banner) => (
        <Banner
          key={banner.key}
          tone={banner.tone}
          icon={banner.icon}
          role={banner.alert ? "alert" : undefined}
        >
          <strong className="font-semibold">{banner.lead}</strong> {banner.body}
          {banner.action ? (
            <Button asChild kind="tertiary" size="sm" className="ms-3">
              <Link href={banner.action.href}>{banner.action.label}</Link>
            </Button>
          ) : null}
        </Banner>
      ))}
      {failure ? (
        <Banner tone="critical" icon={circleXGlyph} role="alert">
          {failure}
        </Banner>
      ) : null}
    </>
  );
}
// E4's banner slot (E4 §4, §8): the banners of the load, and a start that failed, each as the Banner kit part draws it.
