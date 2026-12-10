import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Divider } from "@/components/ui/divider";
import { Icon } from "@/components/ui/icon";
import {
  minusGlyph,
  octagonAlertGlyph,
  plusGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { doc } from "../doc-styles";

const bold = (chunks: ReactNode) => (
  <span className="font-medium">{chunks}</span>
);

export async function DrawerPreview() {
  const t = await getTranslations("gallery.dialogs-and-feedback.drawer.panel");
  return (
    <>
      <div className="flex items-end justify-between">
        <span className="flex flex-col">
          <span className="text-figure-lg tabular-nums">{t("figure")}</span>
          <span className={`${doc.note} tabular-nums`}>{t("normal")}</span>
        </span>
        <Pill tone="critical" icon={octagonAlertGlyph}>
          {t("status")}
        </Pill>
      </div>
      <div className="flex flex-col gap-2 text-secondary">
        <span className="flex items-center justify-between">
          <span className="text-text-muted">{t("cause")}</span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="font-medium">{t("causeValue")}</span>
            <span className="text-text-muted tabular-nums">
              {t("confidence")}
            </span>
          </span>
        </span>
        <span className="flex justify-between">
          <span className="text-text-muted">{t("impact")}</span>
          <span className="tabular-nums">{t("impactValue")}</span>
        </span>
      </div>
      <Divider className="bg-glass-line" />
      <div className="flex flex-col gap-2 text-secondary">
        <span className={doc.rule}>
          <Icon glyph={plusGlyph} className={`${doc.ruleMark} text-success`} />
          <span>{t.rich("for", { b: bold })}</span>
        </span>
        <span className={doc.rule}>
          <Icon
            glyph={minusGlyph}
            className={`${doc.ruleMark} text-critical`}
          />
          <span>{t.rich("against", { b: bold })}</span>
        </span>
      </div>
    </>
  );
}
// The drawer's issue preview: the figure against its normal, the likely cause and impact, and the evidence for and against.
