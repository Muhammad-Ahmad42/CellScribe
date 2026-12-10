"use client";

import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { checkGlyph, copyGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

import { useDevicesCopy } from "../hooks/use-devices-copy";
import type { DevicesWords } from "../lib/devices-words";

type DevicesCodeFieldProps = {
  code: string;
  words: DevicesWords["code"];
  inputRef: (node: HTMLInputElement | null) => void;
};

export function DevicesCodeField({
  code,
  words,
  inputRef,
}: DevicesCodeFieldProps) {
  const { copied, said, copy } = useDevicesCopy(words);
  return (
    <div className="flex flex-col gap-2">
      <Field label={words.label}>
        {(control) => (
          <div className="flex items-center gap-2">
            <Input
              {...control}
              ref={inputRef}
              readOnly
              value={code}
              autoComplete="off"
              spellCheck={false}
              className="font-mono text-code"
            />
            <IconButton
              icon={copied ? checkGlyph : copyGlyph}
              label={words.copy}
              outline
              className="shrink-0"
              onClick={() => void copy(code)}
            />
          </div>
        )}
      </Field>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
// The one-time code in a read-only mono field with its visible label and a copy button, never in a label or a title (J16 §12).
