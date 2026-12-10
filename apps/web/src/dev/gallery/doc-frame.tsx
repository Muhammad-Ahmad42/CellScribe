import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { BOARD_HEIGHT, type Board } from "./board-list";

type DocFrameProps = { board: Board; children?: ReactNode };

export async function DocFrame({ board, children }: DocFrameProps) {
  const t = await getTranslations(`gallery.${board}`);
  return (
    <div
      className={`flex w-(--doc-board-width) flex-col gap-(--doc-gap) overflow-hidden bg-bg p-(--doc-padding) ${BOARD_HEIGHT[board]}`}
    >
      <header className="flex flex-col gap-2">
        <p className="text-label text-text-muted">{t("eyebrow")}</p>
        <h1 className="text-reading">{t("title")}</h1>
        <p className="max-w-(--doc-lead-max) text-body-mobile text-text-muted">
          {t("lead")}
        </p>
      </header>
      {children}
    </div>
  );
}
// The frame of every gallery board, as the export's .doc and .doc-head draw it: padding, gap, eyebrow, title and lead.
