import { momentOf } from "../lib/schedules-text";
import type { SchedulesWords } from "../lib/schedules-words";
import { SchedulesTime } from "./schedules-time";

export type NextLine =
  string | { at: string | null; template: string; href?: string | null } | null;

type SchedulesNextProps = {
  label: string;
  words: SchedulesWords;
  zone: string;
  now: number;
  first: NextLine;
  second: NextLine;
};

export function SchedulesNext(props: SchedulesNextProps) {
  const { label, words, zone, now } = props;
  const lines = [props.first, props.second].map((line, index) => {
    if (line === null) return null;
    if (typeof line === "string") return <span key={index}>{line}</span>;
    if (!line.at) {
      return (
        <span key={index} className="text-text-muted">
          {words.card.notSent}
        </span>
      );
    }
    return (
      <SchedulesTime
        key={index}
        at={line.at}
        moment={momentOf(line.at, zone, now, words)}
        template={line.template}
        dayTime={words.card.dayTime}
        href={line.href}
      />
    );
  });
  return (
    <>
      <span className="text-label tracking-label text-text-muted">{label}</span>
      {lines}
    </>
  );
}
// A card's "Next" or "Last sent" block (J12 §4): its label, then two lines, each a time in the zone, a sentence, or "Not sent yet".
