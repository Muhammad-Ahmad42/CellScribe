import { getTranslations } from "next-intl/server";

import { Sparkline } from "@/components/data-viz/sparkline";
import { Pill } from "@/components/ui/pill";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { TableSelectCell } from "@/components/ui/table-select-cell";

import { marks } from "./marks";
import { SPARK_DOMAIN, SPARKS } from "./spark-data";
import { WorklistCause } from "./worklist-cause";
import { SEVERITY, type WorklistRowData } from "./worklist-data";
import { WorklistName } from "./worklist-name";

type WorklistRowProps = { row: WorklistRowData };

export async function WorklistRow({ row }: WorklistRowProps) {
  const t = await getTranslations("gallery.tables.worklist");
  const words = (key: string) => t(`rows.${row.key}.${key}`);
  const missing = row.cause === "missing";
  const spark = SPARKS[row.key];
  const severity = SEVERITY[row.severity];
  return (
    <TableRow
      selected={row.selected}
      data-demo={row.hover ? "hover" : undefined}
    >
      <TableSelectCell label={words("select")} defaultChecked={row.selected} />
      <TableCell header className={row.episode ? undefined : "font-medium"}>
        <WorklistName
          name={words("cell")}
          episode={
            row.episode
              ? { detail: words("detail"), expand: words("expand") }
              : undefined
          }
        />
      </TableCell>
      <TableCell>{words("kpi")}</TableCell>
      <TableCell numeric>
        {missing ? (
          <span
            title={t("missingTitle")}
            className="inline-flex items-center gap-(--doc-tables-inline-gap)"
          >
            <span className="text-(length:--text-meta) text-text-muted">
              {t("missingReason")}
            </span>
            {t("missing")}
          </span>
        ) : (
          t.rich(`rows.${row.key}.now`, marks)
        )}
      </TableCell>
      <TableCell>
        <Sparkline
          values={spark.values}
          band={spark.band}
          area={spark.area}
          domain={SPARK_DOMAIN}
          size="kpi"
          weight="regular"
        />
      </TableCell>
      <TableCell className={missing ? "text-text-muted" : undefined}>
        <WorklistCause
          kind={row.cause}
          value={row.confidence}
          cause={missing || row.cause === "short" ? undefined : words("cause")}
          level={missing || row.cause === "short" ? undefined : words("level")}
          shortLabel={t("notEnoughData")}
          missing={t("missing")}
        />
      </TableCell>
      <TableCell numeric className={missing ? "text-text-muted" : undefined}>
        {missing ? t("missing") : t.rich(`rows.${row.key}.impact`, marks)}
      </TableCell>
      <TableCell>
        <Pill tone={severity.tone} icon={severity.icon}>
          {t(`severity.${row.severity}`)}
        </Pill>
      </TableCell>
      <TableCell>{words("status")}</TableCell>
    </TableRow>
  );
}
// One row of the Tables board's worklist: select, cell, KPI, now against normal, the 14-day spark, cause, impact, severity and status.
