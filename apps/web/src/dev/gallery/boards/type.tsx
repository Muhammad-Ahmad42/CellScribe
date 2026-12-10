import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { TypeExamples } from "../type/type-examples";
import { TypeFamilies } from "../type/type-families";
import { TypeScale } from "../type/type-scale";

export async function TypeBoard() {
  const t = await getTranslations("gallery.type");
  return (
    <DocFrame board="type">
      <DocSection title={t("families.title")}>
        <TypeFamilies />
      </DocSection>
      <DocSection title={t("scale.title")}>
        <TypeScale />
      </DocSection>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title={t("numbers.title")}>
          <TypeExamples
            group="numbers"
            rows={["tabular", "unit", "normal", "missing", "dates"]}
            tabular={["tabular", "unit", "normal", "dates"]}
          />
        </DocSection>
        <DocSection title={t("labels.title")}>
          <TypeExamples
            group="labels"
            rows={["case", "verb", "short", "errors", "confidence"]}
            tabular={["confidence"]}
          />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The Type board of the gallery (05 §4): families, the scale, and the rules for numbers and labels.
