import { CircleAlert, TriangleAlert } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Pill } from "@/components/pill";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { VisitCell } from "../schemas/visit";

export function CellRow({ cell }: { cell: VisitCell }) {
  const t = useTranslations("visits.cells");
  const format = useVisitFormat();
  const meta = t("meta", { sector: cell.sector, band: cell.band });
  const issue = cell.open_issue;
  const issueLine = issue
    ? t("issue", {
        kpi: issue.kpi_name,
        reason: issue.severity_reason,
        day: format.day(issue.day),
      })
    : null;
  const severity = issue ? t(issue.severity) : null;
  const spoken = [
    cell.name,
    meta,
    severity,
    issueLine,
    cell.azimuth_deg === null ? t("noAzimuth") : null,
  ];
  return (
    <View
      accessible
      accessibilityLabel={spoken.filter(Boolean).join(". ")}
      className="min-h-target-field gap-1 px-4 py-3"
    >
      <View className="flex-row items-center gap-2">
        <Text
          numberOfLines={1}
          className="shrink text-section-heading text-text"
        >
          {cell.name}
        </Text>
        {issue && severity ? (
          <Pill
            size="sm"
            label={severity}
            tone={issue.severity === "critical" ? "critical" : "warning"}
            icon={issue.severity === "critical" ? CircleAlert : TriangleAlert}
          />
        ) : null}
      </View>
      <Text className="text-secondary text-text-muted">{meta}</Text>
      {issueLine ? (
        <Text className="text-secondary text-text">{issueLine}</Text>
      ) : null}
      {cell.azimuth_deg === null ? (
        <Text className="text-secondary text-text-muted">{t("noAzimuth")}</Text>
      ) : null}
    </View>
  );
}
// A K3 cell row: the name, sector and band, an open issue with its severity pill and line, and a missing azimuth.
