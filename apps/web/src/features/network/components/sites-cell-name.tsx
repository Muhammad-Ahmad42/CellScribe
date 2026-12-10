import Link from "next/link";

import { hrefFor } from "@/lib/navigation";

import type { SitesRowView } from "../lib/sites-view";

type SitesCellNameProps = { workspaceId: string; row: SitesRowView };

export function SitesCellName({ workspaceId, row }: SitesCellNameProps) {
  const href = hrefFor("network.cell", {
    workspaceId,
    cellId: String(row.id),
  });
  return (
    <Link
      href={href}
      title={row.name}
      className="block max-w-full truncate rounded-sm font-medium text-primary-text no-underline hover:underline focus-visible:focus-ring"
    >
      {row.name}
    </Link>
  );
}
// A cell's name as the link to its page (J9 §3, D5), truncated with its full name on hover.
