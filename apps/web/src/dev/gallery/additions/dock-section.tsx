import { getTranslations } from "next-intl/server";

import { doc } from "../doc-styles";
import { DockDemo } from "./dock-demo";

export async function DockSection() {
  const t = await getTranslations("gallery.additions.dock");
  const words = {
    title: t("title"),
    summary: t("summary"),
    expand: t("expand"),
    collapse: t("collapse"),
    close: t("close"),
    body: t("body"),
    action: t("action"),
  };
  return (
    <div className="grid grid-cols-2 gap-6">
      {(["open", "collapsed"] as const).map((state) => (
        <div key={state} className="flex flex-col gap-2">
          <h3 className={doc.h3}>{t(`${state}Title`)}</h3>
          <div
            className={`${doc.stage} h-(--doc-additions-dock-height) transform-gpu`}
          >
            <DockDemo words={words} start={state === "open"} />
          </div>
        </div>
      ))}
    </div>
  );
}
// The additions page's DockedPanel group: expanded and collapsed, each in a stage that contains its fixed position.
