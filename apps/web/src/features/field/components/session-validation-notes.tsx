import { Banner } from "@/components/ui/banner";
import { circleXGlyph } from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { SessionWords } from "../lib/session-words";
import type { SessionValidation } from "../schemas/field-session-schema";

type SessionValidationNotesProps = {
  validation: SessionValidation;
  zone: string;
  words: SessionWords["validation"];
};

export function SessionValidationNotes(props: SessionValidationNotesProps) {
  const { validation, zone, words } = props;
  const state = validation.verdict_state;
  const end = validation.window_end;
  if (state === "waiting_for_window" && end) {
    const values = {
      day: formatInstantDayWithYear(end, zone),
      time: formatClock(end, zone),
      zone,
    };
    return (
      <p className="text-meta text-text-muted">
        {fillTemplate(words.mistWaiting, values)}
      </p>
    );
  }
  if (state === "checking") {
    return (
      <p role="status" className="text-meta text-text-muted">
        {words.checking}
      </p>
    );
  }
  if (state === "fail") {
    return (
      <Banner tone="critical" compact icon={circleXGlyph}>
        <strong>{words.failedLead}</strong> {words.failedBody}
      </Banner>
    );
  }
  if (state === "not_enough_data") {
    return <p className="text-secondary">{words.notEnoughBody}</p>;
  }
  return null;
}
// What the verdict's state adds to K14's validation card (K14 §8): the judging time, the checking line, the failed banner, the data note.
