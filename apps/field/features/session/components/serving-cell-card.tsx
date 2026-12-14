import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { Skeleton } from "@/components/skeleton";

import type { RadioReading } from "../schemas/radio";
import type { VisitContext } from "../schemas/session";
import { MoreReadings } from "./more-readings";
import { OpenIssueLine } from "./open-issue-line";
import { ReadingGrid } from "./reading-grid";

type ServingCellCardProps = {
  reading: RadioReading | null;
  waiting: boolean;
  recording: boolean;
  issue: VisitContext["open_issue"];
};

function spokenValue(value: number | null, unit: string): string {
  return value === null
    ? "—"
    : `${value < 0 ? "minus " : ""}${Math.abs(value)} ${unit}`;
}

export function ServingCellCard({
  reading,
  waiting,
  recording,
  issue,
}: ServingCellCardProps) {
  const t = useTranslations("session");
  const serving = reading?.serving ?? null;
  if (waiting || !reading) {
    return (
      <Card>
        <Skeleton shape="h-6 w-1/2" />
        <View className="flex-row gap-4">
          {[1, 2, 3].map((key) => (
            <Skeleton key={key} shape="h-12 grow" />
          ))}
        </View>
        <Text className="text-secondary text-text-muted">
          {t("radio.waiting")}
        </Text>
      </Card>
    );
  }
  const name = serving
    ? (serving.name ??
      t("radio.pciTitle", { pci: serving.pci, band: serving.band }))
    : t("radio.noServingTitle");
  const line = !serving
    ? t("radio.noServingBody")
    : serving.name
      ? t("radio.pciLine", {
          pci: serving.pci,
          band: serving.band,
          rat: t(`common.rats.${reading.rat}`),
        })
      : t("radio.notInList");
  const db = t("common.spokenUnits.dB");
  const spoken = serving
    ? t("radio.servingSpoken", {
        cell: name,
        mode: t(`common.spokenModes.${reading.mode}`),
        rsrp: spokenValue(serving.rsrp, t("common.spokenUnits.dBm")),
        rsrq: spokenValue(serving.rsrq, db),
        sinr: spokenValue(serving.sinr, db),
      })
    : `${name}. ${line}`;
  return (
    <Card>
      <View accessible accessibilityLabel={spoken} className="w-full gap-3">
        <Text accessibilityRole="header" className="text-label text-text-muted">
          {t("radio.servingLabel")}
        </Text>
        <Text className="text-section-heading text-text">{name}</Text>
        <Text className="text-secondary text-text-muted">{line}</Text>
        {serving && issue && issue.cell === serving.name ? (
          <OpenIssueLine issue={issue} />
        ) : null}
        <ReadingGrid reading={reading} recording={recording} />
      </View>
      <MoreReadings reading={reading} />
    </Card>
  );
}
// K4's serving cell card: the cell's name and PCI line, any open issue, RSRP, RSRQ and SINR, and "More readings"; skeletons while waiting.
