import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

type AdditionsFrameProps = { children: ReactNode };

export async function AdditionsFrame({ children }: AdditionsFrameProps) {
  const t = await getTranslations("gallery.additions");
  return (
    <div className="flex w-(--doc-board-width) flex-col gap-(--doc-gap) bg-bg p-(--doc-padding)">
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
// The frame of the additions page: the board frame of the foundation boards, without a fixed height.
