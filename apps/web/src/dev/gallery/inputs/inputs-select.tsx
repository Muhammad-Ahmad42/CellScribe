import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { chevronUpGlyph } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { selectStyles } from "@/components/ui/select-styles";

import { InputsMenuOption } from "./inputs-menu-option";

const styles = selectStyles();

export async function InputsSelect() {
  const t = await getTranslations("gallery.inputs.select");
  const options = [
    { value: "all", label: t("all") },
    { value: "north", label: t("north") },
    { value: "south", label: t("south") },
  ];
  return (
    <Card className="flex h-(--doc-inputs-card-height) flex-col gap-(--doc-inputs-card-gap) p-(--doc-inputs-card-padding)">
      <div className="flex flex-col gap-field">
        <span className="text-label tracking-label text-text">{t("kpi")}</span>
        <Select
          aria-label={t("kpi")}
          value="pscell"
          options={[{ value: "pscell", label: t("pscell") }]}
        />
      </div>
      <div className="relative flex flex-col gap-field">
        <span className="text-label tracking-label text-text">
          {t("group")}
        </span>
        <button
          type="button"
          role="combobox"
          aria-label={t("group")}
          aria-controls="inputs-group-list"
          aria-expanded="true"
          data-demo="focus"
          className={styles.trigger()}
        >
          <span>{t("north")}</span>
          <Icon glyph={chevronUpGlyph} className="text-text-muted" />
        </button>
        <div
          id="inputs-group-list"
          role="listbox"
          aria-label={t("group")}
          className={`absolute inset-x-0 top-(--doc-inputs-menu-top) flex flex-col gap-menu-stack ${styles.list()}`}
        >
          {options.map((option) => (
            <InputsMenuOption
              key={option.value}
              label={option.label}
              selected={option.value === "north"}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}
// The Inputs board's Select and menu card: a closed select and an open one with its list drawn in place.
