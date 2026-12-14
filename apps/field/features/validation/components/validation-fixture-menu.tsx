import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { isDemoData } from "@/lib/config/app-config";

import { usePickValidationFixture } from "../hooks/use-validation";
import { VALIDATION_FIXTURES } from "../store/validation-store";

export function ValidationFixtureMenu({ visitId }: { visitId: string }) {
  const t = useTranslations("validation.fixtures");
  const pick = usePickValidationFixture();
  if (!isDemoData || !__DEV__) return null;
  return (
    <View className="gap-2">
      <Text className="text-meta text-text-muted">{t("label")}</Text>
      <View className="flex-row flex-wrap gap-2">
        {VALIDATION_FIXTURES.map((fixture) => (
          <Button
            key={fixture}
            size="sm"
            kind="secondary"
            label={fixture}
            onPress={() => void pick(visitId, fixture)}
          />
        ))}
      </View>
    </View>
  );
}
// Development only: picks the K7 fixtures that the shared scenario menu cannot reach.
