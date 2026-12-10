import { getTranslations } from "next-intl/server";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

const ROWS = ["text", "muted", "label", "links", "glass", "data"] as const;

export async function ColourContrast() {
  const t = await getTranslations("gallery.colour.contrast");
  const head = (
    <>
      <TableHeadCell>{t("head.pair")}</TableHeadCell>
      <TableHeadCell numeric>{t("head.midnight")}</TableHeadCell>
      <TableHeadCell numeric>{t("head.daylight")}</TableHeadCell>
    </>
  );
  return (
    <Table density="compact" scroll={false} head={head}>
      {ROWS.map((row) => (
        <TableRow key={row}>
          <TableCell>{t(`rows.${row}.pair`)}</TableCell>
          <TableCell numeric>{t(`rows.${row}.midnight`)}</TableCell>
          <TableCell numeric>{t(`rows.${row}.daylight`)}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// The Contrast section of the Colour board: the computed ratios of six pairs in Midnight and Daylight.
