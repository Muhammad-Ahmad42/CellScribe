import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { InputsChoices } from "../inputs/inputs-choices";
import { InputsFilters } from "../inputs/inputs-filters";
import { InputsLongText } from "../inputs/inputs-long-text";
import { InputsSelect } from "../inputs/inputs-select";
import { InputsTextFields } from "../inputs/inputs-text-fields";
import { InputsUpload } from "../inputs/inputs-upload";

export async function InputsBoard() {
  const t = await getTranslations("gallery.inputs");
  return (
    <DocFrame board="inputs">
      <DocSection title={t("text.title")}>
        <InputsTextFields />
      </DocSection>
      <div className="grid grid-cols-3 gap-6">
        <DocSection title={t("select.title")}>
          <InputsSelect />
        </DocSection>
        <DocSection title={t("choices.title")}>
          <InputsChoices />
        </DocSection>
        <DocSection title={t("filters.title")}>
          <InputsFilters />
        </DocSection>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title={t("upload.title")}>
          <InputsUpload />
        </DocSection>
        <DocSection title={t("long.title")}>
          <InputsLongText />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The Inputs board of the gallery (05 §14): text fields, select and menu, choices, filters, upload and long text.
