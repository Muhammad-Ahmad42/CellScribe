"use client";

import { Checkbox } from "@/components/ui/checkbox";
import type { Mode } from "@/lib/theme/appearance";
import { useAppearance } from "@/lib/theme/use-appearance";

import { ChoiceSelect } from "./choice-select";
import { ToolbarSection } from "./toolbar-section";
import type { ToolbarWords } from "./toolbar-words";

const MODES: readonly Mode[] = ["dark", "light"];

const isMode = (value: string): value is Mode =>
  MODES.some((mode) => mode === value);

export function AppearanceSection({ words }: { words: ToolbarWords }) {
  const { mode, solid, setMode, setSolid } = useAppearance();
  return (
    <ToolbarSection legend={words.sections.appearance}>
      <ChoiceSelect
        label={words.theme}
        value={mode}
        options={MODES.map((value) => ({ value, label: words.themes[value] }))}
        onChoose={(value) => {
          if (isMode(value)) setMode(value);
        }}
      />
      <Checkbox
        label={words.solid}
        checked={solid}
        onChange={(event) => setSolid(event.target.checked)}
        className="self-end"
      />
    </ToolbarSection>
  );
}
// The toolbar's appearance: Midnight or Daylight and solid surfaces, set through lib/theme at once, with no reload.
