import { aroundTime, type TimedLine } from "../lib/timed-line";
import { ZonedTime } from "./zoned-time";

type TimedTextProps = { line: TimedLine; zone: string; name: string };

export function TimedText({ line, zone, name }: TimedTextProps) {
  if (line.at === null) return line.text;
  const [before, after] = aroundTime(line);
  return (
    <>
      {before}
      <ZonedTime at={line.at} zone={zone} name={name} />
      {after}
    </>
  );
}
// A line of copy with its time as a time element that names the zone (F5 §12), or the line alone when it holds none.
