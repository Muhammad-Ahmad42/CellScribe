import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { CellRules } from "../tables/cell-rules";
import { CompactRows } from "../tables/compact-rows";
import { PhoneCards } from "../tables/phone-cards";
import { WorklistTable } from "../tables/worklist-table";

export async function TablesBoard() {
  const t = await getTranslations("gallery.tables");
  return (
    <DocFrame board="tables">
      <DocSection title={t("worklist.title")}>
        <WorklistTable />
      </DocSection>
      <div className="grid grid-cols-3 gap-6">
        <DocSection title={t("rules.title")}>
          <CellRules />
        </DocSection>
        <DocSection title={t("compact.title")}>
          <CompactRows />
        </DocSection>
        <DocSection title={t("phone.title")}>
          <PhoneCards />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The Tables board of the gallery (05 §14): the worklist table, cell rules, compact rows and the phone view.
