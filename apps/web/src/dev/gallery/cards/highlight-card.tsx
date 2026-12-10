import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { doc } from "../doc-styles";

export async function HighlightCard() {
  const t = await getTranslations("gallery.cards.highlight");
  return (
    <Card
      tone="tint"
      padding="side"
      className="flex h-(--doc-cards-health-height) flex-col gap-stack-tight"
    >
      <span className="text-label tracking-label text-primary-text">
        {t("label")}
      </span>
      <span className="font-semibold">{t("heading")}</span>
      <span className={mergeClasses(doc.note, "text-text")}>{t("note")}</span>
      <Button
        asChild
        kind="tertiary"
        size="sm"
        className="-ms-3 mt-auto self-start"
      >
        <a href="#">
          {t("action")}
          <Icon glyph={chevronRightGlyph} />
        </a>
      </Button>
    </Card>
  );
}
// The Cards board's Highlight card: a tinted card with an episode, its likely cause and a link to open it.
