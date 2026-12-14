import type { LucideIcon } from "lucide-react-native";
import type { ColorValue } from "react-native";

import { metrics } from "@/lib/theme/metrics";

type TabIconProps = { glyph: LucideIcon; color: ColorValue };

export function TabIcon({ glyph: Glyph, color }: TabIconProps) {
  return (
    <Glyph size={metrics.icon.xl} strokeWidth={1.75} color={String(color)} />
  );
}
// A tab bar icon: the lucide glyph at 24 in the colour the tab bar gives it.
