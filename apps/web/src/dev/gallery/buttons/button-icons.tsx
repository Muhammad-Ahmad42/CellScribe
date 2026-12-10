import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  chevronRightGlyph,
  downloadGlyph,
  plusGlyph,
  rotateCwGlyph,
  sendGlyph,
} from "@/components/ui/icons";

import { doc } from "../doc-styles";

export async function ButtonIcons() {
  const t = await getTranslations("gallery.buttons.icons");
  return (
    <Card className="flex h-(--doc-buttons-card-height) flex-col gap-(--doc-buttons-icons-gap) p-(--doc-buttons-card-padding)">
      <div className="flex flex-wrap gap-(--doc-buttons-wrap-gap)">
        <Button kind="primary" icon={sendGlyph}>
          {t("approve")}
        </Button>
        <Button kind="secondary" icon={downloadGlyph}>
          {t("download")}
        </Button>
        <Button kind="secondary" icon={rotateCwGlyph}>
          {t("rerun")}
        </Button>
        <Button kind="secondary" icon={plusGlyph}>
          {t("filter")}
        </Button>
        <Button kind="tertiary" trailingIcon={chevronRightGlyph}>
          {t("open")}
        </Button>
      </div>
      <p className={`${doc.note} mt-auto`}>{t("note")}</p>
    </Card>
  );
}
// The Buttons board's With icons card: leading and trailing icons on the kinds.
