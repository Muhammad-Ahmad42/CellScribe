import { fillTemplate } from "@/lib/format";

import type { SiteRow } from "../store/data-sources-upload-store";
import { siteFileMegabytes } from "./data-sources-file-checks";
import type { DataSourcesWords } from "./data-sources-words";

export interface SiteRowView {
  size: string;
  status: string;
  line: string | null;
  retry: boolean;
}

function lineOf(row: SiteRow, words: DataSourcesWords): string | null {
  const labels = words.siteRow;
  if (row.phase === "wrong_type") return labels.wrongTypeLine;
  if (row.phase === "too_large") return labels.tooLargeLine;
  if (row.phase !== "done" || !row.result) return null;
  const { sites, cells, groups, rows_rejected } = row.result;
  return fillTemplate(labels.doneLine, {
    sites: sites ?? 0,
    cells: cells ?? 0,
    groups: groups ?? 0,
    rejected: rows_rejected ?? 0,
  });
}

export function siteRowView(
  row: SiteRow,
  words: DataSourcesWords,
): SiteRowView {
  const labels = words.siteRow;
  const status =
    row.phase === "uploading"
      ? fillTemplate(labels.uploading, { percent: row.percent })
      : labels[row.phase === "done" ? "done" : row.phase];
  return {
    size: fillTemplate(words.sites.size, { size: siteFileMegabytes(row.size) }),
    status,
    line: lineOf(row, words),
    retry: row.phase === "dropped" || row.phase === "server",
  };
}
// The site file row's words (J7 §8): "Uploading · 64%", checking, wrong type or too large with their lines, failures, or imported.
