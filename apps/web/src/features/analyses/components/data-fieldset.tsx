"use client";

import type { StartWords } from "../lib/start-words";
import type { StartValues } from "../schemas/start-analysis-schema";
import { StartFieldset } from "./start-fieldset";
import { StartRadio } from "./start-radio";

type DataFieldsetProps = {
  value: StartValues["data"];
  hasDays: boolean;
  busy: boolean;
  words: StartWords["data"];
  onChoose: (value: StartValues["data"]) => void;
};

export function DataFieldset({
  value,
  hasDays,
  busy,
  words,
  onChoose,
}: DataFieldsetProps) {
  return (
    <StartFieldset legend={words.legend} field="data">
      <StartRadio
        name="data"
        value="loaded"
        label={words.loaded}
        checked={value === "loaded"}
        reason={hasDays ? null : words.noDays}
        busy={busy}
        onChoose={onChoose}
      />
      <StartRadio
        name="data"
        value="files"
        label={words.files}
        checked={value === "files"}
        help={words.help}
        busy={busy}
        onChoose={onChoose}
      />
    </StartFieldset>
  );
}
// E2's Data group (E2 §4, §8): days already loaded, unavailable with its reason when none is, or new files uploaded first.
