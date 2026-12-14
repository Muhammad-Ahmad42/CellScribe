import { TriangleAlert } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icon } from "@/components/icon";

import type { ValidationPoint } from "../schemas/validation";

export function DistanceLine({ point }: { point: ValidationPoint }) {
  const t = useTranslations("validation.points");
  const distance = point.distance_m;
  if (distance === null) return null;
  if (distance <= point.radius_m) {
    return (
      <Text className="text-meta text-text-muted">
        {t("distance", { distance })}
      </Text>
    );
  }
  return (
    <View className="flex-row items-center gap-2">
      <Icon glyph={TriangleAlert} size="sm" className="text-warning" />
      <Text numberOfLines={2} className="shrink text-meta text-text-muted">
        {t("far", { distance, radius: point.radius_m })}
      </Text>
    </View>
  );
}
// How far your run was from a baseline point, with a warning icon when it was beyond the point's radius.
