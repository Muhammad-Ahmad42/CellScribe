import { getTranslations } from "next-intl/server";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { doc } from "../doc-styles";

const COLUMNS = ["sent", "to", "type", "by"] as const;
const ROWS = [
  { key: "first", byRule: true },
  { key: "second", byRule: true },
  { key: "third", byRule: false },
  { key: "fourth", byRule: false },
  { key: "fifth", byRule: false },
  { key: "sixth", byRule: true },
] as const;

export async function CompactRows() {
  const t = await getTranslations("gallery.tables.compact");
  const head = COLUMNS.map((column) => (
    <TableHeadCell key={column}>{t(`head.${column}`)}</TableHeadCell>
  ));
  return (
    <>
      <Table
        density="compact"
        scroll={false}
        caption={t("caption")}
        head={head}
      >
        {ROWS.map(({ key, byRule }) => (
          <TableRow key={key}>
            <TableCell className="tabular-nums">
              {t(`rows.${key}.sent`)}
            </TableCell>
            <TableCell>{t(`rows.${key}.to`)}</TableCell>
            <TableCell>{t(`rows.${key}.type`)}</TableCell>
            <TableCell className={byRule ? "text-text-muted" : undefined}>
              {t(`rows.${key}.by`)}
            </TableCell>
          </TableRow>
        ))}
      </Table>
      <p className={doc.note}>{t("note")}</p>
    </>
  );
}
// The Tables board's Compact rows: a log of sent replies in 32-high rows, and the note on where they are used.
