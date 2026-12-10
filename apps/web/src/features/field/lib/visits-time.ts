import { zonedFormat } from "@/lib/format/zone";

const MINUTE_MS = 60 * 1000;
const OFFSET = /GMT([+-])(\d{2}):(\d{2})/;

function offsetMs(zone: string, instant: number): number {
  const name = zonedFormat(zone, { timeZoneName: "longOffset" })
    .formatToParts(instant)
    .find((part) => part.type === "timeZoneName")?.value;
  const match = name ? OFFSET.exec(name) : null;
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return (match[1] === "-" ? -1 : 1) * minutes * MINUTE_MS;
}

export function zonedInstant(day: string, time: string, zone: string): string {
  const local = Date.parse(`${day}T${time}:00Z`);
  const first = local - offsetMs(zone, local);
  const instant = local - offsetMs(zone, first);
  return new Date(instant).toISOString().replace(".000Z", "Z");
}

export function dayAndTime(instant: string, zone: string) {
  const parts = zonedFormat(zone, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(Date.parse(instant));
  const part = (type: string) =>
    parts.find((each) => each.type === type)?.value ?? "";
  return {
    day: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}
// Time in the workspace's zone for the plan form: a day and a time read there as the UTC instant the API takes, and the way back.
