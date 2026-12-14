import { RadioTower } from "lucide-react-native";
import { View } from "react-native";

import { Icon } from "./icon";

export function Logo() {
  return (
    <View
      accessible
      accessibilityLabel="CellScribe"
      accessibilityRole="image"
      className="h-logo-lg w-logo-lg items-center justify-center rounded-logo-lg bg-primary"
    >
      <Icon glyph={RadioTower} size="xl" className="text-on-primary" />
    </View>
  );
}
// The Logo, lg: the brand tile at 48 dp; the export's brand mark replaces the glyph when the phone gets its asset.
