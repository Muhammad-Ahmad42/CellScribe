import { getTranslations } from "next-intl/server";

import { DialogPanel } from "@/components/overlays/dialog-panel";
import { Scrim } from "@/components/overlays/scrim";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  circleCheckGlyph,
  loaderGlyph,
  statusWaitingGlyph,
} from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";

import { doc } from "../doc-styles";

import { GlassStage } from "./glass-stage";
import { StatusList } from "./status-list";

const STEPS = [
  { key: "read", tone: "success", status: "done", icon: circleCheckGlyph },
  { key: "health", tone: "success", status: "done", icon: circleCheckGlyph },
  { key: "baselines", tone: "success", status: "done", icon: circleCheckGlyph },
  { key: "notes", tone: "neutral", status: "running", icon: loaderGlyph },
  {
    key: "numbers",
    tone: "outline",
    status: "waiting",
    icon: statusWaitingGlyph,
  },
] as const;

const FIGURE = "flex flex-col gap-1 p-(--doc-glass-card-pad)";

export async function ScrimStage() {
  const t = await getTranslations("gallery.glass.over.dialog");
  const rows = STEPS.map(({ key, tone, status, icon }) => ({
    key,
    tone,
    icon,
    name: t(`steps.${key}`),
    status: t(status),
  }));
  const actions = (
    <>
      <Button kind="secondary">{t("cancel")}</Button>
      <Button kind="primary">{t("confirm")}</Button>
    </>
  );
  return (
    <GlassStage theme="light" name={t("name")} note={t("note")}>
      <div className="absolute inset-0 flex flex-col gap-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          <Card className={FIGURE}>
            <span className={doc.note}>{t("health")}</span>
            <span className="text-figure-lg tabular-nums">
              {t("healthValue")}
            </span>
            <Progress value={92} label={t("health")} />
          </Card>
          <Card className={FIGURE}>
            <span className={doc.note}>{t("issues")}</span>
            <span className="text-figure-lg tabular-nums">
              {t("issuesValue")}
            </span>
            <span className={doc.note}>{t("split")}</span>
          </Card>
        </div>
        <StatusList rows={rows} />
      </div>
      <Scrim className="absolute" initial={false} />
      <DialogPanel
        detached
        alert
        title={t("title")}
        description={
          <span className="text-(length:--text-body)">{t("body")}</span>
        }
        actions={actions}
        className="absolute inset-x-6 top-(--doc-glass-dialog-top)"
      />
    </GlassStage>
  );
}
// The Glass board's second stage: results under the scrim, with the re-run confirmation drawn in place on it.
