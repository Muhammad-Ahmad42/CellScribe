import { getTranslations } from "next-intl/server";

import { LayoutCaption } from "./layout-caption";
import { LayoutDesktop } from "./layout-desktop";
import { LayoutLaptop } from "./layout-laptop";
import { LayoutPhone } from "./layout-phone";
import { LayoutTablet } from "./layout-tablet";

const SKETCHES = [
  { key: "desktop", sketch: <LayoutDesktop /> },
  { key: "laptop", sketch: <LayoutLaptop /> },
  { key: "tablet", sketch: <LayoutTablet /> },
  { key: "phone", sketch: <LayoutPhone /> },
] as const;

export async function LayoutByWidth() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.layout");
  return (
    <div className="grid grid-cols-[var(--doc-spacing-layout-cols)] items-end gap-x-(--doc-spacing-layout-gap)">
      {SKETCHES.map(({ key, sketch }) => (
        <div key={key} className="flex flex-col gap-3">
          {sketch}
          <LayoutCaption name={t(`${key}.name`)} note={t(`${key}.note`)} />
        </div>
      ))}
    </div>
  );
}
// The Layout by screen width section: four sketches, from desktop to phone, each with its caption.
