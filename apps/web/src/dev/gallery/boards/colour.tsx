import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { ColourChart } from "../colour/colour-chart";
import { ColourContrast } from "../colour/colour-contrast";
import { ColourPalette } from "../colour/colour-palette";
import { ColourRolesTable } from "../colour/colour-roles-table";
import { ColourStatus } from "../colour/colour-status";
import { ACTION_ROWS, SURFACE_ROWS } from "../colour/roles-data";

export async function ColourBoard() {
  const t = await getTranslations("gallery.colour");
  return (
    <DocFrame board="colour">
      <DocSection title={t("palette.title")}>
        <ColourPalette />
      </DocSection>
      <DocSection title={t("roles.title")}>
        <div className="grid grid-cols-2 gap-6">
          <ColourRolesTable group="surfaces" rows={SURFACE_ROWS} />
          <ColourRolesTable group="action" rows={ACTION_ROWS} />
        </div>
      </DocSection>
      <div className="grid grid-cols-3 gap-6">
        <DocSection title={t("status.title")}>
          <ColourStatus />
        </DocSection>
        <DocSection title={t("chart.title")}>
          <ColourChart />
        </DocSection>
        <DocSection title={t("contrast.title")}>
          <ColourContrast />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The colour board of the gallery, redrawn with the kit (05 §14).
