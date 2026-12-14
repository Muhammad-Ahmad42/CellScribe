import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icon } from "@/components/icon";
import { Skeleton } from "@/components/skeleton";

import type { RadioReading } from "../schemas/radio";
import { ReadingGrid } from "./reading-grid";

type RadioStripProps = { reading: RadioReading | null; onOpen: () => void };

export function RadioStrip({ reading, onOpen }: RadioStripProps) {
  const t = useTranslations("session");
  const serving = reading?.serving;
  const rsrp = serving?.rsrp;
  const spoken = serving
    ? t("tests.stripSpoken", {
        cell: serving.name ?? t("radio.pciShort", { pci: serving.pci }),
        rsrp:
          rsrp === null || rsrp === undefined
            ? "—"
            : `${rsrp < 0 ? "minus " : ""}${Math.abs(rsrp)} ${t("common.spokenUnits.dBm")}`,
      })
    : t("tests.strip");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onOpen}
      className="w-full flex-row items-center gap-3 rounded-lg border border-border bg-surface-1 p-4 active:bg-surface-2"
    >
      <View
        className="flex-1"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {reading ? (
          <ReadingGrid reading={reading} recording size="md" />
        ) : (
          <Skeleton shape="h-12 w-full" />
        )}
      </View>
      <Icon glyph={ChevronRight} size="lg" className="text-text-muted" />
    </Pressable>
  );
}
// K5's radio strip: RSRP, RSRQ and SINR at the medium size, the whole flat card one button that opens the radio view.
