"use client";

import { SCENARIOS } from "@/lib/mock/controls";

import { ChoiceSelect } from "./choice-select";
import { SourceChoices } from "./source-choices";
import { chooseAndReload } from "./toolbar-state";
import { ToolbarSection } from "./toolbar-section";
import { nameOf, type ToolbarWords } from "./toolbar-words";
import { useMockControls } from "./use-mock-controls";
import { TOOLBAR_SOURCES } from "./variant-catalog";

export function DataSection({ words }: { words: ToolbarWords }) {
  const controls = useMockControls();
  return (
    <ToolbarSection legend={words.sections.data}>
      <ChoiceSelect
        label={words.scenario}
        value={controls.scenario}
        options={SCENARIOS.map((value) => ({
          value,
          label: nameOf(words.scenarios, value),
        }))}
        onChoose={(value) => {
          const scenario = SCENARIOS.find((each) => each === value);
          if (scenario) chooseAndReload({ scenario });
        }}
      />
      {TOOLBAR_SOURCES.map((source) => (
        <SourceChoices
          key={source}
          source={source}
          controls={controls}
          words={words}
        />
      ))}
    </ToolbarSection>
  );
}
// The toolbar's mock data: one scenario for every source, then each source's own scenario and fixture variant.
