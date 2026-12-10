import { getTranslations } from "next-intl/server";
import { Fragment } from "react";

import { Icon } from "@/components/ui/icon";
import { fileGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

const HEADERS = [
  ["to", "toValue"],
  ["cc", "ccValue"],
  ["subject", "subjectValue"],
] as const;

export async function SendMessage() {
  const t = await getTranslations("gallery.dialogs-and-feedback.dialogs.send");
  return (
    <>
      <div className="grid grid-cols-[var(--doc-dialogs-meta-col)_minmax(0,1fr)] gap-x-3 gap-y-(--doc-dialogs-meta-row-gap) text-secondary">
        {HEADERS.map(([label, value]) => (
          <Fragment key={label}>
            <span className="text-text-muted">{t(label)}</span>
            <span>{t(value)}</span>
          </Fragment>
        ))}
      </div>
      <div className="flex flex-col gap-(--doc-dialogs-message-gap) rounded-(--doc-dialogs-message-radius) border border-border bg-surface-1 px-4 py-(--doc-dialogs-message-block) text-secondary">
        <p>
          {t.rich("body", {
            fig: (chunks) => (
              <span className="font-semibold tabular-nums">{chunks}</span>
            ),
          })}
        </p>
        <span className="inline-flex h-8 items-center gap-2 self-start rounded-(--doc-dialogs-file-radius) border border-border bg-surface-2 px-(--doc-dialogs-file-inline)">
          <Icon glyph={fileGlyph} className="text-text-muted" />
          <span className="font-medium">{t("file")}</span>
          <span className={`${doc.note} tabular-nums`}>{t("fileSize")}</span>
        </span>
      </div>
    </>
  );
}
// The external send's preview: who it goes to, the reply as it will arrive, and its attachment.
