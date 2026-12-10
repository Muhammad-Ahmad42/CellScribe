import { getTranslations } from "next-intl/server";

import { doc } from "../doc-styles";
import { LiveDemo } from "./live-demo";

const KEYS = [
  "dialog",
  "dialogTitle",
  "dialogBody",
  "close",
  "done",
  "confirm",
  "confirmTitle",
  "confirmBody",
  "keep",
  "delete",
  "drawer",
  "drawerTitle",
  "drawerBody",
  "menu",
  "menuLabel",
  "first",
  "second",
  "third",
] as const;

export async function LiveSection() {
  const t = await getTranslations("gallery.additions.live");
  const words = Object.fromEntries(KEYS.map((key) => [key, t(key)])) as Record<
    (typeof KEYS)[number],
    string
  >;
  return (
    <div className="flex flex-col gap-3">
      <p className={doc.note}>{t("note")}</p>
      <LiveDemo words={words} />
    </div>
  );
}
// The additions page's live group: the overlays opened by Buttons, so keyboard tests can reach them.
