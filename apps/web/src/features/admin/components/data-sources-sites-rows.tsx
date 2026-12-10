import { RuleRow } from "@/components/ui/rule-row";
import { displayName, fillTemplate } from "@/lib/format";

import { dayTime } from "../lib/data-sources-view";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { TopologyImportPage } from "../schemas/data-sources-import-schema";
import { ROW_CLASS } from "./data-sources-file-rows";

type SitesRowsProps = {
  page: TopologyImportPage;
  zone: string;
  words: DataSourcesWords;
};

export function DataSourcesSitesRows({ page, zone, words }: SitesRowsProps) {
  const sites = words.sites;
  const last = page.data[0];
  const when = last ? (last.finished_at ?? last.started_at) : null;
  const imported =
    last && when
      ? fillTemplate(sites.importLine, {
          file: displayName(last.file_name),
          date: dayTime(when, zone),
        })
      : sites.noneYet;
  const totals = last ? fillTemplate(sites.totals, page.totals) : sites.noSites;
  const rows = [
    { item: sites.lastImport, value: imported },
    { item: sites.inCellScribe, value: totals },
    { item: sites.columnsRead, value: sites.columns },
  ];
  return (
    <dl>
      {rows.map(({ item, value }) => (
        <RuleRow
          key={item}
          described
          className={ROW_CLASS}
          item={item}
          approver={<span className="wrap-anywhere tabular-nums">{value}</span>}
        />
      ))}
    </dl>
  );
}
// The site list's rows (J7 §8): "Last import" with its file and time, "In CellScribe" with the totals, and "Columns read".
