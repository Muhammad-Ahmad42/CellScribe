import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { fill } from "../lib/cell-page-figures";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageStatePill } from "./cell-page-state-pill";

type CellPageHeaderProps = {
  workspaceId: string;
  cell: CellDetail;
  words: CellPageWords;
};

function metaOf(cell: CellDetail, words: CellPageWords): string {
  const site = cell.site
    ? fill(words.metaSite, { site: cell.site.code })
    : words.noSite;
  const sector =
    cell.sector === null
      ? null
      : fill(words.metaSector, { sector: String(cell.sector) });
  const groups = cell.groups.map((group) => displayName(group.name));
  return [site, sector, cell.band, cell.rat, groups.join(", ") || null]
    .filter(Boolean)
    .join(" · ");
}

export function CellPageHeader({
  workspaceId,
  cell,
  words,
}: CellPageHeaderProps) {
  const name = displayName(cell.name);
  const crumbs = [
    {
      label: words.networkHealth,
      href: hrefFor("network.health", { workspaceId }),
    },
    { label: name },
  ];
  return (
    <PageHeader
      crumbs={<Breadcrumbs label={words.crumbs} items={crumbs} link={Link} />}
      title={name}
      marksGap="wide"
      marks={
        <CellPageStatePill ground state={cell.state} words={words.states} />
      }
      description={metaOf(cell, words)}
    />
  );
}
// D5's header (D5 §4.1): crumbs to Network health, the cell's name with its state pill, and the meta line of site, sector, band and groups.
