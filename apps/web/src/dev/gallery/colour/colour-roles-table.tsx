import { getTranslations } from "next-intl/server";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { doc } from "../doc-styles";

import type { RoleRow } from "./roles-data";

type ColourRolesTableProps = { group: "surfaces" | "action"; rows: RoleRow[] };

const CELL = "flex items-center gap-(--doc-colour-cell-gap)";

export async function ColourRolesTable({ group, rows }: ColourRolesTableProps) {
  const t = await getTranslations(`gallery.colour.roles.${group}`);
  const head = (
    <>
      <TableHeadCell>{t("head.group")}</TableHeadCell>
      <TableHeadCell>{t("head.midnight")}</TableHeadCell>
      <TableHeadCell>{t("head.daylight")}</TableHeadCell>
      <TableHeadCell>{t("head.use")}</TableHeadCell>
    </>
  );
  return (
    <Table density="compact" scroll={false} head={head}>
      {rows.map(({ key, mid, day }) => (
        <TableRow key={key}>
          <TableCell>
            <span className="flex items-baseline gap-(--doc-colour-cell-gap)">
              {t(`rows.${key}.name`)}
              <span className={doc.spec}>{t(`rows.${key}.spec`)}</span>
            </span>
          </TableCell>
          <TableCell>
            <span className={CELL}>
              <span className={`${doc.swatch} ${mid}`} />
              <span className="font-mono text-code">
                {t(`rows.${key}.mid`)}
              </span>
            </span>
          </TableCell>
          <TableCell>
            <span className={CELL}>
              <span className={`${doc.swatch} ${day}`} />
              <span className="font-mono text-code">
                {t(`rows.${key}.day`)}
              </span>
            </span>
          </TableCell>
          <TableCell className="text-text-muted">
            {t(`rows.${key}.use`)}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// One of the two Roles tables: each role's name and token, its Midnight and Daylight swatch, and its use.
