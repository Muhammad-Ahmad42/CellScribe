"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { circleAlertGlyph } from "@/components/ui/icons";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { fillTemplate } from "@/lib/format";

import type { JobResult } from "../hooks/use-support-writes";
import type { ServiceHealthWords } from "../lib/service-health-words";
import { toHours } from "../schemas/support-grant-form-schema";
import type { GrantDuration } from "../schemas/support-grants-schema";

type SupportExtendFormProps = {
  name: string;
  words: ServiceHealthWords["extend"];
  busy: boolean;
  onExtend: (hours: GrantDuration) => Promise<JobResult>;
  onCancel: () => void;
};

const HOURS = ["24", "72", "168"] as const;

export function SupportExtendForm(props: SupportExtendFormProps) {
  const { name, words, busy, onExtend, onCancel } = props;
  const titleId = useId();
  const messageId = useId();
  const frame = useRef<HTMLFormElement>(null);
  const [hours, setHours] = useState<string>("24");
  const [shorter, setShorter] = useState(false);
  const [mfa, setMfa] = useState(false);
  const verify = useVerifyAgain();
  useEffect(() => {
    frame.current?.querySelector<HTMLElement>("[aria-pressed='true']")?.focus();
  }, []);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShorter(false);
    setMfa(false);
    const result = await onExtend(toHours(hours));
    if (result.ok) return;
    setShorter(result.failure.next === "shorter");
    setMfa(result.failure.next === "mfa");
  };
  const options = HOURS.map((value) => ({
    value,
    label: words[`hours${value}`],
  }));
  return (
    <form
      ref={frame}
      aria-labelledby={titleId}
      onSubmit={(event) => void submit(event)}
      className="flex w-full flex-col gap-2"
    >
      <span id={titleId} className="sr-only">
        {fillTemplate(words.name, { name })}
      </span>
      <span className="text-label tracking-label text-text" aria-hidden="true">
        {words.to}
      </span>
      <div className="max-w-full overflow-x-auto">
        <SegmentedControl
          aria-label={words.to}
          aria-describedby={shorter ? messageId : undefined}
          options={options}
          value={hours}
          onChange={setHours}
        />
      </div>
      {shorter ? (
        <span
          id={messageId}
          className="flex items-start gap-field-error text-meta text-critical"
        >
          <Icon glyph={circleAlertGlyph} />
          {words.shorter}
        </span>
      ) : null}
      {mfa ? <FreshCheckBanner words={words} onVerify={verify} /> : null}
      <div className="flex flex-wrap gap-2 max-tablet:*:w-full">
        <Button type="submit" size="sm" loading={busy} disabled={busy}>
          {words.submit}
        </Button>
        <Button size="sm" kind="tertiary" onClick={onCancel}>
          {words.cancel}
        </Button>
      </div>
    </form>
  );
}
// J21's "Extend to" form in a grant's row (J21 §4.2): 24 hours, 3 or 7 days, the shorter-end message, the fresh check, extend or cancel.
