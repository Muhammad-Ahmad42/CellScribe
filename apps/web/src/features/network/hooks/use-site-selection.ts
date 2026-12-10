"use client";

import { useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";

import { siteOfCell } from "../lib/network-health-view";
import type { NetworkHealthWords } from "../lib/network-health-words";
import type { NetworkSite } from "../schemas/network-health-schema";

export function useSiteSelection(
  sites: readonly NetworkSite[],
  words: NetworkHealthWords,
  say: (message: string) => void,
) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = (site: NetworkSite) => {
    setOpenId(site.id);
    say(
      pluralTemplate(words.sites.siteSaid, site.cell_count, {
        site: site.code,
        state: words.map.legend[site.state].toLowerCase(),
      }),
    );
  };
  const toggle = (site: NetworkSite) =>
    site.id === openId ? setOpenId(null) : open(site);
  const pickSector = (cellId: string) => {
    const site = siteOfCell(sites, cellId);
    if (site) open(site);
  };
  const first = sites.find((site) => site.id === openId)?.cells[0];
  const selectedId = first ? String(first.id) : null;
  return { openId, toggle, pickSector, selectedId };
}

export const viewSaid = (words: NetworkHealthWords, view: string) =>
  fillTemplate(words.viewSaid, {
    view: words.views[view as keyof NetworkHealthWords["views"]]?.toLowerCase() ?? view,
  });
// D6's selected site (D6 §7): a list row or a sector opens the site's cells and eases the map to it; the polite line says which.
