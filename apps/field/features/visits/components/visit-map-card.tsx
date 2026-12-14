import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { Visit } from "../schemas/visit";
import { VisitMapDrawing } from "./visit-map-drawing";

type VisitMapCardProps = { visit: Visit };

export function VisitMapCard({ visit }: VisitMapCardProps) {
  const t = useTranslations("visits.map");
  const label = t("label", {
    site: visit.site.code,
    cells: visit.cells.length,
    points: visit.plan?.points.length ?? 0,
  });
  return (
    <View className="w-full gap-2 rounded-lg border border-border bg-surface-1 p-3 shadow-card">
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        className="aspect-video w-full rounded-md bg-surface-2"
      >
        <VisitMapDrawing cells={visit.cells} plan={visit.plan} />
      </View>
      <Text className="text-meta text-text-muted">
        {visit.map_tiles === "missing" ? t("missing") : t("drawn")}
      </Text>
    </View>
  );
}
// K3's map card: the visit drawn at 16:9 on the plain surface, labelled for TalkBack, with the line that says where the map stands.
