"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { useAppearance } from "@/lib/theme/use-appearance";

import type { ProfileWords } from "../lib/profile-words";
import { ProfileCard } from "./profile-card";
import { ProfileSettingRow } from "./profile-setting-row";

export function ProfileAppearanceCard({ words }: { words: ProfileWords }) {
  const text = words.appearance;
  const { mode, solid, setMode, setSolid } = useAppearance();
  return (
    <ProfileCard title={text.heading}>
      <ProfileSettingRow
        label={text.theme}
        help={text.themeHelp}
        control={({ labelId, helpId }) => (
          <SegmentedControl
            aria-labelledby={labelId}
            aria-describedby={helpId}
            options={[
              { value: "light", label: text.light },
              { value: "dark", label: text.dark },
            ]}
            value={mode}
            onChange={(next) => setMode(next === "light" ? "light" : "dark")}
          />
        )}
      />
      <ProfileSettingRow
        label={text.solid}
        help={text.solidHelp}
        control={({ labelId, helpId }) => (
          <Switch
            aria-labelledby={labelId}
            aria-describedby={helpId}
            checked={solid}
            onCheckedChange={setSolid}
          />
        )}
      />
    </ProfileCard>
  );
}
// J1's Appearance card (J1 §4, P43, P95): Light and Dark, and Solid surfaces, applied at once and kept in this browser.
