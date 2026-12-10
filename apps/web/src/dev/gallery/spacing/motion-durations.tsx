import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

import { doc } from "../doc-styles";

const DURATIONS = [
  { ms: "120", bar: "w-(--doc-spacing-motion-120)" },
  { ms: "160", bar: "w-(--doc-spacing-motion-160)" },
  { ms: "200", bar: "w-(--doc-spacing-motion-200)" },
] as const;

export async function MotionDurations() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.motion");
  return (
    <Card
      padding="none"
      className="flex h-(--doc-spacing-stage-height) flex-col gap-(--doc-spacing-motion-gap) px-(--doc-spacing-row-inline) py-(--doc-spacing-motion-pad-block)"
    >
      {DURATIONS.map(({ ms, bar }) => {
        const label = `${ms} ms`;
        return (
          <div
            key={ms}
            className="grid grid-cols-[var(--doc-spacing-motion-col)_1fr] items-center gap-3"
          >
            <span className="font-mono text-code">{label}</span>
            <div className="flex flex-col gap-(--doc-spacing-item-gap)">
              <span
                className={`block h-(--doc-spacing-motion-bar) rounded-full bg-(--doc-spacing-sage) ${bar}`}
              />
              <span className={doc.note}>{t(ms)}</span>
            </div>
          </div>
        );
      })}
      <p className="text-meta text-text">{t("note")}</p>
    </Card>
  );
}
// The Motion section of the board: the three durations as bars of growing length, and the easing rule.
