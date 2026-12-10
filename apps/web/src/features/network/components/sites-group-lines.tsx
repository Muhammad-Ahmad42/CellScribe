import type { SitesRowView } from "../lib/sites-view";
import { SitesValue } from "./sites-value";

export function SitesGroupLines({ row }: { row: SitesRowView }) {
  return (
    <span className="flex flex-col">
      <SitesValue value={row.region} />
      <SitesValue value={row.cluster} className="text-meta text-text-muted" />
    </span>
  );
}
// A cell's region over its cluster (J9 §4.6), each a dash with "Not in a group" when it has none.
