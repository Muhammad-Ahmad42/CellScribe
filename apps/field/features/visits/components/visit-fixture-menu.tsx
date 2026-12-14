import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { isDemoData } from "@/lib/config/app-config";

import { usePickVariant } from "../hooks/use-today-visits";
import { VISIT_VARIANTS } from "../store/visits-store";

export function VisitFixtureMenu() {
  const t = useTranslations("visits.fixtures");
  const pick = usePickVariant();
  if (!isDemoData || !__DEV__) return null;
  return (
    <View className="gap-2 px-4 pt-3">
      <Text className="text-meta text-text-muted">{t("label")}</Text>
      <View className="flex-row flex-wrap gap-2">
        {VISIT_VARIANTS.map((variant) => (
          <Button
            key={variant}
            size="sm"
            kind="secondary"
            label={variant}
            onPress={() => void pick(variant)}
          />
        ))}
      </View>
    </View>
  );
}
// Development only: picks the visit fixtures that the shared scenario menu cannot reach.
