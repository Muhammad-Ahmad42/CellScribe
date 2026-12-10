import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { mapPinGlyph, playGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

export async function ButtonField() {
  const t = await getTranslations("gallery.buttons.field");
  return (
    <Card className="flex h-(--doc-buttons-card-height) justify-center bg-surface-2 p-(--doc-buttons-card-padding)">
      <div className="flex w-(--doc-buttons-field-width) flex-col gap-(--doc-buttons-wrap-gap)">
        <Button kind="primary" size="lg" block icon={playGlyph}>
          {t("start")}
        </Button>
        <Button kind="secondary" size="lg" block icon={mapPinGlyph}>
          {t("mark")}
        </Button>
        <Button kind="tertiary" size="lg" block>
          {t("sync")}
        </Button>
        <p className={`${doc.note} text-center`}>{t("note")}</p>
      </div>
    </Card>
  );
}
// The Buttons board's Field app card: full-width large buttons.
