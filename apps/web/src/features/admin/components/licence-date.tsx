import { dayOf } from "../lib/licence-view";

type LicenceDateProps = { instant: string; zone: string; note: string };

export function LicenceDate({ instant, zone, note }: LicenceDateProps) {
  return (
    <time dateTime={instant} title={note} className="tabular-nums">
      {dayOf(instant, zone)}
    </time>
  );
}
// A licence date in the last workspace's zone, with the zone named on hover (J19 §6, P59).
