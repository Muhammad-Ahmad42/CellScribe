import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

import { CellRuleExample, RULES } from "./cell-rule-example";
import { marks } from "./marks";

const ROW =
  "grid h-(--doc-tables-rule-row) grid-cols-[minmax(0,1fr)_var(--doc-tables-rule-value)] items-center gap-3 border-b border-border px-(--doc-tables-rule-inline) last:border-b-0";

export async function CellRules() {
  const t = await getTranslations("gallery.tables.rules");
  return (
    <Card padding="none" className="h-(--doc-tables-panel-height) py-1">
      {RULES.map((rule) => (
        <div key={rule} className={ROW}>
          <span className="text-(length:--text-secondary)">
            {t(`${rule}.rule`)}
          </span>
          <CellRuleExample
            rule={rule}
            label={rule === "trend" ? t("trend.label") : ""}
            example={rule === "trend" ? null : t.rich(`${rule}.example`, marks)}
          />
        </div>
      ))}
    </Card>
  );
}
// The Tables board's Cell rules card: each rule for a cell beside its example, from figures to the episode row.
