import { FlaskConical } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { isDemoData } from "@/lib/config/app-config";
import {
  useBoot,
  useScenario,
  useSetBoot,
  useSetScenario,
} from "@/lib/mock/scenario-store";
import { SCENARIOS, type Scenario } from "@/lib/mock/scenarios";
import { useRestartPhone } from "@/lib/session/restart";

import { Button } from "./button";
import { Icon } from "./icon";
import { Pill } from "./pill";
import { Sheet } from "./sheet";

export function ScenarioMenu() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const scenario = useScenario();
  const boot = useBoot();
  const setScenario = useSetScenario();
  const setBoot = useSetBoot();
  const restart = useRestartPhone();
  if (!isDemoData || !__DEV__) return null;
  const choose = (next: Scenario) => () => setScenario(next);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t("common.demoData")}: ${scenario}`}
        onPress={() => setOpen(true)}
        className="absolute bottom-bottombar end-4 flex-row items-center gap-1 rounded-full bg-inverse px-3 py-1"
      >
        <Icon glyph={FlaskConical} size="sm" className="text-on-inverse" />
        <Text className="text-label text-on-inverse">
          {t("common.demoData")}
        </Text>
      </Pressable>
      <Sheet
        open={open}
        title={t("dev.title")}
        closeLabel={t("common.close")}
        onClose={() => setOpen(false)}
        actions={
          <Button
            kind="primary"
            size="lg"
            block
            label={t("dev.apply")}
            onPress={() => {
              setOpen(false);
              void restart();
            }}
          />
        }
      >
        <View className="flex-row gap-2">
          <Button
            size="sm"
            kind={boot === "notEnrolled" ? "primary" : "secondary"}
            label={t("dev.notEnrolled")}
            onPress={() => setBoot("notEnrolled")}
          />
          <Button
            size="sm"
            kind={boot === "enrolled" ? "primary" : "secondary"}
            label={t("dev.enrolled")}
            onPress={() => setBoot("enrolled")}
          />
        </View>
        <ScrollView className="max-h-select-list">
          <View className="flex-row flex-wrap gap-2">
            {SCENARIOS.map((name) => (
              <Pressable
                key={name}
                accessibilityRole="radio"
                accessibilityState={{ selected: name === scenario }}
                onPress={choose(name)}
                className="min-h-target-field justify-center"
              >
                <Pill
                  label={name}
                  tone={name === scenario ? "primary" : "outline"}
                />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Sheet>
    </>
  );
}
// The development scenario menu: the "Demo data" badge opens a sheet that picks the scenario and the phone's starting state.
