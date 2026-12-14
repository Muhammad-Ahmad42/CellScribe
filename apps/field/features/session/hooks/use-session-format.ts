import { useFormatter, useTimeZone } from "use-intl";

import { distance, figure, signed, UNIT_OF } from "../lib/format";
import type { TestKind } from "../schemas/session";

export function useSessionFormat() {
  const format = useFormatter();
  const zone = useTimeZone() ?? "UTC";
  const clock = (iso: string, seconds = false) =>
    format.dateTime(new Date(iso), {
      hour: "2-digit",
      minute: "2-digit",
      second: seconds ? "2-digit" : undefined,
      hourCycle: "h23",
    });
  return {
    zone,
    time: (iso: string) => clock(iso),
    timeWithSeconds: (iso: string) => clock(iso, true),
    signed: (value: number | null) => (value === null ? null : signed(value)),
    figure: (kind: TestKind, value: number | null) =>
      value === null ? null : figure(kind, value),
    unit: (kind: TestKind) => UNIT_OF[kind],
    distance,
  };
}
// Times in the workspace's zone ("08:39", "08:39:46"), readings with a true minus sign, and test figures with their units.
