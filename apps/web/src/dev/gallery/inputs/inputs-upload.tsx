import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  fileSpreadsheetGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Progress } from "@/components/ui/progress";

import { doc } from "../doc-styles";

import { InputsDropzone } from "./inputs-dropzone";

const ROW =
  "grid h-(--doc-inputs-row-height) grid-cols-[var(--doc-inputs-row-icon)_minmax(0,1fr)_var(--doc-inputs-row-status)] items-center gap-3";

export async function InputsUpload() {
  const t = await getTranslations("gallery.inputs.upload");
  return (
    <Card className="flex h-(--doc-inputs-wide-height) flex-col gap-3 p-(--doc-inputs-card-padding)">
      <InputsDropzone
        prompt={t("drop")}
        choose={t("choose")}
        note={t("note")}
      />
      <div className={ROW}>
        <Icon
          glyph={fileSpreadsheetGlyph}
          size="lg"
          className="text-text-muted"
        />
        <div className="flex min-w-0 flex-col gap-(--doc-inputs-file-gap)">
          <span className="flex justify-between gap-2 font-medium">
            {t("file")}
            <span className={`${doc.note} tabular-nums`}>{t("size")}</span>
          </span>
          <Progress value={64} label={t("progress")} />
        </div>
        <span className={`${doc.note} text-end tabular-nums`}>
          {t("checking")}
        </span>
      </div>
      <div className={ROW}>
        <Icon
          glyph={fileSpreadsheetGlyph}
          size="lg"
          className="text-text-muted"
        />
        <div className="flex min-w-0 flex-col gap-(--doc-inputs-note-gap)">
          <span className="font-medium">{t("file2")}</span>
          <span className={doc.note}>{t("refused")}</span>
        </div>
        <span className="flex justify-end">
          <Pill tone="warning" icon={triangleAlertGlyph}>
            {t("duplicate")}
          </Pill>
        </span>
      </div>
    </Card>
  );
}
// The Inputs board's Upload card: the dropzone, a file in progress and a refused duplicate.
