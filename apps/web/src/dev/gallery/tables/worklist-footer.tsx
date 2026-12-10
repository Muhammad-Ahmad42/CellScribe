import { getTranslations } from "next-intl/server";

import { IconButton } from "@/components/ui/icon-button";
import { chevronLeftGlyph, chevronRightGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

export async function WorklistFooter() {
  const t = await getTranslations("gallery.tables.worklist.footer");
  return (
    <div className="flex h-(--doc-tables-footer-height) items-center justify-between border-t border-border bg-surface-1 px-4">
      <span className={`${doc.note} tabular-nums`}>{t("range")}</span>
      <span className="flex items-center gap-1">
        <IconButton
          icon={chevronLeftGlyph}
          label={t("previous")}
          size="sm"
          disabled
          className="opacity-(--doc-tables-pager-disabled)"
        />
        <span className="px-(--doc-tables-pager-pad) text-(length:--text-secondary) tabular-nums">
          {t("page")}
        </span>
        <IconButton icon={chevronRightGlyph} label={t("next")} size="sm" />
      </span>
    </div>
  );
}
// The Tables board's worklist footer: the range shown and how it is ranked, then the pager with its previous page disabled.
