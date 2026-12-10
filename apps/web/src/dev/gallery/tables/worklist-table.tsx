import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";

import { WorklistBulkBar } from "./worklist-bulk-bar";
import { WORKLIST } from "./worklist-data";
import { WorklistFooter } from "./worklist-footer";
import { WorklistHead } from "./worklist-head";
import { WorklistRow } from "./worklist-row";
import { WorklistToolbar } from "./worklist-toolbar";

const TOOLBAR = [
  "find",
  "severity",
  "removeSeverity",
  "addFilter",
  "rowHeight",
  "comfortable",
  "compact",
  "download",
] as const;
const HEAD = [
  "selectAll",
  "cell",
  "kpi",
  "now",
  "trend",
  "cause",
  "impact",
  "severity",
  "status",
] as const;
const BULK = ["label", "count", "assign", "watch", "report", "clear"] as const;

function pick<K extends string>(keys: readonly K[], word: (key: K) => string) {
  return Object.fromEntries(keys.map((key) => [key, word(key)])) as Record<
    K,
    string
  >;
}

export async function WorklistTable() {
  const t = await getTranslations("gallery.tables.worklist");
  return (
    <>
      <WorklistToolbar words={pick(TOOLBAR, (key) => t(`toolbar.${key}`))} />
      <Card padding="none" className="relative overflow-hidden">
        <Table
          framed={false}
          scroll={false}
          fixed
          caption={t("caption")}
          head={<WorklistHead words={pick(HEAD, (key) => t(`head.${key}`))} />}
        >
          {WORKLIST.map((row) => (
            <WorklistRow key={row.key} row={row} />
          ))}
        </Table>
        <WorklistFooter />
        <WorklistBulkBar words={pick(BULK, (key) => t(`bulk.${key}`))} />
      </Card>
    </>
  );
}
// The Tables board's worklist: the toolbar, then the framed table with its footer and the bulk bar drawn in place.
