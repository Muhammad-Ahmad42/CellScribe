import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { GlassRecipe } from "../glass/glass-recipe";
import { GlassRules } from "../glass/glass-rules";
import { PhoneStage } from "../glass/phone-stage";
import { ScrimStage } from "../glass/scrim-stage";
import { TopBarStage } from "../glass/top-bar-stage";

export async function GlassBoard() {
  const t = await getTranslations("gallery.glass");
  return (
    <DocFrame board="glass">
      <DocSection title={t("over.title")}>
        <div className="grid grid-cols-3 gap-6">
          <TopBarStage />
          <ScrimStage />
          <PhoneStage />
        </div>
      </DocSection>
      <div className="grid grid-cols-3 gap-6">
        <DocSection title={t("recipe.title")}>
          <GlassRecipe />
        </DocSection>
        <DocSection title={t("use.title")}>
          <GlassRules list="use" />
        </DocSection>
        <DocSection title={t("never.title")}>
          <GlassRules list="never" />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The Glass board of the gallery (05 §7, §14): glass over content in three stages, the recipe, and where glass goes.
