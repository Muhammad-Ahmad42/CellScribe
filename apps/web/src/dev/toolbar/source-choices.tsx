"use client";

import type { SourceKey } from "@/config/data-source";
import { type MockControls, SCENARIOS } from "@/lib/mock/controls";

import { ChoiceSelect } from "./choice-select";
import { chooseAndReload } from "./toolbar-state";
import { nameOf, type ToolbarWords } from "./toolbar-words";
import { variantsOf } from "./variant-catalog";

const INHERIT = "inherit";
const FIXTURE = "fixture";

interface SourceChoicesProps {
  source: SourceKey;
  controls: MockControls;
  words: ToolbarWords;
}

function without<T>(map: Readonly<Record<string, T>>, key: string) {
  return Object.fromEntries(Object.entries(map).filter(([at]) => at !== key));
}

function chooseOverride(controls: MockControls, source: string, value: string) {
  const scenario = SCENARIOS.find((each) => each === value);
  const rest = without(controls.overrides, source);
  chooseAndReload({
    overrides: scenario ? { ...rest, [source]: scenario } : rest,
  });
}

function chooseVariant(controls: MockControls, source: string, value: string) {
  const rest = without(controls.variants, source);
  chooseAndReload({
    variants: value === FIXTURE ? rest : { ...rest, [source]: value },
  });
}

export function SourceChoices({ source, controls, words }: SourceChoicesProps) {
  const variants = variantsOf(source);
  return (
    <fieldset className="col-span-full m-0 grid min-w-0 grid-cols-1 gap-3 border-0 p-0 tablet:grid-cols-2">
      <legend className="mb-1 p-0 text-label text-text">
        {nameOf(words.sources, source)}
      </legend>
      <ChoiceSelect
        label={words.override}
        value={controls.overrides[source] ?? INHERIT}
        options={[
          { value: INHERIT, label: words.inherit },
          ...SCENARIOS.map((value) => ({
            value,
            label: nameOf(words.scenarios, value),
          })),
        ]}
        onChoose={(value) => chooseOverride(controls, source, value)}
      />
      {variants.length ? (
        <ChoiceSelect
          label={words.variant}
          value={controls.variants[source] ?? FIXTURE}
          options={[FIXTURE, ...variants].map((value) => ({
            value,
            label: nameOf(words.variants, value),
          }))}
          onChoose={(value) => chooseVariant(controls, source, value)}
        />
      ) : null}
    </fieldset>
  );
}
// One mock source in the toolbar, grouped under its name: its scenario override and its fixture variant, saved before a reload.
