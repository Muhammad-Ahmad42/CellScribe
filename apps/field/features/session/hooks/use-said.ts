import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import type { RadioReading } from "../schemas/radio";
import { useFieldSessionStore } from "../store/session-store";
import { useSessionFormat } from "./use-session-format";

const URGENT = new Set([
  "recordingStarted",
  "recordingPaused",
  "recordingResumed",
  "marked",
  "sessionStopped",
]);

export function useSaidText(): {
  text: string | null;
  stamp: number;
  urgent: boolean;
} {
  const t = useTranslations("session");
  const said = useFieldSessionStore((state) => state.said);
  const format = useSessionFormat();
  if (!said) return { text: null, stamp: 0, urgent: false };
  const values = { ...said.values };
  if (typeof values.at === "string") values.time = format.time(values.at);
  if (typeof values.test === "string")
    values.test = t(`tests.names.${values.test}`);
  return {
    text: t(`said.${said.key}`, values),
    stamp: said.at,
    urgent: URGENT.has(said.key),
  };
}

export function useRadioEvents(reading: RadioReading | null): void {
  const say = useFieldSessionStore((state) => state.say);
  const previous = useRef<RadioReading | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = reading;
    if (!before || !reading) return;
    const had = before.serving !== null;
    const has = reading.serving !== null;
    if (had && !has) return say("signalLost");
    if (!had && has) return say("signalBack");
    const name = reading.serving?.name;
    if (name && before.serving?.name && name !== before.serving.name)
      say("servingChanged", { cell: name });
  }, [reading, say]);
}
// What the live region says: the latest state change in words, and the radio's own events (signal lost and back, a new serving cell).
