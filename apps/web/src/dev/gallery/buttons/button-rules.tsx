import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

const RULES = ["one", "verb", "destructive", "disabled"] as const;

export async function ButtonRules() {
  const t = await getTranslations("gallery.buttons.rules.items");
  return (
    <Card className="flex flex-col gap-(--doc-buttons-wrap-gap) px-(--doc-buttons-card-padding) py-(--doc-buttons-rules-block)">
      {RULES.map((rule) => (
        <p key={rule} className={doc.rule}>
          <Icon
            glyph={checkGlyph}
            className={`${doc.ruleMark} text-text-muted`}
          />
          <span>{t(rule)}</span>
        </p>
      ))}
    </Card>
  );
}
// The Buttons board's Rules card: four rules, each behind a check mark.
