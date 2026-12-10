import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { downloadGlyph, ellipsisGlyph, xGlyph } from "@/components/ui/icons";

import { ButtonSizeRow } from "./button-size-row";

const CARD =
  "flex h-(--doc-buttons-card-height) flex-col gap-4 p-(--doc-buttons-card-padding)";

export async function ButtonSizes() {
  const t = await getTranslations("gallery.buttons.sizes");
  return (
    <Card className={CARD}>
      <ButtonSizeRow name={t("small.name")} note={t("small.note")}>
        <span>
          <Button kind="secondary" size="sm">
            {t("small.label")}
          </Button>
        </span>
      </ButtonSizeRow>
      <ButtonSizeRow name={t("medium.name")} note={t("medium.note")}>
        <span>
          <Button kind="primary">{t("medium.label")}</Button>
        </span>
      </ButtonSizeRow>
      <ButtonSizeRow name={t("large.name")} note={t("large.note")}>
        <span>
          <Button kind="primary" size="lg">
            {t("large.label")}
          </Button>
        </span>
      </ButtonSizeRow>
      <ButtonSizeRow name={t("icon.name")} note={t("icon.note")}>
        <span className="flex items-center gap-2">
          <IconButton
            icon={ellipsisGlyph}
            label={t("icon.more")}
            size="sm"
            outline
          />
          <IconButton icon={downloadGlyph} label={t("icon.download")} outline />
          <IconButton icon={xGlyph} label={t("icon.close")} iconSize="lg" />
        </span>
      </ButtonSizeRow>
    </Card>
  );
}
// The Buttons board's Sizes card: small, medium, large and the icon-only buttons.
