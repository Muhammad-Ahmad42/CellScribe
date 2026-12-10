import { getTranslations } from "next-intl/server";

import { ButtonDecision } from "../buttons/button-decision";
import { ButtonField } from "../buttons/button-field";
import { ButtonIcons } from "../buttons/button-icons";
import { ButtonRules } from "../buttons/button-rules";
import { ButtonSizes } from "../buttons/button-sizes";
import { ButtonStates } from "../buttons/button-states";
import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";

export async function ButtonsBoard() {
  const t = await getTranslations("gallery.buttons");
  return (
    <DocFrame board="buttons">
      <DocSection title={t("states.title")}>
        <ButtonStates />
      </DocSection>
      <div className="grid grid-cols-3 gap-6">
        <DocSection title={t("sizes.title")}>
          <ButtonSizes />
        </DocSection>
        <DocSection title={t("icons.title")}>
          <ButtonIcons />
        </DocSection>
        <DocSection title={t("field.title")}>
          <ButtonField />
        </DocSection>
      </div>
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6">
        <DocSection title={t("decision.title")}>
          <ButtonDecision />
        </DocSection>
        <DocSection title={t("rules.title")}>
          <ButtonRules />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The Buttons board of the gallery (05 §14): kinds and states, sizes, icons, the field app, decision bars and rules.
