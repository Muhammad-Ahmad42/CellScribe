"use client";

import { MenuChoiceItem } from "@/components/overlays/menu-choice-item";
import { MenuSwitchItem } from "@/components/overlays/menu-switch-item";
import { useAppearance } from "@/lib/theme/use-appearance";

type AppearanceItemsProps = {
  words: { theme: string; light: string; dark: string; solid: string };
};

export function AppearanceItems({ words }: AppearanceItemsProps) {
  const { mode, solid, setMode, setSolid } = useAppearance();
  return (
    <>
      <MenuChoiceItem
        label={words.theme}
        options={[
          { value: "light", label: words.light },
          { value: "dark", label: words.dark },
        ]}
        value={mode}
        onValueChange={(next) => setMode(next === "light" ? "light" : "dark")}
      />
      <MenuSwitchItem
        label={words.solid}
        checked={solid}
        onCheckedChange={setSolid}
      />
    </>
  );
}
// O2's appearance rows (P43, P95): the theme as Light and Dark segments and Solid surfaces as a switch, applied at once with the menu open.
