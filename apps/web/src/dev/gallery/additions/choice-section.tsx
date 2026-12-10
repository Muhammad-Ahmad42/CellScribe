import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { LabelledDivider } from "@/components/ui/labelled-divider";
import { Logo } from "@/components/ui/logo";
import { Tabs } from "@/components/ui/tabs";

import { doc } from "../doc-styles";
import { ChipDemo } from "./chip-demo";

const TABS = ["one", "two", "three"] as const;

export async function ChoiceSection() {
  const t = await getTranslations("gallery.additions.choice");
  const options = TABS.map((key) => ({
    value: key,
    label: t(`chips.${key}`),
  }));
  const items = [
    ...TABS.map((key) => ({
      value: key,
      label: t(`tabs.${key}`),
      content: <p className="pt-3 text-secondary">{t(`tabs.${key}Body`)}</p>,
    })),
    { value: "off", label: t("tabs.off"), disabled: true },
  ];
  const pinned = (["hover", "focus", "pressed"] as const).map((demo) => ({
    value: demo,
    label: t(`tabs.${demo}`),
    demo,
  }));
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("chips.title")}</h3>
        <ChipDemo label={t("chips.label")} options={options} />
        <h3 className={doc.h3}>{t("tabs.title")}</h3>
        <Tabs label={t("tabs.label")} items={items} defaultValue="one" />
        <Tabs
          label={t("tabs.pinnedLabel")}
          items={pinned}
          defaultValue="hover"
        />
      </Card>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("divider.title")}</h3>
        <LabelledDivider label={t("divider.or")} />
        <h3 className={doc.h3}>{t("logo.title")}</h3>
        <div className="flex items-center gap-4">
          <Logo size="sm" label={t("logo.sm")} />
          <Logo size="lg" label={t("logo.lg")} />
        </div>
      </Card>
    </div>
  );
}
// The additions page's choice group: ChipChoiceGroup, Tabs in normal, disabled and pinned states, LabelledDivider and Logo.
